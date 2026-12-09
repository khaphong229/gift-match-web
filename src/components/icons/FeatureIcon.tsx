import type { SVGProps } from 'react';

export type FeatureIconName =
  | 'ai-sparkle'
  | 'calendar'
  | 'cart'
  | 'coin'
  | 'coin-voucher'
  | 'delivery'
  | 'fate'
  | 'gift-card'
  | 'gift'
  | 'lucky-spin'
  | 'meaning'
  | 'people'
  | 'price-scan'
  | 'profile'
  | 'referral'
  | 'reminder'
  | 'streak'
  | 'swipe'
  | 'video'
  | 'voucher-check'
  | 'wishlist';

const featureIconMap: Record<FeatureIconName, React.ReactNode> = {
  'ai-sparkle': (
    <>
      <rect
        x="11"
        y="28"
        width="28"
        height="23"
        rx="5"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <rect
        x="9"
        y="22"
        width="32"
        height="8"
        rx="3.5"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <rect
        x="22.5"
        y="22"
        width="5"
        height="29"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M45 7l3.6 8.4L57 19l-8.4 3.6L45 31l-3.6-8.4L33 19l8.4-3.6Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="12" r="2.6" fill="#5BC08D" />
      <circle cx="51" cy="38" r="2.4" fill="#7FB3EA" />
      <path d="M47 46l1.3 2.7 2.7 1.3-2.7 1.3L47 54l-1.3-2.7L43 50l2.7-1.3Z" fill="#EF6B5B" />
    </>
  ),
  calendar: (
    <>
      <rect
        x="9"
        y="13"
        width="42"
        height="40"
        rx="8"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M9 25h42v-4a8 8 0 0 0-8-8H17a8 8 0 0 0-8 8Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M20 8v9M40 8v9"
        stroke="#23272D"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25 44.5c-5-3.4-7.5-6.5-7.5-9.5a4 4 0 0 1 7.5-1.9 4 4 0 0 1 7.5 1.9c0 3-2.5 6.1-7.5 9.5Z"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="47" cy="45" r="10" fill="#EEF8F2" stroke="#23272D" strokeWidth="2" />
      <path
        d="M49.5 39.5a6 6 0 1 0 3 10 4.8 4.8 0 0 1-3-10Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="1.7"
        strokeLinejoin="round"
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
        fill="#EF6B5B"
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
      <circle cx="32" cy="32" r="16" fill="#FFE28A" opacity="0.55" />
      <circle
        cx="32"
        cy="32"
        r="15"
        fill="none"
        stroke="#23272D"
        strokeWidth="1.4"
        opacity="0.35"
      />
      <path
        d="M32 41c-9-6-7.5-13-3-13 2 0 3 1.6 3 2.4 0-.8 1-2.4 3-2.4 4.5 0 6 7-3 13Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  'coin-voucher': (
    <>
      <g transform="rotate(-6 28 29)">
        <path
          d="M10 17a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v5a4.5 4.5 0 0 0 0 9v5a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-5a4.5 4.5 0 0 0 0-9Z"
          fill="#FDE8E1"
          stroke="#23272D"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M21 17v19"
          stroke="#D95D4C"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />
        <path d="M27 23h11M27 29h7" stroke="#EF6B5B" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="45" cy="43" r="12" fill="#F2B544" stroke="#23272D" strokeWidth="2.1" />
      <circle cx="45" cy="43" r="8.5" fill="#FFE28A" />
      <path
        d="M45 48c-3.8-2.6-5.5-5-5.5-7a2.9 2.9 0 0 1 5.5-1.3 2.9 2.9 0 0 1 5.5 1.3c0 2-1.7 4.4-5.5 7Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="49" r="2.2" fill="#5BC08D" />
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
      <path d="M32 35 L32 14 A21 21 0 0 1 50.19 24.5 Z" fill="#EF6B5B" />
      <path d="M32 35 L50.19 24.5 A21 21 0 0 1 50.19 45.5 Z" fill="#FDF3D8" />
      <path d="M32 35 L50.19 45.5 A21 21 0 0 1 32 56 Z" fill="#5BC08D" />
      <path d="M32 35 L32 56 A21 21 0 0 1 13.81 45.5 Z" fill="#F2B544" />
      <path d="M32 35 L13.81 45.5 A21 21 0 0 1 13.81 24.5 Z" fill="#7FB3EA" />
      <path d="M32 35 L13.81 24.5 A21 21 0 0 1 32 14 Z" fill="#F7B9B2" />
      <path
        d="M32 14v42M13.81 24.5l36.38 21M50.19 24.5l-36.38 21"
        stroke="#23272D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="32" cy="35" r="21" fill="none" stroke="#23272D" strokeWidth="2.2" />
      <circle cx="32" cy="35" r="6" fill="#FFFFFF" stroke="#23272D" strokeWidth="2" />
      <circle cx="32" cy="35" r="2.6" fill="#F2B544" />
      <path
        d="M26.5 7h11L32 17.5Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M53 8l1.2 2.6 2.6 1.2-2.6 1.2L53 15.6l-1.2-2.6-2.6-1.2 2.6-1.2Z" fill="#F2B544" />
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
  referral: (
    <>
      <path
        d="M32 19c-3.8-2.6-6-4.9-6-7.4a3.2 3.2 0 0 1 6-1.5 3.2 3.2 0 0 1 6 1.5c0 2.5-2.2 4.8-6 7.4Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="25" r="6.5" fill="#FDF3D8" stroke="#23272D" strokeWidth="2" />
      <path
        d="M10 46c1.2-6.8 5.4-10.5 11-10.5S30.8 39.2 32 46Z"
        fill="#5BC08D"
        stroke="#23272D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="43" cy="25" r="6.5" fill="#FDF3D8" stroke="#23272D" strokeWidth="2" />
      <path
        d="M32 46c1.2-6.8 5.4-10.5 11-10.5S52.8 39.2 54 46Z"
        fill="#F7B9B2"
        stroke="#23272D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="47" r="8.5" fill="#F2B544" stroke="#23272D" strokeWidth="2" />
      <path d="M32 43.5v7M28.5 47h7" stroke="#23272D" strokeWidth="2" strokeLinecap="round" />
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
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  streak: (
    <>
      <circle cx="30" cy="34" r="20" fill="#FFE8C2" opacity="0.55" />
      <path
        d="M29 7C29 15 13 23 13 38c0 10.5 7.6 18 17.5 18S48 48.5 48 38c0-8.5-5-15.5-11-20.5 0 4.5-2 7.5-4.5 9.5 1-6.5-.5-13.5-3.5-20Z"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M30 24c0 5-8.5 9.5-8.5 17.5 0 5.8 4.2 10 9.5 10s9.5-4.2 9.5-10c0-5.8-3.8-10.2-8-13.5-.5 2.4-1.5 3.8-3 4.8.6-3 .8-5.8.5-8.8Z"
        fill="#F2B544"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M31 38c-2.5 2.5-4 4.8-4 7.5a4.2 4.2 0 0 0 8.4 0c0-2.7-1.6-5-4.4-7.5Z"
        fill="#FDF3D8"
      />
      <circle cx="46" cy="46" r="9.5" fill="#F2B544" stroke="#23272D" strokeWidth="2" />
      <circle cx="46" cy="46" r="6.5" fill="#FFE28A" />
      <path
        d="m42.5 46 2.4 2.4 4.8-4.8"
        stroke="#23272D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15 11l1.4 3.1 3.1 1.4-3.1 1.4L15 20l-1.4-3.1-3.1-1.4 3.1-1.4Z" fill="#F2B544" />
    </>
  ),
  swipe: (
    <>
      <g transform="rotate(-11 24 33)">
        <rect
          x="11"
          y="13"
          width="26"
          height="36"
          rx="6"
          fill="#FDE8E1"
          stroke="#23272D"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
      <g transform="rotate(8 37 33)">
        <rect
          x="23"
          y="12"
          width="28"
          height="38"
          rx="6"
          fill="#FFFFFF"
          stroke="#23272D"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <rect x="27" y="16" width="20" height="19" rx="3.5" fill="#FFF4DC" />
        <path
          d="M37 31c-4.5-3.1-7-5.8-7-8.8a3.8 3.8 0 0 1 7-1.9 3.8 3.8 0 0 1 7 1.9c0 3-2.5 5.7-7 8.8Z"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M28 40h12M28 44.5h8" stroke="#D5CEC0" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="17" cy="47" r="8.5" fill="#F2B544" stroke="#23272D" strokeWidth="2" />
      <path d="M17 43.5v7M13.5 47h7" stroke="#23272D" strokeWidth="2" strokeLinecap="round" />
      <circle cx="54" cy="14" r="2.3" fill="#5BC08D" />
    </>
  ),
  video: (
    <>
      <rect
        x="7"
        y="12"
        width="44"
        height="34"
        rx="7"
        fill="#FFFFFF"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M7 19.5h44V19a7 7 0 0 0-7-7H14a7 7 0 0 0-7 7Z"
        fill="#7FB3EA"
        stroke="#23272D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="13.5" cy="15.8" r="1.5" fill="#FDF3D8" />
      <circle cx="18.5" cy="15.8" r="1.5" fill="#F7B9B2" />
      <circle
        cx="29"
        cy="31"
        r="8.5"
        fill="#EF6B5B"
        stroke="#23272D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="m27.2 27.5 5.6 3.5-5.6 3.5Z" fill="#FFFFFF" />
      <path d="M14 41.5h30" stroke="#EDE7DB" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M14 41.5h17" stroke="#5BC08D" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="49" cy="45" r="9.5" fill="#F2B544" stroke="#23272D" strokeWidth="2" />
      <path
        d="M49 40.5l1.3 2.8 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z"
        fill="#FFF8E8"
      />
    </>
  ),
  'voucher-check': (
    <>
      <path
        d="M10 18a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v5.5a4.5 4.5 0 0 0 0 9V38a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-5.5a4.5 4.5 0 0 0 0-9Z"
        fill="#EEF8F2"
        stroke="#23272D"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M22 18v20"
        stroke="#5BC08D"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />
      <circle cx="37" cy="28" r="8.5" fill="#5BC08D" stroke="#23272D" strokeWidth="2" />
      <path
        d="m33.4 28 2.4 2.4 4.8-4.8"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M49 44l1.3 2.7 2.7 1.3-2.7 1.3L49 52l-1.3-2.7L45 48l2.7-1.3Z" fill="#F2B544" />
    </>
  ),
  wishlist: (
    <>
      <path
        d="M32 52C12 39 10 26 18 20c5-4 11-1 14 4 3-5 9-8 14-4 8 6 6 19-14 32Z"
        fill="#FDE8E1"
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
      fill="none"
      className={props.className}
      aria-hidden="true"
    >
      {iconNode}
    </svg>
  );
};
