-- Rename existing verification columns.
-- This preserves all existing verification timestamps.
ALTER TABLE "Customer"
RENAME COLUMN "emailVerficationAt" TO "emailVerifiedAt";

ALTER TABLE "Customer"
RENAME COLUMN "phoneVerficationAt" TO "phoneVerifiedAt";

-- Make email and phone optional.
ALTER TABLE "Customer"
ALTER COLUMN "email" DROP NOT NULL;

ALTER TABLE "Customer"
ALTER COLUMN "phone" DROP NOT NULL;

-- Require at least one contact method.
ALTER TABLE "Customer"
ADD CONSTRAINT "Customer_email_or_phone_required"
CHECK (
    "email" IS NOT NULL OR "phone" IS NOT NULL
);