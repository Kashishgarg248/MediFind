"use client"

/**
 * Admin Dashboard
 * Shows system-wide statistics, pending approvals, and quick actions.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Users,
  Building2,
  Heart,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react"
import Link from "next/link"

interface AdminData {
  stats: {
    totalDonors: number
    verifiedDonors: number
    totalHospitals: number
    approvedHospitals: number
    pendingHospitals: number
    totalRequests: number
    openRequests: number
    totalPatients: number
    totalUsers: number
  }
  users: Array<Record<string, unknown>>
  hospitals: Array<{
    id: string
    name: string
    address: string
    approved: boolean
    phone: string
    createdAt: string
  }>
  requests: Array<{
    id: string
    patientName: string
    bloodGroup: string
    urgency: string
    status: string
    createdAt: string
  }>
}

export default function AdminDashboard() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [data, setData] = useState<AdminData | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "admin") {
      router.push("/login")
      return
    }
    fetchData()
  }, [user, authLoading, router])

  const fetchData = async () => {
    try {
      const res = await fetch("/api/admin", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      setData(json)
    } catch {
      // Handle error silently
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (action: string, targetId: string) => {
    setActionLoading(targetId)
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, targetId }),
      })
      await fetchData()
    } catch {
      // Handle error
    } finally {
      setActionLoading(null)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!data) return null

  const { stats } = data
  const pendingHospitals = data.hospitals.filter((h) => !h.approved)
  const recentRequests = data.requests.slice(0, 5)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="mt-1 text-muted-foreground">System overview and management</p>
      </div>

      {/* Stat Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
              <p className="text-sm text-muted-foreground">Total Users</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Heart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {stats.verifiedDonors}/{stats.totalDonors}
              </p>
              <p className="text-sm text-muted-foreground">Verified Donors</p>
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
                {stats.approvedHospitals}/{stats.totalHospitals}
              </p>
              <p className="text-sm text-muted-foreground">Approved Hospitals</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <AlertCircle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.openRequests}</p>
              <p className="text-sm text-muted-foreground">Open Requests</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Pending Hospital Approvals */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg text-foreground">Pending Hospital Approvals</CardTitle>
            <Link href="/dashboard/admin/hospitals">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {pendingHospitals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending approvals</p>
            ) : (
              <div className="flex flex-col gap-3">
                {pendingHospitals.map((hospital) => (
                  <div
                    key={hospital.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3"
                  >
                    <div>
                      <p className="font-medium text-foreground">{hospital.name}</p>
                      <p className="text-sm text-muted-foreground">{hospital.address}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleAction("approveHospital", hospital.id)}
                        disabled={actionLoading === hospital.id}
                      >
                        {actionLoading === hospital.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle className="mr-1 h-4 w-4" />
                        )}
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction("rejectHospital", hospital.id)}
                        disabled={actionLoading === hospital.id}
                      >
                        <XCircle className="mr-1 h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Blood Requests */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg text-foreground">Recent Blood Requests</CardTitle>
            <Link href="/dashboard/admin/requests">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Blood</TableHead>
                    <TableHead>Urgency</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentRequests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium text-foreground">{req.patientName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{req.bloodGroup}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={req.urgency === "emergency" ? "destructive" : "secondary"}
                          className="capitalize"
                        >
                          {req.urgency}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {req.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
