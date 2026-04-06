"use client"

import React from "react"

/**
 * Donor Profile Page
 * Allows donors to view and update their profile, blood group, location, and allergies.
 */

import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Loader2, Save, ShieldCheck } from "lucide-react"
import { useEffect } from "react"

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

export default function DonorProfilePage() {
  const { user, token, loading: authLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    bloodGroup: "",
    latitude: "",
    longitude: "",
    allergies: "",
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "donor") {
      router.push("/login")
      return
    }
    setForm({
      bloodGroup: user.bloodGroup || "O+",
      latitude: String(user.latitude || ""),
      longitude: String(user.longitude || ""),
      allergies: user.allergies || "",
    })
  }, [user, authLoading, router])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/donors", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bloodGroup: form.bloodGroup,
          latitude: parseFloat(form.latitude),
          longitude: parseFloat(form.longitude),
          allergies: form.allergies,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Profile updated successfully")
        await refreshUser()
      } else {
        toast.error(data.error || "Failed to update profile")
      }
    } catch {
      toast.error("Network error")
    }
    setSaving(false)
  }

  if (authLoading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
        <p className="mt-1 text-muted-foreground">Manage your donor information</p>
      </div>

      {/* Verification Status */}
      <Card className="mb-6 border-border">
        <CardContent className="flex items-center gap-4 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground">Verification Status</p>
            <Badge variant={user.verified ? "default" : "secondary"} className="mt-1">
              {user.verified
                ? "Verified by Hospital"
                : "Pending Verification - A hospital or admin needs to verify your identity"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Profile Form */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Profile Information</CardTitle>
          <CardDescription>Update your blood group, location, and health details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Name</Label>
                <Input value={user.name} disabled className="bg-muted" />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Email</Label>
                <Input value={user.email} disabled className="bg-muted" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="bloodGroup">Blood Group</Label>
                <Select
                  value={form.bloodGroup}
                  onValueChange={(v) => setForm((p) => ({ ...p, bloodGroup: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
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
              <div className="flex flex-col gap-2">
                <Label htmlFor="allergies">Allergies</Label>
                <Input
                  id="allergies"
                  placeholder="e.g., Penicillin"
                  value={form.allergies}
                  onChange={(e) => setForm((p) => ({ ...p, allergies: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                />
              </div>
            </div>

            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
