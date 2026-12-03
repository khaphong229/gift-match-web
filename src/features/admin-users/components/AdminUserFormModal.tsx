'use client';

import { useState } from 'react';
import type { AdminOptionCard } from '@/components/admin';
import {
  ADMIN_INPUT_CLASS,
  AdminFormField,
  AdminFormSection,
  AdminOptionCards,
} from '@/components/admin';
import { Button, InlineAlert, Modal, Select } from '@/components/ui';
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

const GENDER_OPTIONS = [
  { value: '', label: 'Chưa chọn' },
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'other', label: 'Khác' },
];

const ROLE_OPTIONS: AdminOptionCard<UserRoleId>[] = [
  { value: 2, label: 'User', description: 'Người dùng thông thường' },
  { value: 1, label: 'Admin', description: 'Toàn quyền trang quản trị' },
];

const STATUS_OPTIONS: AdminOptionCard<UserStatusId>[] = [
  { value: 1, label: 'Hoạt động', description: 'Có thể đăng nhập' },
  { value: 2, label: 'Ngưng hoạt động', description: 'Không thể đăng nhập' },
];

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
  <div className="flex flex-col gap-4">
    <AdminFormSection
      title="Thông tin đăng nhập"
      description="Email và mật khẩu dùng để đăng nhập."
    >
      <AdminFormField id="admin-user-email" label="Email" required error={props.fieldErrors.email}>
        <input
          id="admin-user-email"
          type="email"
          autoComplete="off"
          value={props.values.email}
          aria-invalid={Boolean(props.fieldErrors.email)}
          onChange={(e) => {
            props.onChange('email', e.target.value);
          }}
          placeholder="user@example.com"
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField
        id="admin-user-password"
        label={props.isEditMode ? 'Mật khẩu mới' : 'Mật khẩu'}
        required={!props.isEditMode}
        error={props.fieldErrors.password}
      >
        <input
          id="admin-user-password"
          type="password"
          autoComplete="new-password"
          value={props.values.password}
          aria-invalid={Boolean(props.fieldErrors.password)}
          onChange={(e) => {
            props.onChange('password', e.target.value);
          }}
          placeholder={
            props.isEditMode ? 'Để trống nếu không đổi mật khẩu' : 'Tối thiểu 8 ký tự (chữ + số)'
          }
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>
    </AdminFormSection>

    <AdminFormSection
      title="Phân quyền"
      description="Vai trò và trạng thái hoạt động của tài khoản."
    >
      <AdminOptionCards
        name="admin-user-role"
        label="Vai trò"
        required
        value={props.values.roleId}
        options={ROLE_OPTIONS}
        error={props.fieldErrors.roleId}
        onChange={(value) => {
          props.onChange('roleId', value);
        }}
      />
      <AdminOptionCards
        name="admin-user-status"
        label="Trạng thái"
        required
        value={props.values.statusId}
        options={STATUS_OPTIONS}
        error={props.fieldErrors.statusId}
        onChange={(value) => {
          props.onChange('statusId', value);
        }}
      />
    </AdminFormSection>

    <AdminFormSection title="Thông tin cá nhân" description="Các trường không bắt buộc.">
      <AdminFormField
        id="admin-user-fullname"
        label="Họ và tên"
        error={props.fieldErrors.fullName}
        className="sm:col-span-2"
      >
        <input
          id="admin-user-fullname"
          type="text"
          value={props.values.fullName}
          aria-invalid={Boolean(props.fieldErrors.fullName)}
          onChange={(e) => {
            props.onChange('fullName', e.target.value);
          }}
          placeholder="Nguyễn Văn A"
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField id="admin-user-lastname" label="Họ" error={props.fieldErrors.lastName}>
        <input
          id="admin-user-lastname"
          type="text"
          value={props.values.lastName}
          aria-invalid={Boolean(props.fieldErrors.lastName)}
          onChange={(e) => {
            props.onChange('lastName', e.target.value);
          }}
          placeholder="Nguyễn Văn"
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField id="admin-user-firstname" label="Tên" error={props.fieldErrors.firstName}>
        <input
          id="admin-user-firstname"
          type="text"
          value={props.values.firstName}
          aria-invalid={Boolean(props.fieldErrors.firstName)}
          onChange={(e) => {
            props.onChange('firstName', e.target.value);
          }}
          placeholder="A"
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField id="admin-user-phone" label="Số điện thoại" error={props.fieldErrors.phone}>
        <input
          id="admin-user-phone"
          type="tel"
          value={props.values.phone}
          aria-invalid={Boolean(props.fieldErrors.phone)}
          onChange={(e) => {
            props.onChange('phone', e.target.value);
          }}
          placeholder="0901234567"
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField
        id="admin-user-birthdate"
        label="Ngày sinh"
        error={props.fieldErrors.birthDate}
      >
        <input
          id="admin-user-birthdate"
          type="date"
          value={props.values.birthDate}
          aria-invalid={Boolean(props.fieldErrors.birthDate)}
          onChange={(e) => {
            props.onChange('birthDate', e.target.value);
          }}
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>

      <AdminFormField id="admin-user-gender" label="Giới tính" error={props.fieldErrors.gender}>
        <Select
          id="admin-user-gender"
          fullWidth
          isInvalid={Boolean(props.fieldErrors.gender)}
          value={props.values.gender}
          options={GENDER_OPTIONS}
          onChange={(value) => {
            props.onChange('gender', value);
          }}
        />
      </AdminFormField>

      <AdminFormField
        id="admin-user-photoid"
        label="Mã ảnh đại diện"
        hint="Mã file ảnh (UUID) đã tải lên, nếu có."
        error={props.fieldErrors.photoId}
      >
        <input
          id="admin-user-photoid"
          type="text"
          value={props.values.photoId}
          disabled={props.values.removePhoto}
          aria-invalid={Boolean(props.fieldErrors.photoId)}
          onChange={(e) => {
            props.onChange('photoId', e.target.value);
          }}
          placeholder="uuid-file-anh"
          className={ADMIN_INPUT_CLASS}
        />
        {props.isEditMode && props.hasExistingPhoto && (
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#B5432C]">
            <input
              type="checkbox"
              checked={props.values.removePhoto}
              onChange={(e) => {
                props.onChange('removePhoto', e.target.checked);
              }}
              className="h-4 w-4 cursor-pointer accent-[#B5432C]"
            />
            <span>Xoá ảnh đại diện hiện tại</span>
          </label>
        )}
      </AdminFormField>
    </AdminFormSection>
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
          : 'Nhập thông tin để tạo tài khoản mới.'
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
