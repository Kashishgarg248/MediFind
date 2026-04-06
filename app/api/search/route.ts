/**
 * GET /api/search
 * Search for donors and hospitals by blood group and location
 * Query params: bloodGroup, latitude, longitude, radius (km)
 */

import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { calculateDistance } from "@/lib/auth"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const bloodGroup = searchParams.get("bloodGroup")
  const lat = parseFloat(searchParams.get("latitude") || "0")
  const lng = parseFloat(searchParams.get("longitude") || "0")
  const radius = parseFloat(searchParams.get("radius") || "50") // default 50km

  // Find matching donors
  let donors = db.users.filter(
    (u) => u.role === "donor" && u.verified && u.available
  )

  if (bloodGroup) {
    donors = donors.filter((d) => d.bloodGroup === bloodGroup)
  }

  // Calculate distances and filter by radius
  const donorResults = donors
    .map((d) => {
      const distance = lat && lng && d.latitude && d.longitude
        ? calculateDistance(lat, lng, d.latitude, d.longitude)
        : 0
      const { password: _, ...safe } = d
      return { ...safe, distance: Math.round(distance * 10) / 10 }
    })
    .filter((d) => !lat || !lng || d.distance <= radius)
    .sort((a, b) => a.distance - b.distance)

  // Find hospitals with matching blood stock
  let hospitals = db.hospitals.filter((h) => h.approved)

  if (bloodGroup) {
    hospitals = hospitals.filter(
      (h) => (h.bloodStock[bloodGroup] || 0) > 0
    )
  }

  const hospitalResults = hospitals
    .map((h) => {
      const distance = lat && lng
        ? calculateDistance(lat, lng, h.latitude, h.longitude)
        : 0
      return { ...h, distance: Math.round(distance * 10) / 10 }
    })
    .filter((h) => !lat || !lng || h.distance <= radius)
    .sort((a, b) => a.distance - b.distance)

  return NextResponse.json({
    donors: donorResults,
    hospitals: hospitalResults,
    total: donorResults.length + hospitalResults.length,
  })
}
