/**
 * POST /api/auth/register
 * Registers a new user with role-based fields
 * Body: { name, email, password, role, bloodGroup?, latitude?, longitude?, allergies? }
 */

import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { createToken } from "@/lib/auth"
import { hashPassword } from "@/lib/crypto"
import { BLOOD_GROUPS } from "@/lib/constants"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, email, password, role, bloodGroup, latitude, longitude, allergies } = body

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: "Name, email, password, and role are required" },
        { status: 400 }
      )
    }

    if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 })
    }

    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 })
    }

    if (!["donor", "hospital", "patient"].includes(role)) {
      return NextResponse.json({ error: "Role must be donor, hospital, or patient" }, { status: 400 })
    }

    if (role === "donor" && bloodGroup && !BLOOD_GROUPS.includes(bloodGroup)) {
      return NextResponse.json(
        { error: `Blood group must be one of: ${BLOOD_GROUPS.join(", ")}` },
        { status: 400 }
      )
    }

    const normalizedEmail = email.trim().toLowerCase()

    try {
      const newUser = await prisma.user.create({
        data: {
          name,
          email: normalizedEmail,
          password: hashPassword(password),
          role,
          ...(role === "donor" && {
            bloodGroup: bloodGroup || "O+",
            latitude: typeof latitude === "number" ? latitude : 0,
            longitude: typeof longitude === "number" ? longitude : 0,
            available: true,
            allergies: allergies || "None",
            verified: false,
          }),
        },
      })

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
        secure: process.env.NODE_ENV === "production",
      })

      return response
    } catch (err) {
      // Unique constraint violation on email
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return NextResponse.json({ error: "Email already registered" }, { status: 409 })
      }
      throw err
    }
  } catch (err) {
    console.error("[auth/register] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
