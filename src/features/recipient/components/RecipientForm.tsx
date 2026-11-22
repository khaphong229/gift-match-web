'use client';

/**
 * RecipientForm — Form tạo người nhận quà mới.
 *
 * Dùng React Hook Form + Zod (qua zodResolver) để validate.
 * Sau khi submit hợp lệ, dispatch thunk `createRecipient` lên Redux.
 * Hiển thị trạng thái loading và lỗi từ Redux state.
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { SuccessToast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { RecipientValidation } from '@/validations/RecipientValidation';
import type { RecipientFormValues } from '@/validations/RecipientValidation';
import { createRecipient } from '../slices/recipientSlice';

/**
 * Form tạo người nhận mới với validation đầy đủ.
 * Submit sẽ dispatch `createRecipient` và reset form nếu thành công.
 *
 * @returns Form element để tạo người nhận quà mới.
 */
export const RecipientForm = () => {
  const t = useTranslations('RecipientForm');
  const dispatch = useAppDispatch();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Lấy trạng thái loading và lỗi từ Redux
  const status = useAppSelector((state) => state.recipient.status);
  const errorMessage = useAppSelector((state) => state.recipient.errorMessage);

  const isLoading = status === 'loading';
  const closeToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const form = useForm<RecipientFormValues>({
    resolver: zodResolver(RecipientValidation),
    defaultValues: {
      name: '',
      relationship: 'friend',
      gender: '',
      birthday: '',
      notes: '',
    },
  });

  /**
   * Xử lý submit form — dispatch thunk và reset nếu thành công.
   *
   * @param values - Giá trị form đã được Zod validate.
   * @returns Promise giải quyết khi thunk hoàn tất.
   */
  const handleSubmit = async (values: RecipientFormValues) => {
    const result = await dispatch(
      createRecipient({
        name: values.name,
        relationship: values.relationship,
        gender: values.gender === '' ? undefined : values.gender,
        // Chỉ gửi birthday nếu user có nhập
        birthday: values.birthday === '' ? undefined : values.birthday,
        notes: values.notes === '' ? undefined : values.notes,
      }),
    );

    // Nếu tạo thành công, reset form về trạng thái ban đầu
    // eslint-disable-next-line unicorn/prefer-regexp-test -- RTK ActionMatcher, không phải RegExp
    if (createRecipient.fulfilled.match(result)) {
      form.reset();
      setToastMessage('Đã tạo hồ sơ người nhận.');
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
      {toastMessage && <SuccessToast message={toastMessage} onClose={closeToast} />}
      <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('title')}</h2>

      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
        {/* ── Tên người nhận ── */}
        <div>
          <label htmlFor="recipient-name" className="mb-1 block text-sm font-medium text-gray-700">
            {t('label_name')}{' '}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="recipient-name"
            type="text"
            placeholder={t('placeholder_name')}
            disabled={isLoading}
            {...form.register('name')}
            className={[
              'w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors',
              'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
              'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400',
              form.formState.errors.name ? 'border-red-400' : 'border-gray-300',
            ].join(' ')}
          />
          {/* Hiển thị lỗi validation của field name */}
          {form.formState.errors.name && (
            <p className="mt-1 text-xs text-red-500" role="alert">
              {form.formState.errors.name.message}
            </p>
          )}
        </div>

        {/* ── Mối quan hệ ── */}
        <div>
          <label
            htmlFor="recipient-relationship"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t('label_relationship')}{' '}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <select
            id="recipient-relationship"
            disabled={isLoading}
            {...form.register('relationship')}
            className={[
              'w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors',
              'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
              'disabled:cursor-not-allowed disabled:bg-gray-50',
              form.formState.errors.relationship ? 'border-red-400' : 'border-gray-300',
            ].join(' ')}
          >
            <option value="friend">{t('relationship_friend')}</option>
            <option value="family">{t('relationship_family')}</option>
            <option value="colleague">{t('relationship_colleague')}</option>
            <option value="teacher">{t('relationship_teacher')}</option>
            <option value="other">{t('relationship_other')}</option>
          </select>
          {form.formState.errors.relationship && (
            <p className="mt-1 text-xs text-red-500" role="alert">
              {form.formState.errors.relationship.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="recipient-gender"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t('label_gender')} <span className="text-xs text-gray-400">({t('optional')})</span>
          </label>
          <select
            id="recipient-gender"
            disabled={isLoading}
            {...form.register('gender')}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
          >
            <option value="">{t('gender_unspecified')}</option>
            <option value="female">{t('gender_female')}</option>
            <option value="male">{t('gender_male')}</option>
            <option value="other">{t('gender_other')}</option>
          </select>
        </div>

        {/* ── Ngày sinh (tùy chọn) ── */}
        <div>
          <label
            htmlFor="recipient-birthday"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t('label_birthday')}
            <span className="ml-1 text-xs text-gray-400">({t('optional')})</span>
          </label>
          <input
            id="recipient-birthday"
            type="date"
            disabled={isLoading}
            {...form.register('birthday')}
            className={[
              'w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors',
              'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
              'disabled:cursor-not-allowed disabled:bg-gray-50',
              form.formState.errors.birthday ? 'border-red-400' : 'border-gray-300',
            ].join(' ')}
          />
          {form.formState.errors.birthday && (
            <p className="mt-1 text-xs text-red-500" role="alert">
              {form.formState.errors.birthday.message}
            </p>
          )}
        </div>

        {/* ── Ghi chú (tùy chọn) ── */}
        <div>
          <label htmlFor="recipient-notes" className="mb-1 block text-sm font-medium text-gray-700">
            {t('label_notes')}
            <span className="ml-1 text-xs text-gray-400">({t('optional')})</span>
          </label>
          <textarea
            id="recipient-notes"
            rows={3}
            placeholder={t('placeholder_notes')}
            disabled={isLoading}
            {...form.register('notes')}
            className={[
              'w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none transition-colors',
              'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
              'disabled:cursor-not-allowed disabled:bg-gray-50',
              form.formState.errors.notes ? 'border-red-400' : 'border-gray-300',
            ].join(' ')}
          />
          {form.formState.errors.notes && (
            <p className="mt-1 text-xs text-red-500" role="alert">
              {form.formState.errors.notes.message}
            </p>
          )}
        </div>

        {/* ── Lỗi từ Redux (API error) ── */}
        {status === 'failed' && errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2" role="alert">
            <p className="text-sm text-red-600">{errorMessage}</p>
          </div>
        )}

        {/* ── Nút Submit ── */}
        <button
          type="submit"
          disabled={isLoading}
          className={[
            'w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            isLoading
              ? 'cursor-not-allowed bg-blue-300'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800',
          ].join(' ')}
        >
          {isLoading ? t('button_submitting') : t('button_submit')}
        </button>
      </form>
    </div>
  );
};
