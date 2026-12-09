import { serializeJsonLd } from '@/utils/Seo';

/**
 * Nhúng dữ liệu có cấu trúc schema.org để công cụ tìm kiếm hiểu nội dung trang.
 *
 * @param props - Object schema.org cần nhúng.
 * @returns Thẻ script JSON-LD.
 */
export const JsonLd = (props: { data: Record<string, unknown> }) => (
  <script
    type="application/ld+json"
    // oxlint-disable-next-line react/no-danger -- nội dung đã được serializeJsonLd thoát ký tự `<`.
    dangerouslySetInnerHTML={{ __html: serializeJsonLd(props.data) }}
  />
);
