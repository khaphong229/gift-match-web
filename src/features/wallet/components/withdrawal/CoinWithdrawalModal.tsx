'use client';

/**
 * Hộp thoại Quy đổi Gift Coin sang VNĐ, Ngân hàng Thụ hưởng & Yêu cầu Rút Tiền (`CoinWithdrawalModal`)
 * mở trực tiếp tại `/vi-xu?modal=withdrawal` trong `Modal` (`size="lg"`), không tạo trang mới.
 * Hỗ trợ điều hướng đa bước mượt mà trong cùng 1 Modal qua nút `onBack` (`ArrowLeftIcon`):
 * - Màn gốc 3 Tab: 1. Quy đổi & Rút tiền | 2. Ngân hàng nhận tiền | 3. Lịch sử rút tiền.
 * - Bước con 1 (`quote-confirm`): Xác nhận báo giá `quoteId` (đếm ngược TTL) & chọn ngân hàng.
 * - Bước con 2 (`bank-add`): Form thêm tài khoản ngân hàng thụ hưởng (giữ số `0` đầu của `bankBin`).
 * - Bước con 3 (`timeline-detail`): Chi tiết đơn rút & đối soát trục thời gian `timeline`.
 */

import type * as React from 'react';
import { useEffect, useRef } from 'react';
import { CoinBadge, Modal } from '@/components/ui';
import {
  addBankAccount,
  clearBankLookupResult,
  clearWithdrawalFeedback,
  fetchBankAccounts,
  fetchConversionRate,
  fetchSupportedUserBanks,
  fetchWithdrawalDetail,
  fetchWithdrawals,
  lookupBankAccount,
  navigateWithdrawalBack,
  openAddBankStep,
  openWithdrawalTimelineStep,
  removeBankAccount,
  requestConversionQuote,
  selectBankAccountForWithdrawal,
  setCoinAmountDraft,
  setWithdrawalHistoryFilters,
  setWithdrawalTab,
  submitWithdrawal,
  verifyBankAccount,
} from '@/features/wallet/slices/withdrawalSlice';
import type {
  LookupBankAccountInput,
  LookupBankAccountResponseDto,
  WithdrawalHistoryFiltersState,
  WithdrawalListQueryParams,
  WithdrawalModalStepState,
  WithdrawalModalTab,
} from '@/features/wallet/types/withdrawal.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { WithdrawalBankAccountsStep } from './WithdrawalBankAccountsStep';
import { WithdrawalCalculatorTab } from './WithdrawalCalculatorTab';
import { WithdrawalHistoryTab, WithdrawalPaginationFooter } from './WithdrawalHistoryTab';
import { WithdrawalQuoteConfirmStep } from './WithdrawalQuoteConfirmStep';
import { WithdrawalTimelineDetailStep } from './WithdrawalTimelineDetailStep';

/**
 * Builds query parameters for `GET /wallet/withdrawals` from filter state.
 *
 * @param filters - Active withdrawal history filters.
 * @returns Sanitized query parameters object.
 */
const buildWithdrawalsQuery = (
  filters: WithdrawalHistoryFiltersState,
): WithdrawalListQueryParams => {
  if (filters.status === 'ALL') {
    return { page: filters.page, limit: filters.limit };
  }
  return { page: filters.page, limit: filters.limit, status: filters.status };
};

const WITHDRAWAL_TAB_ITEMS: readonly { id: WithdrawalModalTab; label: string }[] = [
  { id: 'convert', label: 'Quy đổi & rút tiền' },
  { id: 'banks', label: 'Ngân hàng nhận tiền' },
  { id: 'history', label: 'Lịch sử rút tiền' },
];

const resolveNextTabIndex = (key: string, currentIndex: number, total: number): number | null => {
  if (key === 'ArrowRight') {
    return (currentIndex + 1) % total;
  }
  if (key === 'ArrowLeft') {
    return (currentIndex - 1 + total) % total;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return total - 1;
  }
  return null;
};

/**
 * Renders the sticky WAI-ARIA underline tab bar for `CoinWithdrawalModal` root view.
 *
 * @param props - Active tab, bank active count, history total count, and tab change callback.
 * @returns Underline tablist with keyboard arrow navigation and unified count badges.
 */
const WithdrawalTabSwitcher = (props: {
  activeTab: WithdrawalModalTab;
  bankActiveCount: number;
  historyTotal: number;
  onSelectTab: (tab: WithdrawalModalTab) => void;
}) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const resolveTabCount = (tabId: WithdrawalModalTab): number => {
    if (tabId === 'banks') {
      return props.bankActiveCount;
    }
    if (tabId === 'history') {
      return props.historyTotal;
    }
    return 0;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const nextIndex = resolveNextTabIndex(event.key, currentIndex, WITHDRAWAL_TAB_ITEMS.length);
    if (nextIndex === null) {
      return;
    }
    event.preventDefault();
    const nextTab = WITHDRAWAL_TAB_ITEMS[nextIndex];
    if (nextTab) {
      props.onSelectTab(nextTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Các mục rút thưởng Ví Gift Coin"
      className="flex [scrollbar-width:none] items-center justify-between gap-2 overflow-x-auto sm:justify-start sm:gap-7 [&::-webkit-scrollbar]:hidden"
    >
      {WITHDRAWAL_TAB_ITEMS.map((tab, index) => {
        const isSelected = props.activeTab === tab.id;
        const count = resolveTabCount(tab.id);

        return (
          <button
            key={tab.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => {
              props.onSelectTab(tab.id);
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index);
            }}
            className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-t-full focus-visible:text-gm-ink sm:gap-2 sm:text-sm ${
              isSelected
                ? 'text-gm-ink after:bg-gm-primary'
                : 'text-gm-ink-muted after:bg-transparent hover:text-gm-ink'
            }`}
          >
            <span>{tab.label}</span>
            {count > 0 && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] leading-4 font-bold tabular-nums ${
                  isSelected
                    ? 'border-gm-primary/30 bg-gm-primary-soft text-gm-primary-ink'
                    : 'border-gm-outline bg-gm-canvas text-gm-ink-secondary'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

/**
 * Resolves header `title`, `subtitle`, and `backLabel` according to the active step inside `CoinWithdrawalModal`.
 *
 * @param step - Active multi-step state.
 * @param labels - Localized strings for each step header.
 * @returns Header copy configuration.
 */
const resolveModalHeaderCopy = (
  step: WithdrawalModalStepState,
  labels: {
    rootTitle: string;
    quoteTitle: string;
    quoteSubtitle: string;
    backEditCoins: string;
    addBankTitle: string;
    backToQuote: string;
    backToBanks: string;
    timelineTitle: string;
    timelineSubtitle: string;
    backToHistory: string;
  },
) => {
  if (step.mode === 'quote-confirm') {
    return {
      title: labels.quoteTitle,
      subtitle: labels.quoteSubtitle,
      backLabel: labels.backEditCoins,
    };
  }
  if (step.mode === 'bank-add') {
    return {
      title: labels.addBankTitle,
      subtitle: undefined,
      backLabel: step.returnTo === 'quote-confirm' ? labels.backToQuote : labels.backToBanks,
    };
  }
  if (step.mode === 'timeline-detail') {
    return {
      title: labels.timelineTitle,
      subtitle: labels.timelineSubtitle,
      backLabel: labels.backToHistory,
    };
  }
  return {
    title: labels.rootTitle,
    subtitle: undefined,
    backLabel: labels.backEditCoins,
  };
};

/**
 * Renders the Gift Coin Conversion, Beneficiary Banks & Cashout Withdrawal Modal (`CoinWithdrawalModal`)
 * directly on `/vi-xu?modal=withdrawal` (`Modal size="lg"`).
 *
 * @param props - Modal open flag, fallback available coin balance, and URL close callback.
 * @returns Multi-step `Modal` element connected to `withdrawalSlice`.
 */
export const CoinWithdrawalModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();

  const activeTab = useAppSelector((state) => state.withdrawal.activeTab);
  const step = useAppSelector((state) => state.withdrawal.step);
  const coinAmountDraft = useAppSelector((state) => state.withdrawal.coinAmountDraft);

  const conversionRate = useAppSelector((state) => state.withdrawal.conversionRate);
  const rateStatus = useAppSelector((state) => state.withdrawal.rateStatus);
  const rateError = useAppSelector((state) => state.withdrawal.rateError);

  const activeQuote = useAppSelector((state) => state.withdrawal.activeQuote);
  const quoteStatus = useAppSelector((state) => state.withdrawal.quoteStatus);
  const quoteError = useAppSelector((state) => state.withdrawal.quoteError);
  const quoteErrorCode = useAppSelector((state) => state.withdrawal.quoteErrorCode);
  const quoteAutoRefreshedCode = useAppSelector((state) => state.withdrawal.quoteAutoRefreshedCode);

  const bankAccounts = useAppSelector((state) => state.withdrawal.bankAccounts);
  const bankActiveCount = useAppSelector((state) => state.withdrawal.bankActiveCount);
  const bankMaxAllowed = useAppSelector((state) => state.withdrawal.bankMaxAllowed);
  const includeDisabledBanks = useAppSelector((state) => state.withdrawal.includeDisabledBanks);
  const selectedBankAccountId = useAppSelector((state) => state.withdrawal.selectedBankAccountId);
  const banksStatus = useAppSelector((state) => state.withdrawal.banksStatus);
  const banksError = useAppSelector((state) => state.withdrawal.banksError);
  const supportedBanks = useAppSelector((state) => state.withdrawal.supportedBanks);

  const bankMutationStatus = useAppSelector((state) => state.withdrawal.bankMutationStatus);
  const bankMutationError = useAppSelector((state) => state.withdrawal.bankMutationError);
  const bankMutationErrorCode = useAppSelector((state) => state.withdrawal.bankMutationErrorCode);
  const deletingBankAccountId = useAppSelector((state) => state.withdrawal.deletingBankAccountId);
  const verifyingBankAccountId = useAppSelector((state) => state.withdrawal.verifyingBankAccountId);
  const bankVerifyResult = useAppSelector((state) => state.withdrawal.bankVerifyResult);
  const bankLookupStatus = useAppSelector((state) => state.withdrawal.bankLookupStatus);
  const bankLookupResult = useAppSelector((state) => state.withdrawal.bankLookupResult);
  const bankLookupError = useAppSelector((state) => state.withdrawal.bankLookupError);

  const submitStatus = useAppSelector((state) => state.withdrawal.submitStatus);
  const submitError = useAppSelector((state) => state.withdrawal.submitError);
  const submitErrorCode = useAppSelector((state) => state.withdrawal.submitErrorCode);

  const withdrawalItems = useAppSelector((state) => state.withdrawal.withdrawalItems);
  const withdrawalMeta = useAppSelector((state) => state.withdrawal.withdrawalMeta);
  const withdrawalFilters = useAppSelector((state) => state.withdrawal.withdrawalFilters);
  const withdrawalsStatus = useAppSelector((state) => state.withdrawal.withdrawalsStatus);
  const withdrawalsError = useAppSelector((state) => state.withdrawal.withdrawalsError);

  const selectedWithdrawalDetail = useAppSelector(
    (state) => state.withdrawal.selectedWithdrawalDetail,
  );
  const detailStatus = useAppSelector((state) => state.withdrawal.detailStatus);
  const detailError = useAppSelector((state) => state.withdrawal.detailError);

  const handleLookupBankAccount = async (
    input: LookupBankAccountInput,
  ): Promise<LookupBankAccountResponseDto | null> => {
    const action = await dispatch(lookupBankAccount(input));
    if (action.meta.requestStatus === 'fulfilled' && action.payload && 'found' in action.payload) {
      return action.payload;
    }
    return null;
  };

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setWithdrawalTab('convert'));
    dispatch(clearWithdrawalFeedback());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen || step.mode !== 'tabs' || activeTab !== 'convert') {
      return;
    }

    void dispatch(fetchConversionRate());
  }, [activeTab, dispatch, props.isOpen, step.mode]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
  }, [dispatch, includeDisabledBanks, props.isOpen]);

  useEffect(() => {
    if (
      !props.isOpen ||
      (step.mode !== 'bank-add' && !(step.mode === 'tabs' && activeTab === 'banks'))
    ) {
      return;
    }

    void dispatch(fetchSupportedUserBanks());
  }, [activeTab, dispatch, props.isOpen, step.mode]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    if (step.mode === 'tabs' && (activeTab === 'history' || activeTab === 'convert')) {
      void dispatch(fetchWithdrawals(buildWithdrawalsQuery(withdrawalFilters)));
    }
  }, [activeTab, dispatch, props.isOpen, step.mode, withdrawalFilters]);

  useEffect(() => {
    if (!props.isOpen || step.mode !== 'timeline-detail') {
      return;
    }

    void dispatch(fetchWithdrawalDetail(step.withdrawalId));
  }, [dispatch, props.isOpen, step]);

  const headerCopy = resolveModalHeaderCopy(step, {
    rootTitle: 'Rút thưởng từ Ví Gift Coin',
    quoteTitle: 'Xác nhận báo giá & chọn ngân hàng',
    quoteSubtitle:
      'Kiểm tra số tiền thực nhận trong thời gian hiệu lực báo giá trước khi gửi yêu cầu.',
    backEditCoins: 'Sửa số xu',
    addBankTitle: 'Thêm tài khoản ngân hàng nhận tiền',
    backToQuote: 'Quay lại báo giá',
    backToBanks: 'Danh sách ngân hàng',
    timelineTitle: 'Chi tiết tiến trình đơn rút tiền',
    timelineSubtitle: 'Đối soát trạng thái khóa xu, thông tin thụ hưởng và lịch sử xử lý đơn.',
    backToHistory: 'Lịch sử rút tiền',
  });

  const isSubStep = step.mode !== 'tabs';
  const displayedWithdrawableCoin = conversionRate?.withdrawableCoinBalance ?? 0;
  const showHeaderBalance = !(step.mode === 'tabs' && activeTab === 'convert');

  const showHistoryFooter =
    step.mode === 'tabs' && activeTab === 'history' && withdrawalMeta.total > withdrawalMeta.limit;
  const modalFooter = showHistoryFooter ? (
    <WithdrawalPaginationFooter
      meta={withdrawalMeta}
      isLoading={withdrawalsStatus === 'loading'}
      onChangePage={(nextPage) => {
        dispatch(setWithdrawalHistoryFilters({ page: nextPage }));
      }}
      onClose={props.onClose}
    />
  ) : undefined;

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={
        isSubStep
          ? () => {
              dispatch(navigateWithdrawalBack());
            }
          : undefined
      }
      backLabel={headerCopy.backLabel}
      size="lg"
      alignTop
      title={headerCopy.title}
      subtitle={headerCopy.subtitle}
      headerExtra={
        showHeaderBalance ? (
          <div className="hidden items-center gap-1.5 sm:flex">
            <span className="text-xs font-semibold text-gm-ink-muted">Được phép rút</span>
            <CoinBadge amount={displayedWithdrawableCoin} size="sm" />
          </div>
        ) : undefined
      }
      subHeader={
        step.mode === 'tabs' ? (
          <WithdrawalTabSwitcher
            activeTab={activeTab}
            bankActiveCount={bankActiveCount}
            historyTotal={withdrawalMeta.total}
            onSelectTab={(tab) => {
              dispatch(setWithdrawalTab(tab));
            }}
          />
        ) : undefined
      }
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4">
        {step.mode === 'quote-confirm' && activeQuote && (
          <WithdrawalQuoteConfirmStep
            key={activeQuote.quoteId}
            quote={activeQuote}
            bankAccounts={bankAccounts}
            bankActiveCount={bankActiveCount}
            bankMaxAllowed={bankMaxAllowed}
            selectedBankAccountId={selectedBankAccountId}
            isRefreshingQuote={quoteStatus === 'loading'}
            isSubmitting={submitStatus === 'loading'}
            submitError={submitError}
            submitErrorCode={submitErrorCode}
            quoteAutoRefreshedCode={quoteAutoRefreshedCode}
            onSelectBankAccount={(bankId) => {
              dispatch(selectBankAccountForWithdrawal(bankId));
            }}
            onOpenAddBank={() => {
              dispatch(openAddBankStep('quote-confirm'));
            }}
            onRefreshQuote={() => {
              void dispatch(
                requestConversionQuote({
                  coinAmount: activeQuote.coinAmount,
                }),
              );
            }}
            onSubmitWithdrawal={() => {
              void dispatch(
                submitWithdrawal({
                  quoteId: activeQuote.quoteId,
                  bankAccountId: selectedBankAccountId,
                  coinAmount: activeQuote.coinAmount,
                }),
              );
            }}
            onDismissFeedback={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'bank-add' && (
          <WithdrawalBankAccountsStep
            mode="form"
            items={bankAccounts}
            supportedBanks={supportedBanks}
            activeCount={bankActiveCount}
            maxAllowed={bankMaxAllowed}
            isLoading={banksStatus === 'loading'}
            isMutating={bankMutationStatus === 'loading'}
            isLookingUpBank={bankLookupStatus === 'loading'}
            bankLookupResult={bankLookupResult}
            bankLookupError={bankLookupError}
            deletingBankAccountId={deletingBankAccountId}
            listError={banksError}
            mutationError={bankMutationError}
            mutationErrorCode={bankMutationErrorCode}
            onOpenAddForm={() => {
              dispatch(openAddBankStep('banks'));
            }}
            onSubmitAddBank={(input) => {
              void dispatch(addBankAccount(input));
            }}
            onLookupBankAccount={handleLookupBankAccount}
            onClearBankLookup={() => {
              dispatch(clearBankLookupResult());
            }}
            onDeleteBank={(input) => {
              void dispatch(removeBankAccount(input));
            }}
            onRetryList={() => {
              void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'timeline-detail' && (
          <WithdrawalTimelineDetailStep
            withdrawal={selectedWithdrawalDetail}
            isLoading={detailStatus === 'loading'}
            errorMessage={detailError}
            justCreated={step.justCreated}
            onRetry={() => {
              void dispatch(fetchWithdrawalDetail(step.withdrawalId));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'convert' && (
          <WithdrawalCalculatorTab
            rate={conversionRate}
            isLoadingRate={rateStatus === 'loading'}
            rateError={rateError}
            coinAmountDraft={coinAmountDraft}
            isRequestingQuote={quoteStatus === 'loading'}
            quoteError={quoteError}
            quoteErrorCode={quoteErrorCode}
            onChangeDraft={(next) => {
              dispatch(setCoinAmountDraft(next));
            }}
            onRequestQuote={(coinAmount) => {
              void dispatch(requestConversionQuote({ coinAmount }));
            }}
            onRetryRate={() => {
              void dispatch(fetchConversionRate());
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'banks' && (
          <WithdrawalBankAccountsStep
            mode="list"
            items={bankAccounts}
            supportedBanks={supportedBanks}
            activeCount={bankActiveCount}
            maxAllowed={bankMaxAllowed}
            isLoading={banksStatus === 'loading'}
            isMutating={bankMutationStatus === 'loading'}
            deletingBankAccountId={deletingBankAccountId}
            verifyingBankAccountId={verifyingBankAccountId}
            verifyResult={bankVerifyResult}
            listError={banksError}
            mutationError={bankMutationError}
            mutationErrorCode={bankMutationErrorCode}
            onOpenAddForm={() => {
              dispatch(openAddBankStep('banks'));
            }}
            onSubmitAddBank={(input) => {
              void dispatch(addBankAccount(input));
            }}
            onVerifyBank={(id) => {
              void dispatch(verifyBankAccount({ id }));
            }}
            onDeleteBank={(input) => {
              void dispatch(removeBankAccount(input));
            }}
            onRetryList={() => {
              void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'history' && (
          <WithdrawalHistoryTab
            items={withdrawalItems}
            filters={withdrawalFilters}
            isLoading={withdrawalsStatus === 'loading'}
            errorMessage={withdrawalsError}
            onSelectStatus={(status) => {
              dispatch(setWithdrawalHistoryFilters({ status }));
            }}
            onSelectWithdrawal={(withdrawalId) => {
              dispatch(openWithdrawalTimelineStep(withdrawalId));
            }}
            onGoToConvertTab={() => {
              dispatch(setWithdrawalTab('convert'));
            }}
            onRetry={() => {
              void dispatch(fetchWithdrawals(buildWithdrawalsQuery(withdrawalFilters)));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}
      </div>
    </Modal>
  );
};
