
import Link from "next/link";

export default function RegisterPage() {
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

          <form className="register-form">
            <div className="register-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                required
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
              />
            </div>

            <button type="button" className="register-submit">
              Create account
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
