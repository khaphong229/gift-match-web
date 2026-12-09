/**
 * Zod validation schemas và bộ chuyển đổi payload cho form Tạo / Cập nhật Người dùng (Admin).
 */

import * as z from 'zod';
import type {
  CreateUserPayload,
  UpdateUserPayload,
  UserItem,
  UserRoleId,
  UserStatusId,
} from '@/features/admin-users/types';

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/u;
const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;

const BaseAdminUserFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng nhập email' })
    .pipe(z.email({ message: 'Email không đúng định dạng' })),
  fullName: z.string().trim(),
  firstName: z.string().trim(),
  lastName: z.string().trim(),
  roleId: z.union([z.literal(1), z.literal(2)]),
  statusId: z.union([z.literal(1), z.literal(2)]),
  phone: z.string().trim(),
  birthDate: z
    .string()
    .trim()
    .refine((val) => val.length === 0 || BIRTH_DATE_PATTERN.test(val), {
      message: 'Ngày sinh phải theo định dạng YYYY-MM-DD',
    }),
  gender: z.string().trim(),
  avatarUrl: z.string().trim(),
  photoId: z.string().trim(),
  removePhoto: z.boolean(),
});

export const CreateAdminUserSchema = BaseAdminUserFormSchema.extend({
  password: z
    .string()
    .min(8, { message: 'Mật khẩu tối thiểu 8 ký tự' })
    .regex(PASSWORD_PATTERN, { message: 'Mật khẩu phải có cả chữ cái và chữ số' }),
});

export const UpdateAdminUserSchema = BaseAdminUserFormSchema.extend({
  password: z
    .string()
    .refine((val) => val.length === 0 || (val.length >= 8 && PASSWORD_PATTERN.test(val)), {
      message: 'Mật khẩu mới tối thiểu 8 ký tự, gồm cả chữ cái và chữ số',
    }),
});

export type AdminUserFormValues = {
  email: string;
  password: string;
  fullName: string;
  firstName: string;
  lastName: string;
  roleId: UserRoleId;
  statusId: UserStatusId;
  phone: string;
  birthDate: string;
  gender: string;
  avatarUrl: string;
  photoId: string;
  removePhoto: boolean;
};

/**
 * Chuyển giá trị form Tạo mới thành payload chuẩn `POST /api/v1/users`, lược bỏ các trường tuỳ chọn trống.
 *
 * @param values - Giá trị form đã được validate.
 * @returns Payload gửi lên Backend.
 */
export const buildCreateUserPayload = (values: AdminUserFormValues): CreateUserPayload => {
  const payload: CreateUserPayload = {
    email: values.email.trim(),
    password: values.password,
    role: { id: values.roleId },
    status: { id: values.statusId },
  };

  if (values.fullName.trim().length > 0) {
    payload.fullName = values.fullName.trim();
  }
  if (values.firstName.trim().length > 0) {
    payload.firstName = values.firstName.trim();
  }
  if (values.lastName.trim().length > 0) {
    payload.lastName = values.lastName.trim();
  }
  if (values.phone.trim().length > 0) {
    payload.phone = values.phone.trim();
  }
  if (values.birthDate.trim().length > 0) {
    payload.birthDate = values.birthDate.trim();
  }
  if (values.gender.trim().length > 0) {
    payload.gender = values.gender.trim();
  }
  if (values.avatarUrl.trim().length > 0) {
    payload.avatarUrl = values.avatarUrl.trim();
  }
  if (values.photoId.trim().length > 0) {
    payload.photo = { id: values.photoId.trim() };
  }

  return payload;
};

const normalizeOptional = (val?: string | null): string => val?.trim() ?? '';

const resolveNullableUpdate = (
  nextRaw: string,
  initialRaw?: string | null,
): string | null | undefined => {
  const next = nextRaw.trim();
  if (next === normalizeOptional(initialRaw)) {
    return undefined;
  }
  return next.length > 0 ? next : null;
};

const assignPhotoChange = (
  payload: UpdateUserPayload,
  values: AdminUserFormValues,
  initialUser: UserItem,
) => {
  if (values.removePhoto) {
    if (normalizeOptional(initialUser.avatarUrl).length > 0) {
      payload.avatarUrl = null;
    }
    if (initialUser.photo) {
      payload.photo = null;
    }
    return;
  }
  const nextAvatarUrl = values.avatarUrl.trim();
  if (nextAvatarUrl.length > 0 && nextAvatarUrl !== normalizeOptional(initialUser.avatarUrl)) {
    payload.avatarUrl = nextAvatarUrl;
  }
  const nextPhotoId = values.photoId.trim();
  if (nextPhotoId.length > 0 && nextPhotoId !== normalizeOptional(initialUser.photo?.id)) {
    payload.photo = { id: nextPhotoId };
  }
};

/**
 * Chuyển giá trị form Cập nhật thành payload `PATCH /api/v1/users/:id`, chỉ gửi các trường có thay đổi.
 * Không gửi `password` nếu người dùng để trống; gửi `photo: null` nếu chọn xoá avatar.
 *
 * @param values - Giá trị form hiện tại.
 * @param initialUser - Dữ liệu gốc của user đang chỉnh sửa.
 * @returns Payload cập nhật chỉ chứa các trường đã thay đổi.
 */
export const buildUpdateUserPayload = (
  values: AdminUserFormValues,
  initialUser: UserItem,
): UpdateUserPayload => {
  const payload: UpdateUserPayload = {};

  const nextEmail = values.email.trim();
  if (nextEmail !== normalizeOptional(initialUser.email)) {
    payload.email = nextEmail;
  }
  if (values.password.length > 0) {
    payload.password = values.password;
  }

  const fullName = resolveNullableUpdate(values.fullName, initialUser.fullName);
  if (fullName !== undefined) {
    payload.fullName = fullName;
  }
  const firstName = resolveNullableUpdate(values.firstName, initialUser.firstName);
  if (firstName !== undefined) {
    payload.firstName = firstName;
  }
  const lastName = resolveNullableUpdate(values.lastName, initialUser.lastName);
  if (lastName !== undefined) {
    payload.lastName = lastName;
  }
  const phone = resolveNullableUpdate(values.phone, initialUser.phone);
  if (phone !== undefined) {
    payload.phone = phone;
  }
  const birthDate = resolveNullableUpdate(
    values.birthDate,
    normalizeOptional(initialUser.birthDate).slice(0, 10),
  );
  if (birthDate !== undefined) {
    payload.birthDate = birthDate;
  }
  const gender = resolveNullableUpdate(values.gender, initialUser.gender);
  if (gender !== undefined) {
    payload.gender = gender;
  }

  if (values.roleId !== (initialUser.role?.id ?? 2)) {
    payload.role = { id: values.roleId };
  }
  if (values.statusId !== (initialUser.status?.id ?? 1)) {
    payload.status = { id: values.statusId };
  }

  assignPhotoChange(payload, values, initialUser);
  return payload;
};
