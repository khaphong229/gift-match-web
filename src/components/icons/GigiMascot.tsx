import type { SVGProps } from 'react';

export type GigiVariant = 'mark' | 'default' | 'happy' | 'thinking' | 'reminder' | 'empty' | 'coin';

type MascotDefinition = {
  viewBox: string;
  node: React.ReactNode;
};

type GigiMotionState = 'idle' | 'walk' | 'wave';

const STROKE = {
  stroke: '#23272D',
  strokeWidth: 4,
} as const;

/**
 * Vẽ GiGi mặc định với các khớp tách riêng để gắn chuyển động bước đi hoặc vẫy tay.
 *
 * @param motionState - Trạng thái chuyển động: đứng yên, bước đi hoặc vẫy tay.
 * @returns Nội dung SVG trong hệ toạ độ `0 0 200 200`.
 */
const renderDefaultMascot = (motionState: GigiMotionState) => {
  const isWalking = motionState === 'walk';
  const isWaving = motionState === 'wave';
  const bodyClass = isWalking ? 'gm-gigi-walk-body' : undefined;

  return (
    <>
      <defs>
        <clipPath id="b">
          <rect x="40" y="88" width="120" height="92" rx="26" />
        </clipPath>
      </defs>
      <ellipse
        cx="100"
        cy="190"
        rx="50"
        ry="6"
        fill="#23272D"
        opacity=".12"
        className={isWalking ? 'gm-gigi-walk-shadow' : undefined}
      />
      {/* Chân nằm ngoài nhóm thân để nhấc bước độc lập trên mặt đất */}
      <g className={isWalking ? 'gm-gigi-leg-left' : undefined}>
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          {...STROKE}
          strokeLinejoin="round"
        />
      </g>
      <g className={isWalking ? 'gm-gigi-leg-right' : undefined}>
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          {...STROKE}
          strokeLinejoin="round"
        />
      </g>
      <g className={bodyClass ?? (isWaving ? 'gm-gigi-body-bob' : undefined)}>
        <g className={isWalking ? 'gm-gigi-walk-arm-left' : undefined}>
          <rect
            x="29"
            y="116"
            width="18"
            height="32"
            rx="9"
            fill="#EF6B5B"
            {...STROKE}
            transform="rotate(25 38 132)"
          />
        </g>
        {isWalking ? (
          <g className="gm-gigi-walk-arm-right">
            <rect
              x="153"
              y="116"
              width="18"
              height="32"
              rx="9"
              fill="#EF6B5B"
              {...STROKE}
              transform="rotate(-25 162 132)"
            />
          </g>
        ) : (
          <g className={isWaving ? 'gm-gigi-wave-arm' : undefined}>
            <rect
              x="157"
              y="92"
              width="18"
              height="32"
              rx="9"
              fill="#EF6B5B"
              {...STROKE}
              transform="rotate(-140 166 108)"
            />
          </g>
        )}
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          {...STROKE}
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          {...STROKE}
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g className={isWalking ? 'gm-gigi-walk-bow' : undefined}>
          <g transform="translate(0 -4)">
            <path
              d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
              fill="#F2B544"
              {...STROKE}
              strokeLinejoin="round"
            />
            <path
              d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
              fill="#F2B544"
              {...STROKE}
              strokeLinejoin="round"
            />
            <path
              d="M70 58 C 76 52 86 56 92 64"
              fill="none"
              stroke="#fff"
              strokeOpacity=".7"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="100" cy="68" r="10" fill="#F2B544" {...STROKE} />
          </g>
        </g>
        <g className={motionState === 'idle' ? undefined : 'gm-gigi-blink'}>
          <ellipse cx="76" cy="122" rx="7" ry="9" fill="#23272D" />
          <circle cx="78.5" cy="118.5" r="2.6" fill="#fff" />
          <ellipse cx="124" cy="122" rx="7" ry="9" fill="#23272D" />
          <circle cx="126.5" cy="118.5" r="2.6" fill="#fff" />
        </g>
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <path
          d="M91 134 Q100 143 109 134"
          fill="none"
          stroke="#23272D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
      {!isWalking && (
        <g className={isWaving ? 'gm-auth-star-twinkle' : undefined}>
          <path
            d="M172 62 Q172 70 180 70 Q172 70 172 78 Q172 70 164 70 Q172 70 172 62Z"
            fill="#F2B544"
          />
          <path d="M26 86 Q26 92 32 92 Q26 92 26 98 Q26 92 20 92 Q26 92 26 86Z" fill="#EF6B5B" />
        </g>
      )}
    </>
  );
};

const mascotMap: Record<GigiVariant, MascotDefinition> = {
  mark: {
    viewBox: '0 0 64 64',
    node: (
      <>
        <rect
          x="5"
          y="23"
          width="54"
          height="37"
          rx="12"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="3.5"
        />
        <rect x="28.5" y="24.8" width="7" height="33.4" fill="#F2B544" />
        <path
          d="M32 22 C 26 8 10 8 12 18 C 13 24 26 25 32 22Z"
          fill="#F2B544"
          stroke="#23272D"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M32 22 C 38 8 54 8 52 18 C 51 24 38 25 32 22Z"
          fill="#F2B544"
          stroke="#23272D"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M32 51 C 21 44 22 35 27.5 35 C 30.3 35 32 37 32 38.5 C 32 37 33.7 35 36.5 35 C 42 35 43 44 32 51Z"
          fill="#fff"
          stroke="#23272D"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  default: {
    viewBox: '0 0 200 200',
    node: renderDefaultMascot('idle'),
  },
  happy: {
    viewBox: '0 0 200 200',
    node: (
      <>
        <defs>
          <clipPath id="b">
            <rect x="40" y="88" width="120" height="92" rx="26" />
          </clipPath>
        </defs>
        <ellipse cx="100" cy="190" rx="50" ry="6" fill="#23272D" opacity=".12" />
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="21"
          y="88"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(-150 30 104)"
        />
        <rect
          x="161"
          y="88"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(150 170 104)"
        />
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g transform="translate(0 -4) rotate(-6 100 70)">
          <path
            d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M70 58 C 76 52 86 56 92 64"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="68" r="10" fill="#F2B544" stroke="#23272D" strokeWidth="4" />
        </g>
        <path
          d="M68 124 Q76 114 84 124"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M116 124 Q124 114 132 124"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <path d="M88 132 Q100 150 112 132Z" fill="#23272D" />
        <path d="M93 139 Q100 146 107 139" fill="#EF6B5B" />
        <path d="M24 51 Q24 60 33 60 Q24 60 24 69 Q24 60 15 60 Q24 60 24 51Z" fill="#F2B544" />
        <path
          d="M178 49 Q178 58 187 58 Q178 58 178 67 Q178 58 169 58 Q178 58 178 49Z"
          fill="#F2B544"
        />
        <path
          d="M160 24 Q160 30 166 30 Q160 30 160 36 Q160 30 154 30 Q160 30 160 24Z"
          fill="#EF6B5B"
        />
        <path d="M44 24 Q44 30 50 30 Q44 30 44 36 Q44 30 38 30 Q44 30 44 24Z" fill="#F2B544" />
      </>
    ),
  },
  thinking: {
    viewBox: '0 0 200 200',
    node: (
      <>
        <defs>
          <clipPath id="b">
            <rect x="40" y="88" width="120" height="92" rx="26" />
          </clipPath>
        </defs>
        <ellipse cx="100" cy="190" rx="50" ry="6" fill="#23272D" opacity=".12" />
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="29"
          y="116"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(25 38 132)"
        />
        <rect
          x="133"
          y="130"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(-35 142 146)"
        />
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g transform="translate(0 -4)">
          <path
            d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M70 58 C 76 52 86 56 92 64"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="68" r="10" fill="#F2B544" stroke="#23272D" strokeWidth="4" />
        </g>
        <ellipse cx="76" cy="122" rx="7" ry="9" fill="#23272D" />
        <circle cx="79" cy="117" r="2.6" fill="#fff" />
        <ellipse cx="124" cy="122" rx="7" ry="9" fill="#23272D" />
        <circle cx="127" cy="117" r="2.6" fill="#fff" />
        <path
          d="M68 106 Q76 102 84 106"
          fill="none"
          stroke="#23272D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M116 104 Q124 100 132 106"
          fill="none"
          stroke="#23272D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <path
          d="M93 138 Q101 134 108 138"
          fill="none"
          stroke="#23272D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <g transform="translate(160 34)">
          <circle r="18" fill="#fff" stroke="#23272D" strokeWidth="3" />
          <text
            x="0"
            y="8"
            textAnchor="middle"
            font-family="Arial, sans-serif"
            font-weight="800"
            font-size="24"
            fill="#EF6B5B"
          >
            ?
          </text>
        </g>
        <circle cx="146" cy="60" r="4" fill="#fff" stroke="#23272D" strokeWidth="2.5" />
      </>
    ),
  },
  reminder: {
    viewBox: '0 0 200 200',
    node: (
      <>
        <defs>
          <clipPath id="b">
            <rect x="40" y="88" width="120" height="92" rx="26" />
          </clipPath>
        </defs>
        <ellipse cx="100" cy="190" rx="50" ry="6" fill="#23272D" opacity=".12" />
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="29"
          y="116"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(25 38 132)"
        />
        <rect
          x="151"
          y="102"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(-120 160 118)"
        />
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g transform="translate(0 -4)">
          <path
            d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M70 58 C 76 52 86 56 92 64"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="68" r="10" fill="#F2B544" stroke="#23272D" strokeWidth="4" />
        </g>
        <ellipse cx="76" cy="122" rx="7" ry="9" fill="#23272D" />
        <circle cx="78.5" cy="118.5" r="2.6" fill="#fff" />
        <ellipse cx="124" cy="122" rx="7" ry="9" fill="#23272D" />
        <circle cx="126.5" cy="118.5" r="2.6" fill="#fff" />
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="100" cy="138" rx="6" ry="7" fill="#23272D" />
        <g transform="translate(168 96) rotate(18)">
          <path
            d="M-16 10 Q-16 -16 0 -18 Q16 -16 16 10 L20 16 L-20 16Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cy="20" r="5" fill="#23272D" />
          <circle cy="-20" r="3.5" fill="#23272D" />
        </g>
        <path
          d="M190 70 q6 8 0 16"
          fill="none"
          stroke="#EF6B5B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M146 66 q-6 8 0 16"
          fill="none"
          stroke="#EF6B5B"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  empty: {
    viewBox: '0 0 200 200',
    node: (
      <>
        <defs>
          <clipPath id="b">
            <rect x="40" y="88" width="120" height="92" rx="26" />
          </clipPath>
        </defs>
        <ellipse cx="100" cy="190" rx="50" ry="6" fill="#23272D" opacity=".12" />
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="31"
          y="124"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(15 40 140)"
        />
        <rect
          x="151"
          y="124"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(-15 160 140)"
        />
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g transform="translate(0 -4) rotate(12 100 70)">
          <path
            d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M70 58 C 76 52 86 56 92 64"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="68" r="10" fill="#F2B544" stroke="#23272D" strokeWidth="4" />
        </g>
        <ellipse cx="76" cy="124" rx="6.5" ry="8" fill="#23272D" />
        <circle cx="78" cy="121" r="2.4" fill="#fff" />
        <ellipse cx="124" cy="124" rx="6.5" ry="8" fill="#23272D" />
        <circle cx="126" cy="121" r="2.4" fill="#fff" />
        <path d="M66 114 L83 108" stroke="#23272D" strokeWidth="3" strokeLinecap="round" />
        <path d="M134 114 L117 108" stroke="#23272D" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <path
          d="M92 140 Q100 133 108 140"
          fill="none"
          stroke="#23272D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M136 130 Q132 138 136 142 Q140 138 136 130Z" fill="#FDF3D8" />
      </>
    ),
  },
  coin: {
    viewBox: '0 0 200 200',
    node: (
      <>
        <defs>
          <clipPath id="b">
            <rect x="40" y="88" width="120" height="92" rx="26" />
          </clipPath>
        </defs>
        <ellipse cx="100" cy="190" rx="50" ry="6" fill="#23272D" opacity=".12" />
        <rect
          x="70"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="110"
          y="174"
          width="20"
          height="14"
          rx="7"
          fill="#D95D4C"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="63"
          y="144"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(-60 72 160)"
        />
        <rect
          x="119"
          y="144"
          width="18"
          height="32"
          rx="9"
          fill="#EF6B5B"
          stroke="#23272D"
          strokeWidth="4"
          transform="rotate(60 128 160)"
        />
        <rect x="40" y="88" width="120" height="92" rx="26" fill="#EF6B5B" />
        <g clipPath="url(#b)">
          <rect x="40" y="160" width="120" height="30" fill="#D95D4C" opacity=".35" />
          <rect x="40" y="150" width="120" height="13" fill="#F2B544" />
          <rect x="40" y="163" width="120" height="3" fill="#23272D" opacity=".25" />
        </g>
        <rect
          x="40"
          y="88"
          width="120"
          height="92"
          rx="26"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="32" y="72" width="136" height="30" rx="14" fill="#F7B9B2" />
        <rect x="88" y="72" width="24" height="30" fill="#F2B544" />
        <rect
          x="32"
          y="72"
          width="136"
          height="30"
          rx="14"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="44" y="78" width="30" height="5" rx="2.5" fill="#fff" opacity=".4" />
        <g transform="translate(0 -4)">
          <path
            d="M100 70 C 84 40 50 40 56 60 C 60 74 86 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M100 70 C 116 40 150 40 144 60 C 140 74 114 76 100 70Z"
            fill="#F2B544"
            stroke="#23272D"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M70 58 C 76 52 86 56 92 64"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="68" r="10" fill="#F2B544" stroke="#23272D" strokeWidth="4" />
        </g>
        <path
          d="M68 124 Q76 114 84 124"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M116 124 Q124 114 132 124"
          fill="none"
          stroke="#23272D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="62" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <ellipse cx="138" cy="138" rx="9" ry="5.5" fill="#FDE8E1" opacity=".85" />
        <path
          d="M91 134 Q100 143 109 134"
          fill="none"
          stroke="#23272D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <g transform="translate(100 160)">
          <circle r="24" fill="#F2B544" stroke="#23272D" strokeWidth="3.5" />
          <circle r="16" fill="none" stroke="#23272D" strokeWidth="2" opacity=".6" />
          <path
            d="M0 9 C -12 0 -10 -10 -4 -10 C -1 -10 0 -7 0 -6 C 0 -7 1 -10 4 -10 C 10 -10 12 0 0 9Z"
            fill="#EF6B5B"
          />
        </g>
        <path d="M40 53 Q40 60 47 60 Q40 60 40 67 Q40 60 33 60 Q40 60 40 53Z" fill="#F2B544" />
        <path
          d="M166 45 Q166 52 173 52 Q166 52 166 59 Q166 52 159 52 Q166 52 166 45Z"
          fill="#F2B544"
        />
      </>
    ),
  },
};

export type GigiMascotProps = {
  variant?: GigiVariant;
  /** Chỉ áp dụng cho `default`: `walk` bước đi, `wave` vẫy tay chào; mặc định đứng yên */
  motionState?: GigiMotionState;
  /** Tương thích ngược: tương đương `motionState="wave"` khi không truyền `motionState` */
  animateWave?: boolean;
  size?: number | string;
  className?: string;
  alt?: string;
} & Omit<SVGProps<SVGSVGElement>, 'ref'>;

// Gigi mascot SVG component with 7 expressions and brand marks. / export const
export const GigiMascot = (props: GigiMascotProps) => {
  const variant = props.variant ?? 'default';
  const def = mascotMap[variant] ?? mascotMap.default;
  const motion = props.motionState ?? (props.animateWave ? 'wave' : 'idle');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size ?? 120}
      height={props.size ?? 120}
      viewBox={def.viewBox}
      className={props.className}

      aria-label={props.alt ?? 'GiGi Mascot'}
    >
      {variant === 'default' ? renderDefaultMascot(motion) : def.node}
    </svg>
  );
};
