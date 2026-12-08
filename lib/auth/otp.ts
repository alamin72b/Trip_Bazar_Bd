import { chainStreams } from "next/dist/server/app-render/stream-ops.web";
import {
    createHmac,
    randomInt,
    timingSafeEqual,
} from "node:crypto";
export function generateOtp(): string {
    return randomInt (0,1_000_000).toString().padStart(6, "0");
}

export function hashOtp (otp: string): string {
    const secret = process.env.OTP_HMAC_SECRET;
    if (!secret) {
        throw new Error ("OTP_HMAC_SECRET is not configured");
    }

    return createHmac("sha256", secret).update(otp).digest("hex");
}

export function verifyOtpHash(
    otp: string,
    storedHash: string
): boolean {
     if (!/^[0-9a-f]{64}$/i.test(storedHash)) {
        return false;
    }
    const calculatedHash = hashOtp(otp);

    const calculatedBuffer = Buffer.from(calculatedHash, "hex");
    const storedBuffer = Buffer.from(storedHash, "hex");

    return timingSafeEqual(calculatedBuffer, storedBuffer);
}