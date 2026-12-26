import { sendOtpEmail } from "../apps/main/lib/email/resend.ts";

async function main() {
    const result = await sendOtpEmail(
        "alamin72b@gmail.com",
        "123456"
    );

    console.log("Email sent successfully!");
    console.log("Resend email ID:", result?.id);
}

main().catch((error) => {
    console.error("Email sending failed:", error.message);
    process.exitCode = 1;
});
