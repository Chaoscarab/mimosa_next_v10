-- CreateTable
CREATE TABLE "llm_outreach" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "business_provider_id" TEXT,
    "outreachDone" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "llm_outreach_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpeoplesearch_llmoutreach" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "peopleSearchId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cpeoplesearch_llmoutreach_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "snpeoplesearch_llmoutreach" (
    "id" TEXT NOT NULL,
    "mediaAccountId" TEXT NOT NULL,
    "peopleSearchId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "snpeoplesearch_llmoutreach_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "llm_outreach_workerId_idx" ON "llm_outreach"("workerId");

-- CreateIndex
CREATE INDEX "llm_outreach_outreachDone_idx" ON "llm_outreach"("outreachDone");

-- CreateIndex
CREATE INDEX "cpeoplesearch_llmoutreach_mediaAccountId_idx" ON "cpeoplesearch_llmoutreach"("mediaAccountId");

-- CreateIndex
CREATE INDEX "cpeoplesearch_llmoutreach_peopleSearchId_idx" ON "cpeoplesearch_llmoutreach"("peopleSearchId");

-- CreateIndex
CREATE INDEX "snpeoplesearch_llmoutreach_mediaAccountId_idx" ON "snpeoplesearch_llmoutreach"("mediaAccountId");

-- CreateIndex
CREATE INDEX "snpeoplesearch_llmoutreach_peopleSearchId_idx" ON "snpeoplesearch_llmoutreach"("peopleSearchId");

-- AddForeignKey
ALTER TABLE "cpeoplesearch_llmoutreach" ADD CONSTRAINT "cpeoplesearch_llmoutreach_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpeoplesearch_llmoutreach" ADD CONSTRAINT "cpeoplesearch_llmoutreach_peopleSearchId_fkey" FOREIGN KEY ("peopleSearchId") REFERENCES "cpeoplesearch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch_llmoutreach" ADD CONSTRAINT "snpeoplesearch_llmoutreach_mediaAccountId_fkey" FOREIGN KEY ("mediaAccountId") REFERENCES "MediaAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snpeoplesearch_llmoutreach" ADD CONSTRAINT "snpeoplesearch_llmoutreach_peopleSearchId_fkey" FOREIGN KEY ("peopleSearchId") REFERENCES "snpeoplesearch"("id") ON DELETE CASCADE ON UPDATE CASCADE;