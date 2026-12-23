
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type VerificationData = {
  email: string;
  challengeId: string;
  expiresAt: string;
};

export function VerifyEmailForm() {
  const [verification, setVerification] =
    useState<VerificationData | null>(null);

  const [loading, setLoading] = useState(true);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const [timeLeft, setTimeLeft] = useState(0);

  // Load verification details from sessionStorage.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const storedData = sessionStorage.getItem(
        "trip-bazar-email-verification"
      );

      if (storedData) {
        try {
          const parsedData = JSON.parse(storedData);

          if (
            typeof parsedData.email === "string" &&
            typeof parsedData.challengeId === "string" &&
            typeof parsedData.expiresAt === "string"
          ) {
            setVerification(parsedData);
          } else {
            sessionStorage.removeItem(
              "trip-bazar-email-verification"
            );
          }
        } catch {
          sessionStorage.removeItem(
            "trip-bazar-email-verification"
          );
        }
      }

      setLoading(false);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  // Update the countdown whenever the expiry time changes.
  useEffect(() => {
    if (!verification?.expiresAt) return;

    let intervalId: number | undefined;

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(verification.expiresAt).getTime() - Date.now()) /
            1000
        )
      );

      setTimeLeft(remaining);
    };

    const timeoutId = window.setTimeout(() => {
      updateCountdown();
      intervalId = window.setInterval(updateCountdown, 1000);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);

      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [verification?.expiresAt]);

  // Format seconds as MM:SS.
  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  // Verify the submitted OTP.
  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!verification || timeLeft <= 0) return;

    setError("");
    setVerifying(true);

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          challengeId: verification.challengeId,
          otp,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "OTP verification failed.");
        return;
      }

      setVerified(true);

      sessionStorage.removeItem(
        "trip-bazar-email-verification"
      );
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  // Request a new OTP.
  async function handleResend() {
    if (!verification || resending || verifying) return;

    setError("");
    setResendMessage("");
    setResending(true);

    try {
      const response = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          challengeId: verification.challengeId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to resend OTP.");
        return;
      }

      if (
        typeof result.data?.challengeId !== "string" ||
        typeof result.data?.expiresAt !== "string"
      ) {
        setError("Invalid response from the server. Please try again.");
        return;
      }

      const updatedVerification: VerificationData = {
        ...verification,
        challengeId: result.data.challengeId,
        expiresAt: result.data.expiresAt,
      };

      setVerification(updatedVerification);

      sessionStorage.setItem(
        "trip-bazar-email-verification",
        JSON.stringify(updatedVerification)
      );

      setOtp("");
      setResendMessage("A new verification code has been sent.");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setResending(false);
    }
  }

  if (loading) {
    return (
      <p className="verify-email-loading">
        Loading...
      </p>
    );
  }

  if (!verification) {
    return (
      <section className="verify-email-card">
        <h1>Verification details not found</h1>

        <p>
          Please register again to receive a verification code.
        </p>

        <Link href="/register" className="verify-email-link">
          Back to registration
        </Link>
      </section>
    );
  }

  if (verified) {
    return (
      <section className="verify-email-card">
        <div className="verify-email-icon">✓</div>

        <h1>Email verified successfully!</h1>

        <p>Your Trip Bazar BD account is now active.</p>

        <Link href="/login" className="verify-email-link">
          Continue to login
        </Link>
      </section>
    );
  }

  return (
    <section className="verify-email-card">
      <div className="verify-email-icon">
        <span aria-hidden="true">✉</span>
      </div>

      <div className="verify-email-heading">
        <span>EMAIL VERIFICATION</span>

        <h1>Verify your email</h1>

        <p>
          We&apos;ve sent a six-digit verification code to:
        </p>

        <strong>{verification.email}</strong>
      </div>

      <form
        className="verify-email-form"
        onSubmit={handleVerify}
      >
        <label htmlFor="otp">
          Verification code
        </label>

        <input
          id="otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          value={otp}
          onChange={(event) =>
            setOtp(event.target.value.replace(/\D/g, ""))
          }
        />

        {error && (
          <p className="verify-email-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={
            otp.length !== 6 ||
            verifying ||
            timeLeft === 0
          }
        >
          {verifying ? "Verifying..." : "Verify email"}
        </button>
      </form>

      <p className="verify-email-countdown">
        {timeLeft > 0
          ? `Code expires in ${formatTime(timeLeft)}`
          : "Your verification code has expired."}
      </p>

      <p className="verify-email-resend">
        Didn&apos;t receive the code?{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || verifying}
        >
          {resending ? "Sending..." : "Resend OTP"}
        </button>
      </p>

      {resendMessage && (
        <p className="verify-email-success" role="status">
          {resendMessage}
        </p>
      )}

      <p className="verify-email-back">
        <Link href="/register">
          Back to registration
        </Link>
      </p>
    </section>
  );
}
