'use client';

/**
 * Popup Giới thiệu Bạn bè Nhận Xu (`ReferralModal`) mở trực tiếp trên `/vi-xu?modal=referral`
 * trong `Modal` (`size="lg"`), tích hợp thẻ mã mời tông xanh lá nhạt, sao chép mã & link mời,
 * form áp mã giới thiệu chống gian lận (nếu `appliedReferralCode === null`) và màn Lịch sử (`onBack`).
 */

import { useEffect, useRef, useState } from 'react';
import { AppIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import {
  Badge,
  Button,
  Card,
  CoinBadge,
  InlineAlert,
  Modal,
  TextField,
  toast,
} from '@/components/ui';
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
 * Renders the referral hero banner with dashed code pill, copy code, copy invite link,
 * and native quick-share triggers.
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
}) => (
  <div className="relative overflow-hidden rounded-gm-card-lg border border-gm-border-success bg-gm-success-soft p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-lg space-y-2">
        <div className="inline-flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gm-border-success bg-white">
            <FeatureIcon name="referral" size={30} />
          </div>
          <Badge variant="success">Chương trình thưởng đôi</Badge>
        </div>

        <h3 className="font-serif text-lg leading-snug font-bold text-gm-success sm:text-xl">
          {`Bạn nhận +${formatCoinAmount(props.overview.policy.referrerRewardCoin)} xu · Bạn mới nhận +${formatCoinAmount(props.overview.policy.refereeRewardCoin)} xu`}
        </h3>

        <p className="text-xs leading-relaxed font-medium text-gm-success sm:text-sm">
          {resolveStageNote(props.overview.policy.eligibleStage)}
        </p>
      </div>

      <div className="hidden shrink-0 sm:block">
        <GigiMascot variant="happy" size={72} />
      </div>
    </div>

    <div className="mt-4 rounded-gm-tile border-[1.5px] border-dashed border-gm-border-success bg-gm-surface p-3.5 sm:p-4">
      <p className="text-xs font-semibold text-gm-ink-muted">Mã giới thiệu của bạn</p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-lg font-semibold tracking-wide text-gm-ink sm:text-xl">
          {props.overview.referralCode}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name={props.copiedTarget === 'code' ? 'check' : 'copy'} size={15} />}
            onClick={props.onCopyCode}
          >
            {props.copiedTarget === 'code' ? 'Đã chép mã' : 'Sao chép mã'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<AppIcon name={props.copiedTarget === 'link' ? 'check' : 'link'} size={15} />}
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

/**
 * Renders the 4-metric referral overview strip (invited, rewarded, pending, total coins earned).
 *
 * @param props - Referral overview DTO.
 * @returns Responsive 4-column stat cards grid.
 */
const ReferralStatsGrid = (props: { overview: MyReferralOverviewResponseDto }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <Card variant="muted" padding="sm">
      <p className="text-xs font-semibold text-gm-ink-muted">Đã mời</p>
      <p className="mt-1 text-xl font-semibold text-gm-ink tabular-nums">
        {props.overview.totalInvitedCount}
      </p>
    </Card>

    <Card variant="muted" padding="sm">
      <p className="text-xs font-semibold text-gm-ink-muted">Đã nhận thưởng</p>
      <p className="mt-1 text-xl font-semibold text-gm-success tabular-nums">
        {props.overview.rewardedInvitedCount}
      </p>
    </Card>

    <Card variant="muted" padding="sm">
      <p className="text-xs font-semibold text-gm-ink-muted">Chờ đủ điều kiện</p>
      <p className="mt-1 text-xl font-semibold text-gm-coin-ink tabular-nums">
        {props.overview.pendingInvitedCount}
      </p>
    </Card>

    <Card variant="muted" padding="sm">
      <p className="text-xs font-semibold text-gm-ink-muted">Tổng xu nhận</p>
      <div className="mt-1.5">
        <CoinBadge amount={props.overview.totalCoinsEarnedFromReferrals} size="sm" showPlus />
      </div>
    </Card>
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
    return (
      <Card
        variant="muted"
        padding="sm"
        className="flex flex-col gap-3 border-gm-border-success bg-gm-success-soft"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-gm-success">Đã liên kết người giới thiệu</p>
            <p className="mt-0.5 text-xs font-medium text-gm-success">
              {`Tài khoản của bạn đã áp dụng mã ${props.overview.appliedReferralCode}.`}
            </p>
          </div>
          <Badge variant="success">{props.overview.appliedReferralCode}</Badge>
        </div>
      </Card>
    );
  }

  return (
    <Card variant="muted" padding="md" className="bg-gm-surface">
      <h4 className="text-sm font-semibold text-gm-ink">Bạn có mã giới thiệu từ bạn bè?</h4>
      <p className="mt-1 text-xs font-medium text-gm-ink-muted">
        Mỗi tài khoản chỉ được áp dụng một mã giới thiệu duy nhất.
      </p>

      {domainErrorText && (
        <div className="mt-3">
          <InlineAlert
            variant="error"
            title="Không thể áp dụng mã giới thiệu"
            message={domainErrorText}
            onClose={props.onDismissFeedback}
          />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          props.onSubmit();
        }}
        className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <TextField
            id="referral-code-input"
            label="Mã giới thiệu"
            value={props.codeInput}
            disabled={props.isSubmitting || policyDisabled}
            onChange={(e) => {
              props.onChangeCode(e.target.value);
            }}
            placeholder="Nhập mã giới thiệu (4–32 ký tự)"
            maxLength={32}
            error={props.validationError ?? undefined}
            inputClassName="font-mono text-sm font-semibold placeholder:font-sans placeholder:font-normal"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={props.isSubmitting}
          loadingText="Đang kiểm tra..."
          disabled={policyDisabled || props.codeInput.trim().length === 0}
          className="sm:mt-6.5"
        >
          Áp dụng mã
        </Button>
      </form>
    </Card>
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
        <div className="h-44 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((skeletonId) => (
            <div
              key={skeletonId}
              className="h-20 animate-pulse rounded-gm-card bg-gm-surface-muted"
            />
          ))}
        </div>
        <div className="h-28 animate-pulse rounded-gm-card bg-gm-surface-muted" />
      </div>
    );
  }

  if (!props.overview) {
    return null;
  }

  const isPolicyPaused =
    !props.overview.isActive ||
    !props.overview.policy.enabled ||
    props.overview.policy.policyBlocked;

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
        overview={props.overview}
        copiedTarget={props.copiedTarget}
        onCopyCode={() => {
          if (props.overview) {
            props.onCopyCode(props.overview.referralCode);
          }
        }}
        onCopyLink={() => {
          if (props.overview) {
            props.onCopyLink(props.overview.referralCode);
          }
        }}
        onQuickShare={props.onQuickShare}
      />

      <ReferralStatsGrid overview={props.overview} />

      <ReferralApplySection
        overview={props.overview}
        codeInput={props.codeInput}
        validationError={props.validationError}
        isSubmitting={props.isSubmitting}
        applyErrorCode={props.applyErrorCode}
        applyErrorMessage={props.applyErrorMessage}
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

  useEffect(() => {
    if (!lastApplyResult) {
      return;
    }

    const applySuccessMessage =
      lastApplyResult.coinsGrantedNow > 0
        ? `Đã ghi nhận mã ${lastApplyResult.referralCode} và cộng ngay +${formatCoinAmount(lastApplyResult.coinsGrantedNow)} xu vào Ví Gift Coin của bạn.`
        : `Đã ghi nhận mã ${lastApplyResult.referralCode}. Phần thưởng sẽ tự động cộng khi hoàn tất điều kiện hợp lệ.`;

    toast.success('Áp dụng mã giới thiệu thành công', {
      message: applySuccessMessage,
    });
    dispatch(clearReferralFeedback());
  }, [dispatch, lastApplyResult]);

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
          : undefined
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
          {overviewError && (
            <InlineAlert
              variant="error"
              title="Không thể tải thông tin giới thiệu"
              message={overviewError}
              actionLabel="Tải lại"
              onActionClick={() => {
                void dispatch(fetchMyReferralOverview());
              }}
              onClose={() => {
                dispatch(clearReferralFeedback());
              }}
            />
          )}

          <ReferralOverviewContent
            overview={overview}
            isLoading={overviewStatus === 'loading'}
            copiedTarget={copiedTarget}
            codeInput={codeInput}
            validationError={validationError}
            isSubmitting={applyStatus === 'loading'}
            applyErrorCode={applyErrorCode}
            applyErrorMessage={applyError}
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
