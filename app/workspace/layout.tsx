import { ReactNode } from 'react';
import { requireAuth } from '@/lib/auth-server';
import { SocketProvider } from '@/lib/socket/SocketProvider';
import Header from '@/components/header/Header';
import Breadcrumb from '@/components/header/components/Breadcrumb';
import BillingWarningBanner from '@/components/header/components/BillingWarningBanner';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const session = await requireAuth();

  const user = {
    id: session.user.id,
    first_name: session.user.first_name ?? session.user.name?.split(' ')[0] ?? null,
    last_name: session.user.last_name ?? session.user.name?.split(' ')[1] ?? null,
    email: session.user.email,
    image: session.user.image,
  };

  return (
    <SocketProvider>
      <Header user={user} variant="dashboard" currentPage="workspace" />
      <Breadcrumb />
      <BillingWarningBanner />
      {children}
    </SocketProvider>
  );
}
