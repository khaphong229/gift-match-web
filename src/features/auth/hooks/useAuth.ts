/**
 * Custom Hook useAuth cung cấp giao diện truy cập tập trung vào Redux auth state.
 */

'use client';

import {
  addCoins as addCoinsAction,
  clearAuthError as clearAuthErrorAction,
  loginWithEmail as loginWithEmailAction,
  loginWithGoogle as loginWithGoogleAction,
  logout as logoutAction,
  markAllNotificationsAsRead,
  registerWithEmail as registerWithEmailAction,
  resendRegisterOtp as resendRegisterOtpAction,
  setPendingEmail as setPendingEmailAction,
  updateCoinBalance as updateCoinBalanceAction,
  verifyRegisterOtp as verifyRegisterOtpAction,
} from '@/features/auth/slices/authSlice';
import type {
  AuthNotification,
  AuthUser,
  GoogleLoginPayload,
  LoginPayload,
  LoginResult,
  RegisterPayload,
  ResendOtpPayload,
  VerifyOtpPayload,
} from '@/features/auth/types';
import { isAdminUser } from '@/features/auth/utils/roleUtils';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

export type UseAuthReturn = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  notifications: AuthNotification[];
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
  pendingEmail: string | null;
  loginWithEmail: (payload: LoginPayload) => Promise<LoginResult>;
  loginWithGoogle: (payload: GoogleLoginPayload) => Promise<LoginResult>;
  registerWithEmail: (payload: RegisterPayload) => Promise<boolean>;
  verifyRegisterOtp: (payload: VerifyOtpPayload) => Promise<LoginResult>;
  resendRegisterOtp: (payload: ResendOtpPayload) => Promise<LoginResult>;
  setPendingEmail: (email: string | null) => void;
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
    isAdmin: isAdminUser(auth.user),
    notifications: auth.notifications,
    status: auth.status,
    errorMessage: auth.errorMessage,
    pendingEmail: auth.pendingEmail,
    loginWithEmail: async (payload: LoginPayload): Promise<LoginResult> => {
      const result = await dispatch(loginWithEmailAction(payload));
      // oxlint-disable-next-line unicorn/prefer-regexp-test
      if (loginWithEmailAction.fulfilled.match(result)) {
        return {
          success: true,
          message: result.payload.message ?? 'Đăng nhập thành công',
          user: result.payload.user,
        };
      }
      return {
        success: false,
        message: result.payload?.message ?? 'Đăng nhập thất bại',
        errorCode: result.payload?.code,
      };
    },
    loginWithGoogle: async (payload: GoogleLoginPayload): Promise<LoginResult> => {
      const result = await dispatch(loginWithGoogleAction(payload));
      // oxlint-disable-next-line unicorn/prefer-regexp-test
      if (loginWithGoogleAction.fulfilled.match(result)) {
        return {
          success: true,
          message: result.payload.message ?? 'Đăng nhập Google thành công',
          user: result.payload.user,
        };
      }
      return {
        success: false,
        message: typeof result.payload === 'string' ? result.payload : 'Đăng nhập Google thất bại',
      };
    },
    registerWithEmail: async (payload: RegisterPayload) => {
      const result = await dispatch(registerWithEmailAction(payload));
      return registerWithEmailAction.fulfilled.match(result);
    },
    verifyRegisterOtp: async (payload: VerifyOtpPayload) => {
      const result = await dispatch(verifyRegisterOtpAction(payload));
      if (result.meta.requestStatus === 'rejected') {
        return {
          success: false,
          message: typeof result.payload === 'string' ? result.payload : undefined,
        };
      }
      return { success: true };
    },
    resendRegisterOtp: async (payload: ResendOtpPayload) => {
      const result = await dispatch(resendRegisterOtpAction(payload));
      if (result.meta.requestStatus === 'rejected') {
        return {
          success: false,
          message: typeof result.payload === 'string' ? result.payload : undefined,
        };
      }
      return { success: true };
    },
    setPendingEmail: (email: string | null) => {
      dispatch(setPendingEmailAction(email));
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
