-- CreateTable
CREATE TABLE "CommissionMoreRequest" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "message" TEXT,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommissionMoreRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommissionMoreRequest_commissionId_handledAt_idx" ON "CommissionMoreRequest"("commissionId", "handledAt");

-- AddForeignKey
ALTER TABLE "CommissionMoreRequest" ADD CONSTRAINT "CommissionMoreRequest_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
