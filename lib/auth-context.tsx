"use client"

/**
 * Auth Context Provider
 * Manages authentication state across the application.
 * Stores token in localStorage and provides login/register/logout functions.
 */

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"

interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  bloodGroup?: string
  latitude?: number
  longitude?: number
  available?: boolean
  allergies?: string
  verified?: boolean
}

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Check for existing session on mount
  useEffect(() => {
    const savedToken = window.localStorage.getItem("auth-token")
    if (savedToken) {
      setToken(savedToken)
      // Verify token with server
      fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.user) {
            setUser(data.user)
          } else {
            window.localStorage.removeItem("auth-token")
            setToken(null)
          }
        })
        .catch(() => {
          window.localStorage.removeItem("auth-token")
          setToken(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        return { success: false, error: data.error }
      }
      setUser(data.user)
      setToken(data.token)
      window.localStorage.setItem("auth-token", data.token)
      return { success: true }
    } catch {
      return { success: false, error: "Network error" }
    }
  }, [])

  const register = useCallback(async (formData: Record<string, unknown>) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (!res.ok) {
        return { success: false, error: data.error }
      }
      setUser(data.user)
      setToken(data.token)
      window.localStorage.setItem("auth-token", data.token)
      return { success: true }
    } catch {
      return { success: false, error: "Network error" }
    }
  }, [])

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    setUser(null)
    setToken(null)
    window.localStorage.removeItem("auth-token")
  }, [])

  const refreshUser = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.user) {
        setUser(data.user)
      }
    } catch {
      // Silently fail
    }
  }, [token])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
