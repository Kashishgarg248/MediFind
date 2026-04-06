"use client"

/**
 * Navigation Bar Component
 * Displays role-appropriate navigation links, notifications bell, and auth controls.
 */

import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Heart, Bell, User, LogOut, Menu, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function Navbar() {
  const { user, token, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch unread notification count
  useEffect(() => {
    if (!token) return
    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.notifications) {
          setUnreadCount(data.notifications.filter((n: { read: boolean }) => !n.read).length)
        }
      })
      .catch(() => {})
  }, [token])

  const handleLogout = async () => {
    await logout()
    window.location.href = "/"
  }

  // Role-based nav links
  const getNavLinks = () => {
    if (!user) return []
    switch (user.role) {
      case "admin":
        return [
          { href: "/dashboard/admin", label: "Dashboard" },
          { href: "/dashboard/admin/hospitals", label: "Hospitals" },
          { href: "/dashboard/admin/donors", label: "Donors" },
          { href: "/dashboard/admin/requests", label: "Requests" },
        ]
      case "donor":
        return [
          { href: "/dashboard/donor", label: "Dashboard" },
          { href: "/dashboard/donor/profile", label: "My Profile" },
          { href: "/dashboard/donor/requests", label: "Blood Requests" },
        ]
      case "hospital":
        return [
          { href: "/dashboard/hospital", label: "Dashboard" },
          { href: "/dashboard/hospital/stock", label: "Blood Stock" },
          { href: "/dashboard/hospital/donors", label: "Donors" },
        ]
      case "patient":
        return [
          { href: "/dashboard/patient", label: "Dashboard" },
          { href: "/dashboard/patient/search", label: "Search Blood" },
          { href: "/dashboard/patient/requests", label: "My Requests" },
        ]
      default:
        return []
    }
  }

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/70 border-b border-primary/10 shadow-sm transition-all">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
        {/* Logo */}
        <Link href={user ? `/dashboard/${user.role}` : "/"} className="flex items-center gap-3 group">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-red-600 text-white flex items-center justify-center shadow-md group-hover:shadow-lg transition-all">
            <Heart className="h-5 w-5" fill="currentColor" />
          </div>
          <span className="text-lg font-bold bg-gradient-to-r from-primary to-red-600 bg-clip-text text-transparent hidden sm:inline">BloodBank</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {getNavLinks().map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground group"
            >
              {link.label}
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-red-600 group-hover:w-full transition-all duration-300" />
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1 md:gap-2">
          {user ? (
            <>
              {/* Notifications */}
              <Link href={`/dashboard/${user.role}/notifications`}>
                <Button variant="ghost" size="sm" className="relative gap-2 hover:bg-primary/10 transition-smooth">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <Badge className="absolute -right-1 -top-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-primary animate-pulse">
                      {unreadCount}
                    </Badge>
                  )}
                  <span className="sr-only">Notifications</span>
                </Button>
              </Link>

              {/* User dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 px-2 hover:bg-primary/10 transition-smooth">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-red-600/20 flex items-center justify-center border-2 border-primary/30">
                      <span className="text-xs font-bold text-primary">{user.email.charAt(0).toUpperCase()}</span>
                    </div>
                    <span className="hidden sm:inline text-sm font-medium text-foreground">{user.name || user.email.split("@")[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b border-border">
                    <p className="text-sm font-semibold text-foreground">{user.name || user.email}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
                    <Badge className="mt-2 text-xs capitalize bg-primary/20 text-primary border-0">
                      {user.role}
                    </Badge>
                  </div>
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive focus:bg-destructive/10 gap-2 cursor-pointer">
                    <LogOut className="h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="hover:bg-primary/10 transition-smooth">Log in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-gradient-to-r from-primary to-red-600 border-0 text-white hover:shadow-lg transition-all">Register</Button>
              </Link>
            </div>
          )}

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden p-2 hover:bg-primary/10 transition-smooth"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">Toggle menu</span>
          </Button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <nav className="border-t border-primary/10 bg-white/95 backdrop-blur px-4 pb-4 pt-2 md:hidden animate-slide-down">
          <div className="space-y-1">
            {getNavLinks().map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {!user && (
              <>
                <Link href="/login" className="block">
                  <Button variant="ghost" size="sm" className="w-full justify-start hover:bg-primary/10">Log in</Button>
                </Link>
                <Link href="/register" className="block">
                  <Button size="sm" className="w-full bg-gradient-to-r from-primary to-red-600 border-0 text-white">Register</Button>
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
