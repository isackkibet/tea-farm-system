-- Add userId link from TransportDriver to User (Option B: driverId stays TransportDriver.id)
-- Additive migration; transport_drivers is empty so a NOT NULL column is safe.

-- Step 1: add the column as nullable first
ALTER TABLE "transport_drivers" ADD COLUMN "userId" TEXT;

-- Step 2: backfill any existing rows by linking to the owning user (no rows exist in dev)
UPDATE "transport_drivers" d
SET "userId" = d."ownerId"
WHERE d."userId" IS NULL;

-- Step 3: enforce NOT NULL
ALTER TABLE "transport_drivers" ALTER COLUMN "userId" SET NOT NULL;

-- Step 4: unique index
CREATE UNIQUE INDEX "transport_drivers_userId_key" ON "transport_drivers"("userId");

-- Step 5: foreign key to users
ALTER TABLE "transport_drivers" ADD CONSTRAINT "transport_drivers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
