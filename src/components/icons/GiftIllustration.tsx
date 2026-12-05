export type GiftIllustrationName =
  | 'book'
  | 'box'
  | 'candle'
  | 'clock'
  | 'plant'
  | 'scarf'
  | 'tea'
  | 'vase';

const LINE = '#D95D4C';
const BLUSH = '#F5A89C';
const GOLD = '#F2B544';

const Shadow = (props: { cy: number; rx: number; ry: number }) => (
  <ellipse cx="60" cy={props.cy} rx={props.rx} ry={props.ry} fill={BLUSH} opacity="0.5" />
);

const illustrationMap: Record<GiftIllustrationName, React.ReactNode> = {
  book: (
    <>
      <Shadow cy={100} rx={36} ry={5} />
      <path
        d="M30 26h48a8 8 0 0 1 8 8v58H38a8 8 0 0 1-8-8Z"
        fill={BLUSH}
        stroke={LINE}
        strokeWidth="3"
      />
      <path d="M30 84a8 8 0 0 1 8-8h48" stroke={LINE} strokeWidth="3" />
      <path d="M46 44h26M46 54h18" stroke={LINE} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  box: (
    <>
      <Shadow cy={100} rx={38} ry={5} />
      <rect
        x="26"
        y="50"
        width="68"
        height="44"
        rx="6"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
      />
      <rect
        x="22"
        y="38"
        width="76"
        height="16"
        rx="5"
        fill={BLUSH}
        stroke={LINE}
        strokeWidth="3"
      />
      <path d="M60 38v56" stroke={LINE} strokeWidth="3" />
      <path
        d="M60 38c-4-14-22-16-20-4 1 6 14 4 20 4Zm0 0c4-14 22-16 20-4-1 6-14 4-20 4Z"
        fill={GOLD}
        stroke={LINE}
        strokeWidth="2.5"
      />
    </>
  ),
  candle: (
    <>
      <Shadow cy={100} rx={30} ry={5} />
      <rect
        x="40"
        y="46"
        width="40"
        height="50"
        rx="8"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
      />
      <rect x="41.5" y="70" width="37" height="12" fill={BLUSH} />
      <path d="M60 46V36" stroke={LINE} strokeWidth="3" />
      <path d="M60 18c5 6 7 10 0 18-7-8-5-12 0-18Z" fill={GOLD} stroke={LINE} strokeWidth="2.5" />
    </>
  ),
  clock: (
    <>
      <Shadow cy={100} rx={30} ry={5} />
      <rect
        x="32"
        y="26"
        width="56"
        height="66"
        rx="14"
        fill={BLUSH}
        stroke={LINE}
        strokeWidth="3"
      />
      <circle cx="60" cy="58" r="18" fill="#FFFFFF" stroke={LINE} strokeWidth="3" />
      <path d="M60 48v10l7 5" stroke={LINE} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  plant: (
    <>
      <Shadow cy={98} rx={34} ry={5} />
      <path
        d="M38 66h44l-6 30H44Z"
        fill={GOLD}
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M60 66V40" stroke={LINE} strokeWidth="3" />
      <path
        d="M60 42c0-12 8-20 22-20 0 12-8 20-22 20Z"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
      />
      <path
        d="M60 50c0-10-7-17-18-17 0 10 7 17 18 17Z"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
      />
    </>
  ),
  scarf: (
    <>
      <Shadow cy={100} rx={30} ry={5} />
      <path
        d="M36 20h48L74 46l10 50H70L60 62 50 96H36l10-50Z"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M42 34h36" stroke={GOLD} strokeWidth="8" />
    </>
  ),
  tea: (
    <>
      <Shadow cy={96} rx={40} ry={6} />
      <path
        d="M28 50h52v18a22 22 0 0 1-22 22h-8a22 22 0 0 1-22-22Z"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
      />
      <path d="M80 56h6a10 10 0 0 1 0 20h-7" stroke={LINE} strokeWidth="3" />
      <path
        d="M44 24c0 6 6 6 6 13M58 22c0 6 6 6 6 13"
        stroke={LINE}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  vase: (
    <>
      <Shadow cy={100} rx={30} ry={5} />
      <path
        d="M48 18h24M52 18v12c-14 7-18 18-18 32 0 18 11 34 26 34s26-16 26-34c0-14-4-25-18-32V18"
        fill="#FFFFFF"
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M38 62c14 6 30 6 44 0" stroke={BLUSH} strokeWidth="8" />
    </>
  ),
};

export type GiftIllustrationProps = {
  name: GiftIllustrationName;
  size?: number | string;
  className?: string;
  alt?: string;
};

/**
 * Hình minh hoạ món quà (Figma: `illustration/*`), dùng làm ảnh thay thế cho sản phẩm hoặc trạng thái trống.
 *
 * @param props - Tên hình, kích thước, class và mô tả cho trình đọc màn hình (bỏ trống nếu chỉ để trang trí).
 * @returns Hình minh hoạ dạng SVG.
 */
export const GiftIllustration = (props: GiftIllustrationProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={props.size ?? 120}
    height={props.size ?? 120}
    viewBox="0 0 120 120"
    fill="none"
    className={props.className}
    role={props.alt ? 'img' : undefined}
    aria-label={props.alt}
    aria-hidden={props.alt ? undefined : true}
  >
    {illustrationMap[props.name]}
  </svg>
);
