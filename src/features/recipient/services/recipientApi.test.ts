import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { recipientApi } from './recipientApi';

describe('recipient API service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the versioned endpoint and normalizes backend recipient records', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
      data: [
        {
          id: 12,
          name: 'Cô Mai',
          relationship: 'TEACHER',
          gender: 'FEMALE',
          birthday: '1995-03-15',
          notes: 'Thích đồ công nghệ',
          createdAt: '2026-01-02T03:04:05.000Z',
        },
      ],
    });

    await expect(recipientApi.getAll()).resolves.toStrictEqual([
      {
        id: '12',
        name: 'Cô Mai',
        relationship: 'teacher',
        gender: 'female',
        birthday: '1995-03-15',
        notes: 'Thích đồ công nghệ',
        createdAt: '2026-01-02T03:04:05.000Z',
        updatedAt: '2026-01-02T03:04:05.000Z',
      },
    ]);
    expect(getSpy).toHaveBeenCalledWith('/v1/recipients?userId=1');
  });

  it('sends the required user ID when creating a backend recipient', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
      data: {
        id: 13,
        name: 'Anh Trung',
        relationship: 'FAMILY',
        gender: 'MALE',
        birthday: '1995-03-15',
        notes: 'Thích đồ công nghệ',
        createdAt: '2026-01-02T03:04:05.000Z',
      },
    });

    await recipientApi.create({
      name: 'Anh Trung',
      relationship: 'family',
      gender: 'male',
      birthday: '1995-03-15',
      notes: 'Thích đồ công nghệ',
    });

    expect(postSpy).toHaveBeenCalledWith('/v1/recipients', {
      userId: 1,
      name: 'Anh Trung',
      relationship: 'FAMILY',
      gender: 'MALE',
      birthday: '1995-03-15',
      notes: 'Thích đồ công nghệ',
    });
  });

  it('preserves custom relationship values when creating and loading recipients', async () => {
    const recipient = {
      id: 14,
      name: 'Anh Trung',
      relationship: 'Hàng xóm',
      createdAt: '2026-01-02T03:04:05.000Z',
    };
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: recipient });
    vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: [recipient] });

    await expect(
      recipientApi.create({
        name: recipient.name,
        relationship: 'other',
        customRelationship: recipient.relationship,
      }),
    ).resolves.toMatchObject({ relationship: 'other', customRelationship: 'Hàng xóm' });
    expect(postSpy).toHaveBeenCalledWith('/v1/recipients', {
      userId: 1,
      name: 'Anh Trung',
      relationship: 'Hàng xóm',
    });

    await expect(recipientApi.getAll()).resolves.toMatchObject([
      { name: 'Anh Trung', relationship: 'other', customRelationship: 'Hàng xóm' },
    ]);
  });
});
