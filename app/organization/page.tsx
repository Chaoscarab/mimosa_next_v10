import { redirect } from 'next/navigation';

// The organization page is now the dashboard (/).
// Organization-specific pages live under /organization/[id]/.
export default function OrganizationPage() {
  redirect('/');
}
