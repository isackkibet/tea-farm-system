import 'dotenv/config';
import { PrismaClient, Role } from '../server/src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  const prisma = new PrismaClient({ adapter });

  async function upsertUser(input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: Role;
  }) {
    const passwordHash = await bcrypt.hash(input.password, 10);
    return prisma.user.upsert({
      where: { email: input.email },
      update: {},
      create: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: input.role,
      },
    });
  }

  const admin = await upsertUser({
    name: 'TeaLink Admin',
    email: 'admin@tealink.co.ke',
    phone: '0700000001',
    password: 'Admin123!',
    role: 'ADMIN',
  });

  const buyer = await upsertUser({
    name: 'Isack',
    email: 'isack@tealink.co.ke',
    phone: '0700000002',
    password: 'Buyer123!',
    role: 'BUYER',
  });
  await prisma.buyerProfile.upsert({
    where: { userId: buyer.id },
    update: {
      companyName: 'Isack Tea Traders',
      location: 'Kericho',
      latitude: -0.3686,
      longitude: 35.2833,
      verificationStatus: 'VERIFIED',
    },
    create: {
      userId: buyer.id,
      companyName: 'Isack Tea Traders',
      location: 'Kericho',
      latitude: -0.3686,
      longitude: 35.2833,
      mpesaPhone: '254700000002',
      verificationStatus: 'VERIFIED',
    },
  });

  const john = await upsertUser({
    name: 'John Kiptoo',
    email: 'john@tealink.co.ke',
    phone: '0700000003',
    password: 'Farmer123!',
    role: 'FARMER',
  });
  await prisma.farmerProfile.upsert({
    where: { userId: john.id },
    update: { farmName: "John's Farm" },
    create: {
      userId: john.id,
      nationalId: '12345678',
      farmName: "John's Farm",
      farmSizeAcres: 4.5,
      location: 'Kapsisywa, Nandi Hills',
      latitude: 0.1036,
      longitude: 35.1017,
      teaVariety: 'TRFK 6/8',
      mpesaPhone: '254700000003',
      verificationStatus: 'VERIFIED',
    },
  });

  const mary = await upsertUser({
    name: 'Mary Jepchirchir',
    email: 'mary@tealink.co.ke',
    phone: '0700000004',
    password: 'Plucker123!',
    role: 'PLUCKER',
  });
  await prisma.pluckerProfile.upsert({
    where: { userId: mary.id },
    update: {},
    create: {
      userId: mary.id,
      experienceYears: 4,
      dailyCapacityKg: 50,
      location: 'Nandi Hills',
      latitude: 0.1036,
      longitude: 35.1017,
      available: true,
      rating: 4.8,
      verified: true,
      mpesaPhone: '254700000004',
    },
  });

  const existingFarm = await prisma.farm.findFirst({ where: { farmerId: john.id } });
  if (!existingFarm) {
    await prisma.farm.create({
      data: {
        farmerId: john.id,
        name: "John's Farm",
        sizeAcres: 4.5,
        location: 'Kapsisywa, Nandi Hills',
        latitude: 0.1036,
        longitude: 35.1017,
        teaVariety: 'TRFK 6/8',
      },
    });
  }

  const existingAvailability = await prisma.teaAvailability.findFirst({ where: { farmerId: john.id } });
  if (!existingAvailability) {
    await prisma.teaAvailability.create({
      data: {
        farmerId: john.id,
        estimatedKg: 120,
        availableDate: new Date(),
        status: 'AVAILABLE',
        latitude: 0.1036,
        longitude: 35.1017,
      },
    });
  }

  const driverUser = await upsertUser({
    name: 'Kiprono Explorer',
    email: 'driver@tealink.co.ke',
    phone: '0700000005',
    password: 'Driver123!',
    role: 'MANAGER',
  });

  const farm = await prisma.farm.findFirst({ where: { farmerId: john.id } });
  if (!farm) throw new Error('Farm for demo pickup not found');

  const vehicle = await prisma.transportVehicle.upsert({
    where: { ownerId_registration: { ownerId: john.id, registration: 'KDA 321X' } },
    update: {},
    create: {
      ownerId: john.id,
      registration: 'KDA 321X',
      vehicleType: 'LORRY',
      capacityKg: 8000,
      companyName: 'John Transport',
      phone: '0700000003',
    },
  });

  const transportDriver = await prisma.transportDriver.upsert({
    where: { ownerId_phone: { ownerId: john.id, phone: '0700000005' } },
    update: {
      name: 'Kiprono Explorer',
      licenseNumber: 'DL-KER-5512',
      companyName: 'John Transport',
      userId: driverUser.id,
    },
    create: {
      ownerId: john.id,
      userId: driverUser.id,
      name: 'Kiprono Explorer',
      phone: '0700000005',
      licenseNumber: 'DL-KER-5512',
      companyName: 'John Transport',
    },
  });

  const existingPickup = await prisma.transportPickup.findFirst({
    where: { destination: 'Kapsoit Tea Factory', createdById: john.id },
  });
  if (!existingPickup) {
    const pickup = await prisma.transportPickup.create({
      data: {
        farmId: farm.id,
        createdById: john.id,
        driverId: transportDriver.id,
        vehicleId: vehicle.id,
        destination: 'Kapsoit Tea Factory',
        expectedKg: 4500,
        pickupDate: new Date(Date.now() + 3 * 3600 * 1000),
        status: 'ASSIGNED',
        notes: 'Deliver to Kapsoit Tea Factory loading bay 3.',
        farmLatitude: farm.latitude,
        farmLongitude: farm.longitude,
      },
    });
    await prisma.transportStatusLog.create({
      data: { pickupId: pickup.id, status: 'ASSIGNED', note: 'Pickup created' },
    });
  }

  console.log('Seeded users:');
  console.log(`  Admin:   ${admin.email} / Admin123!`);
  console.log(`  Buyer:   ${buyer.email} / Buyer123!`);
  console.log(`  Farmer:  ${john.email} / Farmer123!`);
  console.log(`  Plucker: ${mary.email} / Plucker123!`);
  console.log(`  Driver:  ${driverUser.email} / Driver123!`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
