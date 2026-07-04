/**
 * GET /api/search
 * Search for donors and hospitals by blood group and location
 * Query params: bloodGroup, latitude, longitude, radius (km)
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { calculateDistance } from "@/lib/auth"
import { BLOOD_GROUPS } from "@/lib/constants"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const bloodGroup = searchParams.get("bloodGroup")

  // Track whether the caller actually supplied coordinates, rather than
  // relying on truthiness - a latitude/longitude of 0 (e.g. on the
  // equator or prime meridian) is a valid coordinate, not "missing".
  const hasLocation = searchParams.has("latitude") && searchParams.has("longitude")
  const lat = parseFloat(searchParams.get("latitude") || "0")
  const lng = parseFloat(searchParams.get("longitude") || "0")
  const radius = parseFloat(searchParams.get("radius") || "50") // default 50km
  const validLocation = hasLocation && !Number.isNaN(lat) && !Number.isNaN(lng)

  const donors = await prisma.user.findMany({
    where: {
      role: "donor",
      verified: true,
      available: true,
      ...(bloodGroup && { bloodGroup }),
    },
  })

  const donorResults = donors
    .map((d) => {
      const donorHasLocation = typeof d.latitude === "number" && typeof d.longitude === "number"
      const distance =
        validLocation && donorHasLocation
          ? calculateDistance(lat, lng, d.latitude as number, d.longitude as number)
          : null
      const { password: _, ...safe } = d
      return { ...safe, distance: distance !== null ? Math.round(distance * 10) / 10 : null }
    })
    .filter((d) => !validLocation || d.distance === null || d.distance <= radius)
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))

  const hospitals = await prisma.hospital.findMany({
    where: {
      approved: true,
      ...(bloodGroup && { stock: { some: { bloodGroup, units: { gt: 0 } } } }),
    },
    include: { stock: true },
  })

  const hospitalResults = hospitals
    .map((h) => {
      const distance = validLocation ? calculateDistance(lat, lng, h.latitude, h.longitude) : null
      const bloodStock: Record<string, number> = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, 0]))
      for (const row of h.stock) bloodStock[row.bloodGroup] = row.units
      return { ...h, stock: undefined, bloodStock, distance: distance !== null ? Math.round(distance * 10) / 10 : null }
    })
    .filter((h) => !validLocation || h.distance === null || h.distance <= radius)
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))

  return NextResponse.json({
    donors: donorResults,
    hospitals: hospitalResults,
    total: donorResults.length + hospitalResults.length,
  })
}
