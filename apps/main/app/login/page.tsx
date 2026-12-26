"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { loginCustomerSchema } from "@/lib/validations/auth";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    const validation = loginCustomerSchema.safeParse({
      identifier: formData.get("identifier"),
      password: formData.get("password"),
    });

    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Invalid information.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Login failed.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="register-page">
      <div className="register-intro">
        <span className="register-eyebrow">
          WELCOME BACK
        </span>

        <h1>
          Your next journey
          <span> starts here.</span>
        </h1>

        <p>
          Log in to Trip Bazar BD to manage your travel inquiries,
          quotations, and bookings.
        </p>

        <div className="register-highlights">
          <div>
            <strong>01</strong>
            <span>Access your travel inquiries</span>
          </div>

          <div>
            <strong>02</strong>
            <span>Review your quotations</span>
          </div>

          <div>
            <strong>03</strong>
            <span>Track your bookings</span>
          </div>
        </div>

        <span className="register-decoration" aria-hidden="true">
          TB
        </span>
      </div>

      <div className="register-panel">
        <div className="register-card">
          <div className="register-card-heading">
            <span>YOUR ACCOUNT</span>
            <h2>Welcome back</h2>
            <p>
              Enter your email or phone number and password to continue.
            </p>
          </div>

          <form className="register-form" onSubmit={handleSubmit}>
            <div className="register-field">
              <label htmlFor="identifier">
                Email address or phone number
              </label>

              <input
                id="identifier"
                name="identifier"
                type="text"
                placeholder="Enter your email or phone"
                autoComplete="username"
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
                placeholder="Enter your password"
                autoComplete="current-password"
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
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="register-login">
            Don&apos;t have an account?{" "}
            <Link href="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
