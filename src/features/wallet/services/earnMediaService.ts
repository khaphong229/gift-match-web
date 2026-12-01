/**
 * Dá»‹ch vá»¥ HTTP gá»i cÃ¡c endpoint LÆ°á»›t QuÃ  Nháº­n Xu vÃ  Xem Video Nháº­n Xu (`SVC-5`) qua
 * API Gateway (`:8080/api/v1`). Payload Ä‘Æ°á»£c lá»c tráº¯ng: client khÃ´ng bao giá» gá»­i
 * `rewardCoin`, `elapsedSeconds` hay `startedAt`; server tá»± Ä‘o thá»i lÆ°á»£ng há»£p lá»‡.
 */

import { buildIdempotentConfig, createIdempotencyKey } from '@/features/billing/utils/billingHttp';
import type {
  ClaimVideoRewardResponseDto,
  CompleteProductViewRequestDto,
  CompleteProductViewResponseDto,
  StartProductViewRequestDto,
  StartProductViewResponseDto,
  StartVideoViewSessionResponseDto,
  SwipeCatalogProduct,
  SwipeProductsPageResult,
  SwipeProductsQueryParams,
  VideoFeedQueryParams,
  VideoFeedResponseDto,
  VideoHeartbeatRequestDto,
  VideoHeartbeatResponseDto,
  VideoRewardStatusResponseDto,
} from '@/features/wallet/types/earnMedia.types';
import { axiosClient } from '@/libs/AxiosClient';

const DEFAULT_PRODUCTS_LIMIT = 12;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Converts a raw number or numeric string into a finite number.
 *
 * @param value - Raw value.
 * @returns Finite number, or `undefined` when not numeric.
 */
const toFiniteNumber = (value: unknown) => {
  const candidate = typeof value === 'string' && value.trim().length > 0 ? Number(value) : value;
  return typeof candidate === 'number' && Number.isFinite(candidate) ? candidate : undefined;
};

/**
 * Reads the first finite number found under the given keys.
 *
 * @param source - Raw record.
 * @param keys - Candidate keys in priority order.
 * @returns Finite number, or `undefined` when none match.
 */
const pickNumber = (source: Record<string, unknown>, keys: readonly string[]) =>
  keys.map((key) => toFiniteNumber(source[key])).find((value) => value !== undefined);

/**
 * Reads the first non-empty string found under the given keys.
 *
 * @param source - Raw record.
 * @param keys - Candidate keys in priority order.
 * @returns Trimmed string, or `undefined` when none match.
 */
const pickString = (source: Record<string, unknown>, keys: readonly string[]) =>
  keys
    .map((key) => source[key])
    .find((value): value is string => typeof value === 'string' && value.trim().length > 0)
    ?.trim();

/**
 * Resolves the first image URL from flat fields or an `images` array.
 *
 * @param source - Raw product record.
 * @returns Image URL, or `undefined`.
 */
const pickImageUrl = (source: Record<string, unknown>) => {
  const { images } = source;
  const first: unknown = Array.isArray(images) ? images[0] : null;
  const normalizedFirst = typeof first === 'string' ? { url: first } : first;
  const fromImages = isRecord(normalizedFirst)
    ? pickString(normalizedFirst, ['url', 'imageUrl'])
    : undefined;

  return pickString(source, ['imageUrl', 'thumbnailUrl', 'image', 'thumbnail']) ?? fromImages;
};

/**
 * Normalizes a single raw product record into a `SwipeCatalogProduct`.
 *
 * @param raw - Unknown product record from `GET /products`.
 * @returns Normalized product, or `null` when mandatory fields are missing.
 */
const normalizeSwipeProduct = (raw: unknown): SwipeCatalogProduct | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const productId = pickNumber(raw, ['productId', 'id']);
  const title = pickString(raw, ['title', 'name', 'productName']);
  if (productId === undefined || !Number.isInteger(productId) || productId <= 0 || !title) {
    return null;
  }

  const price = pickNumber(raw, ['price', 'salePrice', 'currentPrice']) ?? 0;
  const originalPrice = pickNumber(raw, ['originalPrice', 'listPrice']);
  const discountPercent =
    pickNumber(raw, ['discountPercent']) ??
    (originalPrice && originalPrice > price && price > 0
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : undefined);
  const categoryRecord = isRecord(raw.category) ? raw.category : null;

  return {
    productId,
    title,
    price,
    originalPrice,
    imageUrl: pickImageUrl(raw),
    discountPercent,
    matchScore: pickNumber(raw, ['matchScore']),
    meaningQuote: pickString(raw, ['meaningQuote', 'meaning']),
    merchantName: pickString(raw, ['merchantName', 'platform', 'shopName']),
    category: categoryRecord
      ? pickString(categoryRecord, ['name'])
      : pickString(raw, ['category', 'categoryName']),
  };
};

/**
 * Normalizes `GET /products` responses (`{ items }`, `{ data }`, or a raw array).
 *
 * @param raw - Unknown response body.
 * @param requestedPage - Page number that was requested.
 * @param limit - Page size that was requested.
 * @param fallbackMeta - Optional pagination metadata preserved from the outer API envelope.
 * @returns Normalized product page.
 */
const normalizeSwipeProductsResponse = (
  raw: unknown,
  requestedPage: number,
  limit: number,
  fallbackMeta?: Record<string, unknown>,
): SwipeProductsPageResult => {
  let rawItems: unknown[] = [];
  let meta: Record<string, unknown> = fallbackMeta ?? {};

  if (Array.isArray(raw)) {
    rawItems = raw;
  } else if (isRecord(raw)) {
    const list = Array.isArray(raw.items) ? raw.items : raw.data;
    rawItems = Array.isArray(list) ? list : [];
    meta = isRecord(raw.meta) ? raw.meta : { ...fallbackMeta, ...raw };
  }

  const items: SwipeCatalogProduct[] = [];
  for (const entry of rawItems) {
    const product = normalizeSwipeProduct(entry);
    if (product) {
      items.push(product);
    }
  }

  const page = pickNumber(meta, ['page']) ?? requestedPage;
  const totalPages = pickNumber(meta, ['totalPages']);
  const explicitHasMore = meta.hasNextPage ?? meta.hasMore;
  let hasMore = rawItems.length >= limit;
  if (typeof explicitHasMore === 'boolean') {
    hasMore = explicitHasMore;
  } else if (totalPages !== undefined) {
    hasMore = page < totalPages;
  }

  return { items, page, hasMore };
};

/**
 * HTTP client methods for swipe-to-earn product views and short video rewards (`SVC-5`).
 */
export const earnMediaService = {
  /**
   * Fetches a page of products for the swipe grid (`GET /products`).
   *
   * @param query - Optional page and limit.
   * @returns Normalized product page.
   */
  async getSwipeProducts(query?: SwipeProductsQueryParams): Promise<SwipeProductsPageResult> {
    const page = query?.page && query.page > 0 ? Math.trunc(query.page) : 1;
    const limit =
      query?.limit && query.limit > 0 ? Math.trunc(query.limit) : DEFAULT_PRODUCTS_LIMIT;
    const response = await axiosClient.get<unknown>('/products', { params: { page, limit } });
    const responseMeta = 'meta' in response && isRecord(response.meta) ? response.meta : undefined;
    return normalizeSwipeProductsResponse(response.data, page, limit, responseMeta);
  },

  /**
   * Starts a server-timed product view session (`POST /wallet/product-views/start`).
   *
   * @param input - Product identifier only.
   * @returns Session policy, reward amount, and daily quota counters.
   */
  async startProductView(input: StartProductViewRequestDto): Promise<StartProductViewResponseDto> {
    const response = await axiosClient.post<StartProductViewResponseDto>(
      '/wallet/product-views/start',
      { productId: Math.trunc(input.productId) },
    );
    return response.data;
  },

  /**
   * Completes a product view session (`POST /wallet/product-views/:sessionId/complete`)
   * with an `Idempotency-Key`; the server measures `completedAt - startedAt`.
   *
   * @param input - Session ID and optional idempotency key.
   * @returns Reward ledger entry, new balance, and updated quota counters.
   */
  async completeProductView(
    input: CompleteProductViewRequestDto,
  ): Promise<CompleteProductViewResponseDto> {
    const cleanKey = input.idempotencyKey?.trim();
    const idempotencyKey =
      cleanKey && cleanKey.length > 0 ? cleanKey : createIdempotencyKey('product-view');

    const response = await axiosClient.post<CompleteProductViewResponseDto>(
      `/wallet/product-views/${encodeURIComponent(input.sessionId)}/complete`,
      { idempotencyKey },
      buildIdempotentConfig(idempotencyKey),
    );
    return response.data;
  },

  /**
   * Fetches the public vertical video feed (`GET /videos/feed`).
   *
   * @param query - Optional cursor and limit.
   * @returns Feed settings, items, and next cursor.
   */
  async getVideoFeed(query?: VideoFeedQueryParams): Promise<VideoFeedResponseDto> {
    const params: Record<string, string | number> = {};
    const cursor = query?.cursor?.trim();
    if (cursor) {
      params.cursor = cursor;
    }
    if (query?.limit && query.limit > 0) {
      params.limit = Math.trunc(query.limit);
    }

    const response = await axiosClient.get<VideoFeedResponseDto>('/videos/feed', { params });
    return response.data;
  },

  /**
   * Fetches today's video reward quota (`GET /wallet/video-rewards/status`).
   *
   * @returns Daily limit, earned coins, remaining quota, and balance.
   */
  async getVideoRewardStatus(): Promise<VideoRewardStatusResponseDto> {
    const response = await axiosClient.get<VideoRewardStatusResponseDto>(
      '/wallet/video-rewards/status',
    );
    return response.data;
  },

  /**
   * Starts a video view session (`POST /videos/:videoId/view-sessions`) with an empty body.
   *
   * @param videoId - Target video identifier.
   * @returns Started session with reward snapshot.
   */
  async startVideoViewSession(videoId: string): Promise<StartVideoViewSessionResponseDto> {
    const response = await axiosClient.post<StartVideoViewSessionResponseDto>(
      `/videos/${encodeURIComponent(videoId)}/view-sessions`,
      {},
    );
    return response.data;
  },

  /**
   * Sends a playback heartbeat (`POST /videos/view-sessions/:sessionId/heartbeat`).
   *
   * @param sessionId - Active view session ID.
   * @param payload - Monotonic watched second and playback/visibility flags.
   * @returns Server-accepted progress and claim eligibility.
   */
  async sendVideoHeartbeat(
    sessionId: string,
    payload: VideoHeartbeatRequestDto,
  ): Promise<VideoHeartbeatResponseDto> {
    const response = await axiosClient.post<VideoHeartbeatResponseDto>(
      `/videos/view-sessions/${encodeURIComponent(sessionId)}/heartbeat`,
      {
        watchedSecond: Math.max(0, Math.trunc(payload.watchedSecond)),
        playing: payload.playing,
        visible: payload.visible,
      },
    );
    return response.data;
  },

  /**
   * Claims the reward for an eligible session (`POST /videos/view-sessions/:sessionId/claim`).
   *
   * @param sessionId - Eligible view session ID.
   * @returns Credited coins, daily quota, and new balance.
   */
  async claimVideoReward(sessionId: string): Promise<ClaimVideoRewardResponseDto> {
    const response = await axiosClient.post<ClaimVideoRewardResponseDto>(
      `/videos/view-sessions/${encodeURIComponent(sessionId)}/claim`,
      {},
    );
    return response.data;
  },
};
