import { afterEach, describe, expect, it, vi } from 'vitest';
import type { axiosClient } from '@/libs/AxiosClient';
import { recipientGiftApi } from './recipientGiftApi';

const axiosMocks = vi.hoisted(() => ({
  get: vi.fn<typeof axiosClient.get>(),
  post: vi.fn<typeof axiosClient.post>(),
  patch: vi.fn<typeof axiosClient.patch>(),
}));

vi.mock(import('@/libs/AxiosClient'), async (importOriginal) => {
  const { axiosClient: client } = await importOriginal();
  return {
    axiosClient: Object.assign(client, axiosMocks),
  };
});

const backendGift = {
  id: 7,
  recipientId: 12,
  status: 'SAVED',
  source: 'CATALOG',
  productId: 101,
  productName: 'Bộ quà Trà',
  thumbnailUrl: null,
  affiliateUrl: null,
  merchantSource: 'SHOPEE',
  price: 650_000,
  occasion: 'Sinh nhật',
  matchScore: null,
  giftedDate: null,
  notes: null,
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('recipient gift API service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists gifts of a recipient with string recipient ids', async () => {
    axiosMocks.get.mockResolvedValueOnce({ data: [backendGift] });

    const gifts = await recipientGiftApi.list('12');

    expect(axiosMocks.get).toHaveBeenCalledWith('/v1/recipients/12/gifts');
    expect(gifts[0]?.recipientId).toBe('12');
  });

  it('saves a product by id only', async () => {
    axiosMocks.post.mockResolvedValueOnce({ data: backendGift });

    await recipientGiftApi.save('12', { productId: 101, occasion: 'Sinh nhật' });

    expect(axiosMocks.post).toHaveBeenCalledWith('/v1/recipients/12/gifts/saved', {
      productId: 101,
      occasion: 'Sinh nhật',
    });
  });

  it('marks a saved gift as gifted', async () => {
    axiosMocks.patch.mockResolvedValueOnce({
      data: { ...backendGift, status: 'GIFTED', giftedDate: '2026-12-08' },
    });

    const gift = await recipientGiftApi.markGifted('12', 7, { giftedDate: '2026-12-08' });

    expect(axiosMocks.patch).toHaveBeenCalledWith('/v1/recipients/12/gifts/7/mark-gifted', {
      giftedDate: '2026-12-08',
    });
    expect(gift.status).toBe('GIFTED');
  });

  it('reads the saved status of a product', async () => {
    axiosMocks.get.mockResolvedValueOnce({
      data: {
        productId: 101,
        savedGiftIdByRecipient: { '12': 7 },
        lastGiftedDateByRecipient: {},
      },
    });

    await expect(recipientGiftApi.getProductStatus(101)).resolves.toStrictEqual({
      savedGiftIdByRecipient: { '12': 7 },
      lastGiftedDateByRecipient: {},
    });
    expect(axiosMocks.get).toHaveBeenCalledWith('/v1/recipients/gifts/saved-status', {
      params: { productId: 101 },
    });
  });
});
