/**
 * Bộ kiểm thử đơn vị cho API Service authApi (kết nối /auth/email/login, register, verify-otp, resend-otp).
 */

import { describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { authApi } from './authApi';

describe('authApi service', () => {
  it('posts credentials to /auth/login and returns response data', async () => {
    const mockResponse = {
      data: {
        token: 'test-token',
        user: {
          id: 'usr_1',
          name: 'Test User',
          email: 'test@example.com',
          initials: 'TU',
          coinBalance: 100,
          role: 'user' as const,
          tier: 'Thành viên Mới',
          notificationsCount: 0,
        },
      },
    };

    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce(mockResponse);

    const result = await authApi.login({
      email: 'test@example.com',
      password: 'password123',
    });

    expect(postSpy).toHaveBeenCalledWith('/auth/email/login', {
      email: 'test@example.com',
      password: 'password123',
    });
    expect(result).toStrictEqual(mockResponse.data);
  });

  it('posts Google authorization code to /auth/google/login and returns auth data', async () => {
    const mockResponse = {
      data: {
        token: 'google-jwt-token',
        user: {
          id: 'usr_google',
          name: 'Google User',
          email: 'google@example.com',
          initials: 'GU',
          coinBalance: 0,
          role: 'user' as const,
          tier: 'FREE',
          notificationsCount: 0,
        },
      },
    };

    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce(mockResponse);

    const result = await authApi.loginWithGoogle({
      code: '4/0AcvDMr-sample-auth-code',
      redirectUri: 'postmessage',
      referralCode: '  gm12345  ',
    });

    expect(postSpy).toHaveBeenCalledWith('/auth/google/login', {
      code: '4/0AcvDMr-sample-auth-code',
      redirectUri: 'postmessage',
      referralCode: 'GM12345',
    });
    expect(result).toStrictEqual(mockResponse.data);
  });

  it('posts registration data to /auth/email/register', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    const payload = {
      fullName: 'Nguyễn Văn An',
      email: 'an.nguyen@example.com',
      password: 'password123',
    };

    await authApi.register(payload);

    expect(postSpy).toHaveBeenCalledWith('/auth/email/register', payload);
  });

  it('normalizes and includes optional referralCode on /auth/email/register', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    await authApi.register({
      fullName: 'Nguyễn Văn An',
      email: 'an.nguyen@example.com',
      password: 'password123',
      referralCode: '  gm0000045d7e5e  ',
    });

    expect(postSpy).toHaveBeenCalledWith('/auth/email/register', {
      fullName: 'Nguyễn Văn An',
      email: 'an.nguyen@example.com',
      password: 'password123',
      referralCode: 'GM0000045D7E5E',
    });
  });

  it('posts OTP to /auth/email/verify-otp', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    const payload = {
      email: 'an.nguyen@example.com',
      otp: '123456',
    };

    await authApi.verifyOtp(payload);

    expect(postSpy).toHaveBeenCalledWith('/auth/email/verify-otp', payload);
  });

  it('posts email to /auth/email/resend-otp', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    const payload = {
      email: 'an.nguyen@example.com',
    };

    await authApi.resendOtp(payload);

    expect(postSpy).toHaveBeenCalledWith('/auth/email/resend-otp', payload);
  });

  it('posts new password and hash to /auth/reset/password', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    const payload = {
      password: 'newPassword123',
      hash: 'valid-reset-hash-abc',
    };

    await authApi.resetPassword(payload);

    expect(postSpy).toHaveBeenCalledWith('/auth/reset/password', payload);
  });

  it('posts email to /auth/forgot/password', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: null });

    const payload = {
      email: 'user@example.com',
    };

    await authApi.forgotPassword(payload);

    expect(postSpy).toHaveBeenCalledWith('/auth/forgot/password', payload);
  });
});
