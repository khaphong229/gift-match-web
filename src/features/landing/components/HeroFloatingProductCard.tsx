/**
 * Thẻ nổi hiển thị sản phẩm thật từ SVC-2 (`GET /api/v1/products`) trên Hero,
 * tự luân phiên đổi sản phẩm mỗi 4 giây, đồng bộ theo lựa chọn Mad-libs và lắc lư nhẹ quanh GiGi.
 */

'use client';

import { useEffect, useState } from 'react';
import { GiftIcon } from '@/components/icons';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogFilterParams, CatalogProductItem } from '@/features/catalog/types';
import { formatMerchantDisplayName } from '@/features/catalog/utils/catalogHelpers';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { HeroMadlibsSelection } from './HeroMadlibsBox';

type HeroPreviewProduct = {
  id: number;
  name: string;
  price: number;
  merchantSource: string;
  thumbnailUrl: string;
  rating: number;
};

const ROTATE_INTERVAL_MS = 4000;
const RING_CIRCUMFERENCE = 157.08;

const RECIPIENT_TAG_MAP: Record<string, string> = {
  Sếp: 'boss',
  Mẹ: 'mother',
  'Người yêu': 'partner',
  'Bạn thân': 'friend',
  'Đồng nghiệp': 'colleague',
};

const MEANING_SLUG_MAP: Record<string, string> = {
  'Biết ơn': 'biet-on',
  'Yêu thương': 'yeu-thuong',
  'Chúc mừng': 'thang-tien',
  'Khích lệ': 'thang-tien',
  'Tinh tế': 'binh-an',
};

const DEFAULT_FALLBACK_PRODUCT: HeroPreviewProduct = {
  id: 104,
  name: 'Bút Ký Kim Loại Khắc Tên Hộp Gỗ',
  price: 480_000,
  merchantSource: 'LAZADA',
  thumbnailUrl:
    'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=240&q=80',
  rating: 4.8,
};

const FALLBACK_PRODUCTS_BY_RECIPIENT: Record<string, HeroPreviewProduct> = {
  Sếp: DEFAULT_FALLBACK_PRODUCT,
  Mẹ: {
    id: 101,
    name: 'Bộ Quà Trà Thảo Mộc Đông Trùng',
    price: 450_000,
    merchantSource: 'SHOPEE',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=240&q=80',
    rating: 4.9,
  },
  'Người yêu': {
    id: 103,
    name: 'Set Nến Thơm Tinh Dầu & Hoa Khô',
    price: 450_000,
    merchantSource: 'TIKTOK',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=240&q=80',
    rating: 4.95,
  },
  'Bạn thân': {
    id: 105,
    name: 'Túi Thơm Thảo Mộc Oải Hương',
    price: 189_000,
    merchantSource: 'SHOPEE',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=240&q=80',
    rating: 4.85,
  },
  'Đồng nghiệp': {
    id: 102,
    name: 'Khăn Lụa Tơ Tằm Thêu Hoa Sen',
    price: 420_000,
    merchantSource: 'SHOPEE',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=240&q=80',
    rating: 4.9,
  },
};

const buildFallbackPlaylist = (recipient: string): HeroPreviewProduct[] => {
  const lead = FALLBACK_PRODUCTS_BY_RECIPIENT[recipient] ?? DEFAULT_FALLBACK_PRODUCT;
  const rest = Object.values(FALLBACK_PRODUCTS_BY_RECIPIENT).filter((item) => item.id !== lead.id);
  return [lead, ...rest];
};

const buildFilterParams = (selection: HeroMadlibsSelection): CatalogFilterParams => {
  const params: CatalogFilterParams = {
    tag: RECIPIENT_TAG_MAP[selection.recipient],
    meaning: MEANING_SLUG_MAP[selection.meaning],
    sort: 'popular',
    limit: 6,
  };

  if (selection.budget === 'Dưới 200K') {
    params.maxPrice = 200_000;
  } else if (selection.budget === '200 – 500K') {
    params.minPrice = 200_000;
    params.maxPrice = 500_000;
  } else if (selection.budget === '300 – 500K') {
    params.minPrice = 250_000;
    params.maxPrice = 550_000;
  } else if (selection.budget === '500K – 1Tr') {
    params.minPrice = 500_000;
    params.maxPrice = 1_000_000;
  } else if (selection.budget === 'Trên 1Tr') {
    params.minPrice = 800_000;
  }

  return params;
};

const toPreviewProduct = (item: CatalogProductItem): HeroPreviewProduct => ({
  id: item.id,
  name: item.name,
  price: item.price,
  merchantSource: item.merchantSource,
  thumbnailUrl: item.thumbnailUrl,
  rating: item.rating > 0 ? item.rating : 4.8,
});

const mergeUniqueProducts = (
  primary: CatalogProductItem[],
  secondary: CatalogProductItem[],
): HeroPreviewProduct[] => {
  const seen = new Set<number>();
  const combined: HeroPreviewProduct[] = [];
  for (const item of [...primary, ...secondary]) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      combined.push(toPreviewProduct(item));
    }
    if (combined.length >= 6) {
      break;
    }
  }
  return combined;
};

/**
 * Hiển thị thẻ nổi sản phẩm thật lấy từ catalog-service, tự động luân phiên mỗi 4 giây
 * và tạm dừng khi người dùng rê chuột vào để đọc.
 *
 * @param props - Tiêu chí Mad-libs hiện tại khách đang chọn ở cột trái Hero.
 * @returns Thẻ sản phẩm nổi đặt gọn bên dưới chân GiGi không che khuất linh vật.
 */
export const HeroFloatingProductCard = (props: { selection: HeroMadlibsSelection }) => {
  const [livePlaylist, setLivePlaylist] = useState<HeroPreviewProduct[]>([]);
  const [failedThumb, setFailedThumb] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const { recipient, meaning, budget } = props.selection;
  const selectionKey = `${recipient}|${meaning}|${budget}`;
  const [rotation, setRotation] = useState({ key: selectionKey, index: 0 });

  useEffect(() => {
    let active = true;

    const loadPreviewProducts = async () => {
      try {
        const filtered = await catalogApi.listProducts(
          buildFilterParams({ recipient, occasion: '', meaning, budget }),
        );
        const popular =
          filtered.length >= 5 ? [] : await catalogApi.listProducts({ sort: 'popular', limit: 6 });
        if (active) {
          setLivePlaylist(mergeUniqueProducts(filtered, popular));
        }
      } catch {
        if (active) {
          setLivePlaylist([]);
        }
      }
    };

    void loadPreviewProducts();
    return () => {
      active = false;
    };
  }, [recipient, meaning, budget]);

  const playlist = livePlaylist.length > 0 ? livePlaylist : buildFallbackPlaylist(recipient);
  const playlistSize = playlist.length;

  useEffect(() => {
    const timerId =
      !isHovered && playlistSize > 1
        ? window.setInterval(() => {
            setRotation((prev) => {
              const currentIndex = prev.key === selectionKey ? prev.index : 0;
              return {
                key: selectionKey,
                index: (currentIndex + 1) % playlistSize,
              };
            });
          }, ROTATE_INTERVAL_MS)
        : undefined;

    return () => {
      if (timerId !== undefined) {
        window.clearInterval(timerId);
      }
    };
  }, [isHovered, playlistSize, selectionKey]);

  const currentIndex = rotation.key === selectionKey ? rotation.index % playlistSize : 0;
  const product = playlist[currentIndex] ?? DEFAULT_FALLBACK_PRODUCT;
  const matchScore = Math.min(9.9, Math.max(8.8, Number((product.rating * 1.98).toFixed(1))));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - matchScore / 10);
  const showImage = Boolean(product.thumbnailUrl) && failedThumb !== product.thumbnailUrl;

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      className="gm-hero-card-sway-2 absolute top-[256px] left-0 w-[316px] rounded-[22px] border border-gm-outline bg-white p-3 shadow-[0_18px_40px_rgba(35,39,45,0.10)] sm:top-[294px] sm:w-[358px] sm:p-3.5"
    >
      <div
        key={`${product.id}-${currentIndex}`}
        className="gm-hero-product-swap flex w-full items-center gap-3"
      >
        {/* Ảnh sản phẩm thật bo góc */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gm-primary-soft">
          {showImage ? (
            // oxlint-disable-next-line next/no-img-element
            <img
              src={product.thumbnailUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              onError={() => {
                setFailedThumb(product.thumbnailUrl);
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <GiftIcon size={24} className="text-gm-primary-ink" />
          )}
        </div>

        {/* Tên 2 dòng rõ ràng + sàn TMĐT & giá VND thật */}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[13px] leading-snug font-bold text-pretty text-gm-ink sm:text-sm">
            {product.name}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-gm-ink-muted tabular-nums">
            {formatMerchantDisplayName(product.merchantSource)} · {formatCurrencyVnd(product.price)}
          </p>
        </div>

        {/* Đồng hồ điểm phù hợp gọn sạch, không tràn chữ lên viền */}
        <div
          aria-label={`Độ phù hợp ${matchScore.toFixed(1)} trên 10`}
          className="relative h-14 w-14 shrink-0"
        >
          <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="25" fill="#FFFFFF" stroke="#F3EFE6" strokeWidth="7" />
            <circle
              cx="32"
              cy="32"
              r="25"
              fill="none"
              stroke="#EF6B5B"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 32 32)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[15px] leading-none font-extrabold text-gm-ink tabular-nums">
              {matchScore.toFixed(1)}
            </span>
            <span className="mt-0.5 text-[9px] leading-none font-bold text-gm-ink-muted">/10</span>
          </div>
        </div>
      </div>
    </div>
  );
};
