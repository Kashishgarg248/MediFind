"use client"

import React from "react"

/**
 * Blood Search Page
 * Allows patients to search for blood by type and location.
 * Displays matching donors and hospitals with distance information.
 */

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Loader2,
  Search,
  MapPin,
  User,
  Building2,
  Droplets,
  Phone,
} from "lucide-react"

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

interface DonorResult {
  id: string
  name: string
  bloodGroup: string
  distance: number
  available: boolean
  verified: boolean
}

interface HospitalResult {
  id: string
  name: string
  address: string
  phone: string
  bloodStock: Record<string, number>
  distance: number
}

export default function PatientSearchPage() {
  const [bloodGroup, setBloodGroup] = useState("")
  const [latitude, setLatitude] = useState("28.6139")
  const [longitude, setLongitude] = useState("77.2090")
  const [radius, setRadius] = useState("50")
  const [donors, setDonors] = useState<DonorResult[]>([])
  const [hospitals, setHospitals] = useState<HospitalResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setSearching(true)
    setSearched(false)
    try {
      const params = new URLSearchParams()
      if (bloodGroup) params.set("bloodGroup", bloodGroup)
      if (latitude) params.set("latitude", latitude)
      if (longitude) params.set("longitude", longitude)
      if (radius) params.set("radius", radius)

      const res = await fetch(`/api/search?${params.toString()}`)
      const data = await res.json()
      setDonors(data.donors || [])
      setHospitals(data.hospitals || [])
    } catch {
      // silently fail
    }
    setSearching(false)
    setSearched(true)
  }

  const handleGetLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude.toString())
          setLongitude(position.coords.longitude.toString())
        },
        () => {
          // Use defaults if denied
        }
      )
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Search for Blood</h1>
        <p className="mt-1 text-muted-foreground">
          Find donors and hospitals with available blood near you
        </p>
      </div>

      {/* Search Form */}
      <Card className="mb-8 border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Search className="h-5 w-5 text-primary" />
            Search Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="bloodGroup">Blood Group</Label>
                <Select value={bloodGroup} onValueChange={setBloodGroup}>
                  <SelectTrigger id="bloodGroup">
                    <SelectValue placeholder="All groups" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Groups</SelectItem>
                    {BLOOD_GROUPS.map((bg) => (
                      <SelectItem key={bg} value={bg}>
                        {bg}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="lat">Latitude</Label>
                <Input
                  id="lat"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="28.6139"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="lng">Longitude</Label>
                <Input
                  id="lng"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="77.2090"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="radius">Radius (km)</Label>
                <Input
                  id="radius"
                  type="number"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  placeholder="50"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={searching} className="gap-2">
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2 bg-transparent"
                onClick={handleGetLocation}
              >
                <MapPin className="h-4 w-4" />
                Use My Location
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Results */}
      {searched && (
        <div className="flex flex-col gap-8">
          {/* Donors */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-foreground">
              <User className="h-5 w-5 text-primary" />
              Matching Donors ({donors.length})
            </h2>
            {donors.length === 0 ? (
              <Card className="border-border">
                <CardContent className="flex flex-col items-center py-10 text-center">
                  <Droplets className="mb-3 h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">
                    No matching donors found. Try adjusting your search criteria.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {donors.map((donor) => (
                  <Card key={donor.id} className="border-border">
                    <CardContent className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{donor.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {donor.distance} km away
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-sm">
                          {donor.bloodGroup}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        {donor.verified && (
                          <Badge variant="default" className="text-xs">
                            Verified
                          </Badge>
                        )}
                        <Badge
                          variant={donor.available ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {donor.available ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Hospitals */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-foreground">
              <Building2 className="h-5 w-5 text-primary" />
              Hospitals with Stock ({hospitals.length})
            </h2>
            {hospitals.length === 0 ? (
              <Card className="border-border">
                <CardContent className="flex flex-col items-center py-10 text-center">
                  <Building2 className="mb-3 h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">
                    No hospitals with matching blood stock found nearby.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {hospitals.map((hospital) => (
                  <Card key={hospital.id} className="border-border">
                    <CardContent className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <Building2 className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{hospital.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {hospital.distance} km away
                            </p>
                          </div>
                        </div>
                      </div>
                      <p className="mb-2 flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        {hospital.address}
                      </p>
                      {hospital.phone && (
                        <p className="mb-3 flex items-center gap-1 text-sm text-muted-foreground">
                          <Phone className="h-3.5 w-3.5" />
                          {hospital.phone}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(hospital.bloodStock)
                          .filter(([, count]) => count > 0)
                          .map(([bg, count]) => (
                            <Badge key={bg} variant="secondary" className="font-mono text-xs">
                              {bg}: {count}
                            </Badge>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
