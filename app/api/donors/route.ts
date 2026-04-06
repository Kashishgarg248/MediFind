/**
 * GET /api/donors - List all donors (with optional filters)
 * PUT /api/donors - Update donor profile (auth required)
 * Query params: bloodGroup, available, verified
 */

import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const bloodGroup = searchParams.get("bloodGroup")
  const available = searchParams.get("available")
  const verified = searchParams.get("verified")

  let donors = db.users.filter((u) => u.role === "donor")

  if (bloodGroup) {
    donors = donors.filter((d) => d.bloodGroup === bloodGroup)
  }
  if (available === "true") {
    donors = donors.filter((d) => d.available === true)
  }
  if (verified === "true") {
    donors = donors.filter((d) => d.verified === true)
  }

  // Remove passwords from response
  const safeDonors = donors.map(({ password: _, ...rest }) => rest)
  return NextResponse.json({ donors: safeDonors })
}

export async function PUT(request: Request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== "donor") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const idx = db.users.findIndex((u) => u.id === user.id)
  if (idx === -1) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  // Update allowed fields
  const allowedFields = ["bloodGroup", "latitude", "longitude", "available", "allergies", "healthReport"]
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      ;(db.users[idx] as Record<string, unknown>)[field] = body[field]
    }
  }

  const { password: _, ...safeUser } = db.users[idx]
  return NextResponse.json({ donor: safeUser, message: "Profile updated" })
}
