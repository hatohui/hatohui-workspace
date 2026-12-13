-- AlterEnum
ALTER TYPE "ProcessType" ADD VALUE 'COMMISSION_DECLINE_EMAIL';

-- AlterTable
ALTER TABLE "CommissionDetail" ADD COLUMN "declineEmailSentAt" TIMESTAMP(3);
