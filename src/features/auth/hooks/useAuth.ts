/**
 * Custom Hook useAuth cung cấp giao diện truy cập tập trung vào Redux auth state.
 */

'use client';

import {
  addCoins as addCoinsAction,
  clearAuthError as clearAuthErrorAction,
  loginWithEmail as loginWithEmailAction,
  logout as logoutAction,
  markAllNotificationsAsRead,
  updateCoinBalance as updateCoinBalanceAction,
} from '@/features/auth/slices/authSlice';
import type { AuthNotification, AuthUser, LoginPayload } from '@/features/auth/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

export type UseAuthReturn = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  notifications: AuthNotification[];
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
  loginWithEmail: (payload: LoginPayload) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
  addCoins: (amount: number) => void;
  setCoins: (amount: number) => void;
  readAllNotifications: () => void;
};

/**
 * Hook quản lý trạng thái xác thực và các hành động đăng nhập/đăng xuất.
 *
 * @returns Đối tượng chứa thông tin user, trạng thái xác thực và các hàm điều khiển.
 */
export const useAuth = (): UseAuthReturn => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  return {
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    notifications: auth.notifications,
    status: auth.status,
    errorMessage: auth.errorMessage,
    loginWithEmail: async (payload: LoginPayload) => {
      const result = await dispatch(loginWithEmailAction(payload));
      return loginWithEmailAction.fulfilled.match(result);
    },
    logout: () => {
      dispatch(logoutAction());
    },
    clearError: () => {
      dispatch(clearAuthErrorAction());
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
