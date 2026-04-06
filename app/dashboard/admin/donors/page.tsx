"use client"

/**
 * Admin - Donor Management Page
 * Lists all donors with verification controls.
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
import { CheckCircle, XCircle, Loader2, Trash2 } from "lucide-react"

interface Donor {
  id: string
  name: string
  email: string
  bloodGroup?: string
  available?: boolean
  verified?: boolean
  allergies?: string
  latitude?: number
  longitude?: number
}

export default function AdminDonorsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [donors, setDonors] = useState<Donor[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "admin") {
      router.push("/login")
      return
    }
    fetchDonors()
  }, [user, authLoading, router])

  const fetchDonors = async () => {
    const res = await fetch("/api/donors", {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    setDonors(data.donors || [])
    setLoading(false)
  }

  const handleVerify = async (donorId: string, verify: boolean) => {
    setActionLoading(donorId)
    await fetch("/api/admin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: verify ? "verifyDonor" : "unverifyDonor",
        targetId: donorId,
      }),
    })
    await fetchDonors()
    setActionLoading(null)
  }

  const handleDelete = async (donorId: string) => {
    setActionLoading(donorId)
    await fetch("/api/admin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "deleteUser", targetId: donorId }),
    })
    await fetchDonors()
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
        <h1 className="text-3xl font-bold text-foreground">Donor Management</h1>
        <p className="mt-1 text-muted-foreground">
          Verify donors and manage the donor registry
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">All Donors ({donors.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {donors.length === 0 ? (
            <p className="text-muted-foreground">No donors registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Blood Group</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead>Allergies</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {donors.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium text-foreground">{d.name}</TableCell>
                      <TableCell className="text-muted-foreground">{d.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{d.bloodGroup}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={d.available ? "default" : "secondary"}>
                          {d.available ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={d.verified ? "default" : "secondary"}>
                          {d.verified ? "Verified" : "Unverified"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{d.allergies || "None"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {d.verified ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleVerify(d.id, false)}
                              disabled={actionLoading === d.id}
                            >
                              <XCircle className="mr-1 h-4 w-4" />
                              Unverify
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleVerify(d.id, true)}
                              disabled={actionLoading === d.id}
                            >
                              {actionLoading === d.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle className="mr-1 h-4 w-4" />
                              )}
                              Verify
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(d.id)}
                            disabled={actionLoading === d.id}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Delete donor</span>
                          </Button>
                        </div>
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
