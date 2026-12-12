-- AlterTable
ALTER TABLE "CommissionDetail" ADD COLUMN     "answers" JSONB,
ADD COLUMN     "formId" TEXT,
ADD COLUMN     "formVersion" INTEGER;

-- AddForeignKey
ALTER TABLE "CommissionDetail" ADD CONSTRAINT "CommissionDetail_formId_fkey" FOREIGN KEY ("formId") REFERENCES "OrderForm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

