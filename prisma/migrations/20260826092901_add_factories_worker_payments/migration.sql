-- DropIndex
DROP INDEX "production_records_workerId_date_key";

-- AlterTable
ALTER TABLE "production_records" ADD COLUMN     "bonusPerKg" DECIMAL(8,2),
ADD COLUMN     "destination" TEXT,
ADD COLUMN     "factoryId" TEXT,
ADD COLUMN     "factoryPricePerKg" DECIMAL(8,2),
ADD COLUMN     "lorryId" TEXT,
ADD COLUMN     "totalBonus" DECIMAL(12,2);

-- CreateTable
CREATE TABLE "factories" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "pluckingPricePerKg" DECIMAL(8,2) NOT NULL,
    "factoryPricePerKg" DECIMAL(8,2) NOT NULL,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "factories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worker_payments" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "bonus" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "period" TEXT,
    "description" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worker_payments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "production_records" ADD CONSTRAINT "production_records_factoryId_fkey" FOREIGN KEY ("factoryId") REFERENCES "factories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_records" ADD CONSTRAINT "production_records_lorryId_fkey" FOREIGN KEY ("lorryId") REFERENCES "transport_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factories" ADD CONSTRAINT "factories_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_payments" ADD CONSTRAINT "worker_payments_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "farm_workers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_payments" ADD CONSTRAINT "worker_payments_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
