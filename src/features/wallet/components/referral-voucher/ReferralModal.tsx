'use client';

/**
 * Popup Giới thiệu Bạn bè Nhận Xu (`ReferralModal`) mở trực tiếp trên `/vi-xu?modal=referral`
 * trong `Modal` (`size="lg"`), tích hợp thẻ mã mời màu mint `#ECFDF5`, sao chép mã & link mời,
 * form áp mã giới thiệu chống gian lận (nếu `appliedReferralCode === null`) và màn Lịch sử (`onBack`).
 */

import { useEffect, useRef, useState } from 'react';
import { AppIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal, Toast } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import {
  clearReferralFeedback,
  fetchMyReferralOverview,
  fetchReferralHistory,
  setReferralHistoryFilters,
  setReferralScreen,
  submitReferralCode,
} from '@/features/wallet/slices/referralVoucherSlice';
import type {
  ApplyReferralResponseDto,
  MyReferralOverviewResponseDto,
  ReferralEligibleStage,
  ReferralErrorCode,
  ReferralHistoryFiltersState,
  ReferralRecordStatus,
} from '@/features/wallet/types/referralVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { ApplyReferralValidation, isValidReferralCode } from '@/validations/ReferralValidation';
import { ReferralHistoryFooter, ReferralHistoryPanel } from './ReferralHistoryPanel';

type CopyFeedbackTarget = 'code' | 'link' | null;

/**
 * Builds the shareable registration invite URL (`${origin}/dang-ky?ref=<code/>`).
 *
 * @param referralCode - User's personal referral code.
 * @returns Full URL string in browser environments, or relative path fallback.
 */
const buildInviteRegistrationUrl = (referralCode: string): string => {
  const encoded = encodeURIComponent(referralCode.trim());
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/dang-ky?ref=${encoded}`;
  }
  return `/dang-ky?ref=${encoded}`;
};

/**
 * Writes text to the browser clipboard safely.
 *
 * @param text - String content to copy.
 * @returns `true` when clipboard write succeeds, otherwise `false`.
 */
const copyTextSafely = async (text: string): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Builds query params for `fetchReferralHistory` from the active filter state.
 *
 * @param filters - Active referral history filter state.
 * @returns Query object for `fetchReferralHistory`.
 */
const buildReferralHistoryQuery = (filters: ReferralHistoryFiltersState) => {
  if (filters.status === 'ALL') {
    return { page: filters.page, limit: filters.limit };
  }
  return { page: filters.page, limit: filters.limit, status: filters.status };
};

/**
 * Maps a referral eligibility stage to its Vietnamese description.
 *
 * @param stage - Referral eligibility stage enum.
 * @returns Vietnamese description text.
 */
const resolveStageNote = (stage: ReferralEligibleStage): string => {
  if (stage === 'REGISTERED') {
    return 'Thưởng cộng ngay sau khi bạn mới đăng ký và áp mã hợp lệ.';
  }
  if (stage === 'BOTH') {
    return 'Nhận thưởng theo 2 mốc: khi đăng ký và khi hoàn tất hành động hợp lệ đầu tiên.';
  }
  return 'Thưởng cộng khi người được mời hoàn tất hành động hợp lệ đầu tiên.';
};

/**
 * Renders the mint-green (`#ECFDF5`) referral hero banner inspired by `Coin-Wallet-yndy-ln09.html`
 * with dashed code pill, copy code, copy invite link, and native quick-share triggers.
 *
 * @param props - Referral overview DTO, active copy feedback target, and copy/share callbacks.
 * @returns Mint hero card section.
 */
const ReferralMintHeroCard = (props: {
  overview: MyReferralOverviewResponseDto;
  copiedTarget: CopyFeedbackTarget;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onQuickShare: () => void;
}) => {
  const { policy } = props.overview;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#ECE6DA] bg-[#ECFDF5] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-lg space-y-2">
          <div className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/80">
              <FeatureIcon name="people" size={24} />
            </div>
            <Badge variant="success">Chương trình thưởng đôi</Badge>
          </div>

          <h3 className="font-serif text-lg leading-snug font-bold text-[#15803D] sm:text-xl">
            {`Bạn nhận +${formatCoinAmount(policy.referrerRewardCoin)} xu · Bạn mới nhận +${formatCoinAmount(policy.refereeRewardCoin)} xu`}
          </h3>

          <p className="text-xs leading-relaxed font-medium text-[#15803D] sm:text-sm">
            {resolveStageNote(policy.eligibleStage)}
          </p>
        </div>

        <div className="hidden shrink-0 sm:block">
          <GigiMascot variant="happy" size={72} />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border-[1.5px] border-dashed border-[#ECE6DA] bg-white p-3.5 sm:p-4">
        <p className="text-[11px] font-bold tracking-wider text-[#7D828A] uppercase">
          Mã giới thiệu của bạn
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-lg font-extrabold tracking-wider text-[#23272D] sm:text-xl">
            {props.overview.referralCode}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={
                <AppIcon name={props.copiedTarget === 'code' ? 'check' : 'copy'} size={15} />
              }
              onClick={props.onCopyCode}
            >
              {props.copiedTarget === 'code' ? 'Đã chép mã' : 'Sao chép mã'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              leftIcon={
                <AppIcon name={props.copiedTarget === 'link' ? 'check' : 'link'} size={15} />
              }
              onClick={props.onCopyLink}
            >
              {props.copiedTarget === 'link' ? 'Đã chép link' : 'Sao chép link mời'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              leftIcon={<AppIcon name="share" size={15} />}
              onClick={props.onQuickShare}
            >
              Chia sẻ nhanh
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Renders the 4-metric referral overview strip (invited, rewarded, pending, total coins earned).
 *
 * @param props - Referral overview DTO.
 * @returns Responsive 4-column stat cards grid.
 */
const ReferralStatsGrid = (props: { overview: MyReferralOverviewResponseDto }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
      <p className="text-xs font-semibold text-[#7D828A]">Đã mời</p>
      <p className="mt-1 text-xl font-extrabold text-[#23272D]">
        {props.overview.totalInvitedCount}
      </p>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
      <p className="text-xs font-semibold text-[#7D828A]">Đã nhận thưởng</p>
      <p className="mt-1 text-xl font-extrabold text-[#15803D]">
        {props.overview.rewardedInvitedCount}
      </p>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
      <p className="text-xs font-semibold text-[#7D828A]">Chờ đủ điều kiện</p>
      <p className="mt-1 text-xl font-extrabold text-[#7A5300]">
        {props.overview.pendingInvitedCount}
      </p>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
      <p className="text-xs font-semibold text-[#7D828A]">Tổng xu nhận</p>
      <div className="mt-1.5">
        <CoinBadge amount={props.overview.totalCoinsEarnedFromReferrals} size="sm" showPlus />
      </div>
    </div>
  </div>
);

/**
 * Renders either the Apply Referral Code form (when `appliedReferralCode === null`)
 * or the linked-referrer confirmation card.
 *
 * @param props - Overview DTO, input draft, validation/API feedback, and form handlers.
 * @returns Apply referral code card or linked referrer badge card.
 */
const ReferralApplySection = (props: {
  overview: MyReferralOverviewResponseDto;
  codeInput: string;
  validationError: string | null;
  isSubmitting: boolean;
  applyErrorCode: ReferralErrorCode | null;
  applyErrorMessage: string | null;
  lastApplyResult: ApplyReferralResponseDto | null;
  onChangeCode: (value: string) => void;
  onSubmit: () => void;
  onDismissFeedback: () => void;
}) => {
  const resolveDomainErrorText = (): string | null => {
    if (!props.applyErrorCode && !props.applyErrorMessage) {
      return null;
    }
    if (props.applyErrorCode === 'REFERRAL_CODE_NOT_FOUND') {
      return 'Không tìm thấy mã giới thiệu này trong hệ thống.';
    }
    if (props.applyErrorCode === 'REFERRAL_ALREADY_APPLIED') {
      return 'Tài khoản của bạn đã áp dụng mã giới thiệu trước đó.';
    }
    if (props.applyErrorCode === 'DUPLICATE_REFERRER_FORBIDDEN') {
      return 'Lượt giới thiệu với người dùng này đã tồn tại.';
    }
    if (props.applyErrorCode === 'SELF_REFERRAL_FORBIDDEN') {
      return 'Bạn không thể nhập mã giới thiệu của chính mình.';
    }
    if (props.applyErrorCode === 'REFERRAL_LOOP_DETECTED') {
      return 'Hệ thống phát hiện vòng lặp giới thiệu chéo không hợp lệ.';
    }
    return props.applyErrorMessage ?? 'Yêu cầu áp mã chưa thể thực hiện lúc này.';
  };

  const domainErrorText = resolveDomainErrorText();
  const policyDisabled = !props.overview.policy.enabled || props.overview.policy.policyBlocked;

  if (props.overview.appliedReferralCode !== null) {
    let applySuccessMessage = '';
    if (props.lastApplyResult) {
      applySuccessMessage =
        props.lastApplyResult.coinsGrantedNow > 0
          ? `Đã ghi nhận mã ${props.lastApplyResult.referralCode} và cộng ngay +${formatCoinAmount(props.lastApplyResult.coinsGrantedNow)} xu vào Ví Gift Coin của bạn.`
          : `Đã ghi nhận mã ${props.lastApplyResult.referralCode}. Phần thưởng sẽ tự động cộng khi hoàn tất điều kiện hợp lệ.`;
    }

    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[#ECFDF5] bg-[#ECFDF5] p-4">
        <Toast
          isOpen={Boolean(props.lastApplyResult)}
          variant="success"
          title="Áp dụng mã giới thiệu thành công"
          message={applySuccessMessage}
          onClose={props.onDismissFeedback}
        />

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#15803D]">Đã liên kết người giới thiệu</p>
            <p className="mt-0.5 text-xs font-medium text-[#15803D]">
              {`Tài khoản của bạn đã áp dụng mã ${props.overview.appliedReferralCode}.`}
            </p>
          </div>
          <Badge variant="success">{props.overview.appliedReferralCode}</Badge>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4 sm:p-5">
      <h4 className="text-sm font-bold text-[#23272D]">Bạn có mã giới thiệu từ bạn bè?</h4>
      <p className="mt-1 text-xs font-medium text-[#7D828A]">
        Mỗi tài khoản chỉ được áp dụng một mã giới thiệu duy nhất.
      </p>

      <Toast
        isOpen={Boolean(domainErrorText)}
        variant="error"
        title="Không thể áp dụng mã giới thiệu"
        message={domainErrorText ?? ''}
        onClose={props.onDismissFeedback}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          props.onSubmit();
        }}
        className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <input
            type="text"
            value={props.codeInput}
            disabled={props.isSubmitting || policyDisabled}
            onChange={(e) => {
              props.onChangeCode(e.target.value);
            }}
            placeholder="Nhập mã giới thiệu (4–32 ký tự)"
            maxLength={32}
            className={`h-11 w-full rounded-full bg-[#FCF9F2] px-4 font-mono text-sm font-semibold text-[#23272D] transition-colors outline-none placeholder:font-sans placeholder:font-normal placeholder:text-[#7D828A] ${
              props.validationError
                ? 'border-2 border-[#C83E3B] bg-white'
                : 'border border-[#ECE6DA] focus:border-[#15803D] focus:bg-white'
            }`}
          />
          {props.validationError && (
            <p className="mt-1.5 px-2 text-xs font-semibold text-[#C83E3B]">
              {props.validationError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={props.isSubmitting}
          loadingText="Đang kiểm tra..."
          disabled={policyDisabled || props.codeInput.trim().length === 0}
        >
          Áp dụng mã
        </Button>
      </form>
    </div>
  );
};

/**
 * Renders the main overview content (loading skeletons or mint card + stats + apply form).
 *
 * @param props - Overview state, copy feedback, and interaction callbacks.
 * @returns Overview body JSX inside `ReferralModal`.
 */
const ReferralOverviewContent = (props: {
  overview: MyReferralOverviewResponseDto | null;
  isLoading: boolean;
  copiedTarget: CopyFeedbackTarget;
  codeInput: string;
  validationError: string | null;
  isSubmitting: boolean;
  applyErrorCode: ReferralErrorCode | null;
  applyErrorMessage: string | null;
  lastApplyResult: ApplyReferralResponseDto | null;
  onCopyCode: (code: string) => void;
  onCopyLink: (code: string) => void;
  onQuickShare: () => void;
  onChangeCode: (value: string) => void;
  onSubmitCode: () => void;
  onDismissFeedback: () => void;
}) => {
  if (props.isLoading && !props.overview) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="h-44 animate-pulse rounded-3xl bg-[#F3EFE6]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((skeletonId) => (
            <div key={skeletonId} className="h-20 animate-pulse rounded-2xl bg-[#F3EFE6]" />
          ))}
        </div>
        <div className="h-28 animate-pulse rounded-2xl bg-[#F3EFE6]" />
      </div>
    );
  }

  if (!props.overview) {
    return null;
  }

  const { overview } = props;
  const isPolicyPaused =
    !overview.isActive || !overview.policy.enabled || overview.policy.policyBlocked;

  return (
    <>
      {isPolicyPaused && (
        <InlineAlert
          variant="warning"
          title="Chương trình giới thiệu đang tạm ngưng"
          message="Chính sách thưởng giới thiệu hiện đang tạm khóa hoặc bảo trì từ hệ thống."
        />
      )}

      <ReferralMintHeroCard
        overview={overview}
        copiedTarget={props.copiedTarget}
        onCopyCode={() => {
          props.onCopyCode(overview.referralCode);
        }}
        onCopyLink={() => {
          props.onCopyLink(overview.referralCode);
        }}
        onQuickShare={props.onQuickShare}
      />

      <ReferralStatsGrid overview={overview} />

      <ReferralApplySection
        overview={overview}
        codeInput={props.codeInput}
        validationError={props.validationError}
        isSubmitting={props.isSubmitting}
        applyErrorCode={props.applyErrorCode}
        applyErrorMessage={props.applyErrorMessage}
        lastApplyResult={props.lastApplyResult}
        onChangeCode={props.onChangeCode}
        onSubmit={props.onSubmitCode}
        onDismissFeedback={props.onDismissFeedback}
      />
    </>
  );
};

/**
 * Renders the Friend Referral popup (`ReferralModal`) mounted on `/vi-xu?modal=referral`.
 *
 * @param props - Modal open state and URL close handler.
 * @returns Controlled `Modal` (`size="lg"`) with overview and `onBack` history screens.
 */
export const ReferralModal = (props: { isOpen: boolean; onClose: () => void }) => {
  const dispatch = useAppDispatch();

  const referralScreen = useAppSelector((state) => state.referralVoucher.referralScreen);
  const overview = useAppSelector((state) => state.referralVoucher.referralOverview);
  const overviewStatus = useAppSelector((state) => state.referralVoucher.referralOverviewStatus);
  const overviewError = useAppSelector((state) => state.referralVoucher.referralOverviewError);

  const applyStatus = useAppSelector((state) => state.referralVoucher.applyStatus);
  const applyError = useAppSelector((state) => state.referralVoucher.applyError);
  const applyErrorCode = useAppSelector((state) => state.referralVoucher.applyErrorCode);
  const lastApplyResult = useAppSelector((state) => state.referralVoucher.lastApplyResult);

  const historyItems = useAppSelector((state) => state.referralVoucher.referralHistoryItems);
  const historyMeta = useAppSelector((state) => state.referralVoucher.referralHistoryMeta);
  const historyFilters = useAppSelector((state) => state.referralVoucher.referralHistoryFilters);
  const historyStatus = useAppSelector((state) => state.referralVoucher.referralHistoryStatus);
  const historyError = useAppSelector((state) => state.referralVoucher.referralHistoryError);

  const [codeInput, setCodeInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyFeedbackTarget>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setReferralScreen('overview'));
    dispatch(clearReferralFeedback());
    void dispatch(fetchMyReferralOverview());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen || referralScreen !== 'history') {
      return;
    }

    void dispatch(fetchReferralHistory(buildReferralHistoryQuery(historyFilters)));
  }, [dispatch, historyFilters, props.isOpen, referralScreen]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const triggerClipboardCopy = async (text: string, target: 'code' | 'link') => {
    const copied = await copyTextSafely(text);
    if (!copied) {
      return;
    }
    setCopiedTarget(target);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedTarget(null);
    }, 2200);
  };

  const handleQuickShare = async () => {
    if (!overview) {
      return;
    }
    const inviteUrl = buildInviteRegistrationUrl(overview.referralCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Mời bạn bè nhận xu',
          text: `Mời bạn bè nhận xu (${overview.referralCode})`,
          url: inviteUrl,
        });
        return;
      } catch {
        return;
      }
    }
    await triggerClipboardCopy(inviteUrl, 'link');
  };

  const handleSubmitApplyCode = async () => {
    const trimmed = codeInput.trim();
    if (!isValidReferralCode(trimmed)) {
      setValidationError(
        'Mã giới thiệu gồm 4–32 ký tự chữ, số, dấu gạch ngang (-) hoặc gạch dưới (_).',
      );
      return;
    }

    const parsed = ApplyReferralValidation.safeParse({ referralCode: trimmed });
    if (!parsed.success) {
      setValidationError(
        'Mã giới thiệu gồm 4–32 ký tự chữ, số, dấu gạch ngang (-) hoặc gạch dưới (_).',
      );
      return;
    }

    setValidationError(null);
    const action = await dispatch(submitReferralCode(parsed.data.referralCode));
    if (action.meta.requestStatus === 'fulfilled') {
      setCodeInput('');
    }
  };

  const handleSelectHistoryStatus = (nextStatus: 'ALL' | ReferralRecordStatus) => {
    dispatch(setReferralHistoryFilters({ status: nextStatus }));
  };

  const isHistoryScreen = referralScreen === 'history';

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={
        isHistoryScreen
          ? () => {
              dispatch(setReferralScreen('overview'));
            }
          : undefined
      }
      backLabel="Mã mời"
      size="lg"
      title={isHistoryScreen ? 'Lịch sử giới thiệu bạn bè' : 'Mời bạn bè nhận xu'}
      subtitle={
        isHistoryScreen
          ? 'Theo dõi trạng thái xét duyệt và số xu nhận được từ các lượt giới thiệu.'
          : 'Chia sẻ mã mời cá nhân để bạn và người được mời cùng nhận thưởng Gift Coin.'
      }
      headerExtra={
        isHistoryScreen ? undefined : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              dispatch(setReferralScreen('history'));
            }}
          >
            Lịch sử giới thiệu
          </Button>
        )
      }
      footer={
        isHistoryScreen ? (
          <ReferralHistoryFooter
            meta={historyMeta}
            isLoading={historyStatus === 'loading'}
            onChangePage={(nextPage) => {
              dispatch(setReferralHistoryFilters({ page: nextPage }));
            }}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                dispatch(setReferralScreen('history'));
              }}
            >
              Lịch sử giới thiệu
            </Button>
            <Button variant="primary" size="md" onClick={props.onClose}>
              Quay lại Ví Gift Coin
            </Button>
          </div>
        )
      }
    >
      {isHistoryScreen ? (
        <ReferralHistoryPanel
          items={historyItems}
          filters={historyFilters}
          isLoading={historyStatus === 'loading'}
          errorMessage={historyError}
          onSelectStatus={handleSelectHistoryStatus}
          onRetry={() => {
            void dispatch(fetchReferralHistory(buildReferralHistoryQuery(historyFilters)));
          }}
          onDismissError={() => {
            dispatch(clearReferralFeedback());
          }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <Toast
            isOpen={Boolean(overviewError)}
            variant="error"
            title="Không thể tải thông tin giới thiệu"
            message={overviewError ?? ''}
            actionLabel="Tải lại"
            onActionClick={() => {
              void dispatch(fetchMyReferralOverview());
            }}
            onClose={() => {
              dispatch(clearReferralFeedback());
            }}
          />

          <ReferralOverviewContent
            overview={overview}
            isLoading={overviewStatus === 'loading'}
            copiedTarget={copiedTarget}
            codeInput={codeInput}
            validationError={validationError}
            isSubmitting={applyStatus === 'loading'}
            applyErrorCode={applyErrorCode}
            applyErrorMessage={applyError}
            lastApplyResult={lastApplyResult}
            onCopyCode={(code) => {
              void triggerClipboardCopy(code, 'code');
            }}
            onCopyLink={(code) => {
              void triggerClipboardCopy(buildInviteRegistrationUrl(code), 'link');
            }}
            onQuickShare={() => {
              void handleQuickShare();
            }}
            onChangeCode={(value) => {
              setCodeInput(value);
              if (validationError) {
                setValidationError(null);
              }
            }}
            onSubmitCode={() => {
              void handleSubmitApplyCode();
            }}
            onDismissFeedback={() => {
              dispatch(clearReferralFeedback());
            }}
          />
        </div>
      )}
    </Modal>
  );
};
