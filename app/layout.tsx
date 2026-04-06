import React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { AuthProvider } from "@/lib/auth-context"
import { Navbar } from "@/components/navbar"
import { HelpChatbot } from "@/components/help-chatbot"
import { Toaster } from "@/components/ui/sonner"

const _inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "BloodBank - Decentralized Blood Donation Management",
  description:
    "A decentralized blood donation bank management system connecting donors, hospitals, and patients for efficient blood management.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          <HelpChatbot />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  )
}
