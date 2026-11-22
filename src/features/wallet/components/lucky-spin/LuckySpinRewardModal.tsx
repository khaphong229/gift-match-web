'use client';

/**
 * Modal chúc mừng kết quả lượt quay (`LuckySpinRewardModal`) hiển thị nổi bật ngay sau khi
 * bánh xe dừng lại (sau 4 giây xoay giảm tốc), tôn vinh phần thưởng vừa nhận được.
 */

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import type { AppIconName, GigiVariant } from '@/components/icons';
import { AppIcon, CloseIcon, GigiMascot } from '@/components/icons';
import { Button, CoinBadge } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { ExecuteLuckySpinResponseDto } from '@/features/wallet/types/luckySpin.types';

const CONFETTI_DOTS: readonly {
  cx: number;
  cy: number;
  r: number;
  fill: string;
  opacity: number;
}[] = [
  { cx: 56, cy: 44, r: 3.5, fill: '#F2B544', opacity: 0.9 },
  { cx: 98, cy: 26, r: 2.2, fill: '#8FD3C7', opacity: 0.85 },
  { cx: 152, cy: 36, r: 2.8, fill: '#FFFFFF', opacity: 0.7 },
  { cx: 296, cy: 30, r: 3, fill: '#F2B544', opacity: 0.85 },
  { cx: 348, cy: 48, r: 2.5, fill: '#3BA99C', opacity: 0.9 },
  { cx: 392, cy: 76, r: 2, fill: '#FFFFFF', opacity: 0.65 },
  { cx: 44, cy: 108, r: 2.4, fill: '#3BA99C', opacity: 0.85 },
  { cx: 376, cy: 128, r: 3.2, fill: '#F2B544', opacity: 0.8 },
  { cx: 74, cy: 156, r: 2, fill: '#FBF0D9', opacity: 0.7 },
  { cx: 356, cy: 168, r: 2.2, fill: '#8FD3C7', opacity: 0.75 },
];

/**
 * Renders decorative golden rays and confetti dots behind the celebratory mascot.
 *
 * @returns Non-interactive SVG celebration backdrop.
 */
const CelebrationSparkleBackdrop = () => (
  <svg
    viewBox="0 0 440 220"
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full"
  >
    <defs>
      <radialGradient id="lucky-spin-congrats-glow" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#F2B544" stopOpacity="0.34" />
        <stop offset="65%" stopColor="#F2B544" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#F2B544" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="220" cy="106" r="126" fill="url(#lucky-spin-congrats-glow)" />
    {CONFETTI_DOTS.map((dot, idx) => (
      <circle
        key={`confetti-${idx}`}
        cx={dot.cx}
        cy={dot.cy}
        r={dot.r}
        fill={dot.fill}
        opacity={dot.opacity}
      />
    ))}
    <path
      d="M118 68 L121 76 L129 79 L121 82 L118 90 L115 82 L107 79 L115 76 Z"
      fill="#F2B544"
      opacity="0.85"
    />
    <path
      d="M324 62 L326.5 68.5 L333 71 L326.5 73.5 L324 80 L321.5 73.5 L315 71 L321.5 68.5 Z"
      fill="#F2B544"
      opacity="0.85"
    />
  </svg>
);

/**
 * Resolves the mascot variant matching the spin reward category.
 *
 * @param result - Revealed spin response DTO.
 * @returns `GigiVariant` for the modal hero illustration.
 */
const resolveRewardMascotVariant = (result: ExecuteLuckySpinResponseDto): GigiVariant => {
  if (result.rewardType === 'EMPTY' || result.rewardType === 'NONE') {
    return 'default';
  }
  if (result.rewardType === 'COIN') {
    return 'coin';
  }
  return 'happy';
};

/**
 * Renders the highlighted prize card when the user wins Gift Coins, Extra Spins, or a Voucher.
 *
 * @param props - Winning spin outcome DTO.
 * @returns Styled prize showcase card with icon, reward title, badge, and description.
 */
const WinningPrizeShowcaseCard = (props: { result: ExecuteLuckySpinResponseDto }) => {
  const t = useTranslations('Wallet');

  let categoryIcon: AppIconName = 'gift';
  let categoryLabel = t('spin_congrats_type_voucher');
  let detailLine = '';

  if (props.result.rewardType === 'COIN') {
    categoryIcon = 'coin';
    categoryLabel = t('spin_congrats_type_coin');
    detailLine = t('spin_result_coin_desc', {
      coins: formatCoinAmount(props.result.coinsWon),
    });
  } else if (props.result.rewardType === 'EXTRA_SPIN') {
    categoryIcon = 'wheel';
    categoryLabel = t('spin_congrats_type_extra_spin');
    detailLine = t('spin_result_extra_spin_desc', {
      spins: props.result.extraSpinsWon,
    });
  } else if (props.result.rewardType === 'VOUCHER') {
    categoryIcon = 'gift';
    categoryLabel = t('spin_congrats_type_voucher');
    const voucherCode = props.result.voucherReward?.maskedCode ?? props.result.rewardName;
    detailLine = t('spin_result_voucher_desc', { code: voucherCode });
  }

  const displayPrizeTitle =
    props.result.voucherReward?.title && props.result.voucherReward.title.trim().length > 0
      ? props.result.voucherReward.title
      : props.result.rewardName;

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-2xl border border-[#F2B544]/45 bg-white/10 px-5 py-4 text-center backdrop-blur-xs">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B544]/35 bg-[#F2B544]/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#F2B544] uppercase">
        <AppIcon name={categoryIcon} size={13} />
        <span>{categoryLabel}</span>
      </span>

      <p className="text-2xl font-extrabold tracking-tight text-white sm:text-[26px]">
        {displayPrizeTitle}
      </p>

      {props.result.rewardType === 'COIN' && props.result.coinsWon > 0 && (
        <CoinBadge amount={props.result.coinsWon} size="lg" showPlus />
      )}

      {props.result.rewardType === 'EXTRA_SPIN' && props.result.extraSpinsWon > 0 && (
        <span className="inline-flex h-11 items-center gap-2 rounded-full bg-[#FBF0D9] px-4 text-base font-extrabold text-[#1C1F26]">
          <AppIcon name="star" size={18} className="text-[#D48806]" />
          <span>+{props.result.extraSpinsWon}</span>
        </span>
      )}

      {props.result.rewardType === 'VOUCHER' && props.result.voucherReward?.maskedCode && (
        <span className="inline-flex items-center gap-2 rounded-xl border border-[#F2B544]/50 bg-[#FBF0D9] px-3.5 py-1.5 font-mono text-sm font-extrabold tracking-wider text-[#1C1F26]">
          <AppIcon name="tag" size={15} className="text-[#0E7C6B]" />
          <span>{props.result.voucherReward.maskedCode}</span>
        </span>
      )}

      {detailLine.length > 0 && (
        <p className="text-xs leading-relaxed font-medium text-[#C9D1E8] sm:text-sm">
          {detailLine}
        </p>
      )}

      {props.result.voucherReward?.validUntil && (
        <p className="text-xs font-bold text-[#8FD3C7]">
          {t('spin_result_voucher_expiry', {
            date: formatDateTimeVi(props.result.voucherReward.validUntil),
          })}
        </p>
      )}
    </div>
  );
};

/**
 * Renders a celebratory popup dialog over `LuckySpinModal` once the 4-second wheel spin reveals an outcome.
 *
 * @param props - Revealed spin result (or `null` when hidden), close callback, and voucher wallet navigation handler.
 * @returns Accessible celebration modal overlay, or `null` when closed.
 */
export const LuckySpinRewardModal = (props: {
  result: ExecuteLuckySpinResponseDto | null;
  onClose: () => void;
  onOpenVouchers: () => void;
}) => {
  const t = useTranslations('Wallet');
  const tCommon = useTranslations('CommonUI');
  const titleId = useId();
  const subtitleId = useId();

  if (!props.result) {
    return null;
  }

  const isNoPrize = props.result.rewardType === 'EMPTY' || props.result.rewardType === 'NONE';
  const mascotVariant = resolveRewardMascotVariant(props.result);
  const isVoucherWin = props.result.rewardType === 'VOUCHER';

  const panelClasses = isNoPrize
    ? 'border border-white/20 bg-[#14213D] bg-linear-to-b from-[#1F2F55] via-[#14213D] to-[#0F1A30] text-white shadow-[0_32px_80px_rgba(0,0,0,0.6)]'
    : 'border-2 border-[#F2B544]/70 bg-[#14213D] bg-linear-to-b from-[#233766] via-[#152445] to-[#0E1930] text-white shadow-[0_32px_90px_rgba(0,0,0,0.65),0_0_48px_rgba(242,181,68,0.22)]';

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label={tCommon('close')}
        onClick={props.onClose}
        className="fixed inset-0 cursor-pointer bg-[#0B1324]/75 backdrop-blur-sm"
      />

      <dialog
        open
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        className={`relative z-10 m-0 flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl p-0 ${panelClasses}`}
      >
        {!isNoPrize && <CelebrationSparkleBackdrop />}

        <button
          type="button"
          onClick={props.onClose}
          aria-label={tCommon('close')}
          className="absolute top-4 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <CloseIcon size={18} />
        </button>

        <div className="relative z-10 flex flex-col items-center gap-4 overflow-y-auto px-6 pt-7 pb-6 text-center">
          <div className="relative flex items-center justify-center">
            <GigiMascot variant={mascotVariant} size={isNoPrize ? 92 : 106} />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-extrabold tracking-[0.16em] uppercase ${
                isNoPrize
                  ? 'border border-white/15 bg-white/10 text-[#C9D1E8]'
                  : 'border border-[#F2B544]/50 bg-[#F2B544]/20 text-[#F2B544]'
              }`}
            >
              {isNoPrize ? t('spin_result_empty_eyebrow') : t('spin_congrats_eyebrow')}
            </span>

            <h2
              id={titleId}
              className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
            >
              {isNoPrize
                ? t('spin_congrats_modal_empty_title')
                : t('spin_congrats_modal_win_title')}
            </h2>

            <p
              id={subtitleId}
              className="text-xs leading-relaxed font-medium text-[#C9D1E8] sm:text-sm"
            >
              {isNoPrize ? t('spin_result_empty_desc') : t('spin_congrats_modal_win_subtitle')}
            </p>
          </div>

          {isNoPrize ? (
            <div className="w-full rounded-2xl border border-white/12 bg-white/8 px-4 py-3.5">
              <p className="text-base font-extrabold text-white">{props.result.rewardName}</p>
            </div>
          ) : (
            <WinningPrizeShowcaseCard result={props.result} />
          )}

          <div className="mt-1 flex w-full flex-col gap-2.5 sm:flex-row">
            {isVoucherWin && (
              <Button
                variant="secondary"
                size="md"
                fullWidth
                leftIcon={<AppIcon name="gift" size={16} className="text-[#0E7C6B]" />}
                onClick={props.onOpenVouchers}
              >
                {t('spin_congrats_open_vouchers_cta')}
              </Button>
            )}

            <Button
              variant="accent"
              size={isVoucherWin ? 'md' : 'lg'}
              fullWidth
              leftIcon={
                isNoPrize ? (
                  <AppIcon name="refresh" size={17} />
                ) : (
                  <AppIcon name="sparkle" size={18} />
                )
              }
              onClick={props.onClose}
              className="shadow-[0_10px_24px_rgba(242,181,68,0.3)]"
            >
              {isNoPrize ? t('spin_congrats_continue_cta') : t('spin_congrats_claim_cta')}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
