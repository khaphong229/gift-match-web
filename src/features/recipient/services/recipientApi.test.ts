import { afterEach, describe, expect, it, vi } from 'vitest';
import type { axiosClient } from '@/libs/AxiosClient';
import { recipientApi } from './recipientApi';

const axiosMocks = vi.hoisted(() => ({
  get: vi.fn<typeof axiosClient.get>(),
  post: vi.fn<typeof axiosClient.post>(),
  delete: vi.fn<typeof axiosClient.delete>(),
}));

vi.mock(import('@/libs/AxiosClient'), async (importOriginal) => {
  const { axiosClient: client } = await importOriginal();
  return {
    axiosClient: Object.assign(client, axiosMocks),
  };
});

describe('recipient API service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the versioned endpoint and normalizes backend recipient records', async () => {
    axiosMocks.get.mockResolvedValueOnce({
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
    expect(axiosMocks.get).toHaveBeenCalledWith('/v1/recipients');
  });

  it('sends the required user ID when creating a backend recipient', async () => {
    axiosMocks.post.mockResolvedValueOnce({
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

    expect(axiosMocks.post).toHaveBeenCalledWith('/v1/recipients', {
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
    axiosMocks.post.mockResolvedValueOnce({ data: recipient });
    axiosMocks.get.mockResolvedValueOnce({ data: [recipient] });

    await expect(
      recipientApi.create({
        name: recipient.name,
        relationship: 'other',
        customRelationship: recipient.relationship,
      }),
    ).resolves.toMatchObject({ relationship: 'other', customRelationship: 'Hàng xóm' });
    expect(axiosMocks.post).toHaveBeenCalledWith('/v1/recipients', {
      name: 'Anh Trung',
      relationship: 'Hàng xóm',
    });

    await expect(recipientApi.getAll()).resolves.toMatchObject([
      { name: 'Anh Trung', relationship: 'other', customRelationship: 'Hàng xóm' },
    ]);
  });

  it('sends preset relationship codes with preferences and reads them back', async () => {
    const recipient = {
      id: 15,
      name: 'Chị Lan',
      relationship: 'BOSS',
      gender: 'FEMALE',
      ageGroup: '26_40',
      interestSlugs: ['tra', 'gom-su'],
      avoidSlugs: ['ruou'],
      createdAt: '2026-01-02T03:04:05.000Z',
    };
    axiosMocks.post.mockResolvedValueOnce({ data: recipient });

    await expect(
      recipientApi.create({
        name: 'Chị Lan',
        relationship: 'colleague',
        relationshipCode: 'boss',
        gender: 'female',
        ageGroup: '26_40',
        interestSlugs: ['tra', 'gom-su'],
        avoidSlugs: ['ruou'],
      }),
    ).resolves.toMatchObject({
      relationship: 'colleague',
      relationshipCode: 'boss',
      ageGroup: '26_40',
      interestSlugs: ['tra', 'gom-su'],
      avoidSlugs: ['ruou'],
    });
    expect(axiosMocks.post).toHaveBeenCalledWith('/v1/recipients', {
      name: 'Chị Lan',
      relationship: 'BOSS',
      gender: 'FEMALE',
      ageGroup: '26_40',
      interestSlugs: ['tra', 'gom-su'],
      avoidSlugs: ['ruou'],
    });
  });
});
