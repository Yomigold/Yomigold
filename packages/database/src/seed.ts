/**
 * SURF LOGISTICS — Database Seed
 * Populates pricing configs, surge zones, and a test admin user.
 * Run: npm run db:seed --workspace=packages/database
 */
import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding SURF LOGISTICS database…')

  // ── Admin user ──────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@Surf2024!', 12)
  const admin = await prisma.user.upsert({
    where: { phone: '+2348000000001' },
    update: {},
    create: {
      phone: '+2348000000001',
      email: 'admin@surflogistics.ng',
      firstName: 'SURF',
      lastName: 'Admin',
      passwordHash: adminHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      isPhoneVerified: true,
      isEmailVerified: true,
      wallet: { create: { currency: 'NGN' } },
    },
  })
  console.log('✅ Admin user created:', admin.phone)

  // ── Price configs ──────────────────────────────────────
  const priceConfigs = [
    { vehicleType: 'MOTORCYCLE',   baseFareKobo: 80000n,   perKmKobo: 15000n,  perKgKobo: 5000n,  perMinuteKobo: 500n,  minimumFareKobo: 100000n,  platformCommissionPct: 15 },
    { vehicleType: 'TRICYCLE',     baseFareKobo: 100000n,  perKmKobo: 18000n,  perKgKobo: 4000n,  perMinuteKobo: 800n,  minimumFareKobo: 150000n,  platformCommissionPct: 15 },
    { vehicleType: 'VAN',          baseFareKobo: 200000n,  perKmKobo: 25000n,  perKgKobo: 3000n,  perMinuteKobo: 1000n, minimumFareKobo: 350000n,  platformCommissionPct: 15 },
    { vehicleType: 'PICKUP_TRUCK', baseFareKobo: 300000n,  perKmKobo: 30000n,  perKgKobo: 2500n,  perMinuteKobo: 1500n, minimumFareKobo: 500000n,  platformCommissionPct: 12 },
    { vehicleType: 'SMALL_TRUCK',  baseFareKobo: 500000n,  perKmKobo: 40000n,  perKgKobo: 2000n,  perMinuteKobo: 2000n, minimumFareKobo: 800000n,  platformCommissionPct: 12 },
    { vehicleType: 'MEDIUM_TRUCK', baseFareKobo: 1000000n, perKmKobo: 60000n,  perKgKobo: 1500n,  perMinuteKobo: 3000n, minimumFareKobo: 1500000n, platformCommissionPct: 12 },
    { vehicleType: 'LARGE_TRUCK',  baseFareKobo: 2000000n, perKmKobo: 80000n,  perKgKobo: 1000n,  perMinuteKobo: 5000n, minimumFareKobo: 3000000n, platformCommissionPct: 10 },
    { vehicleType: 'ARTICULATED',  baseFareKobo: 5000000n, perKmKobo: 120000n, perKgKobo: 500n,   perMinuteKobo: 8000n, minimumFareKobo: 8000000n, platformCommissionPct: 8  },
  ]

  for (const config of priceConfigs) {
    await prisma.priceConfig.upsert({
      where: { vehicleType: config.vehicleType as any },
      update: { ...config, vehicleType: config.vehicleType as any },
      create: { ...config, vehicleType: config.vehicleType as any },
    })
  }
  console.log('✅ Price configs seeded')

  // ── Lagos surge zones ──────────────────────────────────
  await prisma.surgeZone.upsert({
    where: { id: 'surge-victoria-island' },
    update: {},
    create: {
      id: 'surge-victoria-island',
      name: 'Victoria Island',
      description: 'High-traffic business district',
      polygonGeoJson: {
        type: 'Polygon',
        coordinates: [[
          [3.4082, 6.4281], [3.4400, 6.4281], [3.4400, 6.4100],
          [3.4082, 6.4100], [3.4082, 6.4281],
        ]],
      },
      status: 'ACTIVE',
      multiplier: 1.3,
      reason: 'High-density business district',
      createdById: admin.id,
    },
  })

  await prisma.surgeZone.upsert({
    where: { id: 'surge-ikeja' },
    update: {},
    create: {
      id: 'surge-ikeja',
      name: 'Ikeja CBD',
      description: 'Lagos State capital area',
      polygonGeoJson: {
        type: 'Polygon',
        coordinates: [[
          [3.3380, 6.5950], [3.3600, 6.5950], [3.3600, 6.5700],
          [3.3380, 6.5700], [3.3380, 6.5950],
        ]],
      },
      status: 'ACTIVE',
      multiplier: 1.2,
      reason: 'Government and commercial hub',
      createdById: admin.id,
    },
  })
  console.log('✅ Surge zones seeded')

  console.log('\n🏄 Database seed complete!')
  console.log('   Admin login: +2348000000001 / Admin@Surf2024!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
