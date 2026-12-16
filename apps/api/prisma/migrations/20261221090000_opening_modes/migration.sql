ALTER TYPE "CommissionOpeningEndMode" ADD VALUE 'TIME_LIMIT';
ALTER TYPE "CommissionOpeningEndMode" ADD VALUE 'SLOT_CAP_OR_TIME';
ALTER TYPE "ProcessType" ADD VALUE 'COMMISSION_OPENING_OPEN';
ALTER TYPE "ProcessType" ADD VALUE 'COMMISSION_OPENING_CLOSE';

CREATE TYPE "CommissionOpeningCloseReason" AS ENUM ('MANUAL', 'SLOTS', 'TIME');

-- Renamed, not dropped: existing slot-cap end times are kept as closesAt.
ALTER TABLE "CommissionOpening" RENAME COLUMN "slotCapEndsAt" TO "closesAt";
ALTER TABLE "CommissionOpening" ADD COLUMN "closeReason" "CommissionOpeningCloseReason";
ALTER TABLE "CommissionOpening" ADD COLUMN "declinedAtClose" INTEGER NOT NULL DEFAULT 0;
