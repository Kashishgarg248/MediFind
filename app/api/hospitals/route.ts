/**
 * GET /api/hospitals - List all hospitals (with optional approval filter)
 * POST /api/hospitals - Register a new hospital (auth required, hospital role)
 * PUT /api/hospitals - Update hospital blood stock (auth required)
 *
 * Blood stock lives in its own table (BloodStock) so writes are per
 * (hospital, blood group) and can be updated atomically/conditionally -
 * see lib/inventory.ts. A hospital only ever edits its own rows: this is
 * the "decentralized inventory" part of the design (no central authority,
 * including admin, directly edits a hospital's stock).
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"
import { BLOOD_GROUPS } from "@/lib/constants"
import { setStock } from "@/lib/inventory"
import { appendAuditLog } from "@/lib/audit"

function toStockMap(stock: { bloodGroup: string; units: number }[]) {
  const map: Record<string, number> = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, 0]))
  for (const row of stock) map[row.bloodGroup] = row.units
  return map
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const approved = searchParams.get("approved")

  const hospitals = await prisma.hospital.findMany({
    where: {
      ...(approved === "true" && { approved: true }),
      ...(approved === "false" && { approved: false }),
    },
    include: { stock: true },
    orderBy: { createdAt: "desc" },
  })

  const result = hospitals.map((h) => ({ ...h, bloodStock: toStockMap(h.stock), stock: undefined }))
  return NextResponse.json({ hospitals: result })
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "hospital") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { name, address, latitude, longitude, phone } = body

  if (!name || !address) {
    return NextResponse.json({ error: "Name and address are required" }, { status: 400 })
  }
  if (latitude !== undefined && (typeof latitude !== "number" || latitude < -90 || latitude > 90)) {
    return NextResponse.json({ error: "Latitude must be a number between -90 and 90" }, { status: 400 })
  }
  if (longitude !== undefined && (typeof longitude !== "number" || longitude < -180 || longitude > 180)) {
    return NextResponse.json({ error: "Longitude must be a number between -180 and 180" }, { status: 400 })
  }

  const existing = await prisma.hospital.findUnique({ where: { userId: user.id } })
  if (existing) {
    return NextResponse.json({ error: "Hospital already registered for this account" }, { status: 409 })
  }

  const hospital = await prisma.hospital.create({
    data: {
      name,
      email: user.email,
      address,
      latitude: typeof latitude === "number" ? latitude : 0,
      longitude: typeof longitude === "number" ? longitude : 0,
      phone: phone || "",
      approved: false, // Requires admin approval
      userId: user.id,
      stock: { create: BLOOD_GROUPS.map((bloodGroup) => ({ bloodGroup, units: 0 })) },
    },
    include: { stock: true },
  })

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "hospital.registered",
    targetType: "Hospital",
    targetId: hospital.id,
  })

  return NextResponse.json({
    hospital: { ...hospital, bloodStock: toStockMap(hospital.stock), stock: undefined },
    message: "Hospital registered. Pending admin approval.",
  })
}

export async function PUT(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "hospital") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const hospital = await prisma.hospital.findUnique({ where: { userId: user.id } })

  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
  }

  if (body.bloodStock) {
    if (typeof body.bloodStock !== "object" || Array.isArray(body.bloodStock)) {
      return NextResponse.json({ error: "bloodStock must be an object" }, { status: 400 })
    }
    for (const [group, units] of Object.entries(body.bloodStock)) {
      if (!BLOOD_GROUPS.includes(group as (typeof BLOOD_GROUPS)[number])) {
        return NextResponse.json({ error: `Unknown blood group: ${group}` }, { status: 400 })
      }
      if (typeof units !== "number" || !Number.isInteger(units) || units < 0) {
        return NextResponse.json(
          { error: `Units for ${group} must be a non-negative whole number` },
          { status: 400 }
        )
      }
    }

    for (const [group, units] of Object.entries(body.bloodStock)) {
      await setStock(hospital.id, group, units as number)
    }

    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "hospital.stock_updated",
      targetType: "Hospital",
      targetId: hospital.id,
      metadata: { bloodStock: body.bloodStock },
    })
  }

  const updated = await prisma.hospital.findUnique({ where: { id: hospital.id }, include: { stock: true } })

  return NextResponse.json({
    hospital: { ...updated, bloodStock: toStockMap(updated!.stock), stock: undefined },
    message: "Blood stock updated",
  })
}
