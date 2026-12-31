ALTER TABLE "VerificationChallenge"
ADD CONSTRAINT "VerificationChallenge_attempts_max_check"
CHECK ("attempts" <= 5);

ALTER TABLE "VerificationChallenge"
ADD CONSTRAINT "VerificationChallenge_purpose_channel_check"
CHECK (
    ("purpose" = 'EMAIL_VERIFICATION' AND "channel" = 'EMAIL')
    OR
    ("purpose" = 'PHONE_VERIFICATION' AND "channel" = 'SMS')
    OR
    ("purpose" = 'PASSWORD_RESET')
);

ALTER TABLE "VerificationChallenge"
ADD CONSTRAINT "VerificationChallenge_single_completion_check"
CHECK (
    NOT (
        "consumedAt" IS NOT NULL
        AND "invalidatedAt" IS NOT NULL
    )
);