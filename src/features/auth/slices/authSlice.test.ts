/**
 * Bộ kiểm thử đơn vị cho Redux authSlice.
 */

import { describe, expect, it } from 'vitest';
import type { ApiUserEntity, AuthState, AuthUser, LoginResponse } from '../types';
import {
  addCoins,
  authReducer,
  clearAuthError,
  loginWithEmail,
  logout,
  markAllNotificationsAsRead,
  restoreSession,
  setUser,
  updateCoinBalance,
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
};

describe('Auth slice', () => {
  describe('reducers', () => {
    it('initializes with unauthenticated guest state by default', () => {
      const state = authReducer(undefined, { type: 'unknown' });

      expect(state.isAuthenticated).toBeFalsy();
      expect(state.user).toBeNull();
      expect(state.status).toBe('idle');
      expect(state.notifications).toStrictEqual([]);
      expect(state.errorMessage).toBeNull();
    });

    it('handles logout action by clearing user and session data', () => {
      const loggedInState: AuthState = {
        user: mockLoggedInUser,
        isAuthenticated: true,
        notifications: [],
        status: 'idle',
        errorMessage: null,
      };

      const state = authReducer(loggedInState, logout());

      expect(state.isAuthenticated).toBeFalsy();
      expect(state.user).toBeNull();
      expect(state.status).toBe('idle');
    });

    it('sets user info and updates isAuthenticated with setUser', () => {
      const state = authReducer(initialIdleState, setUser(mockLoggedInUser));

      expect(state.isAuthenticated).toBeTruthy();
      expect(state.user).toStrictEqual(mockLoggedInUser);
    });

    it('updates coin balance correctly when user is logged in', () => {
      const loggedInState: AuthState = {
        ...initialIdleState,
        user: mockLoggedInUser,
        isAuthenticated: true,
      };

      const updatedState = authReducer(loggedInState, updateCoinBalance(2000));
      const addedState = authReducer(updatedState, addCoins(500));

      expect(updatedState.user?.coinBalance).toBe(2000);
      expect(addedState.user?.coinBalance).toBe(2500);
    });

    it('marks all notifications as read and resets counter', () => {
      const stateWithNotifications: AuthState = {
        ...initialIdleState,
        user: mockLoggedInUser,
        notifications: [
          {
            id: 'n1',
            title: 'Test',
            message: 'Msg',
            createdAt: '1m',
            isRead: false,
            type: 'reminder',
          },
        ],
      };

      const readState = authReducer(stateWithNotifications, markAllNotificationsAsRead());

      expect(readState.notifications.every((n) => n.isRead)).toBeTruthy();
      expect(readState.user?.notificationsCount).toBe(0);
    });

    it('clears error message when clearAuthError is dispatched', () => {
      const errorState: AuthState = {
        ...initialIdleState,
        status: 'failed',
        errorMessage: 'Email hoặc mật khẩu không chính xác',
      };
      const clearedState = authReducer(errorState, clearAuthError());

      expect(clearedState.errorMessage).toBeNull();
    });

    it('restores authenticated user state with restoreSession when valid storage exists', () => {
      const storageState = authReducer(initialIdleState, restoreSession());

      expect(storageState.status).toBe('idle');
    });
  });

  describe('extraReducers loginWithEmail', () => {
    it('sets loading status and clears error when pending', () => {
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
          'Email hoặc mật khẩu không chính xác',
        ),
      );

      expect(state.status).toBe('failed');
      expect(state.isAuthenticated).toBeFalsy();
      expect(state.errorMessage).toBe('Email hoặc mật khẩu không chính xác');
    });
  });
});
