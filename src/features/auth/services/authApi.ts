/**
 * Dịch vụ API xử lý các yêu cầu HTTP xác thực qua API Gateway.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  ApiUserEntity,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  GoogleLoginPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  ResendOtpPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  VerifyOtpPayload,
} from '../types';

export const authApi = {
  /**
   * Đăng nhập người dùng bằng email và mật khẩu qua API Gateway (/auth/email/login).
   *
   * @param payload - Thông tin đăng nhập gồm email và mật khẩu.
   * @returns Phản hồi chứa token xác thực và thông tin người dùng.
   */
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const response = await axiosClient.post<LoginResponse>('/auth/email/login', payload);
    return response.data;
  },

  /**
   * Đăng nhập hoặc đăng ký bằng tài khoản Google OAuth 2.0 qua API Gateway (/auth/google/login).
   *
   * @param payload - Dữ liệu đăng nhập Google gồm authorization code hoặc idToken và referralCode tùy chọn.
   * @returns Phản hồi chứa token xác thực và thông tin người dùng.
   */
  async loginWithGoogle(payload: GoogleLoginPayload): Promise<LoginResponse> {
    const cleanReferralCode = payload.referralCode?.trim().toUpperCase();
    const requestBody: GoogleLoginPayload = {
      ...(payload.code ? { code: payload.code.trim() } : {}),
      ...(payload.idToken ? { idToken: payload.idToken.trim() } : {}),
      ...(payload.redirectUri ? { redirectUri: payload.redirectUri.trim() } : {}),
      ...(payload.codeVerifier ? { codeVerifier: payload.codeVerifier.trim() } : {}),
      ...(cleanReferralCode ? { referralCode: cleanReferralCode } : {}),
    };
    const response = await axiosClient.post<LoginResponse>('/auth/google/login', requestBody);
    return response.data;
  },

  /**
   * Đăng ký tài khoản mới bằng Email (trả về 204 No Content).
   *
   * @param payload - Thông tin đăng ký gồm email, password, fullName và referralCode (tùy chọn).
   */
  async register(payload: RegisterPayload): Promise<void> {
    const cleanReferralCode = payload.referralCode?.trim().toUpperCase();
    const requestBody: RegisterPayload = {
      email: payload.email,
      password: payload.password,
      fullName: payload.fullName,
      ...(payload.firstName ? { firstName: payload.firstName } : {}),
      ...(payload.lastName ? { lastName: payload.lastName } : {}),
      ...(cleanReferralCode ? { referralCode: cleanReferralCode } : {}),
    };
    await axiosClient.post('/auth/email/register', requestBody);
  },

  /**
   * Xác thực OTP 6 số để kích hoạt tài khoản.
   *
   * @param payload - Thông tin xác thực gồm email và mã otp.
   */
  async verifyOtp(payload: VerifyOtpPayload): Promise<void> {
    await axiosClient.post('/auth/email/verify-otp', payload);
  },

  /**
   * Gửi lại mã OTP qua email.
   *
   * @param payload - Địa chỉ email cần nhận lại mã OTP.
   */
  async resendOtp(payload: ResendOtpPayload): Promise<void> {
    await axiosClient.post('/auth/email/resend-otp', payload);
  },

  /**
   * Đặt lại mật khẩu mới bằng mã hash xác thực qua API Gateway (/auth/reset/password).
   *
   * @param payload - Thông tin đặt lại mật khẩu gồm password và hash.
   */
  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await axiosClient.post('/auth/reset/password', payload);
  },

  /**
   * Gửi yêu cầu nhận liên kết đặt lại mật khẩu qua email (/auth/forgot/password).
   *
   * @param payload - Thông tin yêu cầu gồm email.
   */
  async forgotPassword(payload: ForgotPasswordPayload): Promise<void> {
    await axiosClient.post('/auth/forgot/password', payload);
  },

  /**
   * Lấy hồ sơ của tài khoản đang đăng nhập (GET /auth/me).
   *
   * @returns Thông tin người dùng mới nhất từ Backend.
   */
  async getMe(): Promise<ApiUserEntity> {
    const response = await axiosClient.get<ApiUserEntity>('/auth/me');
    return response.data;
  },

  /**
   * Cập nhật hồ sơ của tài khoản đang đăng nhập (PATCH /auth/me).
   *
   * @param payload - Các trường hồ sơ cần đổi: tên, họ, họ tên đầy đủ.
   * @returns Thông tin người dùng sau khi cập nhật.
   */
  async updateMe(payload: UpdateProfilePayload): Promise<ApiUserEntity> {
    const response = await axiosClient.patch<ApiUserEntity>('/auth/me', payload);
    return response.data;
  },

  /**
   * Đổi mật khẩu của tài khoản đang đăng nhập (PATCH /auth/me); backend đăng xuất các phiên khác.
   *
   * @param payload - Mật khẩu hiện tại và mật khẩu mới.
   */
  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await axiosClient.patch('/auth/me', payload);
  },
};
