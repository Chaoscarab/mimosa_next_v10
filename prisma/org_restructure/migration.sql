-- Organization / Workspace / User Restructure Migration
-- This migration transitions from:
--   Organization.userId (1:1 with User) + Workspace.ownerId (owned by User)
-- To:
--   OrganizationMember join table + Workspace.organizationId (owned by Organization)

-- Step 1: Add 'name' column to Organization (if not exists)
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT 'My Organization';

-- Step 2: Create OrganizationMember table
CREATE TABLE IF NOT EXISTS "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

-- Step 3: Add unique constraint and indexes to OrganizationMember
CREATE UNIQUE INDEX IF NOT EXISTS "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");
CREATE INDEX IF NOT EXISTS "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");
CREATE INDEX IF NOT EXISTS "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");

-- Step 4: Add foreign keys to OrganizationMember
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Step 5: Migrate existing Organization.userId -> OrganizationMember with role='owner'
-- Generate cuid-like IDs using gen_random_uuid for the new rows
INSERT INTO "OrganizationMember" ("id", "organizationId", "userId", "role", "createdAt", "updatedAt")
SELECT
    gen_random_uuid()::text,
    o."id",
    o."userId",
    'owner',
    NOW(),
    NOW()
FROM "Organization" o
WHERE o."userId" IS NOT NULL
ON CONFLICT ("organizationId", "userId") DO NOTHING;

-- Step 6: Add organizationId column to Workspace (nullable initially)
ALTER TABLE "Workspace" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;

-- Step 7: Populate Workspace.organizationId from the owner's Organization
-- Each Workspace.ownerId -> User -> Organization.userId -> Organization.id
UPDATE "Workspace" w
SET "organizationId" = o."id"
FROM "Organization" o
WHERE o."userId" = w."ownerId"
  AND w."organizationId" IS NULL;

-- Step 8: Handle any workspaces whose owner has no Organization
-- Create an Organization for them first, then an OrganizationMember
DO $$
DECLARE
    rec RECORD;
    new_org_id TEXT;
BEGIN
    FOR rec IN
        SELECT DISTINCT w."ownerId"
        FROM "Workspace" w
        WHERE w."organizationId" IS NULL
          AND w."ownerId" IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM "Organization" o WHERE o."userId" = w."ownerId"
          )
    LOOP
        new_org_id := gen_random_uuid()::text;

        INSERT INTO "Organization" ("id", "name", "seatCount", "billingStatus", "createdAt", "updatedAt")
        VALUES (new_org_id, 'My Organization', 1, 'none', NOW(), NOW());

        INSERT INTO "OrganizationMember" ("id", "organizationId", "userId", "role", "createdAt", "updatedAt")
        VALUES (gen_random_uuid()::text, new_org_id, rec."ownerId", 'owner', NOW(), NOW())
        ON CONFLICT ("organizationId", "userId") DO NOTHING;

        UPDATE "Workspace"
        SET "organizationId" = new_org_id
        WHERE "ownerId" = rec."ownerId"
          AND "organizationId" IS NULL;
    END LOOP;
END $$;

-- Step 9: Make organizationId NOT NULL now that all rows are populated
ALTER TABLE "Workspace" ALTER COLUMN "organizationId" SET NOT NULL;

-- Step 10: Add index and foreign key for Workspace.organizationId
CREATE INDEX IF NOT EXISTS "Workspace_organizationId_idx" ON "Workspace"("organizationId");
ALTER TABLE "Workspace" ADD CONSTRAINT "Workspace_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Step 11: Drop old columns and constraints
-- Drop the old foreign key from Workspace.ownerId (if it exists)
ALTER TABLE "Workspace" DROP CONSTRAINT IF EXISTS "Workspace_ownerId_fkey";
ALTER TABLE "Workspace" DROP COLUMN IF EXISTS "ownerId";

-- Drop the old foreign key and unique constraint from Organization.userId (if it exists)
ALTER TABLE "Organization" DROP CONSTRAINT IF EXISTS "Organization_userId_fkey";
DROP INDEX IF EXISTS "Organization_userId_key";
ALTER TABLE "Organization" DROP COLUMN IF EXISTS "userId";

-- Step 12: Verify migration
-- These should return 0 rows if everything migrated correctly
-- SELECT COUNT(*) FROM "Workspace" WHERE "organizationId" IS NULL;
-- SELECT COUNT(*) FROM "Organization" o WHERE NOT EXISTS (SELECT 1 FROM "OrganizationMember" om WHERE om."organizationId" = o."id" AND om."role" = 'owner');
