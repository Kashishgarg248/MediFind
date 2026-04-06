"use client"

/**
 * Admin - Blood Requests Page
 * View and manage all blood requests system-wide.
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
import { Loader2 } from "lucide-react"

interface BloodRequest {
  id: string
  patientName: string
  bloodGroup: string
  urgency: string
  status: string
  contactPhone: string
  contactEmail: string
  message: string
  createdAt: string
}

export default function AdminRequestsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "admin") {
      router.push("/login")
      return
    }
    fetchRequests()
  }, [user, authLoading, router])

  const fetchRequests = async () => {
    const res = await fetch("/api/requests", {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    setRequests(data.requests || [])
    setLoading(false)
  }

  const updateStatus = async (requestId: string, status: string) => {
    await fetch("/api/requests", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ requestId, status }),
    })
    await fetchRequests()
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
        <h1 className="text-3xl font-bold text-foreground">Blood Requests</h1>
        <p className="mt-1 text-muted-foreground">
          View and manage all blood requests in the system
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">All Requests ({requests.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-muted-foreground">No blood requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Blood Group</TableHead>
                    <TableHead>Urgency</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => (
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
                        <Badge
                          variant={
                            req.status === "open"
                              ? "default"
                              : req.status === "fulfilled"
                                ? "secondary"
                                : "outline"
                          }
                          className="capitalize"
                        >
                          {req.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {req.contactPhone}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                        {req.message}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {req.status === "open" && (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              onClick={() => updateStatus(req.id, "fulfilled")}
                            >
                              Fulfill
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(req.id, "cancelled")}
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
