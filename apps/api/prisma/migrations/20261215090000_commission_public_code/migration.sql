-- Short public code shown on the queue. Unlike accessCode it opens nothing.
ALTER TABLE "Commission" ADD COLUMN "publicCode" TEXT;

DO $$
DECLARE
  r RECORD;
  candidate TEXT;
BEGIN
  FOR r IN SELECT "id", "artistId" FROM "Commission" ORDER BY "createdAt" LOOP
    LOOP
      candidate := (
        SELECT string_agg(chr(65 + floor(random() * 26)::int), '')
        FROM generate_series(1, 6)
      );
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM "Commission"
        WHERE "artistId" = r."artistId" AND "publicCode" = candidate
      );
    END LOOP;
    UPDATE "Commission" SET "publicCode" = candidate WHERE "id" = r."id";
  END LOOP;
END $$;

ALTER TABLE "Commission" ALTER COLUMN "publicCode" SET NOT NULL;

CREATE UNIQUE INDEX "Commission_artistId_publicCode_key" ON "Commission"("artistId", "publicCode");
