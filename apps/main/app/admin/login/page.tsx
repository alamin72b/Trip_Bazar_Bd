import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

import { verifyStaffSession } from '@/lib/auth/verify-staff-session';
import { AdminLoginForm } from '@/components/admin/admin-login-form';

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;

  if (token) {
    const result = await verifyStaffSession(token);

    if (result.status === 'VALID') {
      redirect('/admin');
    }
  }

  return (
    <main>
      <AdminLoginForm />
    </main>
  );
}
