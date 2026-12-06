/**
 * State ban đầu của form thêm người nhận và các hàm đổi dữ liệu form thành payload gửi API.
 */

import type { CalendarType, CreateEventPayload } from '@/features/calendar/types';
import type { RecipientFormValues } from '@/validations/RecipientValidation';
import type {
  CreateRecipientPayload,
  Recipient,
  RecipientAgeGroup,
  RecipientGender,
} from '../types';
import {
  AGE_GROUP_OPTIONS,
  getRelationshipLabel,
  isRelationshipCode,
  RELATIONSHIP_CODE_CATEGORY,
} from './recipientOptions';

/** Giá trị đang nhập trên form, cho phép để trống các lựa chọn bắt buộc */
export type RecipientFormState = {
  name: string;
  birthday: string;
  calendarType: CalendarType;
  relationship: string;
  gender: RecipientGender | '';
  ageGroup: RecipientAgeGroup | '';
  interestSlugs: string[];
  avoidSlugs: string[];
  notes: string;
};

export const EMPTY_RECIPIENT_FORM: RecipientFormState = {
  name: '',
  birthday: '',
  calendarType: 'SOLAR',
  relationship: '',
  gender: '',
  ageGroup: '',
  interestSlugs: [],
  avoidSlugs: [],
  notes: '',
};

/**
 * Điền sẵn form sửa từ hồ sơ người nhận đã lưu.
 *
 * @param recipient - Người nhận cần sửa.
 * @returns Giá trị ban đầu của form.
 */
export const recipientToFormState = (recipient: Recipient): RecipientFormState => ({
  name: recipient.name,
  birthday: recipient.birthday?.slice(0, 10) ?? '',
  calendarType: 'SOLAR',
  relationship: recipient.relationshipCode ?? recipient.customRelationship ?? '',
  gender: recipient.gender ?? '',
  ageGroup: AGE_GROUP_OPTIONS.find((option) => option.value === recipient.ageGroup)?.value ?? '',
  interestSlugs: recipient.interestSlugs ?? [],
  avoidSlugs: recipient.avoidSlugs ?? [],
  notes: recipient.notes ?? '',
});

/** Các mốc nhắc trước sinh nhật, tính bằng ngày */
export const BIRTHDAY_REMIND_DAYS = [7, 3, 1];

const getRelationshipFields = (relationship: string) => {
  const code = relationship.toLocaleLowerCase();
  if (isRelationshipCode(code)) {
    return { relationship: RELATIONSHIP_CODE_CATEGORY[code], relationshipCode: code };
  }
  return { relationship: 'other' as const, customRelationship: relationship };
};

/**
 * Đổi dữ liệu form hợp lệ thành payload tạo người nhận.
 * Ngày sinh Âm lịch không lưu vào hồ sơ mà lưu thành sự kiện lịch nhắc riêng.
 *
 * @param values - Dữ liệu form đã qua validate.
 * @returns Payload gửi lên API tạo người nhận.
 */
export const buildCreateRecipientPayload = (
  values: RecipientFormValues,
): CreateRecipientPayload => ({
  name: values.name,
  ...getRelationshipFields(values.relationship),
  gender: values.gender,
  ageGroup: values.ageGroup,
  interestSlugs: values.interestSlugs,
  avoidSlugs: values.avoidSlugs,
  ...(values.birthday && values.calendarType === 'SOLAR' ? { birthday: values.birthday } : {}),
  ...(values.notes ? { notes: values.notes } : {}),
});

/**
 * Tạo payload sự kiện sinh nhật lặp hằng năm, nhắc trước 7 · 3 · 1 ngày.
 *
 * @param options - Dữ liệu form, ID người dùng và ID người nhận vừa tạo.
 * @param options.values - Dữ liệu form đã qua validate.
 * @param options.userId - ID người dùng đang đăng nhập.
 * @param options.recipientId - ID người nhận vừa được tạo.
 * @returns Payload tạo sự kiện, hoặc `null` khi form không có ngày sinh.
 */
export const buildBirthdayEventPayload = (options: {
  values: RecipientFormValues;
  userId: number;
  recipientId: number;
}): CreateEventPayload | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(options.values.birthday);
  if (!match) {
    return null;
  }
  const relationship = getRelationshipFields(options.values.relationship);

  return {
    userId: options.userId,
    recipientId: options.recipientId,
    recipientNameSnapshot: options.values.name,
    recipientRelationship: getRelationshipLabel(relationship),
    title: `Sinh nhật ${options.values.name}`,
    eventType: 'BIRTHDAY',
    calendarType: options.values.calendarType,
    eventDay: Number(match[3]),
    eventMonth: Number(match[2]),
    eventYear: Number(match[1]),
    repeatYearly: true,
    remindDaysBefore: BIRTHDAY_REMIND_DAYS,
  };
};
