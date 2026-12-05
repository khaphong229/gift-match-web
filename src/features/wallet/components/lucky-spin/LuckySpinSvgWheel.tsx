'use client';

/**
 * Bánh xe SVG động cho Vòng Quay May Mắn (`LuckySpinSvgWheel`):
 * - Phong cách minh họa nét đậm coral–cream (viền đỏ san hô bo viền tối `#23272D`, ô màu lặp 4 sắc
 *   san hô / kem / vàng mật / hồng phấn cách nhau bởi khe trắng, kim tam giác san hô ở đỉnh 12 giờ
 *   và nút tâm tròn đỏ san hô viền trắng – tối).
 * - Tích hợp 24 bóng đèn nhấp nháy luân phiên dọc vành ngoài, tự động tăng tốc khi bánh xe đang quay.
 */

import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type { LuckySpinPublicSlotDto } from '@/features/wallet/types/luckySpin.types';

const WHEEL_CENTER_X = 200;
const WHEEL_CENTER_Y = 206;
const WHEEL_OUTER_RIM_RADIUS = 186;
const WHEEL_BULB_RING_RADIUS = 176.5;
const WHEEL_INNER_RIM_RADIUS = 167;
const WHEEL_SLICE_RADIUS = 159;
const PRIMARY_LABEL_RADIUS = 114;
const SECONDARY_LABEL_RADIUS = 85;
const LED_BULB_COUNT = 24;

type Point2D = {
  x: number;
  y: number;
};

type WedgePalette = {
  fill: string;
  textFill: string;
};

type SlotWheelLabels = {
  primary: string;
  secondary: string;
};

type LocalizedSlotUnits = {
  coinUnit: string;
  voucherUnit: string;
  extraSpinUnit: string;
  emptyLine1: string;
  emptyLine2: string;
};

const WHEEL_WEDGE_PALETTES: readonly [WedgePalette, WedgePalette, WedgePalette, WedgePalette] = [
  { fill: '#EB6552', textFill: '#FFFFFF' },
  { fill: '#FCF3DC', textFill: '#23272D' },
  { fill: '#F0AA31', textFill: '#23272D' },
  { fill: '#FDE9E2', textFill: '#23272D' },
];

/**
 * Converts a clockwise angle from 12 o'clock (`0°` = top center) into SVG `(x, y)` coordinates.
 *
 * @param radius - Distance from wheel center `(200, 206)`.
 * @param clockwiseFromTopDeg - Angle in degrees clockwise from 12 o'clock.
 * @returns Cartesian SVG point `{ x, y }`.
 */
const polarFromTop = (radius: number, clockwiseFromTopDeg: number): Point2D => {
  const radians = ((clockwiseFromTopDeg - 90) * Math.PI) / 180;
  return {
    x: WHEEL_CENTER_X + radius * Math.cos(radians),
    y: WHEEL_CENTER_Y + radius * Math.sin(radians),
  };
};

/**
 * Selects the flat coral–cream–gold–blush wedge color by clockwise position while avoiding
 * adjacent duplicate colors on wheels whose slot count is `4k + 1`.
 *
 * @param index - Zero-based position in the wheel.
 * @param totalSlots - Total number of wedges on the wheel.
 * @returns Contrasting fill and text hex colors.
 */
const resolveWedgePalette = (index: number, totalSlots: number): WedgePalette => {
  const paletteIndex =
    totalSlots > 1 && index === totalSlots - 1 && index % 4 === 0 ? 2 : index % 4;
  return WHEEL_WEDGE_PALETTES[paletteIndex] ?? WHEEL_WEDGE_PALETTES[0];
};

/**
 * Truncates a string to `maxChars` characters so SVG wedge labels stay legible.
 *
 * @param raw - Candidate text string.
 * @param maxChars - Maximum allowed length before ellipsis.
 * @returns Compact label string.
 */
const truncateSvgText = (raw: string, maxChars: number): string => {
  const clean = raw.trim();
  if (clean.length <= maxChars) {
    return clean;
  }
  return `${clean.slice(0, Math.max(1, maxChars - 1))}…`;
};

/**
 * Extracts concise 2-line SVG labels (`primary` headline + `secondary` unit) for a wheel wedge.
 *
 * @param slot - Public wheel slot DTO.
 * @param units - Localized Vietnamese unit strings for each wedge type.
 * @returns Primary and secondary text lines for the wedge.
 */
const resolveSlotLabels = (
  slot: LuckySpinPublicSlotDto,
  units: LocalizedSlotUnits,
): SlotWheelLabels => {
  if (slot.rewardType === 'COIN') {
    const amount = slot.coinAmount > 0 ? `+${formatCoinAmount(slot.coinAmount)}` : slot.name;
    return {
      primary: truncateSvgText(amount, 8),
      secondary: units.coinUnit,
    };
  }

  if (slot.rewardType === 'EXTRA_SPIN') {
    const spinsCount = slot.extraSpins > 0 ? slot.extraSpins : 1;
    return {
      primary: `+${spinsCount}`,
      secondary: units.extraSpinUnit,
    };
  }

  if (slot.rewardType === 'VOUCHER') {
    const shortMatch = slot.name.match(/(\d+\s*[kK%]|\d+[.,]?\d*\s*(?:đ|VND))/u);
    const primaryText = shortMatch?.[1]
      ? shortMatch[1].replaceAll(/\s+/gu, '').toUpperCase()
      : truncateSvgText(slot.voucherCampaignCode ?? slot.name, 8);
    return {
      primary: primaryText,
      secondary: units.voucherUnit,
    };
  }

  return {
    primary: units.emptyLine1,
    secondary: units.emptyLine2,
  };
};

// Offset bulbs by half a step (7.5°) so two bulbs frame the 12 o'clock pointer symmetrically.
const BULB_ANGLE_STEP = 360 / LED_BULB_COUNT;
const LED_BULBS = Array.from({ length: LED_BULB_COUNT }, (_, idx) => {
  const angleDeg = idx * BULB_ANGLE_STEP + BULB_ANGLE_STEP / 2;
  const pt = polarFromTop(WHEEL_BULB_RING_RADIUS, angleDeg);
  const isEven = idx % 2 === 0;
  return {
    id: `bulb-${idx}`,
    cx: pt.x,
    cy: pt.y,
    isEven,
    coreFill: isEven ? '#FFFDF4' : '#FFE07A',
    glowFill: isEven ? 'rgba(255, 244, 194, 0.55)' : 'rgba(255, 212, 82, 0.55)',
  };
});

/**
 * Renders a single SVG wedge slice with crisp white dividers and radially oriented 2-line label.
 *
 * @param props - Slot data, index, total slot count, and localized unit labels.
 * @returns SVG group element representing one wheel wedge.
 */
const WheelSlotWedge = (props: {
  slot: LuckySpinPublicSlotDto;
  index: number;
  totalSlots: number;
  units: LocalizedSlotUnits;
}) => {
  const palette = resolveWedgePalette(props.index, props.totalSlots);
  const labels = resolveSlotLabels(props.slot, props.units);
  const sliceDeg = 360 / props.totalSlots;
  const centerDeg = props.index * sliceDeg;
  const halfSliceDeg = sliceDeg / 2;

  const primaryPt = polarFromTop(PRIMARY_LABEL_RADIUS, centerDeg);
  const secondaryPt = polarFromTop(SECONDARY_LABEL_RADIUS, centerDeg);
  const primaryFontSize = props.totalSlots > 8 ? 15 : 19;
  const secondaryFontSize = props.totalSlots > 8 ? 10 : 11;

  if (props.totalSlots === 1) {
    return (
      <g>
        <circle
          cx={WHEEL_CENTER_X}
          cy={WHEEL_CENTER_Y}
          r={WHEEL_SLICE_RADIUS}
          fill={palette.fill}
          stroke="#FFFFFF"
          strokeWidth={3.5}
        />
        <text
          x={primaryPt.x}
          y={primaryPt.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontWeight={800}
          fontSize={primaryFontSize}
          fill={palette.textFill}
        >
          {labels.primary}
        </text>
        <text
          x={secondaryPt.x}
          y={secondaryPt.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontWeight={600}
          fontSize={secondaryFontSize}
          fill={palette.textFill}
        >
          {labels.secondary}
        </text>
      </g>
    );
  }

  const startPt = polarFromTop(WHEEL_SLICE_RADIUS, centerDeg - halfSliceDeg);
  const endPt = polarFromTop(WHEEL_SLICE_RADIUS, centerDeg + halfSliceDeg);
  const largeArcFlag = sliceDeg > 180 ? 1 : 0;
  const pathData = `M ${WHEEL_CENTER_X} ${WHEEL_CENTER_Y} L ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)} A ${WHEEL_SLICE_RADIUS} ${WHEEL_SLICE_RADIUS} 0 ${largeArcFlag} 1 ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)} Z`;

  return (
    <g>
      <path
        d={pathData}
        fill={palette.fill}
        stroke="#FFFFFF"
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <text
        x={primaryPt.x.toFixed(2)}
        y={primaryPt.y.toFixed(2)}
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(${centerDeg.toFixed(2)} ${primaryPt.x.toFixed(2)} ${primaryPt.y.toFixed(2)})`}
        fontWeight={800}
        fontSize={primaryFontSize}
        fill={palette.textFill}
      >
        {labels.primary}
      </text>
      <text
        x={secondaryPt.x.toFixed(2)}
        y={secondaryPt.y.toFixed(2)}
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(${centerDeg.toFixed(2)} ${secondaryPt.x.toFixed(2)} ${secondaryPt.y.toFixed(2)})`}
        fontWeight={600}
        fontSize={secondaryFontSize}
        fill={palette.textFill}
      >
        {labels.secondary}
      </text>
    </g>
  );
};

/**
 * Renders the 24 alternating blinking marquee bulbs around the outer coral rim.
 *
 * @param props - Active animation flag speeding up the blink cadence during a spin.
 * @returns SVG group of alternating blinking rim bulbs.
 */
const WheelRimBlinkingBulbs = (props: { isAnimating: boolean }) => {
  const evenClass = props.isAnimating
    ? 'animate-gm-wheel-bulb-a-fast motion-reduce:animate-none'
    : 'animate-gm-wheel-bulb-a motion-reduce:animate-none';
  const oddClass = props.isAnimating
    ? 'animate-gm-wheel-bulb-b-fast motion-reduce:animate-none'
    : 'animate-gm-wheel-bulb-b motion-reduce:animate-none';

  return (
    <g aria-hidden="true">
      {LED_BULBS.map((bulb) => {
        const blinkClass = bulb.isEven ? evenClass : oddClass;
        return (
          <g key={bulb.id}>
            <circle
              cx={bulb.cx.toFixed(2)}
              cy={bulb.cy.toFixed(2)}
              r={7}
              fill={bulb.glowFill}
              className={blinkClass}
            />
            <circle
              cx={bulb.cx.toFixed(2)}
              cy={bulb.cy.toFixed(2)}
              r={4}
              fill={bulb.coreFill}
              stroke="#23272D"
              strokeWidth={1.1}
              className={blinkClass}
            />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Renders the interactive Lucky Spin SVG wheel styled in GiftMatch's bold-outline coral–cream look
 * with 24 blinking outer-rim marquee bulbs, top coral triangle pointer, and coral center `QUAY` hub.
 *
 * @param props - Ordered wheel slots, cumulative rotation angle, animation/disabled flags, and spin callback.
 * @returns Responsive Lucky Spin SVG wheel assembly.
 */
export const LuckySpinSvgWheel = (props: {
  slots: readonly LuckySpinPublicSlotDto[];
  rotationDeg: number;
  isAnimating: boolean;
  canQuickSpin: boolean;
  onQuickSpin: () => void;
}) => {
  const units: LocalizedSlotUnits = {
    coinUnit: 'Coin',
    voucherUnit: 'Voucher',
    extraSpinUnit: 'Lượt quay',
    emptyLine1: 'Chúc',
    emptyLine2: 'may mắn',
  };

  const isCenterDisabled = props.isAnimating || !props.canQuickSpin || props.slots.length === 0;

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-66 items-center justify-center select-none sm:max-w-75">
      <div className="relative aspect-square w-full drop-shadow-lg">
        <svg
          viewBox="0 0 400 400"
          aria-label={`Vòng quay may mắn ${props.slots.length} ô thưởng`}
          className="h-full w-full"
        >
          {/* Vành ngoài san hô bo viền tối cố định */}
          <circle
            cx={WHEEL_CENTER_X}
            cy={WHEEL_CENTER_Y}
            r={WHEEL_OUTER_RIM_RADIUS}
            fill="#DF5E4D"
            stroke="#23272D"
            strokeWidth={4.5}
          />

          {/* 24 bóng đèn nhấp nháy luân phiên quanh vành ngoài */}
          <WheelRimBlinkingBulbs isAnimating={props.isAnimating} />

          {/* Vành trắng ngăn cách viền ngoài với các ô thưởng */}
          <circle
            cx={WHEEL_CENTER_X}
            cy={WHEEL_CENTER_Y}
            r={WHEEL_INNER_RIM_RADIUS}
            fill="#FFFFFF"
            stroke="#23272D"
            strokeWidth={4.5}
          />

          {/* Cụm các ô thưởng xoay mượt quanh tâm */}
          <g
            className="will-change-transform"
            style={{
              transformBox: 'view-box',
              transformOrigin: `${WHEEL_CENTER_X}px ${WHEEL_CENTER_Y}px`,
              transform: `rotate(${props.rotationDeg}deg)`,
              transition: props.isAnimating
                ? 'transform 4000ms cubic-bezier(0.16, 1, 0.3, 1)'
                : 'none',
            }}
          >
            {props.slots.map((slot, index) => (
              <WheelSlotWedge
                key={slot.slotId}
                slot={slot}
                index={index}
                totalSlots={props.slots.length}
                units={units}
              />
            ))}
          </g>

          {/* Kim tam giác san hô viền tối cố định tại đỉnh 12 giờ */}
          <polygon
            points="184,12 216,12 200,44"
            fill="#EB6552"
            stroke="#23272D"
            strokeWidth={4.5}
            strokeLinejoin="round"
          />
        </svg>

        {/* Nút tâm tròn đỏ san hô viền trắng & viền tối */}
        <button
          type="button"
          disabled={isCenterDisabled}
          onClick={props.onQuickSpin}
          aria-label="QUAY"
          className={`absolute top-[51.5%] left-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3.5px] border-gm-ink bg-white p-1 shadow-gm-card-hover transition-transform sm:h-18 sm:w-18 ${
            isCenterDisabled
              ? 'cursor-not-allowed opacity-80'
              : 'cursor-pointer hover:scale-105 active:scale-95'
          }`}
        >
          <span className="flex h-full w-full items-center justify-center rounded-full bg-gm-primary text-xs font-semibold tracking-wider text-white transition-colors hover:bg-gm-primary-hover sm:text-sm">
            {props.isAnimating ? 'ĐANG...' : 'QUAY'}
          </span>
        </button>
      </div>
    </div>
  );
};
