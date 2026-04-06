"use client"

/**
 * Patient Dashboard
 * Shows overview of blood requests made by the patient, with quick access to search and create requests.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  Loader2,
  Search,
  PlusCircle,
  ClipboardList,
  Droplets,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react"

interface BloodRequest {
  id: string
  patientName: string
  bloodGroup: string
  urgency: "normal" | "urgent" | "emergency"
  status: "open" | "fulfilled" | "cancelled"
  contactPhone: string
  message: string
  createdAt: string
}

export default function PatientDashboard() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "patient") {
      router.push("/login")
      return
    }
    fetchRequests()
  }, [user, authLoading, router])

  const fetchRequests = async () => {
    try {
      const res = await fetch("/api/requests", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      const myRequests = data.requests?.filter(
        (r: { requestedBy: string }) => r.requestedBy === user?.id
      ) || []
      setRequests(myRequests)
    } catch {
      // silently fail
    }
    setLoading(false)
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const openCount = requests.filter((r) => r.status === "open").length
  const fulfilledCount = requests.filter((r) => r.status === "fulfilled").length

  const statusIcon = (status: string) => {
    switch (status) {
      case "open":
        return <Clock className="h-4 w-4 text-muted-foreground" />
      case "fulfilled":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case "cancelled":
        return <XCircle className="h-4 w-4 text-destructive" />
      default:
        return null
    }
  }

  const urgencyColor = (urgency: string) => {
    switch (urgency) {
      case "emergency":
        return "destructive" as const
      case "urgent":
        return "default" as const
      default:
        return "secondary" as const
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-muted-foreground">
            Search for blood availability and manage your requests
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/patient/search">
            <Button variant="outline" className="gap-2 bg-transparent">
              <Search className="h-4 w-4" />
              Search Blood
            </Button>
          </Link>
          <Link href="/dashboard/patient/requests">
            <Button className="gap-2">
              <PlusCircle className="h-4 w-4" />
              New Request
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{requests.length}</p>
              <p className="text-sm text-muted-foreground">Total Requests</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Clock className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{openCount}</p>
              <p className="text-sm text-muted-foreground">Open Requests</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-50">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{fulfilledCount}</p>
              <p className="text-sm text-muted-foreground">Fulfilled</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Requests */}
      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-foreground">Recent Requests</CardTitle>
            <CardDescription>Your latest blood requests</CardDescription>
          </div>
          <Link href="/dashboard/patient/requests">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Droplets className="mb-4 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No blood requests yet. Create your first request to get started.
              </p>
              <Link href="/dashboard/patient/requests" className="mt-4">
                <Button size="sm" className="gap-2">
                  <PlusCircle className="h-4 w-4" />
                  Create Request
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {requests.slice(0, 5).map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-lg border border-border p-4"
                >
                  <div className="flex items-center gap-3">
                    {statusIcon(req.status)}
                    <div>
                      <p className="font-medium text-foreground">{req.patientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono">
                      {req.bloodGroup}
                    </Badge>
                    <Badge variant={urgencyColor(req.urgency)} className="capitalize">
                      {req.urgency}
                    </Badge>
                    <Badge
                      variant={
                        req.status === "fulfilled"
                          ? "default"
                          : req.status === "cancelled"
                            ? "destructive"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {req.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
