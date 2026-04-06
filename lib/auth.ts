/**
 * Authentication Utilities
 * Uses simple base64 JWT-like tokens for the academic project.
 * In production, use a proper JWT library (jsonwebtoken) with secret keys.
 */

import { db, type User } from "./db"

interface TokenPayload {
  id: string
  email: string
  role: string
  exp: number
}

const TOKEN_SECRET = "blood-bank-secret-key-2024" // In production, use env variable

/**
 * Creates a simple token encoding user info
 * Simulates JWT without external dependencies
 */
export function createToken(user: User): string {
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  }
  // Simple base64 encoding (not secure - for academic use only)
  const encoded = btoa(JSON.stringify(payload) + "|" + TOKEN_SECRET)
  return encoded
}

/**
 * Verifies and decodes a token
 * Returns the payload if valid, null otherwise
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = atob(token)
    const [payloadStr] = decoded.split("|")
    const payload: TokenPayload = JSON.parse(payloadStr)

    // Check expiration
    if (payload.exp < Date.now()) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

/**
 * Gets the current user from a request's Authorization header or cookie
 */
export function getUserFromRequest(request: Request): User | null {
  // Check Authorization header
  const authHeader = request.headers.get("authorization")
  let token: string | null = null

  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice(7)
  }

  // Check cookie as fallback
  if (!token) {
    const cookieHeader = request.headers.get("cookie")
    if (cookieHeader) {
      const cookies = Object.fromEntries(
        cookieHeader.split("; ").map((c) => c.split("="))
      )
      token = cookies["auth-token"] || null
    }
  }

  if (!token) return null

  const payload = verifyToken(token)
  if (!payload) return null

  return db.users.find((u) => u.id === payload.id) || null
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
