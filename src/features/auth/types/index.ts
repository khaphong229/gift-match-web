/**
 * Định nghĩa kiểu dữ liệu cho phân hệ Xác thực (Authentication) khớp với API Gateway.
 */

/** Thực thể vai trò người dùng (Role) trả về từ Backend */
type RoleEntity = {
  id: number;
  name: string;
  __entity?: string;
};

/** Thực thể trạng thái tài khoản (Status) trả về từ Backend */
type StatusEntity = {
  id: number;
  name: string;
  __entity?: string;
};

/** Ảnh đại diện đã tải lên (`path` là URL đầy đủ do backend dựng). */
export type UserPhoto = {
  id: string;
  path: string;
};

/**
 * Thực thể User gốc trả về trực tiếp từ API Gateway (/auth/email/login).
 */
export type ApiUserEntity = {
  id: number | string;
  email: string;
  provider?: string;
  socialId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  isOnboarded?: boolean;
  subscriptionTier?: string;
  maxRecipientsQuota?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  photo?: UserPhoto | null;
  avatarUrl?: string | null;
  role?: RoleEntity;
  status?: StatusEntity;
  __entity?: string;
};

/**
 * Thông tin User đã được chuẩn hóa để lưu trong Redux Store và hiển thị trên giao diện (UI).
 */
export type AuthUser = {
  id: number | string;
  email: string;
  name: string;
  initials: string;
  coinBalance: number;
  tier: string;
  notificationsCount: number;
  provider?: string;
  socialId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  isOnboarded?: boolean;
  subscriptionTier?: string;
  maxRecipientsQuota?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  photo?: UserPhoto | null;
  avatarUrl?: string | null;
  role?: RoleEntity | string;
  status?: StatusEntity | string;
  __entity?: string;
};

/** Thông báo nội bộ cho người dùng */
export type AuthNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  type: 'gift' | 'reminder' | 'coin';
};

/** Dữ liệu gửi lên khi đăng nhập bằng email */
export type LoginPayload = {
  email: string;
  password: string;
};

/** Dữ liệu gửi lên khi đăng nhập bằng Google OAuth qua API Gateway (/auth/google/login) */
export type GoogleLoginPayload = {
  code?: string;
  idToken?: string;
  redirectUri?: string;
  codeVerifier?: string;
  referralCode?: string;
};

/** Phản hồi nhận về từ API đăng nhập */
export type LoginResponse = {
  token: string;
  refreshToken?: string;
  tokenExpires?: number;
  user: ApiUserEntity;
  message?: string;
};

/** Kết quả xử lý đăng nhập trả về cho UI */
export type LoginResult = {
  success: boolean;
  message?: string;
  /** Mã lỗi nghiệp vụ từ backend khi thất bại, ví dụ `EMAIL_NOT_VERIFIED`. */
  errorCode?: string;
  user?: ApiUserEntity;
};

/** Giá trị reject của thunk đăng nhập: thông báo lỗi kèm mã lỗi nghiệp vụ (nếu có). */
export type AuthRejectPayload = {
  message: string;
  code?: string;
};

/** Trạng thái quản lý trong Redux authSlice */
export type AuthState = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  notifications: AuthNotification[];
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
  pendingEmail: string | null;
};

export type RegisterPayload = {
  email: string;
  password: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  referralCode?: string;
};

export type VerifyOtpPayload = {
  email: string;
  otp: string;
};
export type ResendOtpPayload = {
  email: string;
};

/** Dữ liệu gửi lên khi cập nhật hồ sơ cá nhân qua PATCH /auth/me */
export type UpdateProfilePayload = {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  gender?: string | null;
  phone?: string | null;
  /** Ngày sinh dạng `YYYY-MM-DD`. */
  birthDate?: string | null;
  /** URL ảnh đại diện chính (`avatarUrl` từ Google hoặc `/files/upload`). */
  avatarUrl?: string | null;
  /** Gán ảnh đã tải lên qua `POST /files/upload`, hoặc `null` để gỡ ảnh. */
  photo?: { id: string } | null;
};

/** Dữ liệu gửi lên khi yêu cầu liên kết đặt lại mật khẩu */
export type ForgotPasswordPayload = {
  email: string;
};

/** Dữ liệu gửi lên khi đổi mật khẩu trong trang tài khoản qua PATCH /auth/me */
export type ChangePasswordPayload = {
  oldPassword: string;
  password: string;
};

/** Dữ liệu gửi lên khi đặt lại mật khẩu mới */
export type ResetPasswordPayload = {
  password: string;
  hash: string;
};
