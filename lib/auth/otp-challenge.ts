
import { prisma } from "@/lib/prisma";
import { generateOtp, hashOtp } from "./otp";

type AccountType = "CUSTOMER" | "STAFF";

type OtpPurpose =
    | "EMAIL_VERIFICATION"
    | "PHONE_VERIFICATION"
    | "PASSWORD_RESET";

type OtpChannel = "EMAIL" | "SMS";

type CreateOtpChallengeInput = {
    accountType: AccountType;
    accountId: string;
    purpose: OtpPurpose;
    channel: OtpChannel;
};

export async function createOtpChallenge(
    input: CreateOtpChallengeInput
) {
    // Validate the purpose and delivery channel.
    if (
        input.purpose === "EMAIL_VERIFICATION" &&
        input.channel !== "EMAIL"
    ) {
        throw new Error(
            "Email verification must use the EMAIL channel"
        );
    }

    if (
        input.purpose === "PHONE_VERIFICATION" &&
        input.channel !== "SMS"
    ) {
        throw new Error(
            "Phone verification must use the SMS channel"
        );
    }

    // Generate and hash the OTP.
    const otp = generateOtp();
    const codeHash = hashOtp(otp);

    // Set the expiration time to 10 minutes.
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Identify this account's specific OTP workflow.
    const lockKey = [
        input.accountType,
        input.accountId,
        input.purpose,
        input.channel,
    ].join(":");

    const result = await prisma.$transaction(async (tx) => {
        // Prevent simultaneous requests from creating
        // multiple valid challenges for the same workflow.
        await tx.$queryRaw`
            SELECT pg_advisory_xact_lock(
                hashtextextended(${lockKey}, 0)
            )
        `;

        const now = new Date();

        // Invalidate previous unused challenges.
        if (input.accountType === "CUSTOMER") {
            await tx.verificationChallenge.updateMany({
                where: {
                    customerId: input.accountId,
                    purpose: input.purpose,
                    channel: input.channel,
                    consumedAt: null,
                    invalidatedAt: null,
                },
                data: {
                    invalidatedAt: now,
                },
            });
        } else {
            await tx.verificationChallenge.updateMany({
                where: {
                    staffId: input.accountId,
                    purpose: input.purpose,
                    channel: input.channel,
                    consumedAt: null,
                    invalidatedAt: null,
                },
                data: {
                    invalidatedAt: now,
                },
            });
        }

        // Create the new challenge.
        const challenge = await tx.verificationChallenge.create({
            data: {
                ...(input.accountType === "CUSTOMER"
                    ? { customerId: input.accountId }
                    : { staffId: input.accountId }),
                purpose: input.purpose,
                channel: input.channel,
                codeHash,
                expiresAt,
            },
        });

        return challenge;
    });

    // Return the original OTP only to the server-side caller.
    return {
        challengeId: result.id,
        otp,
        expiresAt: result.expiresAt,
    };
}
