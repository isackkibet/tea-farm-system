-- CreateEnum
CREATE TYPE "VehicleStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "PickupStatus" AS ENUM ('ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'LOADING', 'LOADED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TrackingMode" AS ENUM ('DRIVING', 'STATIONARY');

-- CreateTable
CREATE TABLE "transport_vehicles" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "registration" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL DEFAULT 'LORRY',
    "capacityKg" DECIMAL(10,2) NOT NULL,
    "companyName" TEXT,
    "phone" TEXT,
    "status" "VehicleStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_drivers" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseNumber" TEXT,
    "companyName" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_drivers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_pickups" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "driverId" TEXT,
    "vehicleId" TEXT,
    "destination" TEXT NOT NULL,
    "expectedKg" DECIMAL(10,2) NOT NULL,
    "pickupDate" TIMESTAMP(3) NOT NULL,
    "status" "PickupStatus" NOT NULL DEFAULT 'ASSIGNED',
    "notes" TEXT,
    "farmLatitude" DOUBLE PRECISION,
    "farmLongitude" DOUBLE PRECISION,
    "destLatitude" DOUBLE PRECISION,
    "destLongitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_pickups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_status_logs" (
    "id" TEXT NOT NULL,
    "pickupId" TEXT NOT NULL,
    "status" "PickupStatus" NOT NULL,
    "note" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transport_status_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_locations" (
    "id" TEXT NOT NULL,
    "pickupId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "speed" DOUBLE PRECISION,
    "mode" "TrackingMode" NOT NULL DEFAULT 'DRIVING',
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transport_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_loading_records" (
    "id" TEXT NOT NULL,
    "pickupId" TEXT NOT NULL,
    "expectedKg" DECIMAL(10,2) NOT NULL,
    "actualKg" DECIMAL(10,2),
    "arrivalTime" TIMESTAMP(3),
    "loadingStartedAt" TIMESTAMP(3),
    "loadingFinishedAt" TIMESTAMP(3),
    "departureTime" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_loading_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transport_vehicles_ownerId_registration_key" ON "transport_vehicles"("ownerId", "registration");

-- CreateIndex
CREATE UNIQUE INDEX "transport_drivers_ownerId_phone_key" ON "transport_drivers"("ownerId", "phone");

-- CreateIndex
CREATE INDEX "transport_locations_pickupId_recordedAt_idx" ON "transport_locations"("pickupId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "transport_loading_records_pickupId_key" ON "transport_loading_records"("pickupId");

-- AddForeignKey
ALTER TABLE "transport_vehicles" ADD CONSTRAINT "transport_vehicles_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_drivers" ADD CONSTRAINT "transport_drivers_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_pickups" ADD CONSTRAINT "transport_pickups_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_pickups" ADD CONSTRAINT "transport_pickups_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_pickups" ADD CONSTRAINT "transport_pickups_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "transport_drivers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_pickups" ADD CONSTRAINT "transport_pickups_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "transport_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_status_logs" ADD CONSTRAINT "transport_status_logs_pickupId_fkey" FOREIGN KEY ("pickupId") REFERENCES "transport_pickups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_locations" ADD CONSTRAINT "transport_locations_pickupId_fkey" FOREIGN KEY ("pickupId") REFERENCES "transport_pickups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_loading_records" ADD CONSTRAINT "transport_loading_records_pickupId_fkey" FOREIGN KEY ("pickupId") REFERENCES "transport_pickups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
