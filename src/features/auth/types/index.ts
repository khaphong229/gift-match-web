/**
 * Type definitions for the Authentication module and Mock User state.
 */

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  coinBalance: number;
  role: 'user' | 'admin';
  tier: string;
  notificationsCount: number;
};

export type AuthNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  type: 'gift' | 'reminder' | 'coin';
};

export type AuthState = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isDevMock: boolean;
  notifications: AuthNotification[];
};
