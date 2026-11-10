'use client';

/* oxlint-disable react/react-compiler */
import { useRef } from 'react';
import { Provider } from 'react-redux';
import { restoreSession } from '@/features/auth/slices/authSlice';
import type { AppStore } from './store';
import { makeStore } from './store';

/**
 * Client-side Redux provider that ensures single store instance across client renders
 * and rehydrates authenticated user state from browser storage.
 *
 * @param props - Component props containing React children.
 * @returns Provider wrapping children with Redux store context.
 */
export const StoreProvider = (props: { children: React.ReactNode }) => {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    storeRef.current = makeStore();
    if (typeof window !== 'undefined') {
      storeRef.current.dispatch(restoreSession());
    }
  }

  return <Provider store={storeRef.current}>{props.children}</Provider>;
};
