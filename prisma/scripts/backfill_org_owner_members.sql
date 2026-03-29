-- Backfill missing owner memberships for organizations in post-restructure schema.
--
-- Assumptions:
-- - "Organization" has no "userId" column anymore.
-- - "Workspace" rows point to organizations via "organizationId".
-- - Many-to-many workspace users are stored in Prisma join table "_WorkspaceUsers".
-- - Join columns may be oriented either as (A=userId, B=workspaceId) or swapped,
--   so this script safely supports both.

WITH candidate_members AS (
  SELECT DISTINCT o."id" AS "organizationId", wu."A" AS "userId"
  FROM "Organization" o
  JOIN "Workspace" w ON w."organizationId" = o."id"
  JOIN "_WorkspaceUsers" wu ON wu."B" = w."id"
  JOIN "User" u ON u."id" = wu."A"

  UNION

  SELECT DISTINCT o."id" AS "organizationId", wu."B" AS "userId"
  FROM "Organization" o
  JOIN "Workspace" w ON w."organizationId" = o."id"
  JOIN "_WorkspaceUsers" wu ON wu."A" = w."id"
  JOIN "User" u ON u."id" = wu."B"
),
one_owner_per_org AS (
  SELECT "organizationId", MIN("userId") AS "userId"
  FROM candidate_members
  GROUP BY "organizationId"
),
inserted AS (
  INSERT INTO "OrganizationMember" ("id", "organizationId", "userId", "role", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text, x."organizationId", x."userId", 'owner', NOW(), NOW()
  FROM one_owner_per_org x
  WHERE NOT EXISTS (
    SELECT 1
    FROM "OrganizationMember" om
    WHERE om."organizationId" = x."organizationId"
      AND om."role" = 'owner'
  )
  ON CONFLICT ("organizationId", "userId") DO NOTHING
  RETURNING 1
)
SELECT
  (SELECT COUNT(*) FROM inserted) AS inserted_owner_memberships,
  (SELECT COUNT(*)
   FROM "Organization" o
   WHERE NOT EXISTS (
     SELECT 1
     FROM "OrganizationMember" om
     WHERE om."organizationId" = o."id"
       AND om."role" = 'owner'
   )) AS organizations_still_missing_owner;
