import type { ReactNode } from 'react';

export type OccasionSlug = 'giang-sinh' | 'tet' | 'valentine' | '8-3' | '20-10' | '20-11';

const OCCASION_ARTWORK: Record<OccasionSlug, ReactNode> = {
  'giang-sinh': (
    <>
      {/* Thân cây thông */}
      <rect
        x="24"
        y="43"
        width="8"
        height="7"
        rx="2"
        fill="#C98A55"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* 3 tầng tán thông Noel */}
      <path
        d="M28 15 12 34h8l-6 10h28l-6-10h8L28 15Z"
        fill="#43A372"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M28 15 17 28h22L28 15Z"
        fill="#5BC08D"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Ngôi sao vàng đỉnh cây */}
      <path
        d="M28 5.5 30 10l4.8.6-3.5 3.1 1 4.6L28 15.8l-4.3 2.5 1-4.6-3.5-3.1L26 10l2-4.5Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Quả châu trang trí & tuyết nhỏ */}
      <circle cx="24" cy="31" r="2.6" fill="#EF6B5B" stroke="#23272D" strokeWidth="1.5" />
      <circle cx="33" cy="37" r="2.6" fill="#F2B544" stroke="#23272D" strokeWidth="1.5" />
      <circle cx="22" cy="39" r="2.2" fill="#F7B9B2" stroke="#23272D" strokeWidth="1.4" />
      <circle cx="11" cy="17" r="1.7" fill="#EF6B5B" />
      <circle cx="46" cy="22" r="1.9" fill="#F2B544" />
    </>
  ),
  tet: (
    <>
      {/* Bao lì xì đỏ cam */}
      <g transform="rotate(-8 25 29)">
        <rect
          x="12"
          y="10"
          width="24"
          height="34"
          rx="5"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M12 19c4.5 4.2 19.5 4.2 24 0"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Đồng xu vàng ở giữa bao */}
        <circle cx="24" cy="27" r="5.5" fill="#F2B544" stroke="#23272D" strokeWidth="1.7" />
        <rect x="22.2" y="25.2" width="3.6" height="3.6" rx="0.6" fill="#EF6B5B" />
      </g>
      {/* Hoa mai vàng 5 cánh góc phải dưới */}
      <g transform="translate(38 35)">
        <circle cx="0" cy="-6" r="4" fill="#F2B544" stroke="#23272D" strokeWidth="1.6" />
        <circle cx="5.7" cy="-1.8" r="4" fill="#F2B544" stroke="#23272D" strokeWidth="1.6" />
        <circle cx="3.5" cy="4.8" r="4" fill="#F2B544" stroke="#23272D" strokeWidth="1.6" />
        <circle cx="-3.5" cy="4.8" r="4" fill="#F2B544" stroke="#23272D" strokeWidth="1.6" />
        <circle cx="-5.7" cy="-1.8" r="4" fill="#F2B544" stroke="#23272D" strokeWidth="1.6" />
        <circle cx="0" cy="0" r="2.6" fill="#EF6B5B" stroke="#23272D" strokeWidth="1.4" />
      </g>
      <circle cx="44" cy="14" r="2" fill="#F2B544" />
    </>
  ),
  valentine: (
    <>
      {/* Phong thư tình kem ấm */}
      <rect
        x="9"
        y="22"
        width="38"
        height="25"
        rx="5"
        fill="#FDF3D8"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="m10 24 18 13 18-13"
        fill="none"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Trái tim phụ hồng phấn */}
      <path
        d="M39 20c-3.2-2.4-6-4.7-6-7.6a3.4 3.4 0 0 1 6-2.1 3.4 3.4 0 0 1 6 2.1c0 2.9-2.8 5.2-6 7.6Z"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Trái tim chính màu coral */}
      <path
        d="M27 31c-6.2-4.4-11-8.5-11-13.5a5.8 5.8 0 0 1 11-2.5 5.8 5.8 0 0 1 11 2.5c0 5-4.8 9.1-11 13.5Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Chấm sáng vàng */}
      <circle cx="13" cy="14" r="2" fill="#F2B544" />
    </>
  ),
  '8-3': (
    <>
      {/* Giấy gói bó hoa hình phễu */}
      <path
        d="M17 29h22l-8.8 19.5a2.4 2.4 0 0 1-4.4 0L17 29Z"
        fill="#FDF3D8"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Lá xanh hai bên */}
      <path
        d="M19 29c-5-2.5-7-7-5-11 4.5 1 7.5 4.8 8 11Z"
        fill="#43A372"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M37 29c5-2.5 7-7 5-11-4.5 1-7.5 4.8-8 11Z"
        fill="#43A372"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Hoa tulip phụ hai bên */}
      <path
        d="M20 26a5.5 5.5 0 0 1-5-5.5V15l3 2.5L20 14l2 3.5 3-2.5v5.5a5.5 5.5 0 0 1-5 5.5Z"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M36 26a5.5 5.5 0 0 1-5-5.5V15l3 2.5L36 14l2 3.5 3-2.5v5.5a5.5 5.5 0 0 1-5 5.5Z"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Bông hoa tulip chính ở giữa */}
      <path
        d="M28 28a6.8 6.8 0 0 1-6.5-6.8V13l3.6 3L28 10.5 30.9 16l3.6-3v8.2A6.8 6.8 0 0 1 28 28Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Nơ buộc bó hoa */}
      <path d="M22.5 36.5h11" stroke="#EF6B5B" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="28" cy="36.5" r="2.2" fill="#F2B544" stroke="#23272D" strokeWidth="1.5" />
    </>
  ),
  '20-10': (
    <>
      {/* Lá sen xanh bên dưới */}
      <ellipse cx="28" cy="42" rx="18" ry="5.5" fill="#43A372" stroke="#23272D" strokeWidth="1.9" />
      {/* Cánh hoa sen ngoài hồng phấn */}
      <path
        d="M28 39c-9.5 0-16-5.2-15.5-13.5 5.2.8 10.2 3.8 13.5 9"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M28 39c9.5 0 16-5.2 15.5-13.5-5.2.8-10.2 3.8-13.5 9"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cánh sen lớp giữa */}
      <path
        d="M28 39c-7.2-1.8-10.8-9.2-8-18 4.4 2.4 7.5 6.8 8 12"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M28 39c7.2-1.8 10.8-9.2 8-18-4.4 2.4-7.5 6.8-8 12"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cánh sen chính giữa màu coral */}
      <path
        d="M28 12c5.5 6.8 6.5 16.5 0 27-6.5-10.5-5.5-20.2 0-27Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Nhụy vàng tỏa sáng */}
      <circle cx="28" cy="27" r="3" fill="#F2B544" stroke="#23272D" strokeWidth="1.5" />
      <circle cx="43" cy="15" r="1.9" fill="#F2B544" />
    </>
  ),
  '20-11': (
    <>
      {/* Trang sách mở tri ân thầy cô */}
      <path
        d="M10 19c5.5-2.2 12.5-1.5 18 2.5v22c-5.5-3.2-12.5-3.8-18-2V19Z"
        fill="#FDF3D8"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M46 19c-5.5-2.2-12.5-1.5-18 2.5v22c5.5-3.2 12.5-3.8 18-2V19Z"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Dải ruy-băng đánh dấu trang */}
      <path
        d="M17 18.5v13l3-2.5 3 2.5v-13"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Bút máy ngòi vàng tri ân */}
      <g transform="rotate(32 37 22)">
        <rect
          x="33.5"
          y="7"
          width="7"
          height="19"
          rx="2.5"
          fill="#23272D"
          stroke="#23272D"
          strokeWidth="1.6"
        />
        <path
          d="M34 26h6l-3 7.5-3-7.5Z"
          fill="#F2B544"
          stroke="#23272D"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M34 14h6" stroke="#F2B544" strokeWidth="2" />
      </g>
      {/* Ngôi sao tri ân nhỏ */}
      <circle cx="14" cy="11" r="2" fill="#F2B544" />
    </>
  ),
};

/**
 * Biểu tượng minh họa duotone theo bộ nhận diện GiftMatch cho từng dịp lễ lớn tại Việt Nam.
 *
 * @param props - Mã dịp lễ (`slug`) và class kích thước tuỳ chỉnh.
 * @returns Vector SVG nội tuyến sắc nét cho thẻ `OccasionCard`.
 */
export const OccasionIllustration = (props: { slug: OccasionSlug; className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 56 56"
    fill="none"
    aria-hidden="true"
    className={props.className ?? 'h-10 w-10'}
  >
    {OCCASION_ARTWORK[props.slug]}
  </svg>
);
