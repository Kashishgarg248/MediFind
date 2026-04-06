"use client"

/**
 * Donor - Blood Requests Page
 * Shows all open blood requests, filterable by blood group.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Phone, Mail, Clock } from "lucide-react"

const BLOOD_GROUPS = ["All", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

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

export default function DonorRequestsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("All")

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "donor") {
      router.push("/login")
      return
    }
    fetchRequests()
  }, [user, authLoading, router])

  const fetchRequests = async () => {
    const res = await fetch("/api/requests?status=open")
    const data = await res.json()
    setRequests(data.requests || [])
    setLoading(false)
  }

  const filteredRequests =
    filter === "All" ? requests : requests.filter((r) => r.bloodGroup === filter)

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Blood Requests</h1>
          <p className="mt-1 text-muted-foreground">Open blood requests you can help with</p>
        </div>
        <div className="w-40">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <Card className="border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            No open blood requests matching your filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRequests.map((req) => (
            <Card key={req.id} className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base text-foreground">{req.patientName}</CardTitle>
                  <Badge
                    variant={req.urgency === "emergency" ? "destructive" : "secondary"}
                    className="capitalize"
                  >
                    {req.urgency}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Blood Group</span>
                  <Badge variant="outline" className="text-base font-bold">
                    {req.bloodGroup}
                  </Badge>
                </div>

                {req.message && (
                  <p className="text-sm text-muted-foreground">{req.message}</p>
                )}

                <div className="flex flex-col gap-1 border-t border-border pt-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {req.contactPhone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" />
                    {req.contactEmail}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {new Date(req.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
