"use client"

/**
 * Donor Dashboard
 * Shows donor-specific stats, verification status, and recent blood requests.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import {
  Heart,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Droplets,
} from "lucide-react"

interface BloodRequest {
  id: string
  patientName: string
  bloodGroup: string
  urgency: string
  status: string
  contactPhone: string
  message: string
  createdAt: string
}

export default function DonorDashboard() {
  const { user, token, loading: authLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "donor") {
      router.push("/login")
      return
    }
    fetchRequests()
  }, [user, authLoading, router])

  const fetchRequests = async () => {
    const res = await fetch(`/api/requests?bloodGroup=${user?.bloodGroup}&status=open`)
    const data = await res.json()
    setRequests(data.requests || [])
    setLoading(false)
  }

  const toggleAvailability = async () => {
    setToggling(true)
    await fetch("/api/donors", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ available: !user?.available }),
    })
    await refreshUser()
    setToggling(false)
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome, {user.name}</h1>
          <p className="mt-1 text-muted-foreground">Donor Dashboard</p>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="availability" className="text-sm text-muted-foreground">
            Available for donation
          </Label>
          <Switch
            id="availability"
            checked={user.available || false}
            onCheckedChange={toggleAvailability}
            disabled={toggling}
          />
        </div>
      </div>

      {/* Status Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Droplets className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{user.bloodGroup}</p>
              <p className="text-sm text-muted-foreground">Blood Group</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <Badge variant={user.verified ? "default" : "secondary"} className="text-sm">
                {user.verified ? "Verified" : "Unverified"}
              </Badge>
              <p className="mt-1 text-sm text-muted-foreground">Verification Status</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Heart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <Badge variant={user.available ? "default" : "secondary"} className="text-sm">
                {user.available ? "Available" : "Unavailable"}
              </Badge>
              <p className="mt-1 text-sm text-muted-foreground">Donation Status</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <MapPin className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {user.latitude?.toFixed(2)}, {user.longitude?.toFixed(2)}
              </p>
              <p className="text-sm text-muted-foreground">Location</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Matching Requests */}
      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg text-foreground">
            <AlertCircle className="mr-2 inline h-5 w-5 text-primary" />
            Open Requests Matching Your Blood ({user.bloodGroup})
          </CardTitle>
          <Link href="/dashboard/donor/requests">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No open requests matching your blood group at the moment.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {requests.slice(0, 5).map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col gap-2 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{req.patientName}</p>
                      <Badge
                        variant={req.urgency === "emergency" ? "destructive" : "secondary"}
                        className="capitalize"
                      >
                        {req.urgency}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {req.message || "No additional details"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Contact: {req.contactPhone}
                    </p>
                  </div>
                  <Badge variant="outline">{req.bloodGroup}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
