'use client';

/**
 * RecipientList — Danh sách toàn bộ người nhận quà của user.
 *
 * Component này:
 * - Dispatch `fetchRecipients` khi mount để tải dữ liệu
 * - Đọc state từ Redux (items, status, selectedId)
 * - Render RecipientCard cho mỗi item
 * - Xử lý các trạng thái: loading skeleton / error / empty / có dữ liệu
 */

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { SuccessToast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { deleteRecipient, fetchRecipients, selectRecipient } from '../slices/recipientSlice';
import { RecipientCard } from './RecipientCard';

/**
 * Skeleton placeholder khi đang tải danh sách.
 * Số lượng skeleton = 3 để tránh layout shift lớn.
 *
 * @returns Skeleton loading UI cho danh sách người nhận.
 */
const RecipientSkeleton = () => (
  <div className="animate-pulse space-y-3">
    {[1, 2, 3].map((i) => (
      <div key={i} className="h-24 rounded-xl bg-[#F3EFE6]" />
    ))}
  </div>
);

/**
 * Danh sách người nhận quà.
 * Tự động fetch dữ liệu khi mount.
 *
 * @returns Danh sách người nhận với các trạng thái loading/error/empty.
 */
export const RecipientList = () => {
  const t = useTranslations('Recipient');
  const dispatch = useAppDispatch();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Lấy dữ liệu từ Redux store
  const rawItems = useAppSelector((state) => state.recipient.items);
  const items = Array.isArray(rawItems) ? rawItems : [];
  const status = useAppSelector((state) => state.recipient.status);
  const selectedId = useAppSelector((state) => state.recipient.selectedId);
  const errorMessage = useAppSelector((state) => state.recipient.errorMessage);
  const closeToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  // Tải danh sách người nhận khi component mount
  // Chỉ fetch 1 lần — nếu cần refresh, cần dispatch lại từ nơi khác
  useEffect(() => {
    // TODO: [Team] Thêm logic kiểm tra cache trước khi fetch để tránh request thừa
    void dispatch(fetchRecipients());
  }, [dispatch]);

  /**
   * Xử lý chọn người nhận.
   *
   * @param id - ID của người nhận được chọn.
   */
  const handleSelect = (id: string) => {
    dispatch(selectRecipient(id));
    // TODO: [Team] Thêm điều hướng đến trang chi tiết hoặc mở modal
  };

  /**
   * Xử lý xóa người nhận.
   *
   * @param id - ID của người nhận cần xóa.
   */
  const handleDelete = async (id: string) => {
    try {
      await dispatch(deleteRecipient(id)).unwrap();
      setToastMessage('Đã xóa hồ sơ người nhận.');
    } catch {
      // The rejected thunk updates the list error state.
    }
  };

  return (
    <div className="rounded-xl border border-[#ECE6DA] bg-white p-6 shadow-xs">
      {toastMessage && <SuccessToast message={toastMessage} onClose={closeToast} />}
      {/* Header: tiêu đề + số lượng */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#23272D]">{t('list_title')}</h2>
        {items.length > 0 && (
          <span className="rounded-full bg-[#FDE8E1] px-2.5 py-0.5 text-xs font-medium text-[#D95D4C]">
            {t('count', { count: items.length })}
          </span>
        )}
      </div>

      {/* ── Trạng thái Loading ── */}
      {status === 'loading' && items.length === 0 && <RecipientSkeleton />}

      {/* ── Trạng thái Lỗi ── */}
      {status === 'failed' && errorMessage && (
        <div className="rounded-lg border border-[#C83E3B]/30 bg-[#FEF2F2] px-4 py-3" role="alert">
          <p className="text-sm font-medium text-[#C83E3B]">{t('error_title')}</p>
          <p className="mt-1 text-sm text-[#C83E3B]">{errorMessage}</p>
          {/* Nút retry */}
          <button
            type="button"
            onClick={() => {
              void dispatch(fetchRecipients());
            }}
            className="mt-2 text-sm font-medium text-[#C83E3B] underline hover:text-[#23272D]"
          >
            {t('retry_button')}
          </button>
        </div>
      )}

      {/* ── Trạng thái Empty ── */}
      {status !== 'loading' && items.length === 0 && status !== 'failed' && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <span className="text-4xl" aria-hidden="true">
            🎁
          </span>
          <p className="mt-3 text-sm font-medium text-[#23272D]">{t('empty_title')}</p>
          <p className="mt-1 text-xs text-[#7D828A]">{t('empty_description')}</p>
        </div>
      )}

      {/* ── Danh sách RecipientCard ── */}
      {items.length > 0 && (
        <ul className="space-y-3">
          {items.map((recipient) => (
            <li key={recipient.id}>
              <RecipientCard
                recipient={recipient}
                onSelect={handleSelect}
                onDelete={handleDelete}
                isSelected={selectedId === recipient.id}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
