/**
 * GET /api/admin - Get admin dashboard stats
 * POST /api/admin - Admin actions (approve hospital, verify donor, etc.)
 * Requires admin role
 */

import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Dashboard statistics
  const stats = {
    totalDonors: db.users.filter((u) => u.role === "donor").length,
    verifiedDonors: db.users.filter((u) => u.role === "donor" && u.verified).length,
    totalHospitals: db.hospitals.length,
    approvedHospitals: db.hospitals.filter((h) => h.approved).length,
    pendingHospitals: db.hospitals.filter((h) => !h.approved).length,
    totalRequests: db.bloodRequests.length,
    openRequests: db.bloodRequests.filter((r) => r.status === "open").length,
    totalPatients: db.users.filter((u) => u.role === "patient").length,
    totalUsers: db.users.length,
  }

  // All data for admin view
  const allUsers = db.users.map(({ password: _, ...rest }) => rest)
  const allHospitals = db.hospitals
  const allRequests = db.bloodRequests

  return NextResponse.json({ stats, users: allUsers, hospitals: allHospitals, requests: allRequests })
}

export async function POST(request: Request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { action, targetId } = body

  switch (action) {
    case "approveHospital": {
      const hospital = db.hospitals.find((h) => h.id === targetId)
      if (!hospital) {
        return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
      }
      hospital.approved = true
      return NextResponse.json({ message: "Hospital approved", hospital })
    }

    case "rejectHospital": {
      const idx = db.hospitals.findIndex((h) => h.id === targetId)
      if (idx === -1) {
        return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
      }
      db.hospitals.splice(idx, 1)
      return NextResponse.json({ message: "Hospital rejected and removed" })
    }

    case "verifyDonor": {
      const donor = db.users.find((u) => u.id === targetId && u.role === "donor")
      if (!donor) {
        return NextResponse.json({ error: "Donor not found" }, { status: 404 })
      }
      donor.verified = true
      return NextResponse.json({ message: "Donor verified" })
    }

    case "unverifyDonor": {
      const donor = db.users.find((u) => u.id === targetId && u.role === "donor")
      if (!donor) {
        return NextResponse.json({ error: "Donor not found" }, { status: 404 })
      }
      donor.verified = false
      return NextResponse.json({ message: "Donor unverified" })
    }

    case "deleteUser": {
      const idx = db.users.findIndex((u) => u.id === targetId)
      if (idx === -1) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }
      db.users.splice(idx, 1)
      return NextResponse.json({ message: "User deleted" })
    }

    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  }
}
