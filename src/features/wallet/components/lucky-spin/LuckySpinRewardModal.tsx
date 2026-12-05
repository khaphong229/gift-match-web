'use client';

/**
 * Modal chúc mừng kết quả lượt quay (`LuckySpinRewardModal`) hiển thị nổi bật ngay sau khi
 * bánh xe dừng lại (sau 4 giây xoay giảm tốc), tôn vinh phần thưởng vừa nhận được.
 */

import type { AppIconName, GigiVariant } from '@/components/icons';
import { AppIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, Chip, CoinBadge, Modal } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { ExecuteLuckySpinResponseDto } from '@/features/wallet/types/luckySpin.types';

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
  let categoryIcon: AppIconName = 'gift';
  let categoryLabel = 'Voucher ưu đãi';
  let detailLine = '';

  if (props.result.rewardType === 'COIN') {
    categoryIcon = 'coin';
    categoryLabel = 'Phần thưởng Gift Coin';
    detailLine = `Đã cộng +${formatCoinAmount(props.result.coinsWon)} Gift Coin vào số dư khả dụng của bạn.`;
  } else if (props.result.rewardType === 'EXTRA_SPIN') {
    categoryIcon = 'wheel';
    categoryLabel = 'Lượt quay thưởng thêm';
    detailLine = `Bạn được cộng thêm +${props.result.extraSpinsWon} lượt quay miễn phí trong hôm nay.`;
  } else if (props.result.rewardType === 'VOUCHER') {
    categoryIcon = 'gift';
    categoryLabel = 'Voucher ưu đãi';
    const voucherCode = props.result.voucherReward?.maskedCode ?? props.result.rewardName;
    detailLine = `Mã ưu đãi ${voucherCode} đã được lưu vào kho voucher của bạn.`;
  }

  const displayPrizeTitle =
    props.result.voucherReward?.title && props.result.voucherReward.title.trim().length > 0
      ? props.result.voucherReward.title
      : props.result.rewardName;

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-2xl border border-gm-coin/45 bg-white/10 px-5 py-4 text-center">
      <Badge variant="warning" icon={<AppIcon name={categoryIcon} size={13} />}>
        {categoryLabel}
      </Badge>

      <p className="text-2xl font-bold tracking-tight text-white">{displayPrizeTitle}</p>

      {props.result.rewardType === 'COIN' && props.result.coinsWon > 0 && (
        <CoinBadge amount={props.result.coinsWon} size="lg" showPlus />
      )}

      {props.result.rewardType === 'EXTRA_SPIN' && props.result.extraSpinsWon > 0 && (
        <Chip
          tone="amber"
          icon={<AppIcon name="star" size={16} />}
          className="text-sm font-semibold"
        >
          {`+${props.result.extraSpinsWon} lượt quay`}
        </Chip>
      )}

      {props.result.rewardType === 'VOUCHER' && props.result.voucherReward?.maskedCode && (
        <Chip
          tone="amber"
          icon={<AppIcon name="tag" size={15} className="text-gm-primary" />}
          className="font-mono text-sm font-semibold"
        >
          {props.result.voucherReward.maskedCode}
        </Chip>
      )}

      {detailLine.length > 0 && (
        <p className="text-xs leading-relaxed font-medium text-gm-surface-muted sm:text-sm">
          {detailLine}
        </p>
      )}

      {props.result.voucherReward?.validUntil && (
        <p className="text-xs font-semibold text-gm-primary-soft">
          {`Hạn dùng: ${formatDateTimeVi(props.result.voucherReward.validUntil)}`}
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
  if (!props.result) {
    return null;
  }

  const isNoPrize = props.result.rewardType === 'EMPTY' || props.result.rewardType === 'NONE';
  const mascotVariant = resolveRewardMascotVariant(props.result);
  const isVoucherWin = props.result.rewardType === 'VOUCHER';

  return (
    <Modal isOpen onClose={props.onClose} size="sm" surface="navy" zIndexClass="z-60">
      <div className="flex flex-col items-center gap-4 pt-2 pb-1 text-center">
        <div className="flex items-center justify-center">
          <GigiMascot variant={mascotVariant} size={isNoPrize ? 92 : 106} />
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <Badge variant={isNoPrize ? 'neutral' : 'warning'}>
            {isNoPrize ? 'Kết quả lượt quay' : 'Chúc mừng bạn'}
          </Badge>

          <h2 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
            {isNoPrize ? 'Chúc bạn may mắn lần sau' : 'Chúc mừng bạn đã nhận được phần thưởng'}
          </h2>

          <p className="text-xs leading-relaxed font-medium text-gm-surface-muted sm:text-sm">
            {isNoPrize
              ? 'Chưa trúng thưởng ở lượt này — GiGi chúc bạn may mắn ở lượt tiếp theo.'
              : 'Phần thưởng từ Vòng quay may mắn đã được cộng ngay vào tài khoản của bạn.'}
          </p>
        </div>

        {isNoPrize ? (
          <div className="w-full rounded-2xl border border-white/12 bg-white/8 px-4 py-3.5">
            <p className="text-base font-semibold text-white">{props.result.rewardName}</p>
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
              leftIcon={<AppIcon name="gift" size={16} className="text-gm-primary" />}
              onClick={props.onOpenVouchers}
            >
              Xem kho voucher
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
          >
            {isNoPrize ? 'Tiếp tục quay' : 'Nhận ngay'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
