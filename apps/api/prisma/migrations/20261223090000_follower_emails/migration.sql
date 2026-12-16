-- Follower email when an opening starts (#99)
ALTER TYPE "ProcessType" ADD VALUE 'COMMISSION_FOLLOWERS_EMAIL';

ALTER TABLE "CommissionOpening" ADD COLUMN "followersNotifiedAt" TIMESTAMP(3);

ALTER TABLE "CommissionFollower" ADD COLUMN "lastNotifiedOpeningId" TEXT;

-- Openings already open before this change are treated as announced, so
-- nobody gets a late email for them.
UPDATE "CommissionOpening" SET "followersNotifiedAt" = now()
WHERE status IN ('OPEN', 'CLOSED');

INSERT INTO "SystemParameters" (id, type, scope, value, "updatedAt") VALUES
  ('followers_batchsize', 'art.followers.batchsize', 'ART', '50', now())
ON CONFLICT ("type", "scope") DO NOTHING;
