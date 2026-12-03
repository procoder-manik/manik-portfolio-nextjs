import { redirect } from 'next/navigation';
import Shell from '@/components/admin/Shell';
import { getAdmin } from '@/lib/server-auth';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };
export default async function AdminLayout({ children }) {
  const admin = await getAdmin();
  // A session that is no longer valid (password changed, user blocked or removed) goes back to the sign-in page.
  if (!admin) redirect('/admin/login');
  return <Shell role={admin.role || 'administrator'} name={admin.name || ''}>{children}</Shell>;
}
