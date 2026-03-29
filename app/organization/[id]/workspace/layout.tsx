import { ReactNode } from 'react';
import { SocketProvider } from '@/lib/socket/SocketProvider';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  return (
    <SocketProvider>
      {children}
    </SocketProvider>
  );
}
