"use client"

import React from "react"

/**
 * Hospital Dashboard
 * Shows hospital approval status, blood stock overview, and registration form.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { toast } from "sonner"
import { Building2, Loader2, CheckCircle, Clock, Droplets } from "lucide-react"

interface Hospital {
  id: string
  name: string
  address: string
  phone: string
  approved: boolean
  bloodStock: Record<string, number>
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

export default function HospitalDashboard() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [hospital, setHospital] = useState<Hospital | null>(null)
  const [loading, setLoading] = useState(true)
  const [registering, setRegistering] = useState(false)
  const [regForm, setRegForm] = useState({
    name: "",
    address: "",
    phone: "",
    latitude: "28.6328",
    longitude: "77.2197",
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "hospital") {
      router.push("/login")
      return
    }
    fetchHospital()
  }, [user, authLoading, router])

  const fetchHospital = async () => {
    const res = await fetch("/api/hospitals", {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    // Find hospital belonging to current user
    const myHospital = data.hospitals?.find(
      (h: { userId?: string; email?: string }) => h.userId === user?.id || h.email === user?.email
    )
    setHospital(myHospital || null)
    setLoading(false)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setRegistering(true)
    try {
      const res = await fetch("/api/hospitals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...regForm,
          latitude: parseFloat(regForm.latitude),
          longitude: parseFloat(regForm.longitude),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || "Hospital registered!")
        await fetchHospital()
      } else {
        toast.error(data.error || "Registration failed")
      }
    } catch {
      toast.error("Network error")
    }
    setRegistering(false)
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // If no hospital registered yet, show registration form
  if (!hospital) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8">
        <Card className="border-border">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-foreground">Register Your Hospital</CardTitle>
            <CardDescription>
              Complete hospital registration to start managing blood inventory
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Hospital Name</Label>
                <Input
                  id="name"
                  placeholder="City General Hospital"
                  value={regForm.name}
                  onChange={(e) => setRegForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="123 Health St, City"
                  value={regForm.address}
                  onChange={(e) => setRegForm((p) => ({ ...p, address: e.target.value }))}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="+91 11 2345 6789"
                  value={regForm.phone}
                  onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="lat">Latitude</Label>
                  <Input
                    id="lat"
                    type="number"
                    step="any"
                    value={regForm.latitude}
                    onChange={(e) => setRegForm((p) => ({ ...p, latitude: e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="lng">Longitude</Label>
                  <Input
                    id="lng"
                    type="number"
                    step="any"
                    value={regForm.longitude}
                    onChange={(e) => setRegForm((p) => ({ ...p, longitude: e.target.value }))}
                  />
                </div>
              </div>
              <Button type="submit" disabled={registering}>
                {registering && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Register Hospital
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  const totalStock = Object.values(hospital.bloodStock).reduce((a, b) => a + b, 0)
  const maxStock = Math.max(...Object.values(hospital.bloodStock), 1)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{hospital.name}</h1>
          <p className="mt-1 text-muted-foreground">{hospital.address}</p>
        </div>
        <Badge
          variant={hospital.approved ? "default" : "secondary"}
          className="gap-1 self-start px-3 py-1 text-sm"
        >
          {hospital.approved ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
          {hospital.approved ? "Approved" : "Pending Approval"}
        </Badge>
      </div>

      {!hospital.approved && (
        <Card className="mb-6 border-border bg-secondary/50">
          <CardContent className="flex items-center gap-3 p-4">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Your hospital registration is pending admin approval. You can manage your blood stock once approved.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Blood Stock Overview */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Droplets className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{totalStock}</p>
              <p className="text-sm text-muted-foreground">Total Units in Stock</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {Object.values(hospital.bloodStock).filter((v) => v > 0).length}
              </p>
              <p className="text-sm text-muted-foreground">Blood Types Available</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Blood Stock Chart */}
      <Card className="mb-8 border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground">Blood Stock Levels</CardTitle>
          <Link href="/dashboard/hospital/stock">
            <Button variant="ghost" size="sm">Manage Stock</Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {BLOOD_GROUPS.map((bg) => {
              const count = hospital.bloodStock[bg] || 0
              const percentage = (count / maxStock) * 100
              return (
                <div key={bg} className="flex items-center gap-4">
                  <div className="w-12 text-right">
                    <Badge variant="outline" className="font-mono">
                      {bg}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <Progress value={percentage} className="h-3" />
                  </div>
                  <span className="w-16 text-right text-sm font-medium text-foreground">
                    {count} units
                  </span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
