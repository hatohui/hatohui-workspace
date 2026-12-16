-- AlterTable
ALTER TABLE "OrderForm" ADD COLUMN     "exampleTag" TEXT,
ADD COLUMN     "examplesHidden" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "OrderFormChoice" ADD COLUMN     "exampleTag" TEXT;
