import { ReactNode } from 'react';
import { requireAuth } from '@/lib/auth-server';
import Header from '@/components/header/Header';
import Breadcrumb from '@/components/header/components/Breadcrumb';
import BillingWarningBanner from '@/components/header/components/BillingWarningBanner';

interface OrganizationLayoutProps {
  children: ReactNode;
}

export default async function OrganizationLayout({ children }: OrganizationLayoutProps) {
  const session = await requireAuth();

  const user = {
    id: session.user.id,
    first_name: session.user.first_name ?? session.user.name?.split(' ')[0] ?? null,
    last_name: session.user.last_name ?? session.user.name?.split(' ')[1] ?? null,
    email: session.user.email,
    image: session.user.image,
  };

  return (
    <>
      <Header user={user} variant="dashboard" currentPage="organization" />
      <Breadcrumb items={[{ label: 'Dashboard', href: '/' }, { label: 'Organization' }]} />
      <BillingWarningBanner />
      {children}
    </>
  );
}
