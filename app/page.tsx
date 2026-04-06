"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Heart,
  Search,
  Building2,
  ShieldCheck,
  MapPin,
  Zap,
  Users,
  Activity,
  ArrowRight,
  Droplet,
} from "lucide-react"

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]

const FEATURES = [
  {
    icon: Users,
    title: "Donor Registration",
    description: "Register with your blood group and help save lives with secure, easy-to-use profiles.",
    color: "from-blue-500 to-blue-600",
  },
  {
    icon: Building2,
    title: "Hospital Network",
    description: "Manage blood stock inventory with admin-verified hospital network for reliability.",
    color: "from-purple-500 to-purple-600",
  },
  {
    icon: Search,
    title: "Smart Search",
    description: "Find nearby verified donors and hospitals with real-time availability tracking.",
    color: "from-pink-500 to-pink-600",
  },
  {
    icon: Zap,
    title: "Emergency Requests",
    description: "Send urgent blood requests that instantly notify matching donors in your area.",
    color: "from-orange-500 to-orange-600",
  },
  {
    icon: MapPin,
    title: "Location-Based",
    description: "Distance-based filtering using advanced algorithms finds the nearest blood sources.",
    color: "from-green-500 to-green-600",
  },
  {
    icon: ShieldCheck,
    title: "Verified & Secure",
    description: "Role-based access control with hospital verification and secure medical data storage.",
    color: "from-cyan-500 to-cyan-600",
  },
]

const STATS = [
  { value: "8", label: "Blood Groups" },
  { value: "4", label: "User Roles" },
  { value: "24/7", label: "Availability" },
  { value: "100%", label: "Secure" },
]

const DEMO_CREDS = [
  { role: "Admin", email: "admin@bloodbank.com", pass: "admin123" },
  { role: "Donor", email: "alice@example.com", pass: "password" },
  { role: "Hospital", email: "hospital@example.com", pass: "password" },
  { role: "Patient", email: "diana@example.com", pass: "password" },
]

export default function HomePage() {
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null)

  return (
    <div className="flex flex-col overflow-hidden">
      {/* Hero Section with Gradient Background */}
      <section className="relative flex flex-col items-center justify-center px-4 pb-32 pt-28 text-center overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float opacity-30" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float opacity-30" style={{ animationDelay: "2s" }} />
        </div>

        <div className="relative z-10">
          <Badge className="mb-6 gap-2 px-4 py-2 text-sm bg-gradient-to-r from-primary/20 to-red-600/20 border border-primary/40 text-foreground font-semibold animate-fade-in">
            <Droplet className="h-4 w-4 text-primary" />
            Decentralized Blood Bank Management
          </Badge>

          <h1 className="mx-auto max-w-5xl text-balance text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 animate-fade-in leading-tight">
            Connecting <span className="bg-gradient-to-r from-primary to-red-600 bg-clip-text text-transparent">Donors</span>, Hospitals & Patients
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg md:text-xl leading-relaxed text-muted-foreground animate-fade-in">
            A comprehensive platform for managing blood donations, hospital blood banks, and emergency requests. Find the right blood type at the right time.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 items-center justify-center animate-fade-in">
            <Link href="/register">
              <Button size="lg" className="gap-2 px-8 bg-gradient-to-r from-primary to-red-600 hover:shadow-lg transition-smooth text-white border-0">
                <Heart className="h-5 w-5" />
                Start Saving Lives
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="px-8 border-primary/30 hover:bg-primary/5 transition-smooth">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Animated Blood Group Pills */}
          <div className="mt-16 flex flex-wrap items-center justify-center gap-3 animate-fade-in">
            {BLOOD_GROUPS.map((bg, idx) => (
              <span
                key={bg}
                className="inline-flex items-center rounded-full border-2 border-primary/30 bg-white px-4 py-2 text-sm font-semibold text-primary hover:border-primary/60 hover:bg-primary/5 transition-smooth cursor-default"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                {bg}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section with Gradient */}
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-y border-primary/20 py-16 md:py-20">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 md:gap-12 px-4 md:grid-cols-4">
          {STATS.map((stat, idx) => (
            <div key={stat.label} className="text-center animate-scale-up" style={{ animationDelay: `${idx * 100}ms` }}>
              <p className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-red-600 bg-clip-text text-transparent">{stat.value}</p>
              <p className="mt-2 text-sm md:text-base text-muted-foreground font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid with Hover Effects */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <div className="mb-16 text-center">
          <h2 className="text-balance text-4xl md:text-5xl font-bold text-foreground mb-4 animate-fade-in">
            Powerful Features Built for You
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-fade-in">
            Everything you need for efficient blood donation management with modern, secure technology
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, idx) => (
            <Card
              key={feature.title}
              className="border-primary/10 bg-white/50 backdrop-blur transition-smooth hover:shadow-xl hover:border-primary/30 cursor-pointer group animate-fade-in card-hover"
              style={{ animationDelay: `${idx * 100}ms` }}
              onMouseEnter={() => setHoveredFeature(feature.title)}
              onMouseLeave={() => setHoveredFeature(null)}
            >
              <CardContent className="p-6">
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br ${feature.color} text-white shadow-lg transition-transform group-hover:scale-110`}>
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
                {hoveredFeature === feature.title && (
                  <div className="mt-4 flex items-center gap-2 text-primary font-medium text-sm animate-fade-in">
                    <span>Learn more</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Role Cards Section */}
      <section className="border-t border-primary/20 bg-gradient-to-b from-primary/5 to-transparent px-4 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-16 text-center">
            <h2 className="text-balance text-4xl md:text-5xl font-bold text-foreground mb-4 animate-fade-in">
              Choose Your Role
            </h2>
            <p className="text-lg text-muted-foreground animate-fade-in">
              Register based on your needs and unlock tailored features designed for you
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                role: "Donor",
                desc: "Register with your blood group and help save lives.",
                icon: Heart,
                color: "from-red-500 to-pink-500",
              },
              {
                role: "Hospital",
                desc: "Manage blood stock and verify donors in your network.",
                icon: Building2,
                color: "from-blue-500 to-cyan-500",
              },
              {
                role: "Patient",
                desc: "Search and request blood from donors and hospitals.",
                icon: Search,
                color: "from-purple-500 to-pink-500",
              },
              {
                role: "Admin",
                desc: "Oversee the entire system and ensure quality control.",
                icon: ShieldCheck,
                color: "from-orange-500 to-red-500",
              },
            ].map((item, idx) => (
              <Card key={item.role} className="border-primary/20 bg-white/60 backdrop-blur text-center transition-smooth hover:shadow-xl animate-fade-in card-hover" style={{ animationDelay: `${idx * 100}ms` }}>
                <CardContent className="flex flex-col items-center p-8">
                  <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ${item.color} text-white shadow-lg`}>
                    <item.icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{item.role}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Credentials */}
      <section className="mx-auto max-w-4xl px-4 py-24">
        <Card className="border-primary/20 bg-gradient-to-br from-white to-primary/5 shadow-lg">
          <CardContent className="p-8 md:p-10">
            <h2 className="mb-2 text-3xl font-bold text-foreground">Try It Now</h2>
            <p className="mb-8 text-muted-foreground">
              Use these credentials to explore each role and experience the platform firsthand
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {DEMO_CREDS.map((cred, idx) => (
                <div
                  key={cred.role}
                  className="rounded-lg border border-primary/20 bg-white/70 backdrop-blur p-5 transition-smooth hover:border-primary/50 hover:shadow-md animate-fade-in"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <Badge className="mb-3 bg-primary/20 text-primary border-0 hover:bg-primary/30">
                    {cred.role}
                  </Badge>
                  <p className="text-sm text-foreground mb-1">
                    <span className="text-muted-foreground font-medium">Email: </span>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">{cred.email}</code>
                  </p>
                  <p className="text-sm text-foreground">
                    <span className="text-muted-foreground font-medium">Password: </span>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">{cred.pass}</code>
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-primary to-red-600 text-white px-4 py-20 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Make a Difference?</h2>
          <p className="text-lg text-white/90 mb-8">Join our community of life-saving donors, hospitals, and patients today.</p>
          <Link href="/register">
            <Button size="lg" className="bg-white text-primary hover:bg-white/90 shadow-lg">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-primary/20 bg-white/50 backdrop-blur px-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">
          Blood Bank Management System - Connecting communities, saving lives
        </p>
      </footer>
    </div>
  )
}
