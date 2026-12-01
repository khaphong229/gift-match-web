'use client';

/**
 * Popup Giới thiệu Bạn bè Nhận Xu (`ReferralModal`) mở trực tiếp trên `/vi-xu?modal=referral`
 * trong `Modal` (`size="lg"`), tích hợp thẻ mã mời màu mint `#ECFDF5`, sao chép mã & link mời,
 * form áp mã giới thiệu chống gian lận (nếu `appliedReferralCode === null`) và màn Lịch sử (`onBack`).
 */

import { useTranslations } from 'next-intl';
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
  const t = useTranslations('Wallet');
  const { policy } = props.overview;

  const resolveStageNote = (stage: ReferralEligibleStage): string => {
    if (stage === 'REGISTERED') {
      return t('ref_stage_registered');
    }
    if (stage === 'BOTH') {
      return t('ref_stage_both');
    }
    return t('ref_stage_qualified_action');
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#ECE6DA] bg-[#ECFDF5] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-lg space-y-2">
          <div className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/80">
              <FeatureIcon name="people" size={24} />
            </div>
            <Badge variant="success">{t('ref_hero_badge')}</Badge>
          </div>

          <h3 className="font-serif text-lg leading-snug font-bold text-[#15803D] sm:text-xl">
            {t('ref_hero_headline', {
              referrerCoins: formatCoinAmount(policy.referrerRewardCoin),
              refereeCoins: formatCoinAmount(policy.refereeRewardCoin),
            })}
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
          {t('ref_your_code_label')}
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
              {props.copiedTarget === 'code' ? t('ref_copied_btn') : t('ref_copy_code_btn')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              leftIcon={
                <AppIcon name={props.copiedTarget === 'link' ? 'check' : 'link'} size={15} />
              }
              onClick={props.onCopyLink}
            >
              {props.copiedTarget === 'link' ? t('ref_link_copied_btn') : t('ref_copy_link_btn')}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              leftIcon={<AppIcon name="share" size={15} />}
              onClick={props.onQuickShare}
            >
              {t('ref_share_btn')}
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
const ReferralStatsGrid = (props: { overview: MyReferralOverviewResponseDto }) => {
  const t = useTranslations('Wallet');

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
        <p className="text-xs font-semibold text-[#7D828A]">{t('ref_stat_invited')}</p>
        <p className="mt-1 text-xl font-extrabold text-[#23272D]">
          {props.overview.totalInvitedCount}
        </p>
      </div>

      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
        <p className="text-xs font-semibold text-[#7D828A]">{t('ref_stat_rewarded')}</p>
        <p className="mt-1 text-xl font-extrabold text-[#15803D]">
          {props.overview.rewardedInvitedCount}
        </p>
      </div>

      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
        <p className="text-xs font-semibold text-[#7D828A]">{t('ref_stat_pending')}</p>
        <p className="mt-1 text-xl font-extrabold text-[#7A5300]">
          {props.overview.pendingInvitedCount}
        </p>
      </div>

      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
        <p className="text-xs font-semibold text-[#7D828A]">{t('ref_stat_coins_earned')}</p>
        <div className="mt-1.5">
          <CoinBadge amount={props.overview.totalCoinsEarnedFromReferrals} size="sm" showPlus />
        </div>
      </div>
    </div>
  );
};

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
  const t = useTranslations('Wallet');

  const resolveDomainErrorText = (): string | null => {
    if (!props.applyErrorCode && !props.applyErrorMessage) {
      return null;
    }
    if (props.applyErrorCode === 'REFERRAL_CODE_NOT_FOUND') {
      return t('ref_err_not_found');
    }
    if (props.applyErrorCode === 'REFERRAL_ALREADY_APPLIED') {
      return t('ref_err_already_applied');
    }
    if (props.applyErrorCode === 'DUPLICATE_REFERRER_FORBIDDEN') {
      return t('ref_err_duplicate_referrer');
    }
    if (props.applyErrorCode === 'SELF_REFERRAL_FORBIDDEN') {
      return t('ref_err_self_referral');
    }
    if (props.applyErrorCode === 'REFERRAL_LOOP_DETECTED') {
      return t('ref_err_loop_detected');
    }
    return props.applyErrorMessage ?? t('ref_err_generic');
  };

  const domainErrorText = resolveDomainErrorText();
  const policyDisabled = !props.overview.policy.enabled || props.overview.policy.policyBlocked;

  if (props.overview.appliedReferralCode !== null) {
    let applySuccessMessage = '';
    if (props.lastApplyResult) {
      applySuccessMessage =
        props.lastApplyResult.coinsGrantedNow > 0
          ? t('ref_apply_success_coins_desc', {
              code: props.lastApplyResult.referralCode,
              coins: formatCoinAmount(props.lastApplyResult.coinsGrantedNow),
            })
          : t('ref_apply_success_pending_desc', {
              code: props.lastApplyResult.referralCode,
            });
    }

    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[#ECFDF5] bg-[#ECFDF5] p-4">
        <Toast
          isOpen={Boolean(props.lastApplyResult)}
          variant="success"
          title={t('ref_apply_success_title')}
          message={applySuccessMessage}
          onClose={props.onDismissFeedback}
        />

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#15803D]">{t('ref_applied_card_title')}</p>
            <p className="mt-0.5 text-xs font-medium text-[#15803D]">
              {t('ref_applied_card_desc', { code: props.overview.appliedReferralCode })}
            </p>
          </div>
          <Badge variant="success">{props.overview.appliedReferralCode}</Badge>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4 sm:p-5">
      <h4 className="text-sm font-bold text-[#23272D]">{t('ref_apply_section_title')}</h4>
      <p className="mt-1 text-xs font-medium text-[#7D828A]">{t('ref_apply_section_desc')}</p>

      <Toast
        isOpen={Boolean(domainErrorText)}
        variant="error"
        title={t('ref_err_title')}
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
            placeholder={t('ref_apply_placeholder')}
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
          loadingText={t('ref_apply_submitting')}
          disabled={policyDisabled || props.codeInput.trim().length === 0}
        >
          {t('ref_apply_submit_btn')}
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
  const t = useTranslations('Wallet');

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
          title={t('ref_policy_paused_title')}
          message={t('ref_policy_paused_desc')}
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
  const t = useTranslations('Wallet');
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
          title: t('quest_referral_title'),
          text: `${t('quest_referral_title')} (${overview.referralCode})`,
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
      setValidationError(t('ref_err_invalid_format'));
      return;
    }

    const parsed = ApplyReferralValidation.safeParse({ referralCode: trimmed });
    if (!parsed.success) {
      setValidationError(t('ref_err_invalid_format'));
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
      backLabel={t('ref_back_to_overview')}
      size="lg"
      title={isHistoryScreen ? t('ref_history_title') : t('quest_referral_title')}
      subtitle={isHistoryScreen ? t('ref_history_subtitle') : t('ref_modal_subtitle')}
      headerExtra={
        isHistoryScreen ? undefined : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              dispatch(setReferralScreen('history'));
            }}
          >
            {t('ref_open_history_btn')}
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
              {t('ref_open_history_btn')}
            </Button>
            <Button variant="primary" size="md" onClick={props.onClose}>
              {t('slot_close_action')}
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
            title={t('ref_overview_err_title')}
            message={overviewError ?? ''}
            actionLabel={t('ref_retry_action')}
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
