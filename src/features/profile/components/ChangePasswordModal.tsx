'use client';

import type * as React from 'react';
import { useState } from 'react';
import { Button, Modal, toast } from '@/components/ui';
import { AuthPasswordField } from '@/features/auth/components/AuthPasswordField';
import { authApi } from '@/features/auth/services/authApi';
import { normalizeApiError } from '@/libs/AxiosClient';
import { AccountPasswordChangeValidation } from '@/validations/AuthValidation';

type PasswordFormValues = {
  oldPassword: string;
  password: string;
  confirmPassword: string;
};

type PasswordFormErrors = Partial<Record<keyof PasswordFormValues, string>>;

const EMPTY_VALUES: PasswordFormValues = { oldPassword: '', password: '', confirmPassword: '' };

const isPasswordField = (field: unknown): field is keyof PasswordFormValues =>
  field === 'oldPassword' || field === 'password' || field === 'confirmPassword';

/**
 * Kiểm tra form đổi mật khẩu, giữ lỗi đầu tiên của mỗi ô.
 *
 * @param values - Giá trị các ô mật khẩu.
 * @returns Lỗi theo từng ô; rỗng khi hợp lệ.
 */
const validatePasswordForm = (values: PasswordFormValues): PasswordFormErrors => {
  const result = AccountPasswordChangeValidation.safeParse(values);
  if (result.success) {
    return {};
  }

  const errors: PasswordFormErrors = {};
  for (const issue of result.error.issues) {
    const [field] = issue.path;
    if (isPasswordField(field) && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
};

/**
 * Nhận biết lỗi sai mật khẩu hiện tại; backend trả `{ oldPassword: 'incorrectOldPassword' }`.
 *
 * @param error - Lỗi bắt được khi gọi API.
 * @returns True nếu mật khẩu hiện tại không đúng.
 */
const isIncorrectOldPasswordError = (error: unknown) => {
  const apiError = normalizeApiError(error);
  const { details } = apiError;
  if (typeof details === 'object' && details !== null && 'oldPassword' in details) {
    return true;
  }
  return apiError.message === 'incorrectOldPassword';
};

/**
 * Modal đổi mật khẩu cho tài khoản đăng ký bằng email; đổi xong các thiết bị khác bị đăng xuất.
 *
 * @param props - Trạng thái mở và hàm đóng modal.
 * @returns Modal gồm mật khẩu hiện tại, mật khẩu mới và xác nhận.
 */
export const ChangePasswordModal = (props: { isOpen: boolean; onClose: () => void }) => {
  const [values, setValues] = useState<PasswordFormValues>(EMPTY_VALUES);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [oldPasswordServerError, setOldPasswordServerError] = useState<string>();

  const errors = isSubmitted ? validatePasswordForm(values) : {};

  const updateField = (field: keyof PasswordFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (field === 'oldPassword') {
      setOldPasswordServerError(undefined);
    }
  };

  const handleClose = () => {
    setValues(EMPTY_VALUES);
    setIsSubmitted(false);
    setOldPasswordServerError(undefined);
    props.onClose();
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
    if (Object.keys(validatePasswordForm(values)).length > 0) {
      return;
    }

    setIsSaving(true);
    try {
      await authApi.changePassword({ oldPassword: values.oldPassword, password: values.password });
      toast.success('Đã đổi mật khẩu', { message: 'Các thiết bị khác đã được đăng xuất.' });
      handleClose();
    } catch (error) {
      if (isIncorrectOldPasswordError(error)) {
        setOldPasswordServerError('Mật khẩu hiện tại không đúng');
      } else {
        toast.error('Đổi mật khẩu thất bại');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={handleClose}
      size="sm"
      title="Đổi mật khẩu"
      subtitle="Sau khi đổi, các thiết bị khác sẽ bị đăng xuất."
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AuthPasswordField
          id="account-old-password"
          name="oldPassword"
          label="Mật khẩu hiện tại"
          autoComplete="current-password"
          placeholder="Nhập mật khẩu hiện tại"
          value={values.oldPassword}
          error={errors.oldPassword ?? oldPasswordServerError}
          onChange={(value) => {
            updateField('oldPassword', value);
          }}
        />

        <AuthPasswordField
          id="account-new-password"
          name="password"
          label="Mật khẩu mới"
          autoComplete="new-password"
          placeholder="Nhập mật khẩu mới"
          helperText="Ít nhất 8 ký tự, gồm chữ và số."
          value={values.password}
          error={errors.password}
          onChange={(value) => {
            updateField('password', value);
          }}
        />

        <AuthPasswordField
          id="account-confirm-password"
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onChange={(value) => {
            updateField('confirmPassword', value);
          }}
        />

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Huỷ
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving} loadingText="Đang lưu">
            Đổi mật khẩu
          </Button>
        </div>
      </form>
    </Modal>
  );
};
