/**
 * POST /api/auth/register
 * Registers a new user with role-based fields
 * Body: { name, email, password, role, bloodGroup?, latitude?, longitude?, allergies? }
 */

import { NextResponse } from "next/server"
import { db, type User } from "@/lib/db"
import { createToken } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, email, password, role, bloodGroup, latitude, longitude, allergies } = body

    // Validation
    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: "Name, email, password, and role are required" },
        { status: 400 }
      )
    }

    if (!["donor", "hospital", "patient"].includes(role)) {
      return NextResponse.json(
        { error: "Role must be donor, hospital, or patient" },
        { status: 400 }
      )
    }

    // Check if email already exists
    if (db.users.find((u) => u.email === email)) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      )
    }

    // Create the new user
    const newUser: User = {
      id: `${role}-${Date.now()}`,
      name,
      email,
      password,
      role,
      createdAt: new Date().toISOString(),
      // Donor-specific fields
      ...(role === "donor" && {
        bloodGroup: bloodGroup || "O+",
        latitude: latitude || 0,
        longitude: longitude || 0,
        available: true,
        allergies: allergies || "None",
        verified: false,
      }),
    }

    db.users.push(newUser)

    // Create token
    const token = createToken(newUser)
    const { password: _, ...safeUser } = newUser

    const response = NextResponse.json({
      user: safeUser,
      token,
      message: "Registration successful",
    })

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      path: "/",
      maxAge: 86400,
      sameSite: "lax",
    })

    return response
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
