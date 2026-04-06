/**
 * GET /api/notifications - Get notifications for current user
 * PATCH /api/notifications - Mark notification as read
 */

import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getUserFromRequest } from "@/lib/auth"

export async function GET(request: Request) {
  const user = getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const notifications = db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return NextResponse.json({ notifications })
}

export async function PATCH(request: Request) {
  const user = getUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { notificationId } = body

  if (notificationId === "all") {
    db.notifications.filter((n) => n.userId === user.id).forEach((n) => {
      n.read = true
    })
    return NextResponse.json({ message: "All notifications marked as read" })
  }

  const notification = db.notifications.find(
    (n) => n.id === notificationId && n.userId === user.id
  )

  if (!notification) {
    return NextResponse.json({ error: "Notification not found" }, { status: 404 })
  }

  notification.read = true
  return NextResponse.json({ message: "Notification marked as read" })
}
