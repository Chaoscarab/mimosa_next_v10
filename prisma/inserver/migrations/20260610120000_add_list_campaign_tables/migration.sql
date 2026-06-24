-- CreateTable
CREATE TABLE "list_campaign" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "list_campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "list_account" (
    "id" TEXT NOT NULL,
    "listCampaignId" TEXT NOT NULL,
    "linkedinUrl" TEXT NOT NULL,
    "sent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "list_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "list_campaign_outreach" (
    "id" TEXT NOT NULL,
    "listCampaignId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "sent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "list_campaign_outreach_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "list_campaign_workerId_idx" ON "list_campaign"("workerId");

-- CreateIndex
CREATE INDEX "list_campaign_active_scheduledDate_idx" ON "list_campaign"("active", "scheduledDate");

-- CreateIndex
CREATE INDEX "list_account_listCampaignId_idx" ON "list_account"("listCampaignId");

-- CreateIndex
CREATE INDEX "list_account_sent_idx" ON "list_account"("sent");

-- CreateIndex
CREATE UNIQUE INDEX "list_account_listCampaignId_linkedinUrl_key" ON "list_account"("listCampaignId", "linkedinUrl");

-- CreateIndex
CREATE INDEX "list_campaign_outreach_listCampaignId_idx" ON "list_campaign_outreach"("listCampaignId");

-- CreateIndex
CREATE INDEX "list_campaign_outreach_sent_idx" ON "list_campaign_outreach"("sent");

-- CreateIndex
CREATE UNIQUE INDEX "list_campaign_outreach_listCampaignId_profileId_key" ON "list_campaign_outreach"("listCampaignId", "profileId");

-- AddForeignKey
ALTER TABLE "list_campaign" ADD CONSTRAINT "list_campaign_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "list_account" ADD CONSTRAINT "list_account_listCampaignId_fkey" FOREIGN KEY ("listCampaignId") REFERENCES "list_campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "list_campaign_outreach" ADD CONSTRAINT "list_campaign_outreach_listCampaignId_fkey" FOREIGN KEY ("listCampaignId") REFERENCES "list_campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;