/**
 * GET /api/notifications - Get notifications for current user
 * PATCH /api/notifications - Mark notification(s) as read
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ notifications })
}

export async function PATCH(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { notificationId } = body

  if (notificationId === "all") {
    await prisma.notification.updateMany({
      where: { userId: user.id },
      data: { read: true },
    })
    return NextResponse.json({ message: "All notifications marked as read" })
  }

  // updateMany with a userId match (not findUnique + update) so a user
  // can never mark someone else's notification as read by guessing an id.
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.id },
    data: { read: true },
  })

  if (result.count === 0) {
    return NextResponse.json({ error: "Notification not found" }, { status: 404 })
  }

  return NextResponse.json({ message: "Notification marked as read" })
}
