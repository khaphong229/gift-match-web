'use client';

import {
  addCoins as addCoinsAction,
  loginAsMockUser,
  logout as logoutAction,
  markAllNotificationsAsRead,
  toggleMockAuth,
  updateCoinBalance as updateCoinBalanceAction,
} from '@/features/auth/slices/authSlice';
import type { AuthNotification, AuthUser } from '@/features/auth/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

export type UseAuthReturn = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isDevMock: boolean;
  notifications: AuthNotification[];
  login: () => void;
  logout: () => void;
  toggleAuth: () => void;
  addCoins: (amount: number) => void;
  setCoins: (amount: number) => void;
  readAllNotifications: () => void;
};

/**
 * Custom hook providing centralized access to authentication state and mock simulation controls.
 *
 * @returns Object containing user state, flags, and authentication control actions.
 */
export const useAuth = (): UseAuthReturn => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  return {
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    isDevMock: auth.isDevMock,
    notifications: auth.notifications,
    login: () => {
      dispatch(loginAsMockUser());
    },
    logout: () => {
      dispatch(logoutAction());
    },
    toggleAuth: () => {
      dispatch(toggleMockAuth());
    },
    addCoins: (amount: number) => {
      dispatch(addCoinsAction(amount));
    },
    setCoins: (amount: number) => {
      dispatch(updateCoinBalanceAction(amount));
    },
    readAllNotifications: () => {
      dispatch(markAllNotificationsAsRead());
    },
  };
};
