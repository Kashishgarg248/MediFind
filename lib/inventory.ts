/**
 * Inventory Operations
 *
 * Blood stock changes use a conditional UPDATE (`updateMany` with a WHERE
 * clause on the current value) inside a transaction, so two concurrent
 * fulfillments can never both succeed against the same units - the second
 * one's WHERE clause won't match once the first has already decremented
 * the row, and it fails cleanly instead of allowing the count to go
 * negative.
 */

import { prisma } from "./prisma"
import type { Prisma } from "@prisma/client"

/**
 * Atomically decrements a hospital's stock for one blood group, but only
 * if enough units are currently available. Returns false (without
 * throwing) if there wasn't enough stock, so callers can return a normal
 * 409 response instead of a crash.
 */
export async function decrementStock(
  tx: Prisma.TransactionClient,
  hospitalId: string,
  bloodGroup: string,
  units: number
): Promise<boolean> {
  const result = await tx.bloodStock.updateMany({
    where: { hospitalId, bloodGroup, units: { gte: units } },
    data: { units: { decrement: units } },
  })
  return result.count > 0
}

/**
 * Atomically increments (or creates) a hospital's stock row for a blood
 * group. Safe to call concurrently.
 */
export async function incrementStock(
  tx: Prisma.TransactionClient,
  hospitalId: string,
  bloodGroup: string,
  units: number
): Promise<void> {
  await tx.bloodStock.upsert({
    where: { hospitalId_bloodGroup: { hospitalId, bloodGroup } },
    create: { hospitalId, bloodGroup, units },
    update: { units: { increment: units } },
  })
}

/**
 * Sets a hospital's stock for a blood group to an absolute value (used by
 * the manual "update my inventory" form, as opposed to increment/decrement
 * driven by request fulfillment).
 */
export async function setStock(
  hospitalId: string,
  bloodGroup: string,
  units: number
): Promise<void> {
  await prisma.bloodStock.upsert({
    where: { hospitalId_bloodGroup: { hospitalId, bloodGroup } },
    create: { hospitalId, bloodGroup, units },
    update: { units },
  })
}
