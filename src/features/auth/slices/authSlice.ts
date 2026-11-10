/**
 * Redux Slice quản lý trạng thái xác thực (Auth State) và thông tin người dùng.
 *
 * Kết nối trực tiếp với API Gateway (:8080/api/v1/auth/email/login).
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { removeAuthCookie, setAuthCookie } from '@/libs/AuthCookie';
import { ApiError } from '@/libs/AxiosClient';
import { authApi } from '../services/authApi';
import type { AuthState, AuthUser, LoginPayload, LoginResponse } from '../types';

const isAuthUser = (value: unknown): value is AuthUser =>
  typeof value === 'object' && value !== null && 'id' in value && 'email' in value;

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  notifications: [],
  status: 'idle',
  errorMessage: null,
};

/**
 * Thunk bất đồng bộ thực hiện đăng nhập bằng email qua API Gateway.
 */
export const loginWithEmail = createAsyncThunk<
  LoginResponse,
  LoginPayload,
  { rejectValue: string }
>('auth/loginWithEmail', async (payload, { rejectWithValue }) => {
  try {
    const data = await authApi.login(payload);
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue(error instanceof Error ? error.message : 'Đăng nhập thất bại');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /**
     * Đăng xuất và xóa thông tin phiên.
     *
     * @param state - Trạng thái auth hiện tại.
     */
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.status = 'idle';
      state.errorMessage = null;
      state.notifications = [];
      removeAuthCookie();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('auth_user');
      }
    },
    /**
     * Khôi phục phiên đăng nhập từ localStorage khi tải lại trang.
     *
     * @param state - Trạng thái auth hiện tại.
     */
    restoreSession: (state) => {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        const savedUserStr = localStorage.getItem('auth_user');
        if (token && savedUserStr) {
          try {
            const rawUser: unknown = JSON.parse(savedUserStr);
            if (isAuthUser(rawUser)) {
              state.user = rawUser;
              state.isAuthenticated = true;
              setAuthCookie(token);
            }
          } catch {
            localStorage.removeItem('auth_user');
          }
        }
      }
    },
    /**
     * Xóa thông báo lỗi xác thực hiện tại.
     *
     * @param state - Trạng thái auth hiện tại.
     */
    clearAuthError: (state) => {
      state.errorMessage = null;
    },
    /**
     * Cập nhật thông tin người dùng trực tiếp.
     *
     * @param state - Trạng thái auth hiện tại.
     * @param action - Payload chứa thông tin người dùng.
     */
    setUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
    },
    /**
     * Cập nhật số dư xu trực tiếp.
     *
     * @param state - Trạng thái auth hiện tại.
     * @param action - Payload chứa số dư xu mới.
     */
    updateCoinBalance: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.coinBalance = action.payload;
      }
    },
    /**
     * Cộng thêm xu vào ví quà tặng.
     *
     * @param state - Trạng thái auth hiện tại.
     * @param action - Payload chứa số lượng xu cần cộng.
     */
    addCoins: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.coinBalance += action.payload;
      }
    },
    /**
     * Đánh dấu tất cả thông báo là đã đọc.
     *
     * @param state - Trạng thái auth hiện tại.
     */
    markAllNotificationsAsRead: (state) => {
      for (const item of state.notifications) {
        item.isRead = true;
      }
      if (state.user) {
        state.user.notificationsCount = 0;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Đang gửi request đăng nhập
      .addCase(loginWithEmail.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Đăng nhập thành công: chuẩn hóa thông tin user và lưu token
      .addCase(loginWithEmail.fulfilled, (state, action) => {
        state.status = 'idle';
        state.isAuthenticated = true;

        const rawUser = action.payload.user;
        const nameParts = [rawUser.firstName, rawUser.lastName].filter(Boolean).join(' ');
        const fullName = nameParts.length > 0 ? nameParts : rawUser.email;
        const rawInitials = `${rawUser.firstName?.[0] ?? ''}${rawUser.lastName?.[0] ?? ''}`;
        const initials =
          rawInitials.length > 0 ? rawInitials : rawUser.email.slice(0, 2).toUpperCase();

        state.user = {
          ...rawUser,
          name: fullName,
          initials,
          coinBalance: 0,
          tier: rawUser.subscriptionTier ?? 'FREE',
          notificationsCount: 0,
        };
        state.errorMessage = null;

        if (typeof window !== 'undefined') {
          if (action.payload.token) {
            setAuthCookie(action.payload.token);
            localStorage.setItem('token', action.payload.token);
          }
          if (action.payload.refreshToken) {
            localStorage.setItem('refreshToken', action.payload.refreshToken);
          }
          localStorage.setItem('auth_user', JSON.stringify(state.user));
        }
      })
      // Đăng nhập thất bại: lưu thông báo lỗi
      .addCase(loginWithEmail.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Đăng nhập thất bại';
      });
  },
});

export const {
  logout,
  restoreSession,
  clearAuthError,
  setUser,
  updateCoinBalance,
  addCoins,
  markAllNotificationsAsRead,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
