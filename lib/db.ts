/**
 * In-Memory Data Store
 * Simulates MongoDB collections for the Blood Bank Management System.
 * In a production app, replace this with actual MongoDB/Mongoose connections.
 *
 * Collections: users, hospitals, bloodRequests, notifications
 */

export type UserRole = "donor" | "hospital" | "patient" | "admin"

export interface User {
  id: string
  name: string
  email: string
  password: string // In production, this would be hashed with bcrypt
  role: UserRole
  createdAt: string
  // Donor-specific fields
  bloodGroup?: string
  latitude?: number
  longitude?: number
  available?: boolean
  healthReport?: string // file path or URL
  allergies?: string
  verified?: boolean // verified by hospital
}

export interface Hospital {
  id: string
  name: string
  email: string
  address: string
  latitude: number
  longitude: number
  phone: string
  approved: boolean // approved by admin
  userId: string // linked user account
  bloodStock: Record<string, number> // e.g., { "A+": 10, "O-": 5 }
  createdAt: string
}

export interface BloodRequest {
  id: string
  patientName: string
  bloodGroup: string
  urgency: "normal" | "urgent" | "emergency"
  latitude: number
  longitude: number
  contactPhone: string
  contactEmail: string
  message: string
  status: "open" | "fulfilled" | "cancelled"
  requestedBy: string // user id
  createdAt: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  read: boolean
  createdAt: string
}

// ---- In-Memory Database ----

// Seed Admin user (password: admin123)
const seedUsers: User[] = [
  {
    id: "admin-001",
    name: "System Admin",
    email: "admin@bloodbank.com",
    password: "admin123",
    role: "admin",
    createdAt: new Date().toISOString(),
  },
  // Seed Donors
  {
    id: "donor-001",
    name: "Alice Johnson",
    email: "alice@example.com",
    password: "password",
    role: "donor",
    bloodGroup: "A+",
    latitude: 28.6139,
    longitude: 77.209,
    available: true,
    allergies: "None",
    verified: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "donor-002",
    name: "Bob Smith",
    email: "bob@example.com",
    password: "password",
    role: "donor",
    bloodGroup: "O-",
    latitude: 28.7041,
    longitude: 77.1025,
    available: true,
    allergies: "Penicillin",
    verified: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "donor-003",
    name: "Carlos Rivera",
    email: "carlos@example.com",
    password: "password",
    role: "donor",
    bloodGroup: "B+",
    latitude: 28.5355,
    longitude: 77.391,
    available: false,
    allergies: "None",
    verified: false,
    createdAt: new Date().toISOString(),
  },
  // Seed Patient
  {
    id: "patient-001",
    name: "Diana Patel",
    email: "diana@example.com",
    password: "password",
    role: "patient",
    createdAt: new Date().toISOString(),
  },
  // Seed Hospital User
  {
    id: "hospital-user-001",
    name: "City Hospital Admin",
    email: "hospital@example.com",
    password: "password",
    role: "hospital",
    createdAt: new Date().toISOString(),
  },
]

const seedHospitals: Hospital[] = [
  {
    id: "hospital-001",
    name: "City General Hospital",
    email: "hospital@example.com",
    address: "123 Health St, New Delhi",
    latitude: 28.6328,
    longitude: 77.2197,
    phone: "+91 11 2345 6789",
    approved: true,
    userId: "hospital-user-001",
    bloodStock: { "A+": 12, "A-": 5, "B+": 8, "B-": 3, "O+": 15, "O-": 7, "AB+": 4, "AB-": 2 },
    createdAt: new Date().toISOString(),
  },
]

const seedRequests: BloodRequest[] = [
  {
    id: "req-001",
    patientName: "Emergency Patient",
    bloodGroup: "O-",
    urgency: "emergency",
    latitude: 28.6,
    longitude: 77.2,
    contactPhone: "+91 98765 43210",
    contactEmail: "diana@example.com",
    message: "Urgent need for surgery",
    status: "open",
    requestedBy: "patient-001",
    createdAt: new Date().toISOString(),
  },
]

const seedNotifications: Notification[] = [
  {
    id: "notif-001",
    userId: "donor-001",
    title: "Emergency Blood Request",
    message: "An emergency request for O- blood has been made near your area.",
    read: false,
    createdAt: new Date().toISOString(),
  },
]

// Global store (persists across API calls within the same server session)
const globalStore = globalThis as unknown as {
  __db_users?: User[]
  __db_hospitals?: Hospital[]
  __db_requests?: BloodRequest[]
  __db_notifications?: Notification[]
}

if (!globalStore.__db_users) {
  globalStore.__db_users = [...seedUsers]
}
if (!globalStore.__db_hospitals) {
  globalStore.__db_hospitals = [...seedHospitals]
}
if (!globalStore.__db_requests) {
  globalStore.__db_requests = [...seedRequests]
}
if (!globalStore.__db_notifications) {
  globalStore.__db_notifications = [...seedNotifications]
}

export const db = {
  get users(): User[] {
    return globalStore.__db_users!
  },
  get hospitals(): Hospital[] {
    return globalStore.__db_hospitals!
  },
  get bloodRequests(): BloodRequest[] {
    return globalStore.__db_requests!
  },
  get notifications(): Notification[] {
    return globalStore.__db_notifications!
  },
}
