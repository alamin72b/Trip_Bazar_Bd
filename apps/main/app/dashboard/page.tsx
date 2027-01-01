import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@trip-bazar/auth";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { verifySession } from "@/lib/auth/verify-session";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login");
  }

  const result = await verifySession(token);

  if (result.status !== "VALID" || result.accountType !== "CUSTOMER") {
    redirect("/login");
  }

  const customer = result.account;

  return (
    <main className="customer-dashboard">
      <header className="dashboard-header">
        <div>
          <span className="register-eyebrow">CUSTOMER PORTAL</span>
          <h1>Welcome, {customer.fullName}!</h1>
          <p>Manage your travel activities from one place.</p>
        </div>

      </header>

      <section className="dashboard-profile">
        <h2>Your profile</h2>

        <ProfileForm initialFullName={customer.fullName} />

        <div className="dashboard-contact-row">
          <strong>Email address</strong>
          <p>{customer.email}</p>
        </div>

        <div className="dashboard-contact-row">
          <strong>Phone number</strong>
          <p>{customer.phone}</p>
        </div>
      </section>

      <section className="dashboard-services">
        <h2>Your travel activities</h2>

        <div className="dashboard-grid">
          <article>
            <h3>My inquiries</h3>
            <p>View and manage your travel inquiries.</p>
            <span>Coming soon</span>
          </article>

          <article>
            <h3>My quotations</h3>
            <p>Review quotations prepared by Trip Bazar BD.</p>
            <span>Coming soon</span>
          </article>

          <article>
            <h3>My bookings</h3>
            <p>Track your travel booking status.</p>
            <span>Coming soon</span>
          </article>
        </div>
      </section>

      <Link href="/" className="dashboard-home-link">
        Back to website
      </Link>
    </main>
  );
}
