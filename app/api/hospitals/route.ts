/**
 * GET /api/hospitals - List all hospitals (with optional approval filter)
 * POST /api/hospitals - Register a new hospital (auth required, hospital role)
 * PUT /api/hospitals - Update hospital blood stock (auth required)
 */

import { NextResponse } from "next/server"
import { db, type Hospital } from "@/lib/db"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const approved = searchParams.get("approved")

  let hospitals = [...db.hospitals]

  if (approved === "true") {
    hospitals = hospitals.filter((h) => h.approved)
  } else if (approved === "false") {
    hospitals = hospitals.filter((h) => !h.approved)
  }

  return NextResponse.json({ hospitals })
}

export async function POST(request: Request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== "hospital") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { name, address, latitude, longitude, phone } = body

  if (!name || !address) {
    return NextResponse.json(
      { error: "Name and address are required" },
      { status: 400 }
    )
  }

  // Check if hospital already registered for this user
  if (db.hospitals.find((h) => h.userId === user.id)) {
    return NextResponse.json(
      { error: "Hospital already registered for this account" },
      { status: 409 }
    )
  }

  const newHospital: Hospital = {
    id: `hospital-${Date.now()}`,
    name,
    email: user.email,
    address,
    latitude: latitude || 0,
    longitude: longitude || 0,
    phone: phone || "",
    approved: false, // Requires admin approval
    userId: user.id,
    bloodStock: { "A+": 0, "A-": 0, "B+": 0, "B-": 0, "O+": 0, "O-": 0, "AB+": 0, "AB-": 0 },
    createdAt: new Date().toISOString(),
  }

  db.hospitals.push(newHospital)

  return NextResponse.json({
    hospital: newHospital,
    message: "Hospital registered. Pending admin approval.",
  })
}

export async function PUT(request: Request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== "hospital") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const hospital = db.hospitals.find((h) => h.userId === user.id)

  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
  }

  // Update blood stock
  if (body.bloodStock) {
    hospital.bloodStock = { ...hospital.bloodStock, ...body.bloodStock }
  }

  return NextResponse.json({
    hospital,
    message: "Blood stock updated",
  })
}
