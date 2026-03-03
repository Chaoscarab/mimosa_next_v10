import { ReactNode } from 'react';
import { requireAuth } from '@/lib/auth-server';
import { SocketProvider } from '@/lib/socket/SocketProvider';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  await requireAuth();
  return <SocketProvider>{children}</SocketProvider>;
}
