/**
 * Authentication Utilities
 * Issues and verifies HMAC-signed session tokens (see lib/crypto.ts).
 */

import type { User } from "@prisma/client"
import { prisma } from "./prisma"
import { signPayload, verifySignedPayload } from "./crypto"

interface TokenPayload {
  id: string
  email: string
  role: string
  exp: number
}

// In production, always set AUTH_SECRET via environment variable.
// Falling back to a fixed value keeps local/demo usage working, but this
// path should never be relied on in a real deployment.
const TOKEN_SECRET = process.env.AUTH_SECRET || "blood-bank-secret-key-2024"

if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") {
  console.warn(
    "[auth] AUTH_SECRET is not set. Using an insecure default secret is unsafe in production."
  )
}

/**
 * Creates a signed token encoding user info. The signature (HMAC-SHA256)
 * is verified on every request, so payloads cannot be tampered with
 * (e.g. a client cannot forge `role: "admin"`).
 */
export function createToken(user: User): string {
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  }
  return signPayload(payload, TOKEN_SECRET)
}

/**
 * Verifies and decodes a token. Returns the payload only if the signature
 * is valid and the token has not expired.
 */
export function verifyToken(token: string): TokenPayload | null {
  const payload = verifySignedPayload<TokenPayload>(token, TOKEN_SECRET)
  if (!payload) return null

  if (typeof payload.exp !== "number" || payload.exp < Date.now()) {
    return null
  }
  return payload
}

function extractToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization")
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7)
  }

  const cookieHeader = request.headers.get("cookie")
  if (cookieHeader) {
    const cookies = Object.fromEntries(cookieHeader.split("; ").map((c) => c.split("=")))
    if (cookies["auth-token"]) return cookies["auth-token"]
  }

  return null
}

/**
 * Gets the current user from a request's Authorization header or cookie.
 * Always re-reads the user from the database rather than trusting the
 * token payload for anything beyond identifying who to look up, so that
 * role/verification changes take effect immediately (e.g. an admin
 * un-verifying a donor mid-session).
 */
export async function getUserFromRequest(request: Request): Promise<User | null> {
  const token = extractToken(request)
  if (!token) return null

  const payload = verifyToken(token)
  if (!payload) return null

  const user = await prisma.user.findUnique({ where: { id: payload.id } })
  // Defense in depth: if the user's role changed since the token was
  // issued, don't trust the stale token role for authorization decisions.
  if (user && user.role !== payload.role) return null

  return user
}

/**
 * Calculate distance between two lat/lng points using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// ---- DB-persisted login rate limiter ----
// Persisted (rather than in-memory) so it works correctly across multiple
// serverless instances, which is required for a real multi-instance
// deployment (in-memory state doesn't survive cold starts and isn't
// shared across instances).
const LOGIN_ATTEMPT_LIMIT = 5
const LOGIN_WINDOW_MS = 15 * 60 * 1000 // 15 minutes

export async function isLoginRateLimited(email: string): Promise<boolean> {
  const key = email.trim().toLowerCase()
  const entry = await prisma.loginAttempt.findUnique({ where: { email: key } })
  if (!entry) return false

  if (Date.now() - entry.windowStart.getTime() > LOGIN_WINDOW_MS) {
    return false
  }
  return entry.count >= LOGIN_ATTEMPT_LIMIT
}

export async function recordFailedLogin(email: string): Promise<void> {
  const key = email.trim().toLowerCase()
  const entry = await prisma.loginAttempt.findUnique({ where: { email: key } })

  if (!entry || Date.now() - entry.windowStart.getTime() > LOGIN_WINDOW_MS) {
    await prisma.loginAttempt.upsert({
      where: { email: key },
      create: { email: key, count: 1, windowStart: new Date() },
      update: { count: 1, windowStart: new Date() },
    })
  } else {
    await prisma.loginAttempt.update({
      where: { email: key },
      data: { count: { increment: 1 } },
    })
  }
}

export async function clearLoginAttempts(email: string): Promise<void> {
  const key = email.trim().toLowerCase()
  await prisma.loginAttempt.deleteMany({ where: { email: key } })
}
