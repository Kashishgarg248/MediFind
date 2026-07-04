/**
 * Hash-Chained Audit Log
 *
 * Every significant action (hospital approval, donor verification, stock
 * changes, request fulfillment, user deletion) is appended here. Each row
 * commits to the previous row's hash, so the log forms a chain:
 *
 *   hash(N) = SHA256(prevHash(N) + canonicalJSON(entry N's content))
 *   prevHash(N) = hash(N-1)
 *
 * If any row is edited or deleted after the fact - by anyone, including an
 * admin with raw DB access - every subsequent hash stops matching what
 * `verifyChain` recomputes. This doesn't require a blockchain network; it's
 * the same tamper-evidence primitive (a hash chain) applied to a single
 * source of truth, which is enough to make silent unilateral edits
 * detectable rather than requiring a distributed consensus network.
 */

import { createHash } from "crypto"
import { prisma } from "./prisma"
import type { Prisma } from "@prisma/client"

const GENESIS_HASH = "0".repeat(64)

interface AuditEntryInput {
  actorId: string | null
  actorRole: string
  action: string
  targetType: string
  targetId: string
  metadata?: Record<string, unknown>
}

function canonicalize(entry: Omit<AuditEntryInput, "actorId"> & { actorId: string | null; timestamp: string }) {
  // Stable key order so the hash is deterministic regardless of object
  // construction order.
  return JSON.stringify({
    actorId: entry.actorId,
    actorRole: entry.actorRole,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    metadata: entry.metadata ?? null,
    timestamp: entry.timestamp,
  })
}

/**
 * Appends a new audit log entry, linked to the previous entry's hash.
 * Pass a `tx` (Prisma transaction client) to include this write atomically
 * alongside the business-logic write it's documenting (e.g. stock decrement).
 */
export async function appendAuditLog(
  input: AuditEntryInput,
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  const last = await tx.auditLog.findFirst({ orderBy: { timestamp: "desc" } })
  const prevHash = last?.hash ?? GENESIS_HASH
  const timestamp = new Date().toISOString()

  const content = canonicalize({ ...input, timestamp })
  const hash = createHash("sha256").update(prevHash + content).digest("hex")

  return tx.auditLog.create({
    data: {
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      prevHash,
      hash,
      timestamp: new Date(timestamp),
    },
  })
}

/**
 * Recomputes the entire chain and confirms every row's hash matches what
 * it should be given its content and the previous row's hash. Returns the
 * first point of divergence, if any.
 */
export async function verifyAuditChain(): Promise<
  { valid: true; entriesChecked: number } | { valid: false; brokenAtId: string; reason: string }
> {
  const entries = await prisma.auditLog.findMany({ orderBy: { timestamp: "asc" } })

  let expectedPrevHash = GENESIS_HASH
  for (const entry of entries) {
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        brokenAtId: entry.id,
        reason: "prevHash does not match the preceding entry's hash",
      }
    }

    const content = canonicalize({
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      metadata: (entry.metadata as Record<string, unknown> | null) ?? undefined,
      timestamp: entry.timestamp.toISOString(),
    })
    const recomputedHash = createHash("sha256").update(entry.prevHash + content).digest("hex")

    if (recomputedHash !== entry.hash) {
      return {
        valid: false,
        brokenAtId: entry.id,
        reason: "stored hash does not match recomputed hash - entry content was altered",
      }
    }

    expectedPrevHash = entry.hash
  }

  return { valid: true, entriesChecked: entries.length }
}
