"use client"

/**
 * Hospital - Blood Stock Management Page
 * Allows hospitals to update their blood stock quantities for each blood group.
 */

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Loader2, Save, Minus, Plus } from "lucide-react"

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

interface Hospital {
  id: string
  name: string
  bloodStock: Record<string, number>
}

export default function HospitalStockPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [hospital, setHospital] = useState<Hospital | null>(null)
  const [stock, setStock] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== "hospital") {
      router.push("/login")
      return
    }
    fetchHospital()
  }, [user, authLoading, router])

  const fetchHospital = async () => {
    const res = await fetch("/api/hospitals", {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    const myHospital = data.hospitals?.find(
      (h: { userId?: string; email?: string }) => h.userId === user?.id || h.email === user?.email
    )
    if (myHospital) {
      setHospital(myHospital)
      setStock({ ...myHospital.bloodStock })
    }
    setLoading(false)
  }

  const updateStock = (bg: string, delta: number) => {
    setStock((prev) => ({
      ...prev,
      [bg]: Math.max(0, (prev[bg] || 0) + delta),
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/hospitals", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bloodStock: stock }),
      })
      if (res.ok) {
        toast.success("Blood stock updated successfully")
        await fetchHospital()
      } else {
        toast.error("Failed to update blood stock")
      }
    } catch {
      toast.error("Network error")
    }
    setSaving(false)
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!hospital) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 text-center">
        <p className="text-muted-foreground">
          Please register your hospital first from the dashboard.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Blood Stock Management</h1>
        <p className="mt-1 text-muted-foreground">
          Update blood inventory for {hospital.name}
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Inventory</CardTitle>
          <CardDescription>
            Adjust the quantity for each blood group using the controls below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {BLOOD_GROUPS.map((bg) => (
              <div
                key={bg}
                className="flex items-center justify-between rounded-lg border border-border p-4"
              >
                <Badge variant="outline" className="text-base font-bold">
                  {bg}
                </Badge>

                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => updateStock(bg, -1)}
                    disabled={!stock[bg]}
                  >
                    <Minus className="h-4 w-4" />
                    <span className="sr-only">Decrease {bg}</span>
                  </Button>

                  <Input
                    type="number"
                    min={0}
                    value={stock[bg] || 0}
                    onChange={(e) =>
                      setStock((prev) => ({ ...prev, [bg]: Math.max(0, parseInt(e.target.value) || 0) }))
                    }
                    className="w-20 text-center"
                  />

                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => updateStock(bg, 1)}
                  >
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">Increase {bg}</span>
                  </Button>

                  <span className="w-16 text-right text-sm text-muted-foreground">units</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Stock
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
