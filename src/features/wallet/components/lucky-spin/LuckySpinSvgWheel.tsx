'use client';

/**
 * Bánh xe SVG động cho Vòng Quay May Mắn (`LuckySpinSvgWheel`),
 * bám sát thiết kế gốc `docs/user/Lucky-Spin-bj0p.html` với kim chỉ đỏ `#D9573D` ở đỉnh 12 giờ
 * và nút tâm `QUAY` vàng ánh kim.
 */

import { useTranslations } from 'next-intl';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type { LuckySpinPublicSlotDto } from '@/features/wallet/types/luckySpin.types';

const WHEEL_CENTER = 190;
const WHEEL_OUTER_RIM_RADIUS = 186;
const WHEEL_DARK_RING_RADIUS = 176;
const WHEEL_BULB_RING_RADIUS = 181;
const WHEEL_SLICE_RADIUS = 164;
const PRIMARY_LABEL_RADIUS = 115;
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

/**
 * Converts a clockwise angle from 12 o'clock (`0°` = top center) into SVG `(x, y)` coordinates.
 *
 * @param radius - Distance from wheel center `(190, 190)`.
 * @param clockwiseFromTopDeg - Angle in degrees clockwise from 12 o'clock.
 * @returns Cartesian SVG point `{ x, y }`.
 */
const polarFromTop = (radius: number, clockwiseFromTopDeg: number): Point2D => {
  const radians = ((clockwiseFromTopDeg - 90) * Math.PI) / 180;
  return {
    x: WHEEL_CENTER + radius * Math.cos(radians),
    y: WHEEL_CENTER + radius * Math.sin(radians),
  };
};

/**
 * Selects GiftMatch wedge fill and contrasting text colors for a slot based on reward type and index.
 *
 * @param slot - Public wheel slot DTO.
 * @param index - Zero-based position in the wheel.
 * @returns Fill and text hex colors matching `Lucky-Spin-bj0p.html`.
 */
const resolveWedgePalette = (slot: LuckySpinPublicSlotDto, index: number): WedgePalette => {
  if (slot.rewardType === 'VOUCHER') {
    return { fill: '#F2B544', textFill: '#23272D' };
  }

  if (slot.rewardType === 'EXTRA_SPIN') {
    return { fill: '#EF6B5B', textFill: '#FFFFFF' };
  }

  if (slot.rewardType === 'EMPTY' || slot.rewardType === 'NONE') {
    return { fill: '#FDF3D8', textFill: '#23272D' };
  }

  const isEvenIndex = index % 2 === 0;
  return {
    fill: isEvenIndex ? '#EF6B5B' : '#13886F',
    textFill: '#FFFFFF',
  };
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
 * @param units - Localized unit strings from `next-intl`.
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

const LED_BULBS = Array.from({ length: LED_BULB_COUNT }, (_, idx) => {
  const angleDeg = (idx * 360) / LED_BULB_COUNT;
  const pt = polarFromTop(WHEEL_BULB_RING_RADIUS, angleDeg);
  return {
    id: `bulb-${idx}`,
    cx: pt.x,
    cy: pt.y,
    fill: idx % 2 === 0 ? '#FFFFFF' : '#FFE7A8',
  };
});

/**
 * Renders a single SVG wedge slice and its radially oriented two-line reward label.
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
  const palette = resolveWedgePalette(props.slot, props.index);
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
          cx={WHEEL_CENTER}
          cy={WHEEL_CENTER}
          r={WHEEL_SLICE_RADIUS}
          fill={palette.fill}
          stroke="#0F1A30"
          strokeWidth={2}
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
  const pathData = `M ${WHEEL_CENTER} ${WHEEL_CENTER} L ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)} A ${WHEEL_SLICE_RADIUS} ${WHEEL_SLICE_RADIUS} 0 ${largeArcFlag} 1 ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)} Z`;

  return (
    <g>
      <path d={pathData} fill={palette.fill} stroke="#0F1A30" strokeWidth={2} />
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
 * Renders the interactive Lucky Spin SVG wheel with 24 rim LED bulbs, fixed `#D9573D` top pointer,
 * and center metallic gold `QUAY` trigger button.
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
  const t = useTranslations('Wallet');

  const units: LocalizedSlotUnits = {
    coinUnit: t('spin_slot_coin_unit'),
    voucherUnit: t('spin_slot_voucher_unit'),
    extraSpinUnit: t('spin_slot_extra_spin_unit'),
    emptyLine1: t('spin_slot_empty_line1'),
    emptyLine2: t('spin_slot_empty_line2'),
  };

  const isCenterDisabled = props.isAnimating || !props.canQuickSpin || props.slots.length === 0;

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[340px] items-center justify-center pt-4 select-none sm:max-w-[400px]">
      <div className="relative aspect-square w-full drop-shadow-[0_18px_40px_rgba(242,181,68,0.35)]">
        <svg
          viewBox="0 0 380 380"
          aria-label={t('spin_wheel_aria', { count: props.slots.length })}
          className="h-full w-full origin-center will-change-transform"
          style={{
            transform: `rotate(${props.rotationDeg}deg)`,
            transition: props.isAnimating
              ? 'transform 4000ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'none',
          }}
        >
          <circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={WHEEL_OUTER_RIM_RADIUS} fill="#F2B544" />
          <circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={WHEEL_DARK_RING_RADIUS} fill="#0F1A30" />

          {LED_BULBS.map((bulb) => (
            <circle key={bulb.id} cx={bulb.cx} cy={bulb.cy} r={3.6} fill={bulb.fill} />
          ))}

          {props.slots.map((slot, index) => (
            <WheelSlotWedge
              key={slot.slotId}
              slot={slot}
              index={index}
              totalSlots={props.slots.length}
              units={units}
            />
          ))}

          <circle
            cx={WHEEL_CENTER}
            cy={WHEEL_CENTER}
            r={WHEEL_SLICE_RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth={1}
          />
        </svg>

        {/* Kim chỉ đỏ #D9573D cố định tại đỉnh 12 giờ */}
        <svg
          width="44"
          height="56"
          viewBox="0 0 44 56"
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-1/2 z-10 -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
        >
          <path
            d="M22 52 L6 18 A16 16 0 1 1 38 18 Z"
            fill="#D9573D"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="17" r="6" fill="#FFFFFF" />
        </svg>

        {/* Nút tâm QUAY vàng ánh kim */}
        <button
          type="button"
          disabled={isCenterDisabled}
          onClick={props.onQuickSpin}
          aria-label={t('spin_center_cta')}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #FFD979 0%, #F2B544 60%, #C98A12 100%)',
          }}
          className={`absolute top-1/2 left-1/2 z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[5px] border-white text-sm font-extrabold tracking-wider text-[#23272D] shadow-[0_8px_20px_rgba(0,0,0,0.38)] transition-transform sm:h-24 sm:w-24 sm:text-lg ${
            isCenterDisabled
              ? 'cursor-not-allowed opacity-75'
              : 'cursor-pointer hover:scale-105 active:scale-95'
          }`}
        >
          {props.isAnimating ? t('spin_center_spinning') : t('spin_center_cta')}
        </button>
      </div>
    </div>
  );
};
