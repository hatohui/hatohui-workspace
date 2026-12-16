-- Artist terms with versions (#111) and the version each order accepted (#112)
CREATE TABLE "ArtistTerms" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "commissionTypeId" TEXT,
    "currentVersionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArtistTerms_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ArtistTermsVersion" (
    "id" TEXT NOT NULL,
    "termsId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "sections" JSONB NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArtistTermsVersion_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Commission" ADD COLUMN "termsVersionId" TEXT,
ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "ArtistTerms_currentVersionId_key" ON "ArtistTerms"("currentVersionId");
CREATE UNIQUE INDEX "ArtistTerms_artistId_commissionTypeId_key" ON "ArtistTerms"("artistId", "commissionTypeId");
-- Postgres treats NULLs as distinct, so the default terms need their own index.
CREATE UNIQUE INDEX "ArtistTerms_artistId_default_key" ON "ArtistTerms"("artistId") WHERE "commissionTypeId" IS NULL;
CREATE UNIQUE INDEX "ArtistTermsVersion_termsId_number_key" ON "ArtistTermsVersion"("termsId", "number");

ALTER TABLE "Commission" ADD CONSTRAINT "Commission_termsVersionId_fkey" FOREIGN KEY ("termsVersionId") REFERENCES "ArtistTermsVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ArtistTerms" ADD CONSTRAINT "ArtistTerms_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ArtistTerms" ADD CONSTRAINT "ArtistTerms_commissionTypeId_fkey" FOREIGN KEY ("commissionTypeId") REFERENCES "CommissionType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ArtistTerms" ADD CONSTRAINT "ArtistTerms_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES "ArtistTermsVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ArtistTermsVersion" ADD CONSTRAINT "ArtistTermsVersion_termsId_fkey" FOREIGN KEY ("termsId") REFERENCES "ArtistTerms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
