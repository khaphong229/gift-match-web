'use client';

/**
 * Hộp thoại độc lập Quản lý & Thêm Tài khoản Ngân hàng Thụ hưởng (`BankAccountsManagerModal`)
 * mở trực tiếp từ menu tài khoản (`UserHeader`) hoặc trang Hồ sơ tài khoản (`/dashboard/user-profile`),
 * kết nối trực tiếp bộ API `SVC-5`:
 * - `GET /wallet/bank-accounts`
 * - `GET /wallet/bank-accounts/supported-banks`
 * - `POST /wallet/bank-accounts`
 * - `DELETE /wallet/bank-accounts/:id`
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, InlineAlert, Modal } from '@/components/ui';
import {
  addBankAccount,
  clearWithdrawalFeedback,
  fetchBankAccounts,
  fetchSupportedUserBanks,
  removeBankAccount,
  setIncludeDisabledBanks,
  verifyBankAccount,
} from '@/features/wallet/slices/withdrawalSlice';
import type {
  CreateBankAccountInput,
  DeleteBankAccountInput,
} from '@/features/wallet/types/withdrawal.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { WithdrawalBankAccountsStep } from './WithdrawalBankAccountsStep';

type BankManagerSuccessKind = 'added' | 'removed' | null;

/**
 * Standalone Beneficiary Bank Account Manager modal accessible from the user account menu
 * and account profile page without leaving the current route.
 *
 * @param props - Visibility flag, optional initial mode (`list` or `form`), and close callback.
 * @returns Controlled `Modal` (`size="lg"`) with inline `list` and `form` steps via `onBack`.
 */
export const BankAccountsManagerModal = (props: {
  isOpen: boolean;
  initialMode?: 'list' | 'form';
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const dispatch = useAppDispatch();

  const bankAccounts = useAppSelector((state) => state.withdrawal.bankAccounts);
  const supportedBanks = useAppSelector((state) => state.withdrawal.supportedBanks);
  const bankActiveCount = useAppSelector((state) => state.withdrawal.bankActiveCount);
  const bankMaxAllowed = useAppSelector((state) => state.withdrawal.bankMaxAllowed);
  const includeDisabledBanks = useAppSelector((state) => state.withdrawal.includeDisabledBanks);
  const banksStatus = useAppSelector((state) => state.withdrawal.banksStatus);
  const banksError = useAppSelector((state) => state.withdrawal.banksError);
  const bankMutationStatus = useAppSelector((state) => state.withdrawal.bankMutationStatus);
  const bankMutationError = useAppSelector((state) => state.withdrawal.bankMutationError);
  const bankMutationErrorCode = useAppSelector((state) => state.withdrawal.bankMutationErrorCode);
  const deletingBankAccountId = useAppSelector((state) => state.withdrawal.deletingBankAccountId);
  const verifyingBankAccountId = useAppSelector((state) => state.withdrawal.verifyingBankAccountId);
  const bankVerifyResult = useAppSelector((state) => state.withdrawal.bankVerifyResult);

  const [viewMode, setViewMode] = useState<'list' | 'form'>(props.initialMode ?? 'list');
  const [successKind, setSuccessKind] = useState<BankManagerSuccessKind>(null);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(clearWithdrawalFeedback());
    void dispatch(fetchSupportedUserBanks());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
  }, [dispatch, includeDisabledBanks, props.isOpen]);

  const handleCloseModal = () => {
    setViewMode(props.initialMode ?? 'list');
    setSuccessKind(null);
    dispatch(clearWithdrawalFeedback());
    props.onClose();
  };

  const handleSubmitAddBank = async (input: CreateBankAccountInput) => {
    const action = await dispatch(addBankAccount(input));
    if (action.meta.requestStatus === 'fulfilled') {
      setViewMode('list');
      setSuccessKind('added');
      void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
    }
  };

  const handleDeleteBank = async (input: DeleteBankAccountInput) => {
    const action = await dispatch(removeBankAccount(input));
    if (action.meta.requestStatus === 'fulfilled') {
      setSuccessKind('removed');
    }
  };

  const isFormMode = viewMode === 'form';

  const modalFooter = isFormMode ? undefined : (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <Link
        href="/vi-xu?modal=withdrawal"
        onClick={handleCloseModal}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-transparent px-3.5 text-xs font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
      >
        <AppIcon name="bag" size={15} />
        <span>{t('wd_bank_go_withdraw_btn')}</span>
      </Link>

      <Button variant="ghost" size="sm" onClick={handleCloseModal}>
        {t('slot_close_action')}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={handleCloseModal}
      onBack={
        isFormMode
          ? () => {
              setViewMode('list');
              dispatch(clearWithdrawalFeedback());
            }
          : undefined
      }
      backLabel={isFormMode ? t('wd_bank_back_to_list') : undefined}
      size="lg"
      title={isFormMode ? t('wd_step_add_bank_title') : t('wd_bank_manager_title')}
      subtitle={isFormMode ? t('wd_step_add_bank_subtitle') : t('wd_bank_manager_subtitle')}
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4">
        {!isFormMode && successKind === 'added' && (
          <InlineAlert
            variant="success"
            title={t('wd_bank_added_success_title')}
            message={t('wd_bank_added_success_desc')}
            onClose={() => {
              setSuccessKind(null);
            }}
          />
        )}

        {!isFormMode && successKind === 'removed' && (
          <InlineAlert
            variant="info"
            title={t('wd_bank_removed_success_title')}
            message={t('wd_bank_removed_success_desc')}
            onClose={() => {
              setSuccessKind(null);
            }}
          />
        )}

        <WithdrawalBankAccountsStep
          mode={viewMode}
          items={bankAccounts}
          supportedBanks={supportedBanks}
          activeCount={bankActiveCount}
          maxAllowed={bankMaxAllowed}
          includeDisabled={includeDisabledBanks}
          isLoading={banksStatus === 'loading'}
          isMutating={bankMutationStatus === 'loading'}
          deletingBankAccountId={deletingBankAccountId}
          verifyingBankAccountId={verifyingBankAccountId}
          verifyResult={bankVerifyResult}
          listError={banksError}
          mutationError={bankMutationError}
          mutationErrorCode={bankMutationErrorCode}
          onToggleIncludeDisabled={(next) => {
            dispatch(setIncludeDisabledBanks(next));
          }}
          onOpenAddForm={() => {
            setSuccessKind(null);
            dispatch(clearWithdrawalFeedback());
            setViewMode('form');
          }}
          onSubmitAddBank={(input) => {
            void handleSubmitAddBank(input);
          }}
          onVerifyBank={(id) => {
            setSuccessKind(null);
            void dispatch(verifyBankAccount({ id }));
          }}
          onDeleteBank={(input) => {
            void handleDeleteBank(input);
          }}
          onRetryList={() => {
            void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
          }}
          onDismissError={() => {
            dispatch(clearWithdrawalFeedback());
          }}
        />
      </div>
    </Modal>
  );
};
