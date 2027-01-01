import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { SESSION_COOKIE_NAME } from '@trip-bazar/auth';
import { verifyStaffSession } from '@/lib/auth/verify-staff-session';

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    redirect('/admin/login');
  }

  const result = await verifyStaffSession(token);

  if (result.status !== 'VALID') {
    redirect('/admin/login');
  }

  const staff = result.account;

  return (
    <main>
      <header>
        <span>TRIP BAZAR BD</span>
        <h1>Admin Dashboard</h1>
        <p>Welcome, {staff.fullName}.</p>
      </header>

      <section>
        <h2>Administration</h2>
        <p>You are logged in as an active staff member.</p>
        <p>Email: {staff.email}</p>
      </section>
    </main>
  );
}
