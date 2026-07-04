/**
 * GET /api/requests - List blood requests (filter by status, bloodGroup)
 * POST /api/requests - Create a new blood request (auth required)
 * PATCH /api/requests - Update request status, or fulfill from a hospital's
 *                        stock (auth required)
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"
import { BLOOD_GROUPS, URGENCY_LEVELS, REQUEST_STATUSES } from "@/lib/constants"
import { decrementStock } from "@/lib/inventory"
import { appendAuditLog } from "@/lib/audit"
import { sendMailBulk } from "@/lib/mail"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status")
  const bloodGroup = searchParams.get("bloodGroup")

  const requests = await prisma.bloodRequest.findMany({
    where: {
      ...(status && { status: status as (typeof REQUEST_STATUSES)[number] }),
      ...(bloodGroup && { bloodGroup }),
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ requests })
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { patientName, bloodGroup, urgency, latitude, longitude, contactPhone, contactEmail, message, unitsNeeded } =
    body

  if (!patientName || !bloodGroup || !contactPhone) {
    return NextResponse.json(
      { error: "Patient name, blood group, and contact phone are required" },
      { status: 400 }
    )
  }
  if (!BLOOD_GROUPS.includes(bloodGroup)) {
    return NextResponse.json(
      { error: `Blood group must be one of: ${BLOOD_GROUPS.join(", ")}` },
      { status: 400 }
    )
  }
  if (urgency !== undefined && !URGENCY_LEVELS.includes(urgency)) {
    return NextResponse.json(
      { error: `Urgency must be one of: ${URGENCY_LEVELS.join(", ")}` },
      { status: 400 }
    )
  }
  if (unitsNeeded !== undefined && (typeof unitsNeeded !== "number" || !Number.isInteger(unitsNeeded) || unitsNeeded < 1)) {
    return NextResponse.json({ error: "unitsNeeded must be a positive whole number" }, { status: 400 })
  }

  const newRequest = await prisma.bloodRequest.create({
    data: {
      patientName,
      bloodGroup,
      urgency: urgency || "normal",
      latitude: typeof latitude === "number" ? latitude : 0,
      longitude: typeof longitude === "number" ? longitude : 0,
      contactPhone,
      contactEmail: contactEmail || user.email,
      message: message || "",
      unitsNeeded: unitsNeeded || 1,
      status: "open",
      requestedBy: user.id,
    },
  })

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "request.created",
    targetType: "BloodRequest",
    targetId: newRequest.id,
    metadata: { bloodGroup, urgency: newRequest.urgency },
  })

  // Notify matching donors: in-app notification always; email as a
  // best-effort extra (never blocks the response, never throws).
  const matchingDonors = await prisma.user.findMany({
    where: { role: "donor", bloodGroup, available: true, verified: true },
  })

  if (matchingDonors.length > 0) {
    await prisma.notification.createMany({
      data: matchingDonors.map((donor) => ({
        userId: donor.id,
        title: `${urgency === "emergency" ? "EMERGENCY: " : ""}Blood Request - ${bloodGroup}`,
        message: `${patientName} needs ${bloodGroup} blood. Contact: ${contactPhone}`,
      })),
    })

    // Fire-and-forget: don't make the API response wait on SMTP round trips.
    sendMailBulk(
      matchingDonors.map((d) => d.email),
      `${urgency === "emergency" ? "EMERGENCY: " : ""}Blood Request - ${bloodGroup}`,
      `${patientName} needs ${bloodGroup} blood. Contact: ${contactPhone}.\n\n${message || ""}`
    ).catch((err) => console.error("[requests] donor email alert failed:", err))
  }

  return NextResponse.json({
    request: newRequest,
    message: `Request created. ${matchingDonors.length} matching donors notified.`,
  })
}

export async function PATCH(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { requestId, status, fulfillFromHospital, units } = body

  const req = await prisma.bloodRequest.findUnique({ where: { id: requestId } })
  if (!req) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 })
  }

  const canUpdate = req.requestedBy === user.id || user.role === "hospital" || user.role === "admin"
  if (!canUpdate) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  // Fulfillment path: a hospital supplies units from its own stock,
  // atomically. This is separate from a plain status change because it
  // has to touch inventory, not just the request row.
  if (fulfillFromHospital) {
    if (user.role !== "hospital") {
      return NextResponse.json({ error: "Only a hospital can fulfill a request from stock" }, { status: 403 })
    }
    const hospital = await prisma.hospital.findUnique({ where: { userId: user.id } })
    if (!hospital || !hospital.approved) {
      return NextResponse.json({ error: "Hospital account is not approved" }, { status: 403 })
    }

    const unitsToFulfill = typeof units === "number" && units > 0 ? Math.floor(units) : req.unitsNeeded - req.unitsFilled
    if (unitsToFulfill <= 0) {
      return NextResponse.json({ error: "Nothing left to fulfill on this request" }, { status: 400 })
    }

    try {
      const updated = await prisma.$transaction(async (tx) => {
        const ok = await decrementStock(tx, hospital.id, req.bloodGroup, unitsToFulfill)
        if (!ok) {
          throw new Error("INSUFFICIENT_STOCK")
        }

        const newUnitsFilled = req.unitsFilled + unitsToFulfill
        const newStatus = newUnitsFilled >= req.unitsNeeded ? "fulfilled" : req.status

        const updatedRequest = await tx.bloodRequest.update({
          where: { id: req.id },
          data: {
            unitsFilled: newUnitsFilled,
            status: newStatus,
            fulfilledByHospitalId: hospital.id,
          },
        })

        await appendAuditLog(
          {
            actorId: user.id,
            actorRole: user.role,
            action: "request.fulfilled",
            targetType: "BloodRequest",
            targetId: req.id,
            metadata: { hospitalId: hospital.id, unitsFulfilled: unitsToFulfill },
          },
          tx
        )

        return updatedRequest
      })

      return NextResponse.json({ request: updated, message: "Request fulfilled from hospital stock" })
    } catch (err) {
      if (err instanceof Error && err.message === "INSUFFICIENT_STOCK") {
        return NextResponse.json({ error: "Not enough units in stock to fulfill this request" }, { status: 409 })
      }
      throw err
    }
  }

  // Plain status change (e.g. requester cancels their own request).
  if (status !== undefined) {
    if (!REQUEST_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Status must be one of: ${REQUEST_STATUSES.join(", ")}` },
        { status: 400 }
      )
    }
    const updated = await prisma.bloodRequest.update({ where: { id: req.id }, data: { status } })

    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "request.status_changed",
      targetType: "BloodRequest",
      targetId: req.id,
      metadata: { from: req.status, to: status },
    })

    return NextResponse.json({ request: updated, message: "Request updated" })
  }

  return NextResponse.json({ request: req, message: "No changes made" })
}
