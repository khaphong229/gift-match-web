/**
 * Dịch vụ API xử lý các yêu cầu HTTP xác thực qua API Gateway.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type { LoginPayload, LoginResponse } from '../types';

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
};
