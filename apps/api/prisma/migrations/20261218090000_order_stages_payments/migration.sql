-- AlterEnum
ALTER TYPE "CommissionStatus" ADD VALUE 'IN_PROGRESS';

-- AlterTable
ALTER TABLE "Commission" ADD COLUMN     "currentStageId" TEXT;

-- CreateTable
CREATE TABLE "CommissionStage" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "days" INTEGER,
    "position" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3),
    "doneAt" TIMESTAMP(3),
    "skipped" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionPayment" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "stageId" TEXT,
    "stageKey" TEXT NOT NULL,
    "mode" "PaymentAmountMode" NOT NULL,
    "value" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "paidAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommissionStage_commissionId_position_idx" ON "CommissionStage"("commissionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CommissionStage_commissionId_key_key" ON "CommissionStage"("commissionId", "key");

-- CreateIndex
CREATE INDEX "CommissionPayment_commissionId_position_idx" ON "CommissionPayment"("commissionId", "position");

-- AddForeignKey
ALTER TABLE "CommissionStage" ADD CONSTRAINT "CommissionStage_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "CommissionStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

