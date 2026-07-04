/**
 * GET /api/admin - Get admin dashboard stats, users, hospitals, requests
 * POST /api/admin - Admin moderation actions (approve/reject/verify/delete)
 * Requires admin role.
 *
 * Note on the "decentralized" design: admin actions here are limited to
 * approval/moderation. There is deliberately no action that lets admin
 * directly edit a hospital's blood stock or a donor's profile fields -
 * those are owned by the hospital/donor themselves (see /api/hospitals,
 * /api/donors). Every action below is also written to the hash-chained
 * audit log (see lib/audit.ts and /api/admin/audit-log).
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"
import { appendAuditLog } from "@/lib/audit"

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [
    totalDonors,
    verifiedDonors,
    totalHospitals,
    approvedHospitals,
    pendingHospitals,
    totalRequests,
    openRequests,
    totalPatients,
    totalUsers,
    allUsers,
    allHospitals,
    allRequests,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "donor" } }),
    prisma.user.count({ where: { role: "donor", verified: true } }),
    prisma.hospital.count(),
    prisma.hospital.count({ where: { approved: true } }),
    prisma.hospital.count({ where: { approved: false } }),
    prisma.bloodRequest.count(),
    prisma.bloodRequest.count({ where: { status: "open" } }),
    prisma.user.count({ where: { role: "patient" } }),
    prisma.user.count(),
    prisma.user.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.hospital.findMany({ include: { stock: true }, orderBy: { createdAt: "desc" } }),
    prisma.bloodRequest.findMany({ orderBy: { createdAt: "desc" } }),
  ])

  const stats = {
    totalDonors,
    verifiedDonors,
    totalHospitals,
    approvedHospitals,
    pendingHospitals,
    totalRequests,
    openRequests,
    totalPatients,
    totalUsers,
  }

  const safeUsers = allUsers.map(({ password: _, ...rest }) => rest)

  return NextResponse.json({ stats, users: safeUsers, hospitals: allHospitals, requests: allRequests })
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { action, targetId } = body

  if (!targetId || typeof targetId !== "string") {
    return NextResponse.json({ error: "targetId is required" }, { status: 400 })
  }

  switch (action) {
    case "approveHospital": {
      const hospital = await prisma.hospital.findUnique({ where: { id: targetId } })
      if (!hospital) {
        return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
      }
      const updated = await prisma.hospital.update({ where: { id: targetId }, data: { approved: true } })
      await appendAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "admin.hospital_approved",
        targetType: "Hospital",
        targetId,
      })
      return NextResponse.json({ message: "Hospital approved", hospital: updated })
    }

    case "rejectHospital": {
      const hospital = await prisma.hospital.findUnique({ where: { id: targetId } })
      if (!hospital) {
        return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
      }
      await prisma.hospital.delete({ where: { id: targetId } })
      await appendAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "admin.hospital_rejected",
        targetType: "Hospital",
        targetId,
      })
      return NextResponse.json({ message: "Hospital rejected and removed" })
    }

    case "verifyDonor": {
      const donor = await prisma.user.findFirst({ where: { id: targetId, role: "donor" } })
      if (!donor) {
        return NextResponse.json({ error: "Donor not found" }, { status: 404 })
      }
      await prisma.user.update({ where: { id: targetId }, data: { verified: true } })
      await appendAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "admin.donor_verified",
        targetType: "User",
        targetId,
      })
      return NextResponse.json({ message: "Donor verified" })
    }

    case "unverifyDonor": {
      const donor = await prisma.user.findFirst({ where: { id: targetId, role: "donor" } })
      if (!donor) {
        return NextResponse.json({ error: "Donor not found" }, { status: 404 })
      }
      await prisma.user.update({ where: { id: targetId }, data: { verified: false } })
      await appendAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "admin.donor_unverified",
        targetType: "User",
        targetId,
      })
      return NextResponse.json({ message: "Donor unverified" })
    }

    case "deleteUser": {
      const target = await prisma.user.findUnique({ where: { id: targetId } })
      if (!target) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      // Prevent removing the last admin account, which would lock
      // everyone out of the admin dashboard permanently.
      if (target.role === "admin") {
        const adminCount = await prisma.user.count({ where: { role: "admin" } })
        if (adminCount <= 1) {
          return NextResponse.json(
            { error: "Cannot delete the last remaining admin account" },
            { status: 400 }
          )
        }
      }

      // onDelete: Cascade on Hospital/Notification/BloodRequest relations
      // in schema.prisma means this cleans up dependent rows automatically.
      await prisma.user.delete({ where: { id: targetId } })

      await appendAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "admin.user_deleted",
        targetType: "User",
        targetId,
        metadata: { deletedRole: target.role },
      })

      return NextResponse.json({ message: "User deleted" })
    }

    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  }
}
