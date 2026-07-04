/**
 * POST /api/auth/login
 * Authenticates a user and returns a signed session token.
 * Body: { email, password }
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createToken, isLoginRateLimited, recordFailedLogin, clearLoginAttempts } from "@/lib/auth"
import { verifyPassword } from "@/lib/crypto"

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    if (await isLoginRateLimited(email)) {
      return NextResponse.json(
        { error: "Too many failed login attempts. Please try again in a few minutes." },
        { status: 429 }
      )
    }

    const normalizedEmail = email.trim().toLowerCase()
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    })

    if (!user || !verifyPassword(password, user.password)) {
      await recordFailedLogin(email)
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    await clearLoginAttempts(email)

    const token = createToken(user)
    const { password: _, ...safeUser } = user

    const response = NextResponse.json({ user: safeUser, token })

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      path: "/",
      maxAge: 86400, // 24 hours
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })

    return response
  } catch (err) {
    console.error("[auth/login] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
