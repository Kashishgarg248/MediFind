/**
 * GET /api/donors - List all donors (with optional filters)
 * PUT /api/donors - Update donor profile (auth required)
 * Query params: bloodGroup, available, verified
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"
import { BLOOD_GROUPS } from "@/lib/constants"
import { appendAuditLog } from "@/lib/audit"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const bloodGroup = searchParams.get("bloodGroup")
  const available = searchParams.get("available")
  const verified = searchParams.get("verified")

  const donors = await prisma.user.findMany({
    where: {
      role: "donor",
      ...(bloodGroup && { bloodGroup }),
      ...(available === "true" && { available: true }),
      ...(verified === "true" && { verified: true }),
    },
    orderBy: { createdAt: "desc" },
  })

  const safeDonors = donors.map(({ password: _, ...rest }) => rest)
  return NextResponse.json({ donors: safeDonors })
}

export async function PUT(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "donor") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()

  // Validate individual fields before writing anything
  if (body.bloodGroup !== undefined && !BLOOD_GROUPS.includes(body.bloodGroup)) {
    return NextResponse.json(
      { error: `Blood group must be one of: ${BLOOD_GROUPS.join(", ")}` },
      { status: 400 }
    )
  }
  if (
    body.latitude !== undefined &&
    (typeof body.latitude !== "number" || body.latitude < -90 || body.latitude > 90)
  ) {
    return NextResponse.json({ error: "Latitude must be a number between -90 and 90" }, { status: 400 })
  }
  if (
    body.longitude !== undefined &&
    (typeof body.longitude !== "number" || body.longitude < -180 || body.longitude > 180)
  ) {
    return NextResponse.json({ error: "Longitude must be a number between -180 and 180" }, { status: 400 })
  }
  if (body.available !== undefined && typeof body.available !== "boolean") {
    return NextResponse.json({ error: "Available must be true or false" }, { status: 400 })
  }
  if (body.allergies !== undefined && typeof body.allergies !== "string") {
    return NextResponse.json({ error: "Allergies must be text" }, { status: 400 })
  }

  // Update allowed fields. Note: "verified" is intentionally excluded -
  // donors cannot self-verify; only an admin can do that via /api/admin.
  const data: Record<string, unknown> = {}
  for (const field of ["bloodGroup", "latitude", "longitude", "available", "allergies", "healthReport"]) {
    if (body[field] !== undefined) data[field] = body[field]
  }

  const updated = await prisma.user.update({ where: { id: user.id }, data })

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "donor.profile_updated",
    targetType: "User",
    targetId: user.id,
    metadata: { fields: Object.keys(data) },
  })

  const { password: _, ...safeUser } = updated
  return NextResponse.json({ donor: safeUser, message: "Profile updated" })
}
