/**
 * Crypto Utilities
 * Password hashing (scrypt) and HMAC token signing using Node's built-in
 * `crypto` module. No external dependencies required.
 */

import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "crypto"

const KEY_LENGTH = 64

/**
 * Hashes a plaintext password with a random salt.
 * Stored format: "<saltHex>:<hashHex>"
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex")
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex")
  return `${salt}:${hash}`
}

/**
 * Verifies a plaintext password against a stored "<saltHex>:<hashHex>" value.
 * Uses a timing-safe comparison to avoid leaking hash info via timing attacks.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":")
  if (!salt || !hashHex) return false

  const hash = scryptSync(password, salt, KEY_LENGTH)
  const storedHash = Buffer.from(hashHex, "hex")

  if (hash.length !== storedHash.length) return false
  return timingSafeEqual(hash, storedHash)
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function base64urlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/").padEnd(input.length + ((4 - (input.length % 4)) % 4), "=")
  return Buffer.from(padded, "base64")
}

/**
 * Signs a JSON-serializable payload, producing a "<payload>.<signature>" token.
 * The signature is an HMAC-SHA256 over the encoded payload, so tampering with
 * the payload (e.g. changing `role` to "admin") invalidates the token.
 */
export function signPayload(payload: unknown, secret: string): string {
  const payloadB64 = base64url(JSON.stringify(payload))
  const signature = createHmac("sha256", secret).update(payloadB64).digest()
  return `${payloadB64}.${base64url(signature)}`
}

/**
 * Verifies a token produced by `signPayload`. Returns the decoded payload if
 * the signature is valid, otherwise null.
 */
export function verifySignedPayload<T>(token: string, secret: string): T | null {
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const [payloadB64, signatureB64] = parts

  const expectedSignature = createHmac("sha256", secret).update(payloadB64).digest()
  const providedSignature = base64urlDecode(signatureB64)

  if (expectedSignature.length !== providedSignature.length) return null
  if (!timingSafeEqual(expectedSignature, providedSignature)) return null

  try {
    return JSON.parse(base64urlDecode(payloadB64).toString("utf-8")) as T
  } catch {
    return null
  }
}
