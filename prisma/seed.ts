/**
 * Prisma seed script
 * Run with: npm run seed  (or `npx prisma db seed`)
 * Populates demo accounts so you can log in immediately after setup.
 */

import { PrismaClient } from "@prisma/client"
import { hashPassword } from "../lib/crypto"
import { BLOOD_GROUPS } from "../lib/constants"

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database...")

  // Admin (password: admin123)
  await prisma.user.upsert({
    where: { email: "admin@bloodbank.com" },
    update: {},
    create: {
      name: "System Admin",
      email: "admin@bloodbank.com",
      password: hashPassword("admin123"),
      role: "admin",
    },
  })

  // Donors (password: password)
  const donors = [
    { email: "alice@example.com", name: "Alice Johnson", bloodGroup: "A+", latitude: 28.6139, longitude: 77.209, available: true, allergies: "None", verified: true },
    { email: "bob@example.com", name: "Bob Smith", bloodGroup: "O-", latitude: 28.7041, longitude: 77.1025, available: true, allergies: "Penicillin", verified: true },
    { email: "carlos@example.com", name: "Carlos Rivera", bloodGroup: "B+", latitude: 28.5355, longitude: 77.391, available: false, allergies: "None", verified: false },
  ]

  for (const donor of donors) {
    await prisma.user.upsert({
      where: { email: donor.email },
      update: {},
      create: {
        name: donor.name,
        email: donor.email,
        password: hashPassword("password"),
        role: "donor",
        bloodGroup: donor.bloodGroup,
        latitude: donor.latitude,
        longitude: donor.longitude,
        available: donor.available,
        allergies: donor.allergies,
        verified: donor.verified,
      },
    })
  }

  // Patient (password: password)
  await prisma.user.upsert({
    where: { email: "diana@example.com" },
    update: {},
    create: {
      name: "Diana Patel",
      email: "diana@example.com",
      password: hashPassword("password"),
      role: "patient",
    },
  })

  // Hospital user + hospital record with empty stock rows (password: password)
  const hospitalUser = await prisma.user.upsert({
    where: { email: "hospital@example.com" },
    update: {},
    create: {
      name: "City Hospital Admin",
      email: "hospital@example.com",
      password: hashPassword("password"),
      role: "hospital",
    },
  })

  const existingHospital = await prisma.hospital.findUnique({ where: { userId: hospitalUser.id } })
  if (!existingHospital) {
    await prisma.hospital.create({
      data: {
        name: "City General Hospital",
        email: hospitalUser.email,
        address: "123 Main Street, Delhi",
        latitude: 28.6139,
        longitude: 77.209,
        phone: "011-2345-6789",
        approved: true,
        userId: hospitalUser.id,
        stock: {
          create: BLOOD_GROUPS.map((bloodGroup) => ({
            bloodGroup,
            units: bloodGroup === "O+" ? 12 : bloodGroup === "O-" ? 4 : 6,
          })),
        },
      },
    })
  }

  console.log("Seed complete. Demo logins:")
  console.log("  admin@bloodbank.com / admin123")
  console.log("  alice@example.com / password (donor)")
  console.log("  hospital@example.com / password (hospital, pre-approved)")
  console.log("  diana@example.com / password (patient)")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
