-- CreateEnum
CREATE TYPE "FarmActivityType" AS ENUM ('FERTILIZER', 'SPRAYING', 'WEEDING', 'PRUNING', 'PLANTING', 'HARVESTING', 'SOIL_TREATMENT', 'MAINTENANCE', 'OTHER');

-- AlterTable
ALTER TABLE "attendance" ADD COLUMN     "fieldId" TEXT;

-- AlterTable
ALTER TABLE "production_records" ADD COLUMN     "fieldId" TEXT;

-- CreateTable
CREATE TABLE "farm_fields" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "areaAcres" DECIMAL(8,2),
    "teaVariety" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "farm_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farm_activities" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "fieldId" TEXT,
    "activityType" "FarmActivityType" NOT NULL,
    "description" TEXT,
    "date" DATE NOT NULL,
    "cost" DECIMAL(12,2),
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farm_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farm_activity_workers" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,

    CONSTRAINT "farm_activity_workers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "farm_activity_workers_activityId_workerId_key" ON "farm_activity_workers"("activityId", "workerId");

-- AddForeignKey
ALTER TABLE "farm_fields" ADD CONSTRAINT "farm_fields_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_activities" ADD CONSTRAINT "farm_activities_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_activities" ADD CONSTRAINT "farm_activities_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "farm_fields"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_activities" ADD CONSTRAINT "farm_activities_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_activity_workers" ADD CONSTRAINT "farm_activity_workers_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "farm_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_activity_workers" ADD CONSTRAINT "farm_activity_workers_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "farm_workers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "farm_fields"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_records" ADD CONSTRAINT "production_records_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "farm_fields"("id") ON DELETE SET NULL ON UPDATE CASCADE;
