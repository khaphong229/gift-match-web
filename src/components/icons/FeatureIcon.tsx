import type { SVGProps } from 'react';

export type FeatureIconName =
  | 'calendar'
  | 'cart'
  | 'coin'
  | 'delivery'
  | 'fate'
  | 'gift-card'
  | 'gift'
  | 'lucky-spin'
  | 'meaning'
  | 'people'
  | 'price-scan'
  | 'profile'
  | 'reminder'
  | 'streak'
  | 'swipe'
  | 'video'
  | 'wishlist';

const featureIconMap: Record<FeatureIconName, React.ReactNode> = {
  calendar: (
    <>
      <rect
        x="10"
        y="14"
        width="44"
        height="40"
        rx="8"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M10 26h44V22a8 8 0 0 0-8-8H18a8 8 0 0 0-8 8Z"
        fill="#D9573D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M22 9v9M42 9v9"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 47c-7-5-8-10-4.5-12 2-1 3.5 0 4.5 1.5 1-1.5 2.5-2.5 4.5-1.5 3.5 2 2.5 7-4.5 12Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  cart: (
    <>
      <path
        d="M14 22h36l-3 30a3 3 0 0 1-3 2.7H20a3 3 0 0 1-3-2.7Z"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M24 22v-3a8 8 0 0 1 16 0v3"
        fill="none"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 46c-6-4-6-9-3-10 1.5-.5 2.5.3 3 1.2.5-.9 1.5-1.7 3-1.2 3 1 3 6-3 10Z"
        fill="#D9573D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  coin: (
    <>
      <circle
        cx="32"
        cy="32"
        r="22"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="15" fill="none" stroke="#23272D" strokeWidth="1.4" opacity=".4" />
      <path
        d="M32 41c-9-6-7.5-13-3-13 2 0 3 1.6 3 2.4 0-.8 1-2.4 3-2.4 4.5 0 6 7-3 13Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  delivery: (
    <>
      <rect
        x="6"
        y="18"
        width="32"
        height="24"
        rx="3"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M38 26h10l8 8v8H38Z"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="18"
        cy="46"
        r="5"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="46"
        cy="46"
        r="5"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M14 30h14" stroke="#EF6B5B" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  fate: (
    <>
      <circle
        cx="32"
        cy="32"
        r="24"
        fill="#23272D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M40 18a14 14 0 1 0 6 22 11 11 0 0 1-6-22Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="20" cy="22" r="1.8" fill="#FFFFFF" />
      <circle cx="18" cy="40" r="1.4" fill="#FFFFFF" />
      <path d="M24 30l1.2 2.4 2.4 1.2-2.4 1.2L24 37l-1.2-2.4-2.4-1.2 2.4-1.2Z" fill="#F7B9B2" />
    </>
  ),
  'gift-card': (
    <>
      <rect
        x="8"
        y="16"
        width="48"
        height="34"
        rx="6"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M8 18l24 18 24-18"
        fill="none"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="46"
        cy="44"
        r="8"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M46 40v8M42 44h8" stroke="#23272D" strokeWidth="2" />
    </>
  ),
  gift: (
    <>
      <rect
        x="12"
        y="28"
        width="40"
        height="28"
        rx="6"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="9"
        y="20"
        width="46"
        height="11"
        rx="4"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="29"
        y="20"
        width="6"
        height="36"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 20c-4-9-15-10-13-3 1 3 7 4 13 3Zm0 0c4-9 15-10 13-3-1 3-7 4-13 3Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="48" cy="10" r="3" fill="#EF6B5B" />
      <path d="M14 10l1.5 3 3 1.5-3 1.5L14 19l-1.5-3-3-1.5 3-1.5Z" fill="#F2B544" />
    </>
  ),
  'lucky-spin': (
    <>
      <circle
        cx="32"
        cy="34"
        r="22"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 34 32 12A22 22 0 0 1 54 34Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 34 32 56A22 22 0 0 1 10 34Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="34"
        r="5"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M26 6h12l-6 9Z"
        fill="#D9573D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  meaning: (
    <>
      <path
        d="M32 8l5 15 15 5-15 5-5 15-5-15-15-5 15-5Z"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M50 42l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  people: (
    <>
      <rect
        x="8"
        y="14"
        width="48"
        height="38"
        rx="8"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="24"
        cy="29"
        r="7"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M14 46c1-6 5-9 10-9s9 3 10 9"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="42"
        cy="27"
        r="5"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M35 40c1-4 3.5-6 7-6s6 2 7 6"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M38 46h12"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  'price-scan': (
    <>
      <path
        d="M30 10h18v18L28 48 10 30Z"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="40"
        cy="18"
        r="3"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="36"
        cy="38"
        r="12"
        fill="#FFFFFF"
        fillOpacity=".9"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M45 47l8 8" stroke="#23272D" strokeWidth="4" strokeLinecap="round" />
      <path d="M31 38h10M36 33v10" stroke="#EF6B5B" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  profile: (
    <>
      <circle
        cx="32"
        cy="32"
        r="24"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="27"
        r="8"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M18 48c2-7 8-10 14-10s12 3 14 10"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  reminder: (
    <>
      <path
        d="M18 28a14 14 0 0 1 28 0c0 14 6 18 6 18H12s6-4 6-18Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M27 50a5 5 0 0 0 10 0"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="46"
        cy="16"
        r="6"
        fill="#D9573D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  streak: (
    <>
      <path
        d="M32 56c-10 0-17-7-17-16 0-9 7-13 9-22 4 4 6 8 6 12 2-2 3-5 3-9 8 6 16 13 16 21 0 8-7 14-17 14Z"
        fill="#D9573D"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M32 56c-5 0-8-3-8-8 0-4 4-7 5-11 4 3 11 6 11 11 0 5-3 8-8 8Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  swipe: (
    <>
      <rect
        x="14"
        y="10"
        width="28"
        height="40"
        rx="6"
        fill="#FDE8E1"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="22"
        y="14"
        width="28"
        height="40"
        rx="6"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M30 34h12M36 28l6 6-6 6"
        fill="none"
        stroke="#EF6B5B"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  video: (
    <>
      <rect
        x="8"
        y="14"
        width="48"
        height="34"
        rx="8"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="29"
        r="9"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="m30 25 6 4-6 4Z"
        fill="#23272D"
        stroke="#23272D"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M16 42h32" stroke="#F3EFE6" strokeWidth="3" strokeLinecap="round" />
      <path d="M16 42h18" stroke="#EF6B5B" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  wishlist: (
    <>
      <path
        d="M32 52C12 39 10 26 18 20c5-4 11-1 14 4 3-5 9-8 14-4 8 6 6 19-14 32Z"
        fill="#FCE8E2"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M24 26c-3 1-4 4-3 7"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
};

export type FeatureIconProps = {
  name: FeatureIconName;
  size?: number | string;
  className?: string;
} & Omit<SVGProps<SVGSVGElement>, 'name'>;

// Reusable Feature Icon component with 16 colored icons from the GiftMatch design system. / export const
export const FeatureIcon = (props: FeatureIconProps) => {
  const iconNode = featureIconMap[props.name];

  if (!iconNode) {
    return null;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size ?? 48}
      height={props.size ?? 48}
      viewBox="0 0 64 64"
      className={props.className}
      aria-hidden="true"
    >
      {iconNode}
    </svg>
  );
};
