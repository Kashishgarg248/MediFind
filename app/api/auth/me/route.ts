/**
 * GET /api/auth/me
 * Returns the currently authenticated user
 */

import { NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const { password: _, ...safeUser } = user
  return NextResponse.json({ user: safeUser })
}
