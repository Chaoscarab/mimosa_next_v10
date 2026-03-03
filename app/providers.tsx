'use client';

import { ReactNode, useRef } from 'react';
import { SessionProvider } from 'next-auth/react';
import { Provider } from 'react-redux';
import { makeStore, type AppStore } from '@/lib/redux/store';

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }
  return (
    <Provider store={storeRef.current}>
      <SessionProvider>{children}</SessionProvider>
    </Provider>
  );
}
