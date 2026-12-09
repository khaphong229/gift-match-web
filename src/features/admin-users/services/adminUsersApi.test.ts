import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, axiosClient } from '@/libs/AxiosClient';
import { buildCreateUserPayload, buildUpdateUserPayload } from '@/validations/AdminUserValidation';
import type { UserItem } from '../types';
import { adminUsersApi, parseAdminUserApiError } from './adminUsersApi';

const SAMPLE_USER: UserItem = {
  id: 10,
  email: 'user10@example.com',
  provider: 'email',
  socialId: null,
  firstName: 'A',
  lastName: 'Nguyễn Văn',
  fullName: 'Nguyễn Văn A',
  photo: { id: 'photo-uuid-1', path: 'https://cdn.example.com/avatar.png' },
  role: { id: 2, name: 'User' },
  status: { id: 1, name: 'Active' },
  phone: '0901234567',
  birthDate: '1995-10-25',
  gender: 'male',
  isOnboarded: true,
  subscriptionTier: 'FREE',
  maxRecipientsQuota: 5,
  referredByCode: null,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  deletedAt: null,
};

describe('adminUsersApi & validation helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches paginated user list with role filters and sort params', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: {
        data: [SAMPLE_USER],
        hasNextPage: true,
      },
    });

    const result = await adminUsersApi.getUsers({
      page: 2,
      limit: 20,
      roleId: 1,
      sortOrder: 'ASC',
    });

    expect(getSpy).toHaveBeenCalledWith('/users', {
      params: {
        page: 2,
        limit: 20,
        sort: JSON.stringify([{ orderBy: 'createdAt', order: 'ASC' }]),
        filters: JSON.stringify({ roles: [{ id: 1 }] }),
      },
    });
    expect(result).toStrictEqual({
      data: [SAMPLE_USER],
      hasNextPage: true,
    });
  });

  it('fetches single user detail and creates user without empty optional fields', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({ data: SAMPLE_USER });
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValue({ data: SAMPLE_USER });

    const detail = await adminUsersApi.getUserById(10);
    expect(getSpy).toHaveBeenCalledWith('/users/10');
    expect(detail.id).toBe(10);

    const createPayload = buildCreateUserPayload({
      email: 'new@example.com',
      password: 'Password123',
      fullName: 'Nguyễn Văn A',
      firstName: '',
      lastName: '',
      roleId: 2,
      statusId: 1,
      phone: '',
      birthDate: '',
      gender: '',
      avatarUrl: '',
      photoId: '',
      removePhoto: false,
    });
    expect(createPayload).toStrictEqual({
      email: 'new@example.com',
      password: 'Password123',
      fullName: 'Nguyễn Văn A',
      role: { id: 2 },
      status: { id: 1 },
    });
    await adminUsersApi.createUser(createPayload);
    expect(postSpy).toHaveBeenCalledWith('/users', createPayload);
  });

  it('updates only changed fields without empty password and soft-deletes user', async () => {
    const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValue({
      data: { ...SAMPLE_USER, fullName: 'Nguyễn Văn B' },
    });
    const deleteSpy = vi.spyOn(axiosClient, 'delete').mockResolvedValue({ data: undefined });

    const updatePayload = buildUpdateUserPayload(
      {
        email: 'user10@example.com',
        password: '',
        fullName: 'Nguyễn Văn B',
        firstName: 'A',
        lastName: 'Nguyễn Văn',
        roleId: 2,
        statusId: 1,
        phone: '0901234567',
        birthDate: '1995-10-25',
        gender: 'male',
        avatarUrl: '',
        photoId: 'photo-uuid-1',
        removePhoto: true,
      },
      SAMPLE_USER,
    );
    expect(updatePayload).toStrictEqual({
      fullName: 'Nguyễn Văn B',
      photo: null,
    });
    expect('password' in updatePayload).toBeFalsy();

    const updated = await adminUsersApi.updateUser(10, updatePayload);
    expect(patchSpy).toHaveBeenCalledWith('/users/10', updatePayload);
    expect(updated.fullName).toBe('Nguyễn Văn B');

    await adminUsersApi.deleteUser(10);
    expect(deleteSpy).toHaveBeenCalledWith('/users/10');
  });

  it('builds avatarUrl payloads when replacing or clearing a Google user avatar', () => {
    const googleUser: UserItem = {
      ...SAMPLE_USER,
      provider: 'google',
      photo: null,
      avatarUrl: 'https://lh3.googleusercontent.com/old',
    };
    const clearGoogleAvatarPayload = buildUpdateUserPayload(
      {
        email: 'user10@example.com',
        password: '',
        fullName: 'Nguyễn Văn A',
        firstName: 'A',
        lastName: 'Nguyễn Văn',
        roleId: 2,
        statusId: 1,
        phone: '0901234567',
        birthDate: '1995-10-25',
        gender: 'male',
        avatarUrl: 'https://lh3.googleusercontent.com/old',
        photoId: '',
        removePhoto: true,
      },
      googleUser,
    );
    expect(clearGoogleAvatarPayload).toStrictEqual({
      avatarUrl: null,
    });

    const uploadReplacePayload = buildUpdateUserPayload(
      {
        email: 'user10@example.com',
        password: '',
        fullName: 'Nguyễn Văn A',
        firstName: 'A',
        lastName: 'Nguyễn Văn',
        roleId: 2,
        statusId: 1,
        phone: '0901234567',
        birthDate: '1995-10-25',
        gender: 'male',
        avatarUrl: 'https://cdn.example.com/api/v1/files/new.png',
        photoId: 'photo-uuid-2',
        removePhoto: false,
      },
      googleUser,
    );
    expect(uploadReplacePayload).toStrictEqual({
      avatarUrl: 'https://cdn.example.com/api/v1/files/new.png',
      photo: { id: 'photo-uuid-2' },
    });
  });

  it('parses 401, 403, and 422 field-level errors cleanly', () => {
    const err401 = parseAdminUserApiError(new ApiError('Unauthorized', { status: 401 }));
    expect(err401.status).toBe(401);

    const err403 = parseAdminUserApiError(new ApiError('Forbidden', { status: 403 }));
    expect(err403.status).toBe(403);

    const err422 = parseAdminUserApiError(
      new ApiError('Unprocessable Entity', {
        status: 422,
        details: {
          errors: {
            email: 'emailAlreadyExists',
          },
        },
      }),
    );
    expect(err422.fieldErrors.email).toBe('Email đã tồn tại');
    expect(err422.message).toBe('Email đã tồn tại');
  });
});
