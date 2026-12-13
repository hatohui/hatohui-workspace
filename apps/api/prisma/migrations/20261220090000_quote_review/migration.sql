ALTER TYPE "ProcessType" ADD VALUE 'COMMISSION_ORDER_DRAFT';
ALTER TYPE "AiSuggestionKind" ADD VALUE 'ORDER_DRAFT';

ALTER TABLE "AiSuggestion" ADD COLUMN "commissionId" TEXT;
ALTER TABLE "AiSuggestion" ADD CONSTRAINT "AiSuggestion_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "AiSuggestion_commissionId_createdAt_idx" ON "AiSuggestion"("commissionId", "createdAt");

ALTER TABLE "CommissionDetail" ADD COLUMN "quoteAgreedAt" TIMESTAMP(3);
ALTER TABLE "CommissionPayment" ADD COLUMN "label" TEXT;
