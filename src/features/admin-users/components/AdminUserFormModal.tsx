'use client';

import { useState } from 'react';
import { Button, InlineAlert, Modal } from '@/components/ui';
import type { AdminUserFormValues } from '@/validations/AdminUserValidation';
import {
  buildCreateUserPayload,
  buildUpdateUserPayload,
  CreateAdminUserSchema,
  UpdateAdminUserSchema,
} from '@/validations/AdminUserValidation';
import { adminUsersApi, parseAdminUserApiError } from '../services/adminUsersApi';
import type { UserItem, UserRoleId, UserStatusId } from '../types';

const pickStr = (val?: string | null): string => val ?? '';

const buildInitialFormValues = (editingUser: UserItem | null): AdminUserFormValues => {
  if (!editingUser) {
    return {
      email: '',
      password: '',
      fullName: '',
      firstName: '',
      lastName: '',
      roleId: 2,
      statusId: 1,
      phone: '',
      birthDate: '',
      gender: '',
      photoId: '',
      removePhoto: false,
    };
  }

  return {
    email: pickStr(editingUser.email),
    password: '',
    fullName: pickStr(editingUser.fullName),
    firstName: pickStr(editingUser.firstName),
    lastName: pickStr(editingUser.lastName),
    roleId: editingUser.role?.id === 1 ? 1 : 2,
    statusId: editingUser.status?.id === 2 ? 2 : 1,
    phone: pickStr(editingUser.phone),
    birthDate: pickStr(editingUser.birthDate).slice(0, 10),
    gender: pickStr(editingUser.gender),
    photoId: pickStr(editingUser.photo?.id),
    removePhoto: false,
  };
};

const INPUT_CLASS =
  'h-10.5 w-full rounded-xl border-[1.5px] border-[#C9C5BD] bg-white px-3.5 text-sm text-[#1C1F26] outline-none transition-colors placeholder:text-[#A9AEB8] focus:border-[#0E7C6B]';

const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-[#1C1F26]';

const ERROR_TEXT_CLASS = 'mt-1 text-xs font-semibold text-[#C83E3B]';

const validateFormValues = (
  values: AdminUserFormValues,
  isEditMode: boolean,
): Record<string, string> | null => {
  const schema = isEditMode ? UpdateAdminUserSchema : CreateAdminUserSchema;
  const validation = schema.safeParse(values);
  if (validation.success) {
    return null;
  }

  const nextErrors: Record<string, string> = {};
  for (const issue of validation.error.issues) {
    const key = String(issue.path[0] ?? '');
    if (key && !(key in nextErrors)) {
      nextErrors[key] = issue.message;
    }
  }
  return nextErrors;
};

const UserFormFieldsGrid = (props: {
  isEditMode: boolean;
  hasExistingPhoto: boolean;
  values: AdminUserFormValues;
  fieldErrors: Record<string, string>;
  onChange: <K extends keyof AdminUserFormValues>(field: K, value: AdminUserFormValues[K]) => void;
}) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <div>
      <label htmlFor="admin-user-email" className={LABEL_CLASS}>
        Email <span className="text-[#C83E3B]">*</span>
      </label>
      <input
        id="admin-user-email"
        type="email"
        value={props.values.email}
        onChange={(e) => {
          props.onChange('email', e.target.value);
        }}
        placeholder="user@example.com"
        className={INPUT_CLASS}
      />
      {props.fieldErrors.email && <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.email}</p>}
    </div>

    <div>
      <label htmlFor="admin-user-password" className={LABEL_CLASS}>
        {props.isEditMode ? 'Mật khẩu mới' : 'Mật khẩu'}{' '}
        {!props.isEditMode && <span className="text-[#C83E3B]">*</span>}
      </label>
      <input
        id="admin-user-password"
        type="password"
        value={props.values.password}
        onChange={(e) => {
          props.onChange('password', e.target.value);
        }}
        placeholder={
          props.isEditMode ? 'Để trống nếu không đổi mật khẩu' : 'Tối thiểu 8 ký tự (chữ + số)'
        }
        className={INPUT_CLASS}
      />
      {props.fieldErrors.password && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.password}</p>
      )}
    </div>

    <div className="sm:col-span-2">
      <label htmlFor="admin-user-fullname" className={LABEL_CLASS}>
        Họ và tên (fullName)
      </label>
      <input
        id="admin-user-fullname"
        type="text"
        value={props.values.fullName}
        onChange={(e) => {
          props.onChange('fullName', e.target.value);
        }}
        placeholder="Nguyễn Văn A"
        className={INPUT_CLASS}
      />
      {props.fieldErrors.fullName && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.fullName}</p>
      )}
    </div>

    <div>
      <label htmlFor="admin-user-lastname" className={LABEL_CLASS}>
        Họ (lastName)
      </label>
      <input
        id="admin-user-lastname"
        type="text"
        value={props.values.lastName}
        onChange={(e) => {
          props.onChange('lastName', e.target.value);
        }}
        placeholder="Nguyễn Văn"
        className={INPUT_CLASS}
      />
      {props.fieldErrors.lastName && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.lastName}</p>
      )}
    </div>

    <div>
      <label htmlFor="admin-user-firstname" className={LABEL_CLASS}>
        Tên (firstName)
      </label>
      <input
        id="admin-user-firstname"
        type="text"
        value={props.values.firstName}
        onChange={(e) => {
          props.onChange('firstName', e.target.value);
        }}
        placeholder="A"
        className={INPUT_CLASS}
      />
      {props.fieldErrors.firstName && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.firstName}</p>
      )}
    </div>

    <div>
      <label htmlFor="admin-user-role" className={LABEL_CLASS}>
        Vai trò <span className="text-[#C83E3B]">*</span>
      </label>
      <select
        id="admin-user-role"
        value={props.values.roleId}
        onChange={(e) => {
          const parsedRole: UserRoleId = Number(e.target.value) === 1 ? 1 : 2;
          props.onChange('roleId', parsedRole);
        }}
        className={INPUT_CLASS}
      >
        <option value={2}>User (2)</option>
        <option value={1}>Admin (1)</option>
      </select>
      {props.fieldErrors.roleId && <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.roleId}</p>}
    </div>

    <div>
      <label htmlFor="admin-user-status" className={LABEL_CLASS}>
        Trạng thái <span className="text-[#C83E3B]">*</span>
      </label>
      <select
        id="admin-user-status"
        value={props.values.statusId}
        onChange={(e) => {
          const parsedStatus: UserStatusId = Number(e.target.value) === 2 ? 2 : 1;
          props.onChange('statusId', parsedStatus);
        }}
        className={INPUT_CLASS}
      >
        <option value={1}>Active (1)</option>
        <option value={2}>Inactive (2)</option>
      </select>
      {props.fieldErrors.statusId && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.statusId}</p>
      )}
    </div>

    <div>
      <label htmlFor="admin-user-phone" className={LABEL_CLASS}>
        Số điện thoại
      </label>
      <input
        id="admin-user-phone"
        type="tel"
        value={props.values.phone}
        onChange={(e) => {
          props.onChange('phone', e.target.value);
        }}
        placeholder="0901234567"
        className={INPUT_CLASS}
      />
      {props.fieldErrors.phone && <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.phone}</p>}
    </div>

    <div>
      <label htmlFor="admin-user-birthdate" className={LABEL_CLASS}>
        Ngày sinh (YYYY-MM-DD)
      </label>
      <input
        id="admin-user-birthdate"
        type="date"
        value={props.values.birthDate}
        onChange={(e) => {
          props.onChange('birthDate', e.target.value);
        }}
        className={INPUT_CLASS}
      />
      {props.fieldErrors.birthDate && (
        <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.birthDate}</p>
      )}
    </div>

    <div>
      <label htmlFor="admin-user-gender" className={LABEL_CLASS}>
        Giới tính
      </label>
      <select
        id="admin-user-gender"
        value={props.values.gender}
        onChange={(e) => {
          props.onChange('gender', e.target.value);
        }}
        className={INPUT_CLASS}
      >
        <option value="">Chưa chọn</option>
        <option value="male">Nam (male)</option>
        <option value="female">Nữ (female)</option>
        <option value="other">Khác (other)</option>
      </select>
      {props.fieldErrors.gender && <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.gender}</p>}
    </div>

    <div>
      <label htmlFor="admin-user-photoid" className={LABEL_CLASS}>
        Photo ID (UUID tuỳ chọn)
      </label>
      <input
        id="admin-user-photoid"
        type="text"
        value={props.values.photoId}
        disabled={props.values.removePhoto}
        onChange={(e) => {
          props.onChange('photoId', e.target.value);
        }}
        placeholder="uuid-file-neu-co"
        className={`${INPUT_CLASS} disabled:bg-[#F3EFE6] disabled:text-[#7D828A]`}
      />
      {props.fieldErrors.photoId && <p className={ERROR_TEXT_CLASS}>{props.fieldErrors.photoId}</p>}
      {props.isEditMode && props.hasExistingPhoto && (
        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#B5432C]">
          <input
            type="checkbox"
            checked={props.values.removePhoto}
            onChange={(e) => {
              props.onChange('removePhoto', e.target.checked);
            }}
          />
          <span>Xoá avatar hiện tại (gửi photo: null)</span>
        </label>
      )}
    </div>
  </div>
);

const submitUserFormRequest = async (options: {
  isEditMode: boolean;
  editingUser: UserItem | null;
  values: AdminUserFormValues;
}): Promise<{ kind: 'no-changes' } | { kind: 'saved'; user: UserItem }> => {
  if (options.isEditMode && options.editingUser) {
    const updatePayload = buildUpdateUserPayload(options.values, options.editingUser);
    if (Object.keys(updatePayload).length === 0) {
      return { kind: 'no-changes' };
    }
    const updated = await adminUsersApi.updateUser(options.editingUser.id, updatePayload);
    return { kind: 'saved', user: updated };
  }

  const created = await adminUsersApi.createUser(buildCreateUserPayload(options.values));
  return { kind: 'saved', user: created };
};

const UserFormBody = (props: {
  mode: 'create' | 'edit';
  editingUser: UserItem | null;
  onClose: () => void;
  onSaved: (savedUser: UserItem, mode: 'create' | 'edit') => void;
}) => {
  const isEditMode = props.mode === 'edit';
  const [values, setValues] = useState<AdminUserFormValues>(() =>
    buildInitialFormValues(props.editingUser),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = <K extends keyof AdminUserFormValues>(
    field: K,
    nextValue: AdminUserFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setFieldErrors((prev) =>
      field in prev ? Object.fromEntries(Object.entries(prev).filter(([k]) => k !== field)) : prev,
    );
    setFormError(null);
  };

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validateFormValues(values, isEditMode);
    if (validationErrors) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await submitUserFormRequest({
        isEditMode,
        editingUser: props.editingUser,
        values,
      });
      if (outcome.kind === 'no-changes') {
        props.onClose();
        return;
      }
      props.onSaved(outcome.user, props.mode);
    } catch (error) {
      const fallback = isEditMode
        ? 'Không thể cập nhật người dùng.'
        : 'Không thể tạo người dùng mới.';
      const parsed = parseAdminUserApiError(error, fallback);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      }
      setFormError(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formId = 'admin-user-crud-form';

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="lg"
      title={isEditMode ? `Cập nhật người dùng #${props.editingUser?.id}` : 'Tạo người dùng mới'}
      subtitle={
        isEditMode
          ? 'Chỉ các trường bạn thay đổi mới được gửi lên máy chủ.'
          : 'Nhập thông tin tài khoản mới qua API Gateway (/api/v1/users).'
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={props.onClose} disabled={isSubmitting}>
            Huỷ
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            className="border-[#0E7C6B]! bg-[#0E7C6B]! hover:bg-[#0A5F52]!"
            onClick={() => {
              const formEl = document.querySelector(`#${formId}`);
              if (formEl instanceof HTMLFormElement) {
                formEl.requestSubmit();
              }
            }}
          >
            {isEditMode ? 'Lưu thay đổi' : 'Tạo người dùng'}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {formError && <InlineAlert variant="error" message={formError} />}
        <UserFormFieldsGrid
          isEditMode={isEditMode}
          hasExistingPhoto={Boolean(props.editingUser?.photo)}
          values={values}
          fieldErrors={fieldErrors}
          onChange={updateField}
        />
      </form>
    </Modal>
  );
};

/**
 * Renders the Create / Edit User modal dialog with fresh state per open session.
 *
 * @param props - Visibility flag, form mode, target user when editing, close handler, and saved callback.
 * @returns Form modal when open, or `null`.
 */
export const AdminUserFormModal = (props: {
  isOpen: boolean;
  mode: 'create' | 'edit';
  editingUser: UserItem | null;
  onClose: () => void;
  onSaved: (savedUser: UserItem, mode: 'create' | 'edit') => void;
}) => {
  if (!props.isOpen) {
    return null;
  }

  return (
    <UserFormBody
      key={`${props.mode}-${props.editingUser?.id ?? 'new'}`}
      mode={props.mode}
      editingUser={props.editingUser}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
};
