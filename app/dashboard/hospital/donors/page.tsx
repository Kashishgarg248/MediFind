"use client"

/**
 * Hospital - Donor Verification Page
 * Lists donors and allows hospital staff to view their health details.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, MapPin, ShieldCheck } from "lucide-react"

const BLOOD_GROUPS = ["All", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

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

export default function HospitalDonorsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [donors, setDonors] = useState<Donor[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("All")

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "hospital") {
      router.push("/login")
      return
    }
    fetchDonors()
  }, [user, authLoading, router])

  const fetchDonors = async () => {
    const res = await fetch("/api/donors")
    const data = await res.json()
    setDonors(data.donors || [])
    setLoading(false)
  }

  const filteredDonors =
    filter === "All" ? donors : donors.filter((d) => d.bloodGroup === filter)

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
          <h1 className="text-3xl font-bold text-foreground">Registered Donors</h1>
          <p className="mt-1 text-muted-foreground">
            View and filter donors in the system
          </p>
        </div>
        <div className="w-40">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Blood Group" />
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

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">
            Donors ({filteredDonors.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredDonors.length === 0 ? (
            <p className="text-muted-foreground">No donors found.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Blood Group</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead>Allergies</TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDonors.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-foreground">{d.name}</p>
                          <p className="text-xs text-muted-foreground">{d.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-bold">
                          {d.bloodGroup}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={d.available ? "default" : "secondary"}>
                          {d.available ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {d.verified ? (
                          <Badge variant="default" className="gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            Verified
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Unverified</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {d.allergies || "None"}
                      </TableCell>
                      <TableCell>
                        {d.latitude && d.longitude ? (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {d.latitude.toFixed(2)}, {d.longitude.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">N/A</span>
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
