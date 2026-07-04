/**
 * GET /api/admin/audit-log - List audit log entries and verify chain integrity
 * Query params: verify=true to run full chain verification (recomputes
 * every hash - can be slower on a large log, so it's opt-in)
 * Requires admin role. Note: this endpoint is READ-ONLY - there is no
 * corresponding PATCH/DELETE, since the whole point of the log is that
 * it's append-only.
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"
import { verifyAuditChain } from "@/lib/audit"

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const shouldVerify = searchParams.get("verify") === "true"
  const limit = Math.min(parseInt(searchParams.get("limit") || "100", 10) || 100, 500)

  const entries = await prisma.auditLog.findMany({
    orderBy: { timestamp: "desc" },
    take: limit,
    include: { actor: { select: { name: true, email: true, role: true } } },
  })

  const response: Record<string, unknown> = { entries }

  if (shouldVerify) {
    response.verification = await verifyAuditChain()
  }

  return NextResponse.json(response)
}
