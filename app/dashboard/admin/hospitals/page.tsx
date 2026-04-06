"use client"

/**
 * Admin - Hospital Management Page
 * Lists all hospitals with approval/rejection controls.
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
import { CheckCircle, XCircle, Loader2 } from "lucide-react"

interface Hospital {
  id: string
  name: string
  email: string
  address: string
  phone: string
  approved: boolean
  bloodStock: Record<string, number>
  createdAt: string
}

export default function AdminHospitalsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "admin") {
      router.push("/login")
      return
    }
    fetchHospitals()
  }, [user, authLoading, router])

  const fetchHospitals = async () => {
    const res = await fetch("/api/hospitals", {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    setHospitals(data.hospitals || [])
    setLoading(false)
  }

  const handleAction = async (action: string, targetId: string) => {
    setActionLoading(targetId)
    await fetch("/api/admin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, targetId }),
    })
    await fetchHospitals()
    setActionLoading(null)
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Hospital Management</h1>
        <p className="mt-1 text-muted-foreground">
          Approve or reject hospital registrations
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">All Hospitals ({hospitals.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {hospitals.length === 0 ? (
            <p className="text-muted-foreground">No hospitals registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total Stock</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hospitals.map((h) => {
                    const totalStock = Object.values(h.bloodStock).reduce((a, b) => a + b, 0)
                    return (
                      <TableRow key={h.id}>
                        <TableCell className="font-medium text-foreground">{h.name}</TableCell>
                        <TableCell className="text-muted-foreground">{h.email}</TableCell>
                        <TableCell className="text-muted-foreground">{h.address}</TableCell>
                        <TableCell className="text-muted-foreground">{h.phone}</TableCell>
                        <TableCell>
                          <Badge variant={h.approved ? "default" : "secondary"}>
                            {h.approved ? "Approved" : "Pending"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground">{totalStock} units</TableCell>
                        <TableCell className="text-right">
                          {!h.approved ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleAction("approveHospital", h.id)}
                                disabled={actionLoading === h.id}
                              >
                                {actionLoading === h.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle className="mr-1 h-4 w-4" />
                                )}
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAction("rejectHospital", h.id)}
                                disabled={actionLoading === h.id}
                              >
                                <XCircle className="mr-1 h-4 w-4" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Active
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
