/**
 * Redux Slice quản lý trạng thái xác thực (Auth State) và thông tin người dùng.
 *
 * Kết nối trực tiếp với API Gateway (:8080/api/v1/auth/email/login).
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import { removeAuthCookie, setAuthCookie } from '@/libs/AuthCookie';
import { ApiError } from '@/libs/AxiosClient';
import { authApi } from '../services/authApi';
import type {
  ApiUserEntity,
  AuthRejectPayload,
  AuthState,
  AuthUser,
  GoogleLoginPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  ResendOtpPayload,
  UpdateProfilePayload,
  VerifyOtpPayload,
} from '../types';

const resolveUserName = (user: ApiUserEntity): string => {
  if (user.fullName && user.fullName.trim().length > 0) {
    return user.fullName.trim();
  }
  const nameParts = [user.firstName, user.lastName].filter(Boolean).join(' ');
  if (nameParts.length > 0) {
    return nameParts;
  }
  return user.email;
};

const resolveUserInitials = (user: ApiUserEntity, resolvedName: string): string => {
  const rawInitials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`;
  if (rawInitials.length > 0) {
    return rawInitials;
  }
  return resolvedName.slice(0, 2).toUpperCase();
};

const isAuthUser = (value: unknown): value is AuthUser =>
  typeof value === 'object' && value !== null && 'id' in value && 'email' in value;

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  notifications: [],
  status: 'idle',
  errorMessage: null,
  pendingEmail: null,
};

const toAuthUser = (rawUser: ApiUserEntity, previous: AuthUser | null): AuthUser => {
  const name = resolveUserName(rawUser);
  return {
    ...rawUser,
    name,
    initials: resolveUserInitials(rawUser, name),
    coinBalance: previous?.coinBalance ?? 0,
    tier: previous?.tier ?? rawUser.subscriptionTier ?? 'FREE',
    notificationsCount: previous?.notificationsCount ?? 0,
  };
};

const persistAuthUser = (user: AuthUser) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('auth_user', JSON.stringify(user));
  }
};

const handleProfileFulfilled = (state: AuthState, rawUser: ApiUserEntity) => {
  if (!state.user) {
    return;
  }
  state.user = toAuthUser(rawUser, state.user);
  persistAuthUser(state.user);
};

const handleAuthLoginFulfilled = (state: AuthState, payload: LoginResponse) => {
  state.status = 'idle';
  state.isAuthenticated = true;
  state.user = toAuthUser(payload.user, null);
  state.errorMessage = null;

  if (typeof window !== 'undefined') {
    if (payload.token) {
      setAuthCookie(payload.token);
      localStorage.setItem('token', payload.token);
    }
    if (payload.refreshToken) {
      localStorage.setItem('refreshToken', payload.refreshToken);
    }
    localStorage.setItem('auth_user', JSON.stringify(state.user));
  }
};

/**
 * Thunk bất đồng bộ thực hiện đăng nhập bằng email qua API Gateway.
 */
export const loginWithEmail = createAsyncThunk<
  LoginResponse,
  LoginPayload,
  { rejectValue: AuthRejectPayload }
>('auth/loginWithEmail', async (payload, { rejectWithValue }) => {
  try {
    const data = await authApi.login(payload);
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue({ message: error.message, code: error.code });
    }
    return rejectWithValue({
      message: error instanceof Error ? error.message : 'Đăng nhập thất bại',
    });
  }
});

/**
 * Thunk bất đồng bộ thực hiện đăng nhập hoặc đăng ký bằng Google OAuth qua API Gateway.
 */
export const loginWithGoogle = createAsyncThunk<
  LoginResponse,
  GoogleLoginPayload,
  { rejectValue: string }
>('auth/loginWithGoogle', async (payload, { rejectWithValue }) => {
  try {
    const data = await authApi.loginWithGoogle(payload);
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue(error instanceof Error ? error.message : 'Đăng nhập Google thất bại');
  }
});

/**
 * Thunk bất đồng bộ thực hiện đăng ký tài khoản bằng email qua API Gateway.
 */
export const registerWithEmail = createAsyncThunk<
  { email: string },
  RegisterPayload,
  { rejectValue: string }
>('auth/registerWithEmail', async (payload, { rejectWithValue }) => {
  try {
    await authApi.register(payload);
    return { email: payload.email };
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue(error instanceof Error ? error.message : 'Đăng ký thất bại');
  }
});

/**
 * Thunk bất đồng bộ xác thực mã OTP 6 số để kích hoạt tài khoản.
 */
export const verifyRegisterOtp = createAsyncThunk<
  boolean,
  VerifyOtpPayload,
  { rejectValue: string }
>('auth/verifyRegisterOtp', async (payload, { rejectWithValue }) => {
  try {
    await authApi.verifyOtp(payload);
    return true;
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue(error instanceof Error ? error.message : 'Xác thực mã OTP thất bại');
  }
});

/**
 * Thunk bất đồng bộ gửi lại mã OTP qua email.
 */
export const resendRegisterOtp = createAsyncThunk<
  boolean,
  ResendOtpPayload,
  { rejectValue: string }
>('auth/resendRegisterOtp', async (payload, { rejectWithValue }) => {
  try {
    await authApi.resendOtp(payload);
    return true;
  } catch (error) {
    if (error instanceof ApiError) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue(error instanceof Error ? error.message : 'Gửi lại mã OTP thất bại');
  }
});

/**
 * Thunk bất đồng bộ tải lại hồ sơ của tài khoản đang đăng nhập (GET /auth/me).
 */
export const fetchMyProfile = createAsyncThunk<ApiUserEntity, undefined, { rejectValue: string }>(
  'auth/fetchMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      return await authApi.getMe();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Không tải được hồ sơ');
    }
  },
);

/**
 * Thunk bất đồng bộ cập nhật hồ sơ của tài khoản đang đăng nhập (PATCH /auth/me).
 */
export const updateMyProfile = createAsyncThunk<
  ApiUserEntity,
  UpdateProfilePayload,
  { rejectValue: string }
>('auth/updateMyProfile', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.updateMe(payload);
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : 'Cập nhật hồ sơ thất bại');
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
     * Cập nhật địa chỉ email đang chờ xác thực OTP.
     *
     * @param state - Trạng thái auth hiện tại.
     * @param action - Email hoặc null.
     */
    setPendingEmail: (state, action: PayloadAction<string | null>) => {
      state.pendingEmail = action.payload;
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
      // Đang gửi request đăng nhập bằng email
      .addCase(loginWithEmail.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Đăng nhập bằng email thành công
      .addCase(loginWithEmail.fulfilled, (state, action) => {
        handleAuthLoginFulfilled(state, action.payload);
      })
      // Đăng nhập bằng email thất bại
      .addCase(loginWithEmail.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload?.message ?? 'Đăng nhập thất bại';
      })
      // Đang gửi request đăng nhập / đăng ký bằng Google
      .addCase(loginWithGoogle.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Đăng nhập / đăng ký bằng Google thành công
      .addCase(loginWithGoogle.fulfilled, (state, action) => {
        handleAuthLoginFulfilled(state, action.payload);
      })
      // Đăng nhập / đăng ký bằng Google thất bại
      .addCase(loginWithGoogle.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Đăng nhập Google thất bại';
      })
      // Đang gửi request đăng ký
      .addCase(registerWithEmail.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Đăng ký thành công: lưu pendingEmail để chuyển sang bước nhập OTP
      .addCase(registerWithEmail.fulfilled, (state, action) => {
        state.status = 'idle';
        state.errorMessage = null;
        state.pendingEmail = action.payload.email;
      })
      // Đăng ký thất bại
      .addCase(registerWithEmail.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Đăng ký thất bại';
      })
      // Đang xác thực OTP
      .addCase(verifyRegisterOtp.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Xác thực OTP thành công
      .addCase(verifyRegisterOtp.fulfilled, (state) => {
        state.status = 'idle';
        state.errorMessage = null;
      })
      // Xác thực OTP thất bại
      .addCase(verifyRegisterOtp.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Mã OTP không hợp lệ hoặc đã hết hạn';
      })
      // Đang gửi lại mã OTP
      .addCase(resendRegisterOtp.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      // Gửi lại mã OTP thành công
      .addCase(resendRegisterOtp.fulfilled, (state) => {
        state.status = 'idle';
        state.errorMessage = null;
      })
      // Gửi lại mã OTP thất bại
      .addCase(resendRegisterOtp.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể gửi lại mã OTP';
      })
      // Đồng bộ hồ sơ mới nhất sau khi tải lại hoặc cập nhật qua /auth/me
      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        handleProfileFulfilled(state, action.payload);
      })
      .addCase(updateMyProfile.fulfilled, (state, action) => {
        handleProfileFulfilled(state, action.payload);
      })
      // Đồng bộ hạng gói thành viên mới nhất từ SVC-5 (sau thanh toán QR, dùng thử hoặc hạ cấp hết hạn)
      .addCase(fetchMySubscription.fulfilled, (state, action) => {
        const nextTier = action.payload.entitlement?.tier ?? action.payload.tier;
        if (state.user && nextTier) {
          state.user.tier = nextTier;
          state.user.subscriptionTier = nextTier;
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_user', JSON.stringify(state.user));
          }
        }
      });
  },
});

export const {
  logout,
  restoreSession,
  clearAuthError,
  setUser,
  setPendingEmail,
  updateCoinBalance,
  addCoins,
  markAllNotificationsAsRead,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
