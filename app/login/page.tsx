"use client"

import React from "react"

/**
 * Login Page
 * Allows users to authenticate with email and password.
 * Redirects to role-appropriate dashboard on success.
 */

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, Loader2 } from "lucide-react"

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    const result = await login(email, password)
    if (result.success) {
      // Fetch user to get role for redirect
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${window.localStorage.getItem("auth-token")}` },
      })
      const data = await res.json()
      router.push(`/dashboard/${data.user.role}`)
    } else {
      setError(result.error || "Login failed")
    }
    setLoading(false)
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md border-border">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Heart className="h-6 w-6 text-primary" fill="currentColor" />
          </div>
          <CardTitle className="text-2xl text-foreground">Welcome Back</CardTitle>
          <CardDescription>Sign in to your BloodBank account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {"Don't have an account? "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Register
            </Link>
          </p>

          {/* Quick login helpers */}
          <div className="mt-6 border-t border-border pt-4">
            <p className="mb-3 text-center text-xs text-muted-foreground">Quick demo login</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Admin", email: "admin@bloodbank.com", pass: "admin123" },
                { label: "Donor", email: "alice@example.com", pass: "password" },
                { label: "Hospital", email: "hospital@example.com", pass: "password" },
                { label: "Patient", email: "diana@example.com", pass: "password" },
              ].map((cred) => (
                <Button
                  key={cred.label}
                  variant="outline"
                  size="sm"
                  type="button"
                  className="text-xs bg-transparent"
                  onClick={() => {
                    setEmail(cred.email)
                    setPassword(cred.pass)
                  }}
                >
                  {cred.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
