import { describe, expect, it } from 'vitest';
import {
  addCoins,
  authReducer,
  defaultMockUser,
  loginAsMockUser,
  logout,
  markAllNotificationsAsRead,
  toggleMockAuth,
  updateCoinBalance,
} from './authSlice';

describe('Auth slice', () => {
  it('initializes with authenticated mock user by default', () => {
    const state = authReducer(undefined, { type: 'unknown' });

    expect(state.isAuthenticated).toBeTruthy();
    expect(state.user).toStrictEqual(defaultMockUser);
    expect(state.isDevMock).toBeTruthy();
    expect(state.notifications.length).toBeGreaterThan(0);
  });

  it('handles logout action by clearing user and setting unauthenticated', () => {
    const state = authReducer(undefined, logout());

    expect(state.isAuthenticated).toBeFalsy();
    expect(state.user).toBeNull();
  });

  it('restores mock user upon loginAsMockUser action', () => {
    const loggedOutState = authReducer(undefined, logout());
    const restoredState = authReducer(loggedOutState, loginAsMockUser());

    expect(restoredState.isAuthenticated).toBeTruthy();
    expect(restoredState.user?.name).toBe('Nguyễn An');
    expect(restoredState.user?.coinBalance).toBe(1250);
  });

  it('toggles authentication state smoothly', () => {
    const initialState = authReducer(undefined, { type: 'unknown' });
    const toggledToGuest = authReducer(initialState, toggleMockAuth());
    const toggledBackToUser = authReducer(toggledToGuest, toggleMockAuth());

    expect(toggledToGuest.isAuthenticated).toBeFalsy();
    expect(toggledBackToUser.isAuthenticated).toBeTruthy();
    expect(toggledBackToUser.user?.email).toBe('nguyenan@giftmatch.vn');
  });

  it('updates and increments coin balance correctly', () => {
    const updatedState = authReducer(undefined, updateCoinBalance(2000));
    const addedState = authReducer(updatedState, addCoins(500));

    expect(updatedState.user?.coinBalance).toBe(2000);
    expect(addedState.user?.coinBalance).toBe(2500);
  });

  it('marks all notifications as read and resets counter', () => {
    const readState = authReducer(undefined, markAllNotificationsAsRead());

    expect(readState.notifications.every((n) => n.isRead)).toBeTruthy();
    expect(readState.user?.notificationsCount).toBe(0);
  });
});
