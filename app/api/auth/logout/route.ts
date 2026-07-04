/**
 * POST /api/auth/logout
 * Clears the auth cookie
 */

import { NextResponse } from "next/server"

export async function POST() {
  const response = NextResponse.json({ message: "Logged out" })
  response.cookies.set("auth-token", "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
  return response
}
