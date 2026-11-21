import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { recipientApi } from './recipientApi';

vi.mock(import('@/libs/AxiosClient'), async (importOriginal) => {
  const { axiosClient: client } = await importOriginal();
  return {
    axiosClient: Object.assign(client, {
      get: vi.fn<typeof client.get>(),
      post: vi.fn<typeof client.post>(),
      delete: vi.fn<typeof client.delete>(),
    }),
  };
});

describe('recipient API service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses the versioned endpoint and normalizes backend recipient records', async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({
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
    } as never);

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
    expect(axiosClient.get).toHaveBeenCalledWith('/v1/recipients?userId=1');
  });

  it('sends the required user ID when creating a backend recipient', async () => {
    vi.mocked(axiosClient.post).mockResolvedValueOnce({
      data: {
        id: 13,
        name: 'Anh Trung',
        relationship: 'FAMILY',
        gender: 'MALE',
        birthday: '1995-03-15',
        notes: 'Thích đồ công nghệ',
        createdAt: '2026-01-02T03:04:05.000Z',
      },
    } as never);

    await recipientApi.create({
      name: 'Anh Trung',
      relationship: 'family',
      gender: 'male',
      birthday: '1995-03-15',
      notes: 'Thích đồ công nghệ',
    });

    expect(axiosClient.post).toHaveBeenCalledWith('/v1/recipients', {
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
    vi.mocked(axiosClient.post).mockResolvedValueOnce({ data: recipient } as never);
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: [recipient] } as never);

    await expect(
      recipientApi.create({
        name: recipient.name,
        relationship: 'other',
        customRelationship: recipient.relationship,
      }),
    ).resolves.toMatchObject({ relationship: 'other', customRelationship: 'Hàng xóm' });
    expect(axiosClient.post).toHaveBeenCalledWith('/v1/recipients', {
      userId: 1,
      name: 'Anh Trung',
      relationship: 'Hàng xóm',
    });

    await expect(recipientApi.getAll()).resolves.toMatchObject([
      { name: 'Anh Trung', relationship: 'other', customRelationship: 'Hàng xóm' },
    ]);
  });
});
