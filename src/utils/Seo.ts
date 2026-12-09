import type { Metadata } from 'next';

export const SITE_NAME = 'GiftMatch';

export const DEFAULT_TITLE = 'GiftMatch — Gợi ý quà tặng tinh tế';

export const DEFAULT_DESCRIPTION =
  'Nền tảng gợi ý quà tặng tinh tế cùng GiGi AI, lưu hồ sơ người nhận và nhắc lịch dịp đặc biệt.';

/** Ảnh xem trước mặc định, sinh bởi `src/app/opengraph-image.tsx`. */
export const DEFAULT_OG_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'GiftMatch — Tặng gì bây giờ? Hỏi GiGi là có',
};

/**
 * Open Graph dùng chung. Page nào khai báo `openGraph` sẽ ghi đè toàn bộ object của layout,
 * kể cả ảnh từ `opengraph-image`, nên ảnh mặc định được khai báo tại đây.
 */
export const BASE_OPEN_GRAPH = {
  type: 'website' as const,
  siteName: SITE_NAME,
  locale: 'vi_VN',
  images: [DEFAULT_OG_IMAGE],
};

/**
 * Route khách chưa đăng nhập xem được (khớp `proxy.ts`), cùng tài nguyên crawler cần để hiển thị trang.
 * `/$` chỉ khớp đúng trang chủ, không mở các route con.
 */
export const CRAWLABLE_PATHS = [
  '/$',
  '/dang-nhap',
  '/dang-ky',
  '/w/',
  '/opengraph-image',
  '/_next/',
];

/** Trang công khai đưa vào sitemap, kèm độ ưu tiên và tần suất cập nhật dự kiến. */
export const SITEMAP_ROUTES = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/dang-ky', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/dang-nhap', priority: 0.4, changeFrequency: 'yearly' },
] as const;

/**
 * Dựng metadata cho một trang: tiêu đề, mô tả, canonical và Open Graph đồng bộ với tiêu đề trang.
 *
 * @param options - Tiêu đề, mô tả, đường dẫn canonical và cờ chặn lập chỉ mục.
 * @returns Metadata của trang.
 */
export const buildPageMetadata = (options: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata => ({
  title: options.title,
  description: options.description,
  alternates: { canonical: options.path },
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title: options.title,
    description: options.description,
    url: options.path,
  },
  ...(options.noIndex ? { robots: { index: false, follow: false } } : {}),
});

/**
 * Chuyển dữ liệu có cấu trúc sang chuỗi JSON-LD an toàn để nhúng vào thẻ `<script>`.
 *
 * @param data - Object schema.org.
 * @returns Chuỗi JSON đã thoát ký tự `<` để tránh chèn HTML.
 */
export const serializeJsonLd = (data: Record<string, unknown>) =>
  JSON.stringify(data).replaceAll('<', '\\u003c');
