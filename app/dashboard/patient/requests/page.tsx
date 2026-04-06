"use client"

import React from "react"

/**
 * Patient Requests Page
 * Allows patients to view all their blood requests and create new ones.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import {
  Loader2,
  PlusCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Droplets,
} from "lucide-react"

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

interface BloodRequest {
  id: string
  patientName: string
  bloodGroup: string
  urgency: "normal" | "urgent" | "emergency"
  status: "open" | "fulfilled" | "cancelled"
  contactPhone: string
  contactEmail: string
  message: string
  createdAt: string
  requestedBy: string
}

export default function PatientRequestsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    patientName: "",
    bloodGroup: "",
    urgency: "normal",
    contactPhone: "",
    contactEmail: "",
    message: "",
    latitude: "28.6139",
    longitude: "77.2090",
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "patient") {
      router.push("/login")
      return
    }
    setForm((f) => ({
      ...f,
      patientName: user.name,
      contactEmail: user.email,
    }))
    fetchRequests()
  }, [user, authLoading, router])

  const fetchRequests = async () => {
    try {
      const res = await fetch("/api/requests", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      const myRequests = data.requests?.filter(
        (r: BloodRequest) => r.requestedBy === user?.id
      ) || []
      setRequests(myRequests)
    } catch {
      // silently fail
    }
    setLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          latitude: parseFloat(form.latitude),
          longitude: parseFloat(form.longitude),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || "Request created!")
        setShowForm(false)
        setForm((f) => ({
          ...f,
          bloodGroup: "",
          urgency: "normal",
          contactPhone: "",
          message: "",
        }))
        await fetchRequests()
      } else {
        toast.error(data.error || "Failed to create request")
      }
    } catch {
      toast.error("Network error")
    }
    setSubmitting(false)
  }

  const handleCancel = async (requestId: string) => {
    try {
      const res = await fetch("/api/requests", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ requestId, status: "cancelled" }),
      })
      if (res.ok) {
        toast.success("Request cancelled")
        await fetchRequests()
      }
    } catch {
      toast.error("Failed to cancel")
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Blood Requests</h1>
          <p className="mt-1 text-muted-foreground">
            Create and track your blood requests
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2 self-start">
          <PlusCircle className="h-4 w-4" />
          {showForm ? "Cancel" : "New Request"}
        </Button>
      </div>

      {/* New Request Form */}
      {showForm && (
        <Card className="mb-8 border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Create Blood Request</CardTitle>
            <CardDescription>
              Submit a request and matching donors will be notified
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="patientName">Patient Name</Label>
                  <Input
                    id="patientName"
                    value={form.patientName}
                    onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bloodGroup">Blood Group Needed</Label>
                  <Select
                    value={form.bloodGroup}
                    onValueChange={(v) => setForm((f) => ({ ...f, bloodGroup: v }))}
                  >
                    <SelectTrigger id="bloodGroup">
                      <SelectValue placeholder="Select blood group" />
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="urgency">Urgency</Label>
                  <Select
                    value={form.urgency}
                    onValueChange={(v) => setForm((f) => ({ ...f, urgency: v }))}
                  >
                    <SelectTrigger id="urgency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contactPhone">Contact Phone</Label>
                  <Input
                    id="contactPhone"
                    placeholder="+91 98765 43210"
                    value={form.contactPhone}
                    onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="message">Additional Message</Label>
                <Textarea
                  id="message"
                  placeholder="Any additional details about the request..."
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  rows={3}
                />
              </div>
              <Button type="submit" disabled={submitting || !form.bloodGroup}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Request
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Requests List */}
      {requests.length === 0 ? (
        <Card className="border-border">
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Droplets className="mb-4 h-12 w-12 text-muted-foreground/30" />
            <p className="text-lg font-medium text-foreground">No requests yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first blood request to get started
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {requests.map((req) => (
            <Card key={req.id} className="border-border">
              <CardContent className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    {statusIcon(req.status)}
                    <div>
                      <p className="font-medium text-foreground">{req.patientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(req.createdAt).toLocaleDateString()} at{" "}
                        {new Date(req.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="font-mono">
                      {req.bloodGroup}
                    </Badge>
                    <Badge
                      variant={
                        req.urgency === "emergency"
                          ? "destructive"
                          : req.urgency === "urgent"
                            ? "default"
                            : "secondary"
                      }
                      className="capitalize"
                    >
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
                    {req.status === "open" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-destructive hover:text-destructive"
                        onClick={() => handleCancel(req.id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
                {req.message && (
                  <p className="mt-2 text-sm text-muted-foreground">{req.message}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
