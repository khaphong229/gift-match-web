'use client';

/* oxlint-disable react/react-compiler */
import { useRef } from 'react';
import { Provider } from 'react-redux';
import type { AppStore } from './store';
import { makeStore } from './store';

/**
 * Client-side Redux provider that ensures single store instance across client renders.
 *
 * @param props - Component props containing React children.
 * @returns Provider wrapping children with Redux store context.
 */
export const StoreProvider = (props: { children: React.ReactNode }) => {
  const storeRef = useRef<AppStore | null>(null);

  storeRef.current ??= makeStore();

  return <Provider store={storeRef.current}>{props.children}</Provider>;
};
