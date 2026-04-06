/**
 * POST /api/auth/login
 * Authenticates a user and returns a JWT token
 * Body: { email, password }
 */

import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { createToken } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      )
    }

    // Find user by email
    const user = db.users.find(
      (u) => u.email === email && u.password === password
    )

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Create token
    const token = createToken(user)

    // Return user info (without password) and token
    const { password: _, ...safeUser } = user

    const response = NextResponse.json({
      user: safeUser,
      token,
    })

    // Set cookie for browser-based auth
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      path: "/",
      maxAge: 86400, // 24 hours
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
