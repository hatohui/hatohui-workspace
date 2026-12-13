-- CreateEnum
CREATE TYPE "PaymentAmountMode" AS ENUM ('PERCENT', 'FIXED');

-- CreateTable
CREATE TABLE "ArtistStage" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "commissionTypeId" TEXT,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "days" INTEGER,
    "position" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArtistStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentPolicyStep" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "commissionTypeId" TEXT,
    "stageKey" TEXT NOT NULL,
    "mode" "PaymentAmountMode" NOT NULL,
    "amount" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentPolicyStep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArtistStage_artistId_commissionTypeId_idx" ON "ArtistStage"("artistId", "commissionTypeId");

-- CreateIndex
CREATE INDEX "PaymentPolicyStep_artistId_commissionTypeId_idx" ON "PaymentPolicyStep"("artistId", "commissionTypeId");

-- AddForeignKey
ALTER TABLE "ArtistStage" ADD CONSTRAINT "ArtistStage_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtistStage" ADD CONSTRAINT "ArtistStage_commissionTypeId_fkey" FOREIGN KEY ("commissionTypeId") REFERENCES "CommissionType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentPolicyStep" ADD CONSTRAINT "PaymentPolicyStep_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentPolicyStep" ADD CONSTRAINT "PaymentPolicyStep_commissionTypeId_fkey" FOREIGN KEY ("commissionTypeId") REFERENCES "CommissionType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
