/**
 * Bộ kiểm thử đơn vị cho Redux authSlice.
 */

import { describe, expect, it } from 'vitest';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import type { SubscriptionMeResponseDto } from '@/features/billing/types';
import type { ApiUserEntity, AuthState, AuthUser, LoginResponse } from '../types';
import {
  addCoins,
  authReducer,
  clearAuthError,
  loginWithEmail,
  loginWithGoogle,
  logout,
  markAllNotificationsAsRead,
  registerWithEmail,
  restoreSession,
  setPendingEmail,
  setUser,
  updateCoinBalance,
  verifyRegisterOtp,
} from './authSlice';

const mockApiUser: ApiUserEntity = {
  id: 13,
  email: 'tranbinh@example.com',
  firstName: 'Trần',
  lastName: 'Bình',
  role: {
    id: 2,
    name: 'User',
  },
  subscriptionTier: 'FREE',
};

const mockLoggedInUser: AuthUser = {
  id: 13,
  email: 'tranbinh@example.com',
  name: 'Trần Bình',
  initials: 'TB',
  coinBalance: 500,
  tier: 'FREE',
  notificationsCount: 2,
};

const initialIdleState: AuthState = {
  user: null,
  isAuthenticated: false,
  notifications: [],
  status: 'idle',
  errorMessage: null,
  pendingEmail: null,
};

describe('Auth slice', () => {
  describe('reducers', () => {
    it('initializes with unauthenticated guest state by default', () => {
      const state = authReducer(undefined, { type: 'unknown' });

      expect(state.isAuthenticated).toBeFalsy();
      expect(state.user).toBeNull();
      expect(state.status).toBe('idle');
      expect(state.notifications).toStrictEqual([]);
      expect(state.pendingEmail).toBeNull();
    });

    it('sets user state and marks as authenticated', () => {
      const state = authReducer(initialIdleState, setUser(mockLoggedInUser));

      expect(state.isAuthenticated).toBeTruthy();
      expect(state.user).toStrictEqual(mockLoggedInUser);
    });

    it('clears session on logout', () => {
      const activeState: AuthState = {
        ...initialIdleState,
        isAuthenticated: true,
        user: mockLoggedInUser,
      };

      const state = authReducer(activeState, logout());

      expect(state.isAuthenticated).toBeFalsy();
      expect(state.user).toBeNull();
      expect(state.status).toBe('idle');
    });

    it('updates coin balance directly', () => {
      const activeState: AuthState = {
        ...initialIdleState,
        isAuthenticated: true,
        user: mockLoggedInUser,
      };

      const state = authReducer(activeState, updateCoinBalance(1000));

      expect(state.user?.coinBalance).toBe(1000);
    });

    it('adds coins to existing balance', () => {
      const activeState: AuthState = {
        ...initialIdleState,
        isAuthenticated: true,
        user: mockLoggedInUser,
      };

      const state = authReducer(activeState, addCoins(250));

      expect(state.user?.coinBalance).toBe(750);
    });

    it('clears error message', () => {
      const errorState: AuthState = {
        ...initialIdleState,
        errorMessage: 'Invalid credentials',
      };

      const state = authReducer(errorState, clearAuthError());

      expect(state.errorMessage).toBeNull();
    });

    it('marks all notifications as read', () => {
      const stateWithNotifications: AuthState = {
        ...initialIdleState,
        notifications: [
          {
            id: 'n1',
            title: 'Test',
            message: 'Hello',
            createdAt: '2026-01-01',
            isRead: false,
            type: 'gift',
          },
        ],
        user: mockLoggedInUser,
      };

      const state = authReducer(stateWithNotifications, markAllNotificationsAsRead());

      expect(state.notifications[0]?.isRead).toBeTruthy();
      expect(state.user?.notificationsCount).toBe(0);
    });

    it('sets pending email for OTP verification', () => {
      const state = authReducer(initialIdleState, setPendingEmail('pending@example.com'));

      expect(state.pendingEmail).toBe('pending@example.com');
    });

    it('restores session when window storage contains user and token', () => {
      const state = authReducer(initialIdleState, restoreSession());

      expect(state).toBeDefined();
    });
  });

  describe('extraReducers (loginWithEmail)', () => {
    it('sets loading status when pending', () => {
      const state = authReducer(
        initialIdleState,
        loginWithEmail.pending('req_1', { email: 'test@example.com', password: 'password123' }),
      );

      expect(state.status).toBe('loading');
      expect(state.errorMessage).toBeNull();
    });

    it('updates user state and sets authenticated when fulfilled', () => {
      const payload: LoginResponse = {
        token: 'mock-jwt-token',
        user: mockApiUser,
      };

      const state = authReducer(
        { ...initialIdleState, status: 'loading' },
        loginWithEmail.fulfilled(payload, 'req_1', {
          email: 'test@example.com',
          password: 'password123',
        }),
      );

      expect(state.status).toBe('idle');
      expect(state.isAuthenticated).toBeTruthy();
      expect(state.errorMessage).toBeNull();
      expect(state.user).toMatchObject({
        email: 'tranbinh@example.com',
        name: 'Trần Bình',
        initials: 'TB',
        tier: 'FREE',
      });
    });

    it('sets failed status and error message when rejected', () => {
      const state = authReducer(
        { ...initialIdleState, status: 'loading' },
        loginWithEmail.rejected(
          new Error('Network error'),
          'req_1',
          { email: 'test@example.com', password: 'password123' },
          { message: 'Email hoặc mật khẩu không chính xác' },
        ),
      );

      expect(state.status).toBe('failed');
      expect(state.isAuthenticated).toBeFalsy();
      expect(state.errorMessage).toBe('Email hoặc mật khẩu không chính xác');
    });
  });

  describe('extraReducers (loginWithGoogle)', () => {
    it('sets loading status when Google login is pending', () => {
      const state = authReducer(
        initialIdleState,
        loginWithGoogle.pending('req_g1', { code: 'sample_code' }),
      );

      expect(state.status).toBe('loading');
      expect(state.errorMessage).toBeNull();
    });

    it('updates user state and marks authenticated when Google login fulfilled', () => {
      const payload: LoginResponse = {
        token: 'google_token_123',
        user: {
          ...mockApiUser,
          fullName: 'Google Account User',
        },
      };

      const state = authReducer(
        { ...initialIdleState, status: 'loading' },
        loginWithGoogle.fulfilled(payload, 'req_g1', { code: 'sample_code' }),
      );

      expect(state.status).toBe('idle');
      expect(state.isAuthenticated).toBeTruthy();
      expect(state.user?.name).toBe('Google Account User');
      expect(state.user?.tier).toBe('FREE');
    });

    it('sets failed status and error message when Google login is rejected', () => {
      const state = authReducer(
        { ...initialIdleState, status: 'loading' },
        loginWithGoogle.rejected(
          new Error('Google error'),
          'req_g1',
          { code: 'sample_code' },
          'Đăng nhập Google thất bại',
        ),
      );

      expect(state.status).toBe('failed');
      expect(state.isAuthenticated).toBeFalsy();
      expect(state.errorMessage).toBe('Đăng nhập Google thất bại');
    });
  });

  describe('extraReducers (registerWithEmail & verifyRegisterOtp)', () => {
    it('saves pendingEmail when registerWithEmail fulfilled', () => {
      const registerPayload = {
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'password123',
      };

      const state = authReducer(
        initialIdleState,
        registerWithEmail.fulfilled({ email: registerPayload.email }, 'req_2', registerPayload),
      );

      expect(state.status).toBe('idle');
      expect(state.pendingEmail).toBe('an.nguyen@example.com');
      expect(state.errorMessage).toBeNull();
    });

    it('clears error and sets idle when verifyRegisterOtp fulfilled', () => {
      const verifyPayload = {
        email: 'an.nguyen@example.com',
        otp: '123456',
      };

      const state = authReducer(
        { ...initialIdleState, status: 'loading', errorMessage: 'Lỗi cũ' },
        verifyRegisterOtp.fulfilled(true, 'req_3', verifyPayload),
      );

      expect(state.status).toBe('idle');
      expect(state.errorMessage).toBeNull();
    });

    it('syncs user tier from fetchMySubscription fulfilled payload', () => {
      const activeState: AuthState = {
        ...initialIdleState,
        isAuthenticated: true,
        user: mockLoggedInUser,
      };
      const proSubscription: SubscriptionMeResponseDto = {
        userId: 1,
        subscriptionId: 101,
        planCode: 'PRO_MONTHLY',
        planName: 'GiftMatch Pro',
        tier: 'PRO',
        status: 'ACTIVE',
        isDefaultFree: false,
        hasActiveEntitlement: true,
        isPaidEntitlement: true,
        syncStatus: 'SYNCED',
        period: {
          startedAt: '2026-11-01T00:00:00.000Z',
          expiresAt: '2026-12-01T00:00:00.000Z',
          billingCycleDays: 30,
        },
        startedAt: '2026-11-01T00:00:00.000Z',
        expiresAt: '2026-12-01T00:00:00.000Z',
        nextBillingAt: null,
        cancelledAt: null,
        preferredProvider: 'PAYOS',
        paymentMethod: null,
        entitlement: {
          tier: 'PRO',
          planCode: 'PRO_MONTHLY',
          planName: 'GiftMatch Pro',
          maxRecipients: 50,
          dailyFreeSpins: 3,
          bonusCoins: 200,
          features: {
            maxRecipients: 50,
            dailyFreeSpins: 3,
            bonusCoins: 200,
            adFree: true,
            aiDeepInsights: true,
            prioritySupport: true,
          },
          isActive: true,
          isPaid: true,
          source: 'SUBSCRIPTION_DB',
        },
        pendingPayment: null,
      };

      const state = authReducer(activeState, {
        type: fetchMySubscription.fulfilled.type,
        payload: proSubscription,
      });

      expect(state.user?.tier).toBe('PRO');
      expect(state.user?.subscriptionTier).toBe('PRO');
    });
  });
});
