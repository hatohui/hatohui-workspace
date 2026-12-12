-- CreateEnum
CREATE TYPE "OrderFormStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "OrderFormFieldKind" AS ENUM ('SHORT_TEXT', 'LONG_TEXT', 'SINGLE_CHOICE', 'MULTI_CHOICE', 'CHECKBOX', 'NUMBER', 'DATE', 'IMAGES', 'CONTACT', 'GALLERY_CONSENT', 'TERMS');

-- CreateEnum
CREATE TYPE "OrderFormSystemKey" AS ENUM ('IDEA', 'CONTACT', 'REFERENCES', 'GALLERY_CONSENT', 'TERMS');

-- CreateTable
CREATE TABLE "OrderForm" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "commissionTypeId" TEXT,
    "status" "OrderFormStatus" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderForm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderFormField" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "kind" "OrderFormFieldKind" NOT NULL,
    "systemKey" "OrderFormSystemKey",
    "label" TEXT NOT NULL,
    "help" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "OrderFormField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderFormChoice" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "imageUrl" TEXT,
    "priceMode" "PriceMode" NOT NULL DEFAULT 'FIXED',
    "amount" INTEGER NOT NULL DEFAULT 0,
    "maxAmount" INTEGER,
    "position" INTEGER NOT NULL,

    CONSTRAINT "OrderFormChoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderForm_artistId_commissionTypeId_status_idx" ON "OrderForm"("artistId", "commissionTypeId", "status");

-- CreateIndex
CREATE INDEX "OrderFormField_formId_position_idx" ON "OrderFormField"("formId", "position");

-- CreateIndex
CREATE INDEX "OrderFormChoice_fieldId_position_idx" ON "OrderFormChoice"("fieldId", "position");

-- AddForeignKey
ALTER TABLE "OrderForm" ADD CONSTRAINT "OrderForm_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderForm" ADD CONSTRAINT "OrderForm_commissionTypeId_fkey" FOREIGN KEY ("commissionTypeId") REFERENCES "CommissionType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderFormField" ADD CONSTRAINT "OrderFormField_formId_fkey" FOREIGN KEY ("formId") REFERENCES "OrderForm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderFormChoice" ADD CONSTRAINT "OrderFormChoice_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "OrderFormField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

