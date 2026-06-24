-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "hashed_password" TEXT,
    "image" TEXT,
    "friendCode" TEXT NOT NULL DEFAULT '0',
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'My Organization',
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "seatCount" INTEGER NOT NULL DEFAULT 1,
    "seatsPendingNextCycle" INTEGER,
    "billingStatus" TEXT NOT NULL DEFAULT 'none',
    "gracePeriodEnd" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("provider","providerAccountId")
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("identifier","token")
);

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Authenticator" (
    "credentialID" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "credentialPublicKey" TEXT NOT NULL,
    "counter" INTEGER NOT NULL,
    "credentialDeviceType" TEXT NOT NULL,
    "credentialBackedUp" BOOLEAN NOT NULL,
    "transports" TEXT,

    CONSTRAINT "Authenticator_pkey" PRIMARY KEY ("userId","credentialID")
);

-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceURL" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "publicIP" TEXT NOT NULL,
    "token" TEXT NOT NULL,

    CONSTRAINT "ServiceURL_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "processUrl" TEXT,
    "name" TEXT,
    "synced" BOOLEAN NOT NULL DEFAULT false,
    "invitesSentSynced" BOOLEAN NOT NULL DEFAULT false,
    "invitesReceivedSynced" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "subscriptionStatus" TEXT NOT NULL DEFAULT 'active',
    "cleanedCompleted" TIMESTAMP(3),

    CONSTRAINT "MediaAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiLimitsAndUsage" (
    "id" TEXT NOT NULL,
    "apiLabel" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "calls_made_day" INTEGER NOT NULL,
    "calls_made_week" INTEGER NOT NULL,
    "calls_made_month" INTEGER NOT NULL DEFAULT 0,
    "limit_day" INTEGER NOT NULL,
    "limit_set_day" INTEGER,
    "limit_week" INTEGER NOT NULL,
    "limit_set_week" INTEGER,
    "limit_month" INTEGER NOT NULL DEFAULT 0,
    "limit_set_month" INTEGER,
    "delay_min" INTEGER NOT NULL,
    "delay_max" INTEGER NOT NULL,
    "priority" INTEGER,
    "week_constraint" BOOLEAN NOT NULL DEFAULT false,
    "day_constraint" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiLimitsAndUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scheduled_posts" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "text" TEXT,
    "externalLink" VARCHAR(2048),
    "asOrganization" TEXT,
    "provider" VARCHAR(50) NOT NULL DEFAULT 'LINKEDIN',
    "postDate" TIMESTAMP(3),
    "timezone" VARCHAR(50),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "posted" TIMESTAMP(3),

    CONSTRAINT "scheduled_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_mentions" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "profileId" VARCHAR(255) NOT NULL,
    "isCompany" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "post_mentions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_files" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "filename" VARCHAR(500) NOT NULL,
    "fileSize" INTEGER,
    "mimeType" VARCHAR(100) NOT NULL,
    "s3Location" VARCHAR(1024) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_files" (
    "fileId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_files_pkey" PRIMARY KEY ("fileId","postId")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "worker_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "message" TEXT,
    "type" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "testaction" (
    "id" SERIAL NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "testaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpeoplesearch" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "keywords" TEXT,
    "industry" JSONB[],
    "location" JSONB[],
    "profile_language" JSONB[],
    "network_distance" INTEGER,
    "company" JSONB[],
    "past_company" JSONB[],
    "school" JSONB[],
    "service" JSONB[],
    "connection_of" JSONB[],
    "followers_of" JSONB[],
    "open_to" TEXT,
    "advanced_first_name" TEXT,
    "advanced_last_name" TEXT,
    "advanced_title" TEXT,
    "advanced_company" TEXT,
    "advanced_school" TEXT,
    "cursor" TEXT,
    "formState" TEXT,

    CONSTRAINT "cpeoplesearch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connectionmessage" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "messageText" TEXT NOT NULL,
    "wordCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connectionmessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpeoplesearch_connectionmessage" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "peopleSearchId" TEXT NOT NULL,
    "connectionMessageId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cpeoplesearch_connectionmessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "snpeoplesearch_connectionmessage" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "peopleSearchId" TEXT NOT NULL,
    "connectionMessageId" TEXT NOT NULL,
    "connectionMessageBId" TEXT,
    "useMessageB" BOOLEAN NOT NULL DEFAULT false,
    "scheduledDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedCount" INTEGER NOT NULL DEFAULT 0,
    "sentCountA" INTEGER NOT NULL DEFAULT 0,
    "sentCountB" INTEGER NOT NULL DEFAULT 0,
    "acceptedCountA" INTEGER NOT NULL DEFAULT 0,
    "acceptedCountB" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "snpeoplesearch_connectionmessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cursor" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "cursor" TEXT NOT NULL,

    CONSTRAINT "Cursor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invitation" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "inviteId" TEXT NOT NULL,
    "invitedUserId" TEXT NOT NULL,
    "invitedUserName" TEXT,
    "connectionMessageId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "peopleSearchId" TEXT,
    "campaignId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncidentTracker" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IncidentTracker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "snpeoplesearch" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "keywords" TEXT,
    "saved_search_id" TEXT,
    "location" JSONB,
    "industry" JSONB,
    "first_name" TEXT,
    "last_name" TEXT,
    "tenure" JSONB[],
    "groups" JSONB[],
    "school" JSONB,
    "profile_language" TEXT[],
    "company" JSONB,
    "company_headcount" JSONB[],
    "company_type" TEXT[],
    "company_location" JSONB,
    "tenure_at_company" JSONB[],
    "past_company" JSONB,
    "function" JSONB,
    "role" JSONB,
    "tenure_at_role" JSONB[],
    "seniority" JSONB,
    "past_role" JSONB,
    "following_your_company" BOOLEAN,
    "viewed_your_profile_recently" BOOLEAN,
    "network_distance" JSONB[],
    "connection_of" JSONB[],
    "past_colleague" BOOLEAN,
    "shared_experiences" BOOLEAN,
    "changed_jobs" BOOLEAN,
    "posted_on_linkedin" BOOLEAN,
    "mentioned_in_news" BOOLEAN,
    "persona" JSONB[],
    "account_lists" JSONB,
    "lead_lists" JSONB,
    "messaged_recently" BOOLEAN,
    "include_saved_leads" BOOLEAN,
    "include_saved_accounts" BOOLEAN,
    "cursor" TEXT,
    "formState" TEXT,

    CONSTRAINT "snpeoplesearch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_engagement_search" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keywords" TEXT,
    "sort_by" TEXT,
    "date_posted" TEXT,
    "content_type" TEXT,
    "posted_by" JSONB,
    "mentioning" JSONB,
    "author" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "formState" TEXT,
    "cursor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "post_engagement_search_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_context" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "textSample1" TEXT NOT NULL,
    "textSample2" TEXT NOT NULL,
    "textSample3" TEXT NOT NULL,
    "styleSummary" TEXT,
    "backgroundSummary" TEXT,
    "role" TEXT,
    "targetAudience" TEXT,
    "goals" TEXT,
    "achievements" TEXT,
    "articleSample" TEXT,
    "conversationSample" TEXT,
    "formState" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_context_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_WorkspaceUsers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_WorkspaceUsers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE INDEX "User_friendCode_idx" ON "User"("friendCode");

-- CreateIndex
CREATE UNIQUE INDEX "Organization_stripeCustomerId_key" ON "Organization"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Organization_stripeSubscriptionId_key" ON "Organization"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "Organization_stripeCustomerId_idx" ON "Organization"("stripeCustomerId");

-- CreateIndex
CREATE INDEX "Organization_billingStatus_idx" ON "Organization"("billingStatus");

-- CreateIndex
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");

-- CreateIndex
CREATE INDEX "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_code_key" ON "Referral"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Authenticator_credentialID_key" ON "Authenticator"("credentialID");

-- CreateIndex
CREATE INDEX "Workspace_organizationId_idx" ON "Workspace"("organizationId");

-- CreateIndex
CREATE INDEX "MediaAccount_workspaceId_idx" ON "MediaAccount"("workspaceId");

-- CreateIndex
CREATE INDEX "MediaAccount_provider_idx" ON "MediaAccount"("provider");

-- CreateIndex
CREATE INDEX "MediaAccount_synced_idx" ON "MediaAccount"("synced");

-- CreateIndex
CREATE UNIQUE INDEX "cpeoplesearch_name_mediaAccountId_key" ON "cpeoplesearch"("name", "mediaAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "connectionmessage_name_mediaAccountId_key" ON "connectionmessage"("name", "mediaAccountId");

-- CreateIndex
CREATE INDEX "Invitation_mediaAccountId_idx" ON "Invitation"("mediaAccountId");

-- CreateIndex
CREATE INDEX "Invitation_inviteId_idx" ON "Invitation"("inviteId");

-- CreateIndex
CREATE INDEX "Invitation_invitedUserId_idx" ON "Invitation"("invitedUserId");

-- CreateIndex
CREATE INDEX "Invitation_status_idx" ON "Invitation"("status");

-- CreateIndex
CREATE INDEX "Invitation_campaignId_idx" ON "Invitation"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_inviteId_mediaAccountId_key" ON "Invitation"("inviteId", "mediaAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_invitedUserId_mediaAccountId_key" ON "Invitation"("invitedUserId", "mediaAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "snpeoplesearch_name_mediaAccountId_key" ON "snpeoplesearch"("name", "mediaAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "post_engagement_search_name_mediaAccountId_key" ON "post_engagement_search"("name", "mediaAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "voice_context_mediaAccountId_key" ON "voice_context"("mediaAccountId");

-- CreateIndex
CREATE INDEX "_WorkspaceUsers_B_index" ON "_WorkspaceUsers"("B");

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Authenticator" ADD CONSTRAINT "Authenticator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workspace" ADD CONSTRAINT "Workspace_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAccount" ADD CONSTRAINT "MediaAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApiLimitsAndUsage" ADD CONSTRAINT "ApiLimitsAndUsage_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scheduled_posts" ADD CONSTRAINT "scheduled_posts_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_mentions" ADD CONSTRAINT "post_mentions_postId_fkey" FOREIGN KEY ("postId") REFERENCES "scheduled_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_files" ADD CONSTRAINT "account_files_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_files" ADD CONSTRAINT "post_files_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "account_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_files" ADD CONSTRAINT "post_files_postId_fkey" FOREIGN KEY ("postId") REFERENCES "scheduled_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "testaction" ADD CONSTRAINT "testaction_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpeoplesearch" ADD CONSTRAINT "cpeoplesearch_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connectionmessage" ADD CONSTRAINT "connectionmessage_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpeoplesearch_connectionmessage" ADD CONSTRAINT "cpeoplesearch_connectionmessage_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpeoplesearch_connectionmessage" ADD CONSTRAINT "cpeoplesearch_connectionmessage_peopleSearchId_fkey" FOREIGN KEY ("peopleSearchId") REFERENCES "cpeoplesearch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpeoplesearch_connectionmessage" ADD CONSTRAINT "cpeoplesearch_connectionmessage_connectionMessageId_fkey" FOREIGN KEY ("connectionMessageId") REFERENCES "connectionmessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch_connectionmessage" ADD CONSTRAINT "snpeoplesearch_connectionmessage_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch_connectionmessage" ADD CONSTRAINT "snpeoplesearch_connectionmessage_peopleSearchId_fkey" FOREIGN KEY ("peopleSearchId") REFERENCES "snpeoplesearch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch_connectionmessage" ADD CONSTRAINT "snpeoplesearch_connectionmessage_connectionMessageId_fkey" FOREIGN KEY ("connectionMessageId") REFERENCES "connectionmessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cursor" ADD CONSTRAINT "Cursor_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentTracker" ADD CONSTRAINT "IncidentTracker_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch" ADD CONSTRAINT "snpeoplesearch_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_engagement_search" ADD CONSTRAINT "post_engagement_search_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_context" ADD CONSTRAINT "voice_context_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_WorkspaceUsers" ADD CONSTRAINT "_WorkspaceUsers_A_fkey" FOREIGN KEY ("A") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_WorkspaceUsers" ADD CONSTRAINT "_WorkspaceUsers_B_fkey" FOREIGN KEY ("B") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

