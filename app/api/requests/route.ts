/**
 * GET /api/requests - List blood requests (filter by status, bloodGroup)
 * POST /api/requests - Create a new blood request (auth required)
 * PATCH /api/requests - Update request status (auth required)
 */

import { NextResponse } from "next/server"
import { db, type BloodRequest, type Notification } from "@/lib/db"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status")
  const bloodGroup = searchParams.get("bloodGroup")

  let requests = [...db.bloodRequests]

  if (status) {
    requests = requests.filter((r) => r.status === status)
  }
  if (bloodGroup) {
    requests = requests.filter((r) => r.bloodGroup === bloodGroup)
  }

  // Sort by most recent first
  requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return NextResponse.json({ requests })
}

export async function POST(request: Request) {
  const user = getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { patientName, bloodGroup, urgency, latitude, longitude, contactPhone, contactEmail, message } = body

  if (!patientName || !bloodGroup || !contactPhone) {
    return NextResponse.json(
      { error: "Patient name, blood group, and contact phone are required" },
      { status: 400 }
    )
  }

  const newRequest: BloodRequest = {
    id: `req-${Date.now()}`,
    patientName,
    bloodGroup,
    urgency: urgency || "normal",
    latitude: latitude || 0,
    longitude: longitude || 0,
    contactPhone,
    contactEmail: contactEmail || user.email,
    message: message || "",
    status: "open",
    requestedBy: user.id,
    createdAt: new Date().toISOString(),
  }

  db.bloodRequests.push(newRequest)

  // Create notifications for matching donors
  const matchingDonors = db.users.filter(
    (u) => u.role === "donor" && u.bloodGroup === bloodGroup && u.available
  )

  for (const donor of matchingDonors) {
    const notification: Notification = {
      id: `notif-${Date.now()}-${donor.id}`,
      userId: donor.id,
      title: `${urgency === "emergency" ? "EMERGENCY: " : ""}Blood Request - ${bloodGroup}`,
      message: `${patientName} needs ${bloodGroup} blood. Contact: ${contactPhone}`,
      read: false,
      createdAt: new Date().toISOString(),
    }
    db.notifications.push(notification)
  }

  return NextResponse.json({
    request: newRequest,
    message: `Request created. ${matchingDonors.length} matching donors notified.`,
  })
}

export async function PATCH(request: Request) {
  const user = getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { requestId, status } = body

  const req = db.bloodRequests.find((r) => r.id === requestId)
  if (!req) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 })
  }

  if (status) {
    req.status = status
  }

  return NextResponse.json({ request: req, message: "Request updated" })
}
