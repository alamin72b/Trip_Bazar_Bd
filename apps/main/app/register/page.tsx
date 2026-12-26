
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { registerCustomerSchema } from "@/lib/validations/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    const validation = registerCustomerSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      password: formData.get("password"),
    });

    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Invalid information.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Registration failed.");
        return;
      }

      sessionStorage.setItem(
        "trip-bazar-email-verification",
        JSON.stringify({
          email: result.data.customer.email,
          challengeId: result.data.verification.challengeId,
          expiresAt: result.data.verification.expiresAt,
        })
      );

      router.push("/verify-email");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="register-page">
      {/* Left editorial section */}
      <div className="register-intro">
        <span className="register-eyebrow">
          YOUR JOURNEY, BETTER CONNECTED
        </span>

        <h1>
          Every great journey
          <span> starts somewhere.</span>
        </h1>

        <p>
          Create your Trip Bazar BD account and keep your travel
          inquiries, quotations, and bookings together in one place.
        </p>

        <div className="register-highlights">
          <div>
            <strong>01</strong>
            <span>Manage your travel inquiries</span>
          </div>

          <div>
            <strong>02</strong>
            <span>Keep track of your quotations</span>
          </div>

          <div>
            <strong>03</strong>
            <span>Stay updated on your bookings</span>
          </div>
        </div>

        <span className="register-decoration" aria-hidden="true">
          TB
        </span>
      </div>

      {/* Right registration section */}
      <div className="register-panel">
        <div className="register-card">
          <div className="register-card-heading">
            <span>GET STARTED</span>
            <h2>Create your account</h2>
            <p>
              Enter your details to join Trip Bazar BD.
            </p>
          </div>

          <form className="register-form" onSubmit={handleSubmit}>
            <div className="register-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="phone">Phone number</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                placeholder="+8801XXXXXXXXX"
                autoComplete="tel"
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Create a password"
                autoComplete="new-password"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <p role="alert" className="register-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="register-login">
            Already have an account?{" "}
            <Link href="/login">Log in</Link>
          </p>

          <p className="register-terms">
            By creating an account, you agree to our{" "}
            <Link href="/terms">Terms of Service</Link> and{" "}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
