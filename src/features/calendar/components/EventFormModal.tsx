'use client';

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  PlusIcon,
} from '@/components/icons';
import type { AuthUser } from '@/features/auth/types';
import { subscribeToPushNotifications } from '@/features/notification/services/pushNotification';
import {
  fetchNotificationSettings,
  updateNotificationSettingsThunk,
} from '@/features/notification/slices/notificationSlice';
import type { NotificationSettings } from '@/features/notification/types';
import { createRecipient } from '@/features/recipient/slices/recipientSlice';
import type { Recipient, RecipientRelationship } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { normalizeSearchText } from '@/utils/normalizeSearchText';
import { useNow } from '../hooks/useNow';
import {
  closeModal,
  createEventThunk,
  deleteEventThunk,
  updateEventThunk,
} from '../slices/calendarSlice';
import type { CalendarType, ReminderEvent } from '../types';
import { getDaysUntilEvent, isEventDateInPast } from '../utils/eventDates';
import { builtInEventTypes, findMatchingEventType, getEventTypeOptions } from '../utils/eventTypes';
import type { EventTypeOption } from '../utils/eventTypes';
import { convertLunarToSolar, getLunarDate } from '../utils/lunarCalendar';

const relationshipLabels: Record<RecipientRelationship, string> = {
  friend: 'Bạn bè',
  family: 'Gia đình',
  colleague: 'Đồng nghiệp',
  teacher: 'Thầy / Cô',
  other: 'Khác',
};

const defaultRelationshipOptions = [
  'Gia đình',
  'Bạn bè',
  'Người yêu / Vợ chồng',
  'Đồng nghiệp',
  'Thầy / Cô',
  'Sếp',
  'Khác',
];

const relationshipCategories: Record<string, RecipientRelationship> = {
  'Gia đình': 'family',
  'Bạn bè': 'friend',
  'Đồng nghiệp': 'colleague',
  'Thầy / Cô': 'teacher',
};

const maxCustomEventTypeLength = 40;
const getEventTypeLabel = (id: string, options: EventTypeOption[]) =>
  options.find((type) => type.id === id)?.label ?? '';

/**
 * Trả về chuỗi nếu khác rỗng, ngược lại trả về giá trị mặc định.
 *
 * @param value - Chuỗi cần kiểm tra (có thể rỗng / null / undefined).
 * @param fallback - Giá trị mặc định.
 * @returns `value` nếu khác rỗng, ngược lại `fallback`.
 */
const withFallback = (value: string | null | undefined, fallback: string): string => {
  if (value) {
    return value;
  }
  return fallback;
};

const padTwo = (value: number) => String(value).padStart(2, '0');

const EventTypeSearch = memo(
  (props: {
    selectedType: string;
    selectedCustomType: string;
    options: EventTypeOption[];
    onSelect: (type: string) => void;
    onAddCustom: (type: string) => void;
    onSearch: (query: string) => void;
  }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState(() =>
      props.selectedType === 'OTHER'
        ? props.selectedCustomType
        : getEventTypeLabel(props.selectedType, props.options),
    );
    const [isOpen, setIsOpen] = useState(false);
    const filteredTypes = useMemo(() => {
      const normalizedQuery = normalizeSearchText(query);
      return props.options.filter((type) =>
        normalizeSearchText(type.label).includes(normalizedQuery),
      );
    }, [props.options, query]);

    // Đồng bộ ô tìm kiếm khi loại sự kiện được chọn từ bên ngoài thay đổi
    const [syncedSelection, setSyncedSelection] = useState({
      type: props.selectedType,
      customType: props.selectedCustomType,
      options: props.options,
    });
    if (
      syncedSelection.type !== props.selectedType ||
      syncedSelection.customType !== props.selectedCustomType ||
      syncedSelection.options !== props.options
    ) {
      setSyncedSelection({
        type: props.selectedType,
        customType: props.selectedCustomType,
        options: props.options,
      });
      if (props.selectedType) {
        setQuery(
          props.selectedType === 'OTHER'
            ? props.selectedCustomType
            : getEventTypeLabel(props.selectedType, props.options),
        );
        setIsOpen(false);
      }
    }

    useEffect(() => {
      const handlePointerDown = (event: PointerEvent) => {
        if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
          setIsOpen(false);
        }
      };
      if (isOpen) {
        document.addEventListener('pointerdown', handlePointerDown);
      }
      return () => {
        document.removeEventListener('pointerdown', handlePointerDown);
      };
    }, [isOpen]);

    const handleSelect = (type: string) => {
      setQuery(getEventTypeLabel(type, props.options));
      setIsOpen(false);
      props.onSelect(type);
    };

    const customType = query.trim();

    return (
      <div ref={rootRef} className="relative">
        <div className="flex h-[44px] min-w-0 items-center gap-2 rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
          <input
            type="text"
            placeholder="Tìm hoặc chọn loại sự kiện..."
            value={query}
            maxLength={maxCustomEventTypeLength}
            onFocus={() => {
              setIsOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              props.onSearch(e.target.value);
            }}
            className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
          />
          {props.selectedType === 'OTHER' && (
            <span className="shrink-0 text-[11px] text-[#5B6170]">
              {props.selectedCustomType.length}/{maxCustomEventTypeLength}
            </span>
          )}
          <ChevronDownIcon size={16} className="shrink-0 text-[#5B6170]" strokeWidth={2} />
        </div>

        {isOpen && (
          <div className="absolute top-[50px] right-0 left-0 z-30 flex max-h-[220px] flex-col overflow-y-auto rounded-[14px] border border-[#DAD6CE] bg-white shadow-xl">
            {filteredTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  handleSelect(type.id);
                }}
                className="border-b border-[#EFECE6] px-4 py-2.5 text-left text-[14px] font-medium text-[#1C1F26] last:border-0 hover:bg-[#E2F1EE]"
              >
                {type.label}
              </button>
            ))}

            {filteredTypes.length === 0 && customType && (
              <div className="px-4 py-2.5">
                <p className="mb-2 text-[13px] text-[#5B6170]">
                  Không tìm thấy loại sự kiện phù hợp.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery(customType);
                    setIsOpen(false);
                    props.onAddCustom(customType);
                  }}
                  className="flex items-center gap-2 text-left text-[13px] font-bold text-[#0E7C6B] hover:text-[#0A5F52]"
                >
                  <PlusIcon size={14} strokeWidth={2.4} />
                  <span>Thêm sự kiện mới: “{customType}”</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);
EventTypeSearch.displayName = 'EventTypeSearch';

const maxRelationshipLength = 40;

const reminderOptions = [
  {
    value: 7,
    label: 'Nhắc nhở trước 7 ngày (8 lần)',
    days: [7, 6, 5, 4, 3, 2, 1, 0],
  },
  {
    value: 3,
    label: 'Nhắc nhở trước 3 ngày (4 lần)',
    days: [3, 2, 1, 0],
  },
  {
    value: 1,
    label: 'Nhắc nhở trước 1 ngày (2 lần)',
    days: [1, 0],
  },
  {
    value: 0,
    label: 'Nhắc trong ngày (1 lần)',
    days: [0],
  },
  {
    value: -1,
    label: 'Không nhắc nhở',
    days: [],
  },
];

/**
 * Mốc "Nhắc trước N ngày" của sự kiện đã lưu (mốc lớn nhất trong danh sách ngày nhắc).
 *
 * @param remindDaysBefore - Danh sách số ngày nhắc trước đã lưu của sự kiện.
 * @returns Giá trị option tương ứng; -1 nếu sự kiện không nhắc nhở.
 */
const getEventRemindOffset = (remindDaysBefore: number[] | undefined) => {
  if (!remindDaysBefore) {
    return 3;
  }
  if (remindDaysBefore.length === 0) {
    return -1;
  }
  const maxRemind = Math.max(...remindDaysBefore);
  return reminderOptions.find((opt) => opt.value === maxRemind)?.value ?? 3;
};

/**
 * Danh sách số ngày nhắc trước tương ứng với mốc nhắc đã chọn.
 *
 * @param remindOffset - Mốc "Nhắc trước N ngày" đang chọn.
 * @returns Danh sách số ngày nhắc trước gửi lên API.
 */
const getRemindDaysBefore = (remindOffset: number) =>
  reminderOptions.find((opt) => opt.value === remindOffset)?.days ?? [3, 1, 0];

const AVAILABLE_REMIND_HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
];

const notificationChannels = [
  { id: 'WEB_PUSH', label: 'Web Push (Trình duyệt)' },
  { id: 'EMAIL', label: 'Email' },
];

type RecipientOption = {
  id: number;
  name: string;
  role: string;
};

type SelectedRecipient = {
  id: number;
  name: string;
  role?: string;
  isNew?: boolean;
};

type EventDateParseResult =
  | { error: string }
  | { day: number; month: number; year: number | undefined };

type ValidationField =
  | 'recipient'
  | 'relationship'
  | 'eventTitle'
  | 'eventType'
  | 'customEventType'
  | 'date'
  | 'year'
  | 'channels';

type FormValidationError = { field: ValidationField; message: string };

type RecipientOption = { id: number; name: string; role: string };

type SelectedRecipient = {
  id: number;
  name: string;
  role?: string;
  isNew?: boolean;
};

const validateYear = (yearValue: string, eventType: string) => {
  const yearInput = yearValue.trim();
  if (!yearInput) {
    return null;
  }
  if (!/^\d{4}$/u.test(yearInput)) {
    return 'Năm cần nhập đủ 4 chữ số';
  }

  const year = Number(yearInput);
  if (year < 1900 || year > 2100) {
    return 'Năm phải từ 1900 đến 2100';
  }
  if (eventType === 'BIRTHDAY' && year > new Date().getFullYear()) {
    return 'Năm sinh không thể lớn hơn năm hiện tại';
  }
  return null;
};

const validateDateParts = (dateValue: string, yearValue: string) => {
  const parts = dateValue.trim().split('/');
  if (parts.length !== 2 || !/^\d{2}$/u.test(parts[0] ?? '') || !/^\d{2}$/u.test(parts[1] ?? '')) {
    return 'Vui lòng nhập ngày theo định dạng dd/mm (ví dụ: 03/10)';
  }

  const day = Number(parts[0]);
  const month = Number(parts[1]);
  if (month < 1 || month > 12) {
    return 'Tháng không hợp lệ (từ 1 đến 12)';
  }

  const year = /^\d{4}$/u.test(yearValue) ? Number(yearValue) : 2000;
  const maxDays = new Date(year, month, 0).getDate();
  if (day < 1 || day > maxDays) {
    return `Ngày không hợp lệ: tháng ${month} chỉ có tối đa ${month === 2 ? '28 hoặc 29' : maxDays} ngày`;
  }
  return null;
};

const parseEventDate = (
  dateValue: string,
  yearValue: string,
  eventType: string,
): EventDateParseResult => {
  const yearError = validateYear(yearValue, eventType);
  if (yearError) {
    return { error: yearError };
  }

  const dateError = validateDateParts(dateValue, yearValue);
  if (dateError) {
    return { error: dateError };
  }

  const parts = dateValue.trim().split('/');
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const yearInput = yearValue.trim();
  const year = yearInput ? Number(yearInput) : undefined;
  return { day, month, year };
};

/**
 * Lỗi ngày hiển thị trực tiếp khi người dùng đã nhập đủ dd/mm (hoặc khi đang báo lỗi ở mục ngày).
 *
 * @param dateValue - Chuỗi ngày dd/mm đang nhập.
 * @param yearValue - Chuỗi năm đang nhập.
 * @param validationField - Mục đang bị báo lỗi.
 * @returns Thông báo lỗi ngày hoặc null.
 */
const getLiveDateError = (
  dateValue: string,
  yearValue: string,
  validationField: ValidationField | null,
) => {
  const isDateComplete = dateValue.length === 5 && dateValue.includes('/');
  if (!isDateComplete && validationField !== 'date') {
    return null;
  }
  return validateDateParts(dateValue, yearValue);
};

/**
 * Đưa phần tử cần sửa vào giữa màn hình và focus vào ô nhập đầu tiên của nó.
 *
 * @param target - Phần tử chứa mục cần sửa.
 */
const focusValidationTarget = (target: HTMLElement | null) => {
  if (!target) {
    return;
  }
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target.querySelector<HTMLElement>('input:not([type="date"]), select, button')?.focus({
    preventScroll: true,
  });
};

/**
 * Thông tin người dùng gửi kèm khi tạo sự kiện / đăng ký Web Push.
 *
 * @param user - Người dùng đang đăng nhập (có thể null).
 * @returns Mã và email người dùng (có giá trị mặc định).
 */
const getUserIdentity = (user: AuthUser | null) => ({
  userId: user?.id ? Number(user.id) : 5,
  userEmail: withFallback(user?.email, 'tranghz2003@gmail.com'),
});

const isNotificationSupported = () => typeof window !== 'undefined' && 'Notification' in window;

/**
 * Mối quan hệ tùy chỉnh gửi lên khi tạo người nhận mới.
 *
 * @param relation - Mối quan hệ đang chọn trong dropdown.
 * @param customRelation - Mối quan hệ người dùng tự nhập (khi chọn "Khác").
 * @returns Mối quan hệ tùy chỉnh, hoặc undefined nếu là nhóm có sẵn.
 */
const getCustomRelationship = (relation: string, customRelation: string) => {
  if (relation === 'Khác') {
    return customRelation.trim();
  }
  return relationshipCategories[relation] ? undefined : relation;
};

/**
 * Mốc "Nhắc trước N ngày" bị tắt trong Cấu hình thông báo.
 *
 * @param settings - Cấu hình thông báo hiện tại.
 * @param value - Mốc nhắc cần kiểm tra.
 * @returns true nếu mốc đó đang bị tắt.
 */
const isReminderOptionTurnedOff = (settings: NotificationSettings, value: number): boolean => {
  if (value === 7) {
    return !settings.remindEvent7Days;
  }
  if (value === 3) {
    return !settings.remindEvent3Days;
  }
  if (value === 1) {
    return !settings.remindEvent1Day;
  }
  if (value === 0) {
    return !settings.remindEventSameDay;
  }
  return false;
};

/**
 * Khung giờ nhắc có thể chọn khi hôm nay là một ngày có lịch nhắc.
 *
 * @param options - Giờ nhắc gốc (khi sửa), giờ hiện tại và các khung giờ còn lại hôm nay.
 * @returns Danh sách khung giờ đã sắp xếp.
 */
const getTodayRemindHours = (options: {
  originalRemindTime: string | null;
  currentTimeStr: string;
  hoursLeftToday: string[];
}) => {
  const keptOriginalTime =
    options.originalRemindTime && options.originalRemindTime <= options.currentTimeStr
      ? [options.originalRemindTime]
      : [];
  return [...new Set([...keptOriginalTime, ...options.hoursLeftToday])].toSorted();
};

/**
 * Giờ nhắc hợp lệ kế tiếp khi hôm nay có lịch nhắc mà giờ nhắc đang chọn đã qua.
 *
 * @param options - Trạng thái nhắc hôm nay, các khung giờ khả dụng và giờ nhắc đang chọn.
 * @returns Giờ nhắc cần tự động chọn, hoặc null nếu giữ nguyên.
 */
const getAutoRemindTime = (options: {
  isFirstReminderToday: boolean;
  availableRemindHours: string[];
  remindTime: string;
}) => {
  const [nextAvailableRemindTime] = options.availableRemindHours;
  if (
    options.isFirstReminderToday &&
    nextAvailableRemindTime &&
    !options.availableRemindHours.includes(options.remindTime)
  ) {
    return nextAvailableRemindTime;
  }
  return null;
};

/** Nguồn dữ liệu khởi tạo form: mở modal tạo mới (theo ngày) hoặc sửa sự kiện. */
type FormSource = {
  createDate: unknown;
  editingEvent: ReminderEvent | null;
  isModalOpen: boolean;
};

/**
 * So sánh nguồn dữ liệu form đã đồng bộ với nguồn hiện tại.
 *
 * @param synced - Nguồn đã dùng để đồng bộ form lần trước (null nếu chưa đồng bộ).
 * @param current - Nguồn hiện tại.
 * @returns true nếu không cần đồng bộ lại form.
 */
const isSameFormSource = (synced: FormSource | null, current: FormSource) =>
  synced !== null &&
  synced.createDate === current.createDate &&
  synced.editingEvent === current.editingEvent &&
  synced.isModalOpen === current.isModalOpen;

/**
 * Chú thích dưới ô chọn khung giờ gửi thông báo.
 *
 * @param options - Trạng thái nhắc nhở hiện tại.
 * @returns Nội dung chú thích.
 */
const getRemindTimeHint = (options: {
  isNoReminder: boolean;
  isFirstReminderToday: boolean;
  hasAvailableHours: boolean;
}) => {
  if (options.isNoReminder) {
    return 'Không áp dụng khi chọn Không nhắc nhở';
  }
  if (options.isFirstReminderToday && !options.hasAvailableHours) {
    return 'Các khung giờ trong ngày hôm nay đã qua. Vui lòng chọn Không nhắc nhở hoặc chọn ngày khác.';
  }
  if (options.isFirstReminderToday) {
    return 'Lần nhắc đầu tiên là hôm nay: chỉ hiển thị các khung giờ sau thời điểm hiện tại.';
  }
  return 'Hệ thống sẽ quét và gửi thông báo vào khung giờ này.';
};

const getRecipientSubmitLabel = (options: {
  isCreatingRecipient: boolean;
  isLoadingRecipients: boolean;
}) => {
  if (options.isCreatingRecipient) {
    return 'Đang tạo hồ sơ...';
  }
  if (options.isLoadingRecipients) {
    return 'Đang tải hồ sơ...';
  }
  return 'Lưu người nhận';
};

const getEventSubmitLabel = (options: {
  isEditing: boolean;
  isSaving: boolean;
  isCreatingRecipient: boolean;
}) => {
  if (options.isCreatingRecipient) {
    return 'Đang tạo hồ sơ...';
  }
  if (options.isSaving) {
    return 'Đang lưu...';
  }
  return options.isEditing ? 'Lưu thay đổi' : 'Lưu sự kiện';
};

/**
 * Xác định loại sự kiện hiển thị trong form khi sửa sự kiện đã lưu.
 *
 * @param eventType - Loại sự kiện đã lưu.
 * @returns Loại đang chọn, loại tùy chỉnh và nội dung ô tìm kiếm.
 */
const resolveEditingEventType = (eventType: string) => {
  const matchingType = findMatchingEventType(eventType, [
    { id: eventType, label: eventType },
    ...builtInEventTypes,
  ]);
  const isBuiltInType = builtInEventTypes.some((type) => type.id === matchingType?.id);
  return {
    selectedEventType: isBuiltInType ? (matchingType?.id ?? '') : 'OTHER',
    customEventType: isBuiltInType ? '' : (matchingType?.id ?? eventType),
    eventTypeQuery: matchingType?.label ?? eventType,
  };
};

/**
 * Giá trị form tương ứng với sự kiện đang được sửa.
 *
 * @param event - Sự kiện đang được sửa.
 * @returns Giá trị khởi tạo cho từng ô trong form.
 */
const getEditFormValues = (event: ReminderEvent) => ({
  selectedRecipient: {
    id: event.recipientId,
    name: event.recipientNameSnapshot || `Người nhận #${event.recipientId}`,
    role: withFallback(event.recipientRelationship, 'Người nhận'),
    isNew: false,
  },
  ...resolveEditingEventType(event.eventType),
  titleValue: event.title,
  dateStr: `${padTwo(event.eventDay)}/${padTwo(event.eventMonth)}`,
  datePickerValue: `${event.eventYear ?? new Date().getFullYear()}-${padTwo(event.eventMonth)}-${padTwo(event.eventDay)}`,
  yearStr: event.eventYear ? String(event.eventYear) : '',
  calendarType: event.calendarType,
  repeatYearly: event.repeatYearly,
  remindOffset: getEventRemindOffset(event.remindDaysBefore),
  remindTime: event.remindTime || '08:00',
  channels: event.notifyChannels || ['WEB_PUSH', 'EMAIL'],
  notesValue: event.notes ?? '',
});

/**
 * Kiểm tra người nhận, loại sự kiện, tên và ngày trước khi lưu.
 *
 * @param values - Giá trị hiện tại của form.
 * @returns Lỗi đầu tiên gặp phải, hoặc dữ liệu đã chuẩn hóa nếu hợp lệ.
 */
const validateEventForm = (values: {
  selectedRecipient: SelectedRecipient | null;
  selectedEventType: string;
  customEventType: string;
  eventTypeQuery: string;
  eventTypeOptions: EventTypeOption[];
  titleValue: string;
  dateStr: string;
  yearStr: string;
}):
  | { error: FormValidationError }
  | {
      recipient: SelectedRecipient;
      eventType: string;
      parsedDate: { day: number; month: number; year: number | undefined };
    } => {
  // 1. Validate Recipient
  if (!values.selectedRecipient) {
    return {
      error: {
        field: 'recipient',
        message: 'Vui lòng tìm và chọn người nhận (hoặc nhập tên và lưu người nhận mới)',
      },
    };
  }

  // 2. Validate Event Type & Title
  const typeQuery =
    values.selectedEventType === 'OTHER' ? values.customEventType : values.eventTypeQuery;
  const matchedEventType = findMatchingEventType(typeQuery, values.eventTypeOptions);
  const resolvedEventType = matchedEventType?.id ?? values.selectedEventType;
  const eventType =
    resolvedEventType === 'OTHER' ? values.customEventType.trim() : resolvedEventType;

  if (!resolvedEventType) {
    return { error: { field: 'eventType', message: 'Vui lòng chọn loại sự kiện' } };
  }
  if (resolvedEventType === 'OTHER' && !eventType) {
    return { error: { field: 'customEventType', message: 'Vui lòng nhập loại sự kiện' } };
  }
  if (!values.titleValue.trim()) {
    return { error: { field: 'eventTitle', message: 'Vui lòng nhập tên sự kiện' } };
  }

  // 3. Validate Date
  const parsedDate = parseEventDate(values.dateStr, values.yearStr, resolvedEventType);
  if ('error' in parsedDate) {
    return {
      error: {
        field: validateYear(values.yearStr, resolvedEventType) ? 'year' : 'date',
        message: parsedDate.error,
      },
    };
  }

  return { recipient: values.selectedRecipient, eventType, parsedDate };
};

/**
 * Kiểm tra khung giờ nhắc và kênh nhận nhắc nhở trước khi lưu.
 *
 * @param values - Trạng thái nhắc nhở hiện tại của form.
 * @returns Lỗi đầu tiên gặp phải, hoặc null nếu hợp lệ.
 */
const validateReminder = (values: {
  isNoReminder: boolean;
  isFirstReminderToday: boolean;
  isKeepingOriginalTime: boolean;
  isPastNonRecurringDate: boolean;
  remindTime: string;
  currentTimeStr: string;
  channelCount: number;
}): FormValidationError | null => {
  if (
    values.isFirstReminderToday &&
    !values.isNoReminder &&
    values.remindTime <= values.currentTimeStr &&
    !values.isKeepingOriginalTime
  ) {
    return {
      field: 'date',
      message:
        'Khung giờ thông báo cho ngày hôm nay đã qua. Vui lòng chọn khung giờ sau thời điểm hiện tại.',
    };
  }

  if (!values.isNoReminder && values.channelCount === 0 && !values.isPastNonRecurringDate) {
    return { field: 'channels', message: 'Vui lòng chọn ít nhất 1 kênh nhận thông báo' };
  }
  return null;
};

/**
 * Danh sách kênh nhận nhắc nhở cuối cùng; xin quyền Web Push nếu cần và bỏ Web Push khi thất bại.
 *
 * @param options - Kênh đã chọn, trạng thái nhắc nhở và người dùng hiện tại.
 * @returns Danh sách kênh gửi lên API.
 */
const resolveNotifyChannels = async (options: {
  channels: string[];
  isNoReminder: boolean;
  isPastNonRecurringDate: boolean;
  user: AuthUser | null;
}) => {
  const finalChannels = options.isNoReminder ? [] : [...options.channels];
  if (
    !finalChannels.includes('WEB_PUSH') ||
    options.isPastNonRecurringDate ||
    !isNotificationSupported() ||
    Notification.permission === 'granted'
  ) {
    return finalChannels;
  }

  const identity = getUserIdentity(options.user);
  let isSubscribed = false;
  try {
    const subRes = await subscribeToPushNotifications(identity.userId, identity.userEmail);
    isSubscribed = subRes.success;
  } catch {
    isSubscribed = false;
  }
  if (isSubscribed) {
    return finalChannels;
  }

  const channelsWithoutWebPush = finalChannels.filter((c) => c !== 'WEB_PUSH');
  return channelsWithoutWebPush.length === 0 ? ['EMAIL'] : channelsWithoutWebPush;
};

/**
 * Trạng thái lịch nhắc (mốc nhắc, khung giờ còn lại hôm nay...) tính realtime theo thời điểm hiện tại.
 *
 * @param options - Ngày, năm, loại sự kiện, loại lịch, lặp lại và mốc nhắc đang chọn.
 * @returns Các giá trị và hàm kiểm tra dùng cho phần nhắc nhở của form.
 */
const useReminderSchedule = (options: {
  dateStr: string;
  yearStr: string;
  selectedEventType: string;
  calendarType: CalendarType;
  repeatYearly: boolean;
  selectedRemindOffset: number;
}) => {
  const notificationSettings = useAppSelector((state) => state.notification.settings);
  const editingEvent = useAppSelector((state) => state.calendar.editingEvent);

  // Thời điểm hiện tại tự cập nhật mỗi 30s (và khi quay lại tab) để mốc/khung giờ nhắc luôn realtime
  const now = useNow(30_000);
  const currentTimeStr = `${padTwo(now.getHours())}:${padTwo(now.getMinutes())}`;
  const hoursLeftToday = AVAILABLE_REMIND_HOURS.filter((h) => h > currentTimeStr);

  // Số ngày từ hôm nay đến lần diễn ra kế tiếp của sự kiện (null = ngày không hợp lệ / đã qua)
  const parsedEventDate = parseEventDate(
    options.dateStr,
    options.yearStr,
    options.selectedEventType,
  );
  const daysUntilEvent =
    'error' in parsedEventDate
      ? null
      : getDaysUntilEvent({
          eventDate: parsedEventDate,
          calendarType: options.calendarType,
          repeatYearly: options.repeatYearly,
          today: now,
        });

  // Mốc vượt quá số ngày còn lại tới sự kiện (vd còn 5 ngày → không thể nhắc trước 7 ngày),
  // hoặc mốc đầu tiên rơi vào hôm nay nhưng đã hết khung giờ trong ngày
  const isReminderOptionOutOfRange = (value: number): boolean => {
    if (value < 0 || daysUntilEvent === null) {
      return false;
    }
    return value > daysUntilEvent || (value === daysUntilEvent && hoursLeftToday.length === 0);
  };

  // Khi sửa: giữ nguyên mốc nhắc & giờ nhắc user đã tạo (mốc đã qua chỉ bị bỏ qua, không tự đổi cấu hình)
  const originalRemindOffset = editingEvent
    ? getEventRemindOffset(editingEvent.remindDaysBefore)
    : null;
  const originalRemindTime = editingEvent ? editingEvent.remindTime || '08:00' : null;

  // Mốc "Nhắc trước N ngày" bị tắt trong Cấu hình thông báo → disable trong form; bật lại → mở lại
  const isReminderOptionDisabled = (value: number): boolean =>
    value !== originalRemindOffset &&
    (isReminderOptionTurnedOff(notificationSettings, value) || isReminderOptionOutOfRange(value));

  // Ghi chú lý do lựa chọn bị disable, hiển thị cạnh nhãn trong dropdown
  const getReminderOptionNote = (value: number): string => {
    if (isReminderOptionTurnedOff(notificationSettings, value)) {
      return ' (đã tắt trong Cấu hình thông báo)';
    }
    if (!isReminderOptionOutOfRange(value)) {
      return '';
    }
    if (daysUntilEvent === value) {
      return ' (đã qua khung giờ hôm nay)';
    }
    return ` (sự kiện chỉ còn ${daysUntilEvent} ngày)`;
  };

  // Lựa chọn đang bị disable → dùng mốc gần nhất còn hợp lệ (hoặc "Không nhắc nhở")
  const remindOffset = isReminderOptionDisabled(options.selectedRemindOffset)
    ? (reminderOptions.find(
        (opt) => opt.value < options.selectedRemindOffset && !isReminderOptionDisabled(opt.value),
      )?.value ?? -1)
    : options.selectedRemindOffset;
  // Hôm nay là một ngày có lịch nhắc (mỗi ngày 1 lần từ N ngày trước đến đúng ngày)
  // → giờ nhắc mới chỉ được chọn sau thời điểm hiện tại
  const isFirstReminderToday =
    remindOffset >= 0 &&
    daysUntilEvent !== null &&
    daysUntilEvent >= 0 &&
    daysUntilEvent <= remindOffset;
  // Đang sửa và giữ nguyên giờ nhắc cũ → hợp lệ dù giờ đó hôm nay đã qua (lần nhắc hôm nay coi như đã qua)
  const isKeepingOriginalTime = (time: string): boolean =>
    originalRemindTime !== null && time === originalRemindTime;

  const availableRemindHours = isFirstReminderToday
    ? getTodayRemindHours({ originalRemindTime, currentTimeStr, hoursLeftToday })
    : AVAILABLE_REMIND_HOURS;

  return {
    currentTimeStr,
    remindOffset,
    isFirstReminderToday,
    availableRemindHours,
    isReminderOptionDisabled,
    getReminderOptionNote,
    isKeepingOriginalTime,
  };
};

const ErrorText = (props: { message: string }) => (
  <span className="text-[11px] text-[#B5432C]">{props.message}</span>
);

const FieldErrorText = (props: { error: string | null }) =>
  props.error ? <ErrorText message={props.error} /> : null;

const LunarPreview = (props: { preview: string | null }) =>
  props.preview ? (
    <div className="mt-1 flex items-center gap-2 rounded-lg bg-[#F7F5F0] px-3 py-1.5 text-[12px] font-medium text-[#0A5F52]">
      <span>{props.preview}</span>
    </div>
  ) : null;

const EventFormHeader = (props: {
  isEditing: boolean;
  isCloseDisabled: boolean;
  onClose: () => void;
}) => (
  <div className="flex shrink-0 items-center justify-between border-b border-[#EFECE6] pb-3.5">
    <div>
      <h2 className="text-[22px] leading-7 font-bold tracking-[-0.02em] text-[#1C1F26]">
        {props.isEditing ? 'Chỉnh sửa sự kiện' : 'Thêm ngày quan trọng'}
      </h2>
      <p className="mt-0.5 text-xs text-[#5B6170]">
        {props.isEditing
          ? 'Cập nhật lại thông tin ngày kỷ niệm hoặc lịch nhắc quà'
          : 'GiGi sẽ tự động nhắc nhở và chuẩn bị gợi ý quà tặng trước ngày này'}
      </p>
    </div>
    <button
      type="button"
      aria-label="Đóng popup"
      onClick={props.onClose}
      disabled={props.isCloseDisabled}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F5F0] text-[#1C1F26] transition-colors hover:bg-[#E2DED6]"
    >
      <CloseIcon size={17} strokeWidth={2.4} />
    </button>
  </div>
);

const FormErrorBanner = (props: {
  formError: string | null;
  errorMessage: string | null;
  canFocusTarget: boolean;
  onFocusTarget: () => void;
}) => {
  if (!props.formError && !props.errorMessage) {
    return null;
  }
  return (
    <div
      role="alert"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9573D] bg-[#FCE8E2] px-4 py-2.5 text-sm font-semibold text-[#B5432C]"
    >
      <span>{props.formError ?? props.errorMessage}</span>
      {props.canFocusTarget && (
        <button
          type="button"
          onClick={props.onFocusTarget}
          className="shrink-0 underline underline-offset-2"
        >
          Đi tới mục cần sửa
        </button>
      )}
    </div>
  );
};

const SelectedRecipientCard = (props: {
  recipient: SelectedRecipient;
  onChangeRecipient: () => void;
}) => (
  <div className="flex h-[46px] items-center justify-between rounded-[12px] border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] px-3.5">
    <div className="flex items-center gap-2.5">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7C6B] text-[12px] font-bold text-white">
        {props.recipient.name.charAt(0).toUpperCase()}
      </div>
      <span className="text-[14px] font-bold text-[#1C1F26]">{props.recipient.name}</span>
      <span className="text-[12px] font-semibold text-[#0A5F52]">
        · {props.recipient.role}
        {props.recipient.isNew ? ' (Mới)' : ''}
      </span>
    </div>
    <button
      type="button"
      onClick={props.onChangeRecipient}
      className="rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#5B6170] shadow-2xs transition-colors hover:text-[#0E7C6B]"
    >
      Đổi
    </button>
  </div>
);

const NewRecipientForm = (props: {
  newRecipientName: string;
  newRecipientRelation: string;
  customRecipientRelation: string;
  relationshipOptions: string[];
  submitLabel: string;
  isSubmitDisabled: boolean;
  onCancel: () => void;
  onRelationChange: (relation: string) => void;
  onCustomRelationChange: (relation: string) => void;
  onSubmit: () => void;
}) => (
  <div className="flex flex-col gap-2.5 rounded-[12px] border-[1.5px] border-[#0E7C6B] bg-white p-3 shadow-xs">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-bold text-[#1C1F26]">
        Thêm người nhận mới:{' '}
        <span className="font-bold text-[#0E7C6B]">{props.newRecipientName}</span>
      </span>
      <button
        type="button"
        onClick={props.onCancel}
        className="text-[12px] font-semibold text-[#5B6170] hover:text-[#1C1F26]"
      >
        Huỷ
      </button>
    </div>

    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex flex-1 items-center gap-2">
        <span className="shrink-0 text-[13px] font-medium text-[#1C1F26]">Mối quan hệ:</span>
        <div className="relative min-w-0 flex-1">
          <select
            value={props.newRecipientRelation}
            onChange={(e) => {
              props.onRelationChange(e.target.value);
            }}
            className="h-[38px] w-full appearance-none rounded-[10px] border border-[#C9C5BD] bg-white py-2 pr-10 pl-3 text-[13px] font-semibold text-[#1C1F26] outline-none focus:border-[#0E7C6B]"
          >
            {props.relationshipOptions.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            size={15}
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#5B6170]"
            strokeWidth={2}
          />
        </div>
      </div>

      {props.newRecipientRelation === 'Khác' && (
        <label className="flex w-full flex-col gap-1">
          <span className="text-[12px] font-medium text-[#5B6170]">Nhập mối quan hệ</span>
          <div className="flex h-[38px] items-center justify-between rounded-[10px] border border-[#C9C5BD] bg-white px-3 focus-within:border-[#0E7C6B]">
            <input
              type="text"
              value={props.customRecipientRelation}
              maxLength={maxRelationshipLength}
              onChange={(e) => {
                props.onCustomRelationChange(e.target.value);
              }}
              placeholder="Ví dụ: Hàng xóm"
              className="w-full bg-transparent text-[13px] font-medium text-[#1C1F26] outline-none"
            />
            <span className="shrink-0 text-[11px] text-[#5B6170]">
              {props.customRecipientRelation.length}/{maxRelationshipLength}
            </span>
          </div>
        </label>
      )}

      <button
        type="button"
        disabled={props.isSubmitDisabled}
        onClick={props.onSubmit}
        className="inline-flex h-[38px] items-center justify-center rounded-[10px] bg-[#0E7C6B] px-4 text-[13px] font-bold text-white shadow-2xs transition-colors hover:bg-[#0A5F52] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.submitLabel}
      </button>
    </div>
  </div>
);

const RecipientSearch = (props: {
  searchText: string;
  isSearchOpen: boolean;
  filteredRecipients: RecipientOption[];
  validationField: ValidationField | null;
  formError: string | null;
  onSearchFocus: () => void;
  onSearchChange: (text: string) => void;
  onSelectRecipient: (recipient: RecipientOption) => void;
  onStartAddNew: (name: string) => void;
}) => {
  const fieldError =
    props.validationField === 'relationship' || props.validationField === 'recipient'
      ? props.formError
      : null;
  return (
    <div className="relative">
      <div className="flex h-[46px] items-center gap-2 rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#5B6170"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          placeholder="Tìm hoặc gõ tên người nhận..."
          value={props.searchText}
          onFocus={props.onSearchFocus}
          onChange={(e) => {
            props.onSearchChange(e.target.value);
          }}
          className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
        />
      </div>

      {/* Dropdown Menu */}
      {props.isSearchOpen && (
        <div className="absolute top-[50px] right-0 left-0 z-30 flex max-h-[220px] flex-col divide-y divide-[#EFECE6] overflow-y-auto rounded-[14px] border border-[#DAD6CE] bg-white shadow-xl">
          {props.filteredRecipients.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                props.onSelectRecipient(r);
              }}
              className="flex items-center justify-between px-4 py-2.5 text-left text-[14px] transition-colors hover:bg-[#E2F1EE]"
            >
              <span className="font-bold text-[#1C1F26]">{r.name}</span>
              <span className="text-[12px] font-semibold text-[#5B6170]">{r.role}</span>
            </button>
          ))}

          {props.filteredRecipients.length === 0 && props.searchText.trim() && (
            <div className="px-4 py-2.5">
              <p className="mb-2 text-[13px] text-[#5B6170]">Không tìm thấy người nhận phù hợp.</p>
              <button
                type="button"
                onClick={() => {
                  props.onStartAddNew(props.searchText.trim());
                }}
                className="flex items-center gap-2 text-left text-[13px] font-bold text-[#0E7C6B] hover:text-[#0A5F52]"
              >
                <PlusIcon size={14} strokeWidth={2.4} />
                <span>Thêm người nhận mới</span>
              </button>
            </div>
          )}
          {fieldError && <ErrorText message={fieldError} />}
        </div>
      )}
    </div>
  );
};

const EventTitleField = (props: {
  inputId: string;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) => (
  <>
    <span className="text-[13px] font-semibold text-[#1C1F26]">
      Tên sự kiện <span className="text-[#C2321F]">*</span>
    </span>
    <div className="flex h-[44px] min-w-0 items-center justify-between rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
      <input
        type="text"
        id={props.inputId}
        placeholder="Ví dụ: Sinh nhật mẹ, Kỷ niệm ngày cưới..."
        value={props.value}
        maxLength={60}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
        className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
      />
      <span className="shrink-0 pl-2 text-[11px] text-[#5B6170]">{props.value.length}/60</span>
    </div>
    {props.error && <ErrorText message={props.error} />}
  </>
);

const DateField = (props: {
  inputId: string;
  dateStr: string;
  dateError: string | null;
  datePickerValue: string;
  onDateChange: (value: string) => void;
  onDatePicked: (value: string) => void;
}) => {
  const datePickerRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <span className="text-[13px] font-semibold text-[#1C1F26]">
        Ngày <span className="text-[#C2321F]">*</span>
      </span>
      <div
        className={`flex h-[44px] items-center gap-2 rounded-[12px] border-[1.5px] bg-white px-3 focus-within:border-[#0E7C6B] ${
          props.dateError ? 'border-[#D9573D]' : 'border-[#C9C5BD]'
        }`}
      >
        <input
          type="text"
          id={props.inputId}
          placeholder="dd/mm"
          value={props.dateStr}
          maxLength={5}
          inputMode="numeric"
          onChange={(e) => {
            props.onDateChange(e.target.value);
          }}
          className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
        />
        <input
          ref={datePickerRef}
          type="date"
          value={props.datePickerValue}
          aria-label="Chọn ngày"
          onChange={(e) => {
            props.onDatePicked(e.target.value);
          }}
          className="sr-only"
        />
        <button
          type="button"
          aria-label="Mở lịch chọn ngày"
          onClick={() => {
            if (datePickerRef.current?.showPicker) {
              datePickerRef.current.showPicker();
            } else {
              datePickerRef.current?.click();
            }
          }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5B6170] transition-colors hover:bg-[#F7F5F0] hover:text-[#0E7C6B]"
        >
          <CalendarIcon size={16} strokeWidth={2} />
        </button>
      </div>
      {props.dateError && <ErrorText message={props.dateError} />}
    </>
  );
};

const YearField = (props: {
  inputId: string;
  yearStr: string;
  yearError: string | null;
  isBirthday: boolean;
  onYearChange: (value: string) => void;
}) => (
  <>
    <span className="text-[13px] font-semibold text-[#1C1F26]">
      {props.isBirthday ? 'Năm sinh (tuỳ chọn)' : 'Năm (tuỳ chọn)'}
    </span>
    <div
      className={`flex h-[44px] items-center rounded-[12px] border-[1.5px] bg-white px-3.5 focus-within:border-[#0E7C6B] ${
        props.yearError ? 'border-[#D9573D]' : 'border-[#C9C5BD]'
      }`}
    >
      <input
        type="text"
        id={props.inputId}
        placeholder="yyyy"
        value={props.yearStr}
        maxLength={4}
        inputMode="numeric"
        onChange={(e) => {
          props.onYearChange(e.target.value);
        }}
        className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
      />
    </div>
    {props.yearError && <ErrorText message={props.yearError} />}
  </>
);

const calendarTypeButtonClass = (isActive: boolean) =>
  `h-[42px] rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
    isActive
      ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
  }`;

const CalendarTypeSelector = (props: {
  calendarType: CalendarType;
  onChange: (calendarType: CalendarType) => void;
}) => (
  <div className="flex min-h-[44px] flex-1 items-end justify-center gap-1.5 pb-0.5">
    <button
      type="button"
      onClick={() => {
        props.onChange('SOLAR');
      }}
      className={calendarTypeButtonClass(props.calendarType === 'SOLAR')}
    >
      Dương lịch
    </button>
    <button
      type="button"
      onClick={() => {
        props.onChange('LUNAR');
      }}
      className={calendarTypeButtonClass(props.calendarType === 'LUNAR')}
    >
      Âm lịch
    </button>
  </div>
);

const RepeatYearlySwitch = (props: { checked: boolean; onToggle: () => void }) => (
  <div className="flex items-center justify-between rounded-[14px] bg-[#F7F5F0] px-3.5 py-2.5">
    <div>
      <span className="text-[14px] font-semibold text-[#1C1F26]">Lặp lại hằng năm</span>
      <p className="text-[11px] text-[#5B6170]">
        Tự động lên lịch nhắc lại mỗi năm theo đúng ngày Âm/Dương lịch
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label="Lặp lại hằng năm"
      onClick={props.onToggle}
      className={`relative inline-flex h-[24px] w-[42px] shrink-0 cursor-pointer rounded-full transition-colors ${
        props.checked ? 'bg-[#0E7C6B]' : 'bg-[#C9C5BD]'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
          props.checked ? 'translate-x-[20px]' : 'translate-x-[2px]'
        } mt-[2px]`}
      />
    </button>
  </div>
);

const ReminderSettings = (props: {
  remindOffset: number;
  remindTime: string;
  availableRemindHours: string[];
  isFirstReminderToday: boolean;
  currentTimeStr: string;
  isPastNonRecurringDate: boolean;
  isReminderOptionDisabled: (value: number) => boolean;
  getReminderOptionNote: (value: number) => string;
  onRemindOffsetChange: (value: number) => void;
  onRemindTimeChange: (value: string) => void;
}) => {
  const isNoReminder = props.remindOffset === -1;
  const hasAvailableHours = props.availableRemindHours.length > 0;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Nhắc trước (Dropdown Select) */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-[#1C1F26]">
          Nhắc trước <span className="text-[#C2321F]">*</span>
        </span>
        <div className="relative w-full min-w-0">
          <select
            value={props.remindOffset}
            disabled={props.isPastNonRecurringDate}
            onChange={(e) => {
              props.onRemindOffsetChange(Number(e.target.value));
            }}
            className="h-[44px] w-full min-w-0 appearance-none rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white py-2 pr-12 pl-3.5 text-[14px] font-medium text-[#1C1F26] outline-none focus:border-[#0E7C6B] disabled:cursor-not-allowed disabled:bg-[#F7F5F0] disabled:text-[#8C919C]"
          >
            {reminderOptions.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={props.isReminderOptionDisabled(opt.value)}
              >
                {opt.label}
                {props.getReminderOptionNote(opt.value)}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            size={16}
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#5B6170]"
            strokeWidth={2}
          />
        </div>
        {props.isPastNonRecurringDate && (
          <p className="text-[11px] font-medium text-[#5B6170]">
            Ngày đã qua và không lặp hằng năm; nhắc trước không khả dụng.
          </p>
        )}
      </div>

      {/* Khung giờ gửi thông báo (remindTime) */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-[#1C1F26]">
          Khung giờ gửi thông báo <span className="text-[#C2321F]">*</span>
        </span>
        <div className="relative w-full min-w-0">
          <select
            value={props.remindTime}
            disabled={props.isPastNonRecurringDate || isNoReminder || !hasAvailableHours}
            onChange={(e) => {
              props.onRemindTimeChange(e.target.value);
            }}
            className="h-[44px] w-full min-w-0 appearance-none rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white py-2 pr-12 pl-3.5 text-[14px] font-medium text-[#1C1F26] outline-none focus:border-[#0E7C6B] disabled:cursor-not-allowed disabled:bg-[#F7F5F0] disabled:text-[#8C919C]"
          >
            {hasAvailableHours ? (
              props.availableRemindHours.map((h) => (
                <option key={h} value={h}>
                  {h}
                  {props.isFirstReminderToday && h <= props.currentTimeStr
                    ? ' (giữ nguyên — giờ nhắc hôm nay đã qua)'
                    : ''}
                </option>
              ))
            ) : (
              <option value="" disabled>
                Không còn khung giờ hôm nay
              </option>
            )}
          </select>
          <ChevronDownIcon
            size={16}
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#5B6170]"
            strokeWidth={2}
          />
        </div>
        <p className="text-[11px] font-medium text-[#5B6170]">
          {getRemindTimeHint({
            isNoReminder,
            isFirstReminderToday: props.isFirstReminderToday,
            hasAvailableHours,
          })}
        </p>
      </div>
    </div>
  );
};

const channelOptions = [
  { id: 'WEB_PUSH', label: 'Web Push (Trình duyệt)' },
  { id: 'EMAIL', label: 'Email' },
];

const ChannelsField = (props: {
  isNoReminder: boolean;
  channels: string[];
  isPastNonRecurringDate: boolean;
  error: string | null;
  onToggleChannel: (channel: string) => void;
}) => (
  <>
    <span className="text-[13px] font-semibold text-[#1C1F26]">
      Kênh nhận nhắc nhở {!props.isNoReminder && <span className="text-[#C2321F]">*</span>}
    </span>
    {props.isNoReminder ? (
      <p className="text-[12px] font-medium text-[#5B6170]">
        Đã chọn không nhắc nhở: Sự kiện sẽ chỉ lưu vào lịch cá nhân, không gửi thông báo qua Email
        hoặc Web Push.
      </p>
    ) : (
      <div className="flex gap-2">
        {channelOptions.map((ch) => {
          const active = props.channels.includes(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              disabled={props.isPastNonRecurringDate}
              onClick={() => {
                props.onToggleChannel(ch.id);
              }}
              className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                  : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {active && <CheckIcon size={13} strokeWidth={2.4} />}
              <span>{ch.label}</span>
            </button>
          );
        })}
      </div>
    )}
    {props.error && <ErrorText message={props.error} />}
    {props.isPastNonRecurringDate && (
      <p className="text-[11px] font-medium text-[#5B6170]">
        Ngày đã qua và không lặp hằng năm; kênh nhắc nhở không khả dụng.
      </p>
    )}
  </>
);

const NotesField = (props: { value: string; onChange: (value: string) => void }) => (
  <label className="flex flex-col gap-1">
    <span className="text-[13px] font-semibold text-[#1C1F26]">Ghi chú thêm (tuỳ chọn)</span>
    <div className="flex h-[44px] items-center justify-between rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
      <input
        type="text"
        placeholder="Ghi chú sở thích, quà đã tặng các năm trước..."
        value={props.value}
        maxLength={200}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
        className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
      />
      <span className="shrink-0 text-[11px] text-[#5B6170]">{props.value.length}/200</span>
    </div>
  </label>
);

const DeleteEventControl = (props: {
  eventTitle: string;
  isConfirmOpen: boolean;
  isTriggerDisabled: boolean;
  isSaving: boolean;
  onOpenConfirm: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <>
    <button
      type="button"
      disabled={props.isTriggerDisabled}
      onClick={props.onOpenConfirm}
      className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#F0D5D0] bg-white px-5 text-[14px] font-semibold text-[#B5432C] transition-colors hover:bg-[#FCE8E2] disabled:cursor-not-allowed disabled:opacity-60"
    >
      Xóa sự kiện
    </button>
    {props.isConfirmOpen && (
      <fieldset className="absolute bottom-full left-0 z-30 mb-2 flex w-[240px] flex-col gap-2 rounded-2xl border border-[#F0D5D0] bg-white p-3 shadow-[0_8px_24px_rgba(28,31,38,0.16)]">
        <legend className="sr-only">Xác nhận xóa {props.eventTitle}</legend>
        <span className="text-[13px] font-semibold text-[#7C3022]">Xóa sự kiện này?</span>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={props.isSaving}
            onClick={props.onCancel}
            className="rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1C1F26] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={props.isSaving}
            onClick={props.onConfirm}
            className="rounded-full bg-[#B5432C] px-3 py-1.5 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {props.isSaving ? 'Đang xóa...' : 'Xác nhận xóa'}
          </button>
        </div>
      </fieldset>
    )}
  </>
);

const WebPushConfirmModal = (props: {
  isSubscribing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
    <div className="animate-in fade-in zoom-in-95 flex w-full max-w-md flex-col gap-4 rounded-3xl border border-[#DAD6CE] bg-white p-6 shadow-2xl duration-150">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E2F1EE] text-[#0E7C6B]">
          <BellIcon size={24} />
        </div>
        <div>
          <h3 className="text-[17px] font-black text-[#1C1F26]">
            Cấp quyền nhận thông báo Web Push?
          </h3>
          <p className="text-xs font-semibold text-[#5B6170]">
            Nhắc nhở ngày đặc biệt trực tiếp trên thiết bị
          </p>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed font-medium text-[#5B6170]">
        GiftMatch sẽ gửi thông báo đẩy đến trình duyệt của bạn vào đúng giờ nhắc hẹn (kể cả khi bạn
        không mở trang web) để bạn không bao giờ quên tặng quà cho những người thân yêu.
      </p>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={props.onCancel}
          className="rounded-full border border-[#DAD6CE] bg-white px-4 py-2 text-xs font-bold text-[#1C1F26] transition hover:bg-[#F7F5F0]"
        >
          Để sau
        </button>
        <button
          type="button"
          disabled={props.isSubscribing}
          onClick={props.onConfirm}
          className="inline-flex items-center gap-2 rounded-full bg-[#0E7C6B] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0A5F52] disabled:opacity-60"
        >
          {props.isSubscribing ? 'Đang kích hoạt...' : 'Đồng ý & Bật thông báo'}
        </button>
      </div>
    </div>
  </div>
);

export const EventFormModal = (props: { onSuccess: (message: string) => void }) => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const notificationSettings = useAppSelector((state) => state.notification.settings);
  const isModalOpen = useAppSelector((state) => state.calendar.isModalOpen);
  const editingEvent = useAppSelector((state) => state.calendar.editingEvent);
  const createDate = useAppSelector((state) => state.calendar.createDate);
  const events = useAppSelector((state) => state.calendar.events);
  const status = useAppSelector((state) => state.calendar.status);
  const errorMessage = useAppSelector((state) => state.calendar.errorMessage);
  const recipientItems = useAppSelector((state) => state.recipient.items);
  const recipientStatus = useAppSelector((state) => state.recipient.status);
  const recipients = useMemo(
    () =>
      recipientItems.map((recipient) => ({
        id: Number(recipient.id),
        name: recipient.name,
        role: recipient.customRelationship ?? relationshipLabels[recipient.relationship],
      })),
    [recipientItems],
  );
  const relationshipOptions = useMemo(() => {
    const optionsByNormalizedName = new Map<string, string>();
    for (const option of [
      ...defaultRelationshipOptions,
      ...recipients.map((recipient) => recipient.role),
    ]) {
      const normalizedOption = normalizeSearchText(option);
      if (normalizedOption && !optionsByNormalizedName.has(normalizedOption)) {
        optionsByNormalizedName.set(normalizedOption, option);
      }
    }
    return [...optionsByNormalizedName.values()];
  }, [recipients]);
  const eventTypeOptions = useMemo(
    () => getEventTypeOptions(events.map((event) => event.eventType)),
    [events],
  );

  // Recipient search & selection state
  const [recipientSearchText, setRecipientSearchText] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<SelectedRecipient | null>(null);

  // New recipient addition state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientRelation, setNewRecipientRelation] = useState('Gia đình');
  const [customRecipientRelation, setCustomRecipientRelation] = useState('');
  const [isCreatingRecipient, setIsCreatingRecipient] = useState(false);
  const isCreatingRecipientRef = useRef(false);
  const [customEventType, setCustomEventType] = useState(initialState.customEventType);
  const [eventTypeQuery, setEventTypeQuery] = useState(initialState.eventTypeQuery);

  // Event details
  const [selectedEventType, setSelectedEventType] = useState('');
  const [titleValue, setTitleValue] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [datePickerValue, setDatePickerValue] = useState('');
  const [yearStr, setYearStr] = useState('');
  const [calendarType, setCalendarType] = useState<CalendarType>('SOLAR');
  const [repeatYearly, setRepeatYearly] = useState(true);
  const [selectedRemindOffset, setSelectedRemindOffset] = useState<number>(3);
  const [remindTime, setRemindTime] = useState<string>('08:00');
  const [channels, setChannels] = useState<string[]>(['EMAIL']);
  const [notesValue, setNotesValue] = useState('');
  const [showWebPushConfirmModal, setShowWebPushConfirmModal] = useState(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);

  // UI status helpers
  const [formError, setFormError] = useState<string | null>(null);
  const [validationField, setValidationField] = useState<ValidationField | null>(null);
  const [validationTarget, setValidationTarget] = useState<HTMLElement | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const modalDeleteConfirmationRef = useRef<HTMLDivElement>(null);
  const recipientRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLLabelElement>(null);
  const eventTypeRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLLabelElement>(null);
  const yearRef = useRef<HTMLLabelElement>(null);
  const channelsRef = useRef<HTMLDivElement>(null);
  const fieldIdPrefix = useId();

  const {
    currentTimeStr,
    remindOffset,
    isFirstReminderToday,
    availableRemindHours,
    isReminderOptionDisabled,
    getReminderOptionNote,
    isKeepingOriginalTime,
  } = useReminderSchedule({
    dateStr,
    yearStr,
    selectedEventType,
    calendarType,
    repeatYearly,
    selectedRemindOffset,
  });

  const validationTargetRefs: Record<ValidationField, RefObject<HTMLElement | null>> = {
    recipient: recipientRef,
    relationship: recipientRef,
    eventTitle: titleRef,
    eventType: eventTypeRef,
    customEventType: eventTypeRef,
    date: dateRef,
    year: yearRef,
    channels: channelsRef,
  };

  const reportValidationError = (field: ValidationField, message: string) => {
    const target = validationTargetRefs[field].current;
    setValidationTarget(target);
    setValidationField(field);
    setFormError(message);
    requestAnimationFrame(() => {
      focusValidationTarget(target);
    });
  };

  const clearValidationError = () => {
    setFormError(null);
    setValidationField(null);
    setValidationTarget(null);
  };

  // Reset form to blank state
  const resetBlankForm = () => {
    setSelectedRecipient(null);
    setRecipientSearchText('');
    setIsSearchOpen(false);
    setIsAddingNew(false);
    setNewRecipientName('');
    setNewRecipientRelation('Gia đình');
    setCustomRecipientRelation('');
    setCustomEventType('');
    setEventTypeQuery('');
    setSelectedEventType('');
    setTitleValue('');
    setDateStr('');
    setDatePickerValue('');
    setYearStr('');
    setCalendarType('SOLAR');
    setRepeatYearly(true);
    setSelectedRemindOffset(3);
    setRemindTime('08:00');
    setChannels(['EMAIL']);
    setNotesValue('');
    setFormError(null);
    setValidationField(null);
  };

  const fillFormFromEvent = (event: ReminderEvent) => {
    const values = getEditFormValues(event);
    setSelectedRecipient(values.selectedRecipient);
    setIsAddingNew(false);
    setIsSearchOpen(false);
    setSelectedEventType(values.selectedEventType);
    setCustomEventType(values.customEventType);
    setEventTypeQuery(values.eventTypeQuery);
    setTitleValue(values.titleValue);
    setDateStr(values.dateStr);
    setDatePickerValue(values.datePickerValue);
    setYearStr(values.yearStr);
    setCalendarType(values.calendarType);
    setRepeatYearly(values.repeatYearly);

    // Determine remind offset
    setSelectedRemindOffset(values.remindOffset);
    setRemindTime(values.remindTime);

    setChannels(values.channels);
    setNotesValue(values.notesValue);
    setFormError(null);
  };

  const fillBlankForm = () => {
    resetBlankForm();
    if (createDate) {
      setDateStr(`${padTwo(createDate.day)}/${padTwo(createDate.month)}`);
      setDatePickerValue(
        `${createDate.year}-${padTwo(createDate.month)}-${padTwo(createDate.day)}`,
      );
      setYearStr(String(createDate.year));
    } else {
      setYearStr(String(new Date().getFullYear()));
    }
  };

  // Sync form when modal opens or editingEvent changes (adjusts state during render instead of in an effect)
  const [formSource, setFormSource] = useState<FormSource | null>(null);
  const currentFormSource = { createDate, editingEvent, isModalOpen };
  if (!isSameFormSource(formSource, currentFormSource)) {
    setFormSource(currentFormSource);
    setIsDeleteConfirmOpen(false);
    if (editingEvent) {
      fillFormFromEvent(editingEvent);
    } else {
      fillBlankForm();
    }
  }

  // Hôm nay có lịch nhắc và remindTime đang là giờ đã qua -> tự động chọn giờ hợp lệ kế tiếp
  // (giờ nhắc cũ khi đang sửa luôn nằm trong availableRemindHours nên được giữ nguyên)
  const autoRemindTime = getAutoRemindTime({
    isFirstReminderToday,
    availableRemindHours,
    remindTime,
  });
  if (autoRemindTime !== null) {
    setRemindTime(autoRemindTime);
  }

  // Close modal when pressing Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingRef.current && !isCreatingRecipientRef.current) {
        dispatch(closeModal());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, dispatch]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !recipientRef.current?.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    if (isSearchOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node) ||
        !modalDeleteConfirmationRef.current?.contains(event.target)
      ) {
        setIsDeleteConfirmOpen(false);
      }
    };
    if (isDeleteConfirmOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isDeleteConfirmOpen]);

  // Filtered recipient list based on search text
  const filteredRecipients = useMemo(() => {
    const q = normalizeSearchText(recipientSearchText);
    if (!q) {
      return recipients;
    }
    return recipients.filter(
      (r) =>
        normalizeSearchText(r.name).includes(q) || normalizeSearchText(r.role ?? '').includes(q),
    );
  }, [recipientSearchText, recipients]);

  const filteredRecipients = filterRecipientOptions(recipients, recipientSearchText);
  const yearError = validateYear(yearStr, selectedEventType);
  const dateError = getLiveDateError(dateStr, yearStr, validationField);

  // Live lunar/solar conversion calculation for preview
  const lunarPreview = useMemo(() => {
    const date = parseEventDate(dateStr, yearStr, selectedEventType);
    if ('error' in date) {
      return null;
    }
    const currentYear = new Date().getFullYear();
    const targetYear = date.year ?? currentYear;
    if (calendarType === 'SOLAR') {
      const res = getLunarDate(date.day, date.month, targetYear);
      return `🌙 Âm lịch tương ứng: Ngày ${res.lunarDay} tháng ${res.lunarMonth} (năm ${res.lunarYear})`;
    }
    try {
      const solar = convertLunarToSolar(date.day, date.month, targetYear);
      return `☀️ Dương lịch tương ứng: Ngày ${solar.day} tháng ${solar.month} (năm ${solar.year})`;
    } catch {
      return '☀️ Sự kiện tính theo Âm lịch (tự động quy đổi sang Dương lịch mỗi năm)';
    }
  }, [dateStr, yearStr, calendarType, selectedEventType]);

  const isPastNonRecurringDate = useMemo(() => {
    if (repeatYearly) {
      return false;
    }

    const eventDate = parseEventDate(dateStr, yearStr, selectedEventType);
    return !('error' in eventDate) && isEventDateInPast(eventDate, calendarType);
  }, [calendarType, dateStr, repeatYearly, selectedEventType, yearStr]);

  // Luôn lấy Cấu hình thông báo mới nhất mỗi khi mở form (tạo / sửa)
  useEffect(() => {
    if (isModalOpen) {
      void dispatch(fetchNotificationSettings());
    }
  }, [dispatch, isModalOpen]);

  const handleSelectRecipient = (r: RecipientOption) => {
    setSelectedRecipient({ id: r.id, name: r.name, role: r.role, isNew: false });
    setIsSearchOpen(false);
    setIsAddingNew(false);
  };

  const handleStartAddNew = (name: string) => {
    setNewRecipientName(name);
    setNewRecipientRelation('Gia đình');
    setCustomRecipientRelation('');
    setIsAddingNew(true);
    setIsSearchOpen(false);
  };

  const handleConfirmAddNew = async () => {
    if (
      isCreatingRecipientRef.current ||
      recipientStatus === 'loading' ||
      !newRecipientName.trim()
    ) {
      return;
    }

    const customRelationship = getCustomRelationship(newRecipientRelation, customRecipientRelation);
    if (!customRelationship && newRecipientRelation === 'Khác') {
      reportValidationError('relationship', 'Vui lòng nhập mối quan hệ');
      return;
    }

    const trimmed = newRecipientName.trim();
    const existingRecipient = recipients.find(
      (recipient) => normalizeSearchText(recipient.name) === normalizeSearchText(trimmed),
    );
    if (existingRecipient) {
      handleSelectRecipient(existingRecipient);
      return;
    }

    isCreatingRecipientRef.current = true;
    setIsCreatingRecipient(true);
    setFormError(null);
    try {
      const createdRecipient = await dispatch(
        createRecipient({
          name: trimmed,
          relationship: relationshipCategories[newRecipientRelation] ?? 'other',
          ...(customRelationship ? { customRelationship } : {}),
        }),
      ).unwrap();
      const recipientId = Number(createdRecipient.id);
      if (!Number.isSafeInteger(recipientId) || recipientId <= 0) {
        throw new Error('Không thể xác định hồ sơ người nhận vừa tạo');
      }

      setSelectedRecipient({
        id: recipientId,
        name: createdRecipient.name,
        role:
          createdRecipient.customRelationship ?? relationshipLabels[createdRecipient.relationship],
        isNew: true,
      });
      setRecipientSearchText('');
      setIsSearchOpen(false);
      setIsAddingNew(false);
      props.onSuccess('Đã tạo hồ sơ người nhận.');
    } catch (error) {
      setFormError(extractCreationErrorMessage(error));
    } finally {
      isCreatingRecipientRef.current = false;
      setIsCreatingRecipient(false);
    }
  };

  const handleChangeRecipient = () => {
    setSelectedRecipient(null);
    setRecipientSearchText('');
    setIsAddingNew(false);
    setIsSearchOpen(true);
  };

  const handleEventTypeChange = (type: string) => {
    setSelectedEventType(type);
    setCustomEventType('');
    setEventTypeQuery(getEventTypeLabel(type, eventTypeOptions));
    setFormError(null);
  };

  const handleAddCustomEventType = (type: string) => {
    const existingType = findMatchingEventType(type, eventTypeOptions);
    if (existingType) {
      setSelectedEventType(existingType.id);
      setCustomEventType('');
      setEventTypeQuery(existingType.label);
    } else {
      setSelectedEventType('OTHER');
      setCustomEventType(type);
      setEventTypeQuery(type);
    }
    setFormError(null);
  };

  const handleSearchEventType = (query: string) => {
    const existingType = findMatchingEventType(query, eventTypeOptions);
    setSelectedEventType(existingType?.id ?? '');
    setCustomEventType('');
    setEventTypeQuery(query);
    setFormError(null);
  };

  const handleConfirmEnableWebPush = async () => {
    setIsSubscribingPush(true);
    try {
      const identity = getUserIdentity(user);
      const res = await subscribeToPushNotifications(identity.userId, identity.userEmail);
      if (res.success && res.permission === 'granted') {
        setChannels((prev) => [...new Set([...prev, 'WEB_PUSH'])]);
        // Tự động bật và lưu cấu hình Web Push cho mọi lần sau
        await dispatch(updateNotificationSettingsThunk({ channelWebPush: true })).unwrap();
      } else if (res.permission === 'denied') {
        reportValidationError(
          'channels',
          'Bạn đã từ chối nhận thông báo trình duyệt. Vui lòng bấm vào biểu tượng ổ khóa 🔒 trên thanh địa chỉ để Cho phép thông báo.',
        );
      } else if (res.error) {
        reportValidationError('channels', res.error);
      }
      setShowWebPushConfirmModal(false);
    } catch {
      setShowWebPushConfirmModal(false);
    } finally {
      setIsSubscribingPush(false);
    }
  };

  const toggleWebPushChannel = () => {
    if (channels.includes('WEB_PUSH')) {
      // Tắt Web Push
      setChannels((prev) => prev.filter((c) => c !== 'WEB_PUSH'));
      return;
    }

    // Người dùng bấm chọn Web Push:
    // Nếu trình duyệt đã được cấp quyền và user đã bật Web Push trước đó -> Bật luôn, KHÔNG mở lại popup xin quyền
    const isAlreadyGranted =
      isNotificationSupported() &&
      Notification.permission === 'granted' &&
      notificationSettings?.channelWebPush;

    if (isAlreadyGranted) {
      setChannels((prev) => [...new Set([...prev, 'WEB_PUSH'])]);
      return;
    }

    // Nếu trình duyệt đang chặn thông báo
    if (isNotificationSupported() && Notification.permission === 'denied') {
      reportValidationError(
        'channels',
        'Trình duyệt đang chặn thông báo. Vui lòng bấm vào biểu tượng ổ khóa 🔒 trên thanh địa chỉ để Cho phép thông báo.',
      );
      return;
    }

    // Chỉ hiển thị popup xin quyền lần đầu khi user chưa bật Web Push
    setShowWebPushConfirmModal(true);
  };

  const toggleChannel = (channel: string) => {
    if (isPastNonRecurringDate) {
      return;
    }

    clearValidationError();

    if (channel === 'WEB_PUSH') {
      toggleWebPushChannel();
      return;
    }

    const updated = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel];

    if (updated.length === 0) {
      reportValidationError('channels', 'Vui lòng chọn ít nhất 1 kênh nhận nhắc nhở');
      return;
    }

    setChannels(updated);
  };

  const handleDatePickerSelect = (value: string) => {
    const [year, month, day] = value.split('-');
    if (year && month && day) {
      setDateStr(`${day}/${month}`);
      setYearStr(year);
      setDatePickerValue(value);
      setCalendarType('SOLAR');
      clearValidationError();
    }
  };

  const handleSave = async () => {
    if (isSavingRef.current || isCreatingRecipientRef.current || status === 'loading') {
      return;
    }

    setFormError(null);
    setValidationField(null);
    setValidationTarget(null);

    const validation = validateEventForm({
      selectedRecipient,
      selectedEventType,
      customEventType,
      eventTypeQuery,
      eventTypeOptions,
      titleValue,
      dateStr,
      yearStr,
    });
    if ('error' in validation) {
      reportValidationError(validation.error.field, validation.error.message);
      return;
    }
    const { recipient, eventType, parsedDate } = validation;

    // 4. Map reminder offset to array
    const isNoReminder = remindOffset === -1;
    const remindDaysBefore = getRemindDaysBefore(remindOffset);

    const reminderError = validateReminder({
      isNoReminder,
      isFirstReminderToday,
      isKeepingOriginalTime: isKeepingOriginalTime(remindTime),
      isPastNonRecurringDate,
      remindTime,
      currentTimeStr,
      channelCount: channels.length,
    });
    if (reminderError) {
      reportValidationError(reminderError.field, reminderError.message);
      return;
    }

    const finalChannels = await resolveNotifyChannels({
      channels,
      isNoReminder,
      isPastNonRecurringDate,
      user,
    });

    const payload = {
      ...getUserIdentity(user),
      recipientId: recipient.id,
      recipientNameSnapshot: recipient.name,
      recipientRelationship: recipient.role,
      title: titleValue.trim(),
      eventType,
      calendarType,
      eventDay: parsedDate.day,
      eventMonth: parsedDate.month,
      eventYear: parsedDate.year ?? new Date().getFullYear(),
      isLeapLunarMonth: false,
      repeatYearly,
      remindDaysBefore: isPastNonRecurringDate ? [] : remindDaysBefore,
      remindTime,
      notifyChannels: isPastNonRecurringDate ? [] : finalChannels,
      notes: notesValue.trim() || undefined,
    };

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      await (props.editingEvent
        ? dispatch(
            updateEventThunk({ id: props.editingEvent.id, payload: validationResult.payload }),
          ).unwrap()
        : dispatch(createEventThunk(validationResult.payload)).unwrap());
      props.onSuccess(props.editingEvent ? 'Đã cập nhật sự kiện.' : 'Đã tạo sự kiện.');
      dispatch(closeModal());
    } catch {
      // Handled via Redux state
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (
      !props.editingEvent ||
      isSavingRef.current ||
      isCreatingRecipientRef.current ||
      status === 'loading'
    ) {
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      await dispatch(deleteEventThunk(props.editingEvent.id)).unwrap();
      props.onSuccess('Đã xóa sự kiện.');
      setIsDeleteConfirmOpen(false);
      dispatch(closeModal());
    } catch {
      // Handled via Redux state
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (!isModalOpen) {
    return null;
  }

  const isBusy = isSaving || isCreatingRecipient;
  const isSubmitBlocked = isBusy || status === 'loading';
  const isRecipientSubmitBlocked = isCreatingRecipient || recipientStatus === 'loading';
  const recipientSubmitLabel = getRecipientSubmitLabel({
    isCreatingRecipient,
    isLoadingRecipients: recipientStatus === 'loading',
  });
  const eventSubmitLabel = getEventSubmitLabel({
    isEditing: Boolean(editingEvent),
    isSaving: isSaving || status === 'loading',
    isCreatingRecipient,
  });
  const getFieldError = (fields: ValidationField[]) =>
    validationField && fields.includes(validationField) ? formError : null;

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) {
          dispatch(closeModal());
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F26]/50 p-4 backdrop-blur-xs"
    >
      <dialog
        open
        aria-modal="true"
        className="relative m-0 flex max-h-[92vh] min-h-0 w-full max-w-[620px] flex-col gap-4 overflow-hidden rounded-[24px] bg-white p-6 text-inherit shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:p-7"
      >
        <EventFormHeader
          isEditing={Boolean(editingEvent)}
          isCloseDisabled={isBusy}
          onClose={() => dispatch(closeModal())}
        />

        {/* Error Messages */}
        <FormErrorBanner
          formError={formError}
          errorMessage={errorMessage}
          canFocusTarget={validationTarget !== null}
          onFocusTarget={() => {
            focusValidationTarget(validationTarget);
          }}
        />

        <form
          ref={formRef}
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain"
        >
          <EventRecipientSection
            selectedRecipient={selectedRecipient}
            isAddingNew={isAddingNew}
            isSearchOpen={isSearchOpen}
            recipientSearchText={recipientSearchText}
            filteredRecipients={filteredRecipients}
            newRecipientName={newRecipientName}
            newRecipientRelation={newRecipientRelation}
            customRecipientRelation={customRecipientRelation}
            relationshipOptions={relationshipOptions}
            isCreatingRecipient={isCreatingRecipient}
            recipientStatus={recipientStatus}
            recipientSubmitLabel={recipientSubmitLabel}
            validationField={validationField}
            formError={formError}
            onChangeRecipient={handleChangeRecipient}
            onCancelAddNew={() => {
              setIsAddingNew(false);
            }}
            onRelationChange={(value) => {
              setNewRecipientRelation(value);
              setCustomRecipientRelation('');
              setFormError(null);
            }}
            onCustomRelationChange={(value) => {
              setCustomRecipientRelation(value);
              setFormError(null);
            }}
            onConfirmAddNew={() => {
              void handleConfirmAddNew();
            }}
            onSearchFocus={() => {
              setIsSearchOpen(true);
            }}
            onCloseSearch={() => {
              setIsSearchOpen(false);
            }}
            onSearchChange={(value) => {
              setRecipientSearchText(value);
              setIsSearchOpen(true);
              setFormError(null);
            }}
            onSelectRecipient={handleSelectRecipient}
            onStartAddNew={handleStartAddNew}
          />

            {/* State A: Người nhận đã được chọn */}
            {selectedRecipient && !isAddingNew && (
              <SelectedRecipientCard
                recipient={selectedRecipient}
                onChangeRecipient={handleChangeRecipient}
              />
            )}

            {/* State B: Đang thêm người nhận mới (Nhập quan hệ rồi lưu) */}
            {isAddingNew && (
              <NewRecipientForm
                newRecipientName={newRecipientName}
                newRecipientRelation={newRecipientRelation}
                customRecipientRelation={customRecipientRelation}
                relationshipOptions={relationshipOptions}
                submitLabel={recipientSubmitLabel}
                isSubmitDisabled={isRecipientSubmitBlocked}
                onCancel={() => {
                  setIsAddingNew(false);
                }}
                onRelationChange={(relation) => {
                  setNewRecipientRelation(relation);
                  setCustomRecipientRelation('');
                  setFormError(null);
                }}
                onCustomRelationChange={(relation) => {
                  setCustomRecipientRelation(relation);
                  setFormError(null);
                }}
                onSubmit={handleConfirmAddNew}
              />
            )}

            {/* State C: Search Input combobox (khi chưa chọn hoặc đang tìm) */}
            {!selectedRecipient && !isAddingNew && (
              <RecipientSearch
                searchText={recipientSearchText}
                isSearchOpen={isSearchOpen}
                filteredRecipients={filteredRecipients}
                validationField={validationField}
                formError={formError}
                onSearchFocus={() => {
                  setIsSearchOpen(true);
                }}
                onSearchChange={(text) => {
                  setRecipientSearchText(text);
                  setIsSearchOpen(true);
                  setFormError(null);
                }}
                onSelectRecipient={handleSelectRecipient}
                onStartAddNew={handleStartAddNew}
              />
            )}
          </div>

          {/* Section 2: Tên sự kiện & Loại sự kiện */}
          <div className="flex flex-col gap-3.5">
            <label
              ref={titleRef}
              htmlFor={`${fieldIdPrefix}-title`}
              className="flex w-full flex-col gap-1"
            >
              <EventTitleField
                inputId={`${fieldIdPrefix}-title`}
                value={titleValue}
                error={getFieldError(['eventTitle'])}
                onChange={(value) => {
                  setTitleValue(value);
                  clearValidationError();
                }}
              />
            </label>

            <div ref={eventTypeRef} className="flex w-full flex-col gap-1">
              <span className="text-[13px] font-semibold text-[#1C1F26]">
                Loại sự kiện <span className="text-[#C2321F]">*</span>
              </span>
              <EventTypeSearch
                inputId="event-type-search"
                query={eventTypeQuery}
                selectedType={selectedEventType}
                selectedCustomType={customEventType}
                options={eventTypeOptions}
                onSelect={handleEventTypeChange}
                onAddCustom={handleAddCustomEventType}
                onSearch={handleSearchEventType}
              />
              <FieldErrorText error={getFieldError(['eventType', 'customEventType'])} />
            </div>
          </div>

          {/* Section 3: Ngày + Năm + Lịch Âm/Dương */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-end gap-3">
              <label
                ref={dateRef}
                htmlFor={`${fieldIdPrefix}-date`}
                className="flex w-[150px] flex-col gap-1"
              >
                <DateField
                  inputId={`${fieldIdPrefix}-date`}
                  dateStr={dateStr}
                  dateError={dateError}
                  datePickerValue={datePickerValue}
                  onDateChange={(value) => {
                    setDateStr(formatDateInput(value));
                    clearValidationError();
                  }}
                  onDatePicked={(value) => {
                    const [year, month, day] = value.split('-');
                    if (year && month && day) {
                      setDateStr(`${day}/${month}`);
                      setYearStr(year);
                      setDatePickerValue(value);
                      setCalendarType('SOLAR');
                      clearValidationError();
                    }
                  }}
                />
              </label>

              <label
                ref={yearRef}
                htmlFor={`${fieldIdPrefix}-year`}
                className="flex w-[120px] flex-col gap-1"
              >
                <YearField
                  inputId={`${fieldIdPrefix}-year`}
                  yearStr={yearStr}
                  yearError={yearError}
                  isBirthday={selectedEventType === 'BIRTHDAY'}
                  onYearChange={(value) => {
                    setYearStr(value.replaceAll(/\D/gu, '').slice(0, 4));
                    clearValidationError();
                  }}
                />
              </label>

              {/* Dương lịch / Âm lịch Selector */}
              <CalendarTypeSelector calendarType={calendarType} onChange={setCalendarType} />
            </div>

            {/* Dynamic Real-time Lunar/Solar conversion feedback */}
            <LunarPreview preview={lunarPreview} />
          </div>

          {/* Section 4: Lặp lại hằng năm Switch */}
          <RepeatYearlySwitch
            checked={repeatYearly}
            onToggle={() => {
              setRepeatYearly(!repeatYearly);
            }}
          />

          {/* Section 5: Nhắc trước & Khung giờ nhắc */}
          <ReminderSettings
            remindOffset={remindOffset}
            remindTime={remindTime}
            availableRemindHours={availableRemindHours}
            isFirstReminderToday={isFirstReminderToday}
            currentTimeStr={currentTimeStr}
            isPastNonRecurringDate={isPastNonRecurringDate}
            isReminderOptionDisabled={isReminderOptionDisabled}
            getReminderOptionNote={getReminderOptionNote}
            onRemindOffsetChange={setSelectedRemindOffset}
            onRemindTimeChange={setRemindTime}
          />

          {/* Section 6: Kênh nhắc */}
          <div ref={channelsRef} className="flex flex-col gap-1.5">
            <ChannelsField
              isNoReminder={remindOffset === -1}
              channels={channels}
              isPastNonRecurringDate={isPastNonRecurringDate}
              error={getFieldError(['channels'])}
              onToggleChannel={toggleChannel}
            />
          </div>

          {/* Section 7: Ghi chú */}
          <NotesField value={notesValue} onChange={setNotesValue} />

          {/* Footer Actions */}
          <div className="sticky bottom-0 z-10 -mx-6 mt-2 flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE6] bg-white px-6 pt-3.5 pb-1 sm:-mx-7 sm:px-7">
            {editingEvent && (
              <div ref={modalDeleteConfirmationRef} className="relative mr-auto">
                <DeleteEventControl
                  eventTitle={editingEvent.title}
                  isConfirmOpen={isDeleteConfirmOpen}
                  isTriggerDisabled={isSubmitBlocked}
                  isSaving={isSaving}
                  onOpenConfirm={() => {
                    setIsDeleteConfirmOpen(true);
                  }}
                  onCancel={() => {
                    setIsDeleteConfirmOpen(false);
                  }}
                  onConfirm={() => {
                    void handleDeleteEvent();
                  }}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => dispatch(closeModal())}
              disabled={isBusy}
              className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#C9C5BD] bg-white px-5 text-[14px] font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
            >
              Huỷ
            </button>

            <button
              type="submit"
              disabled={isSubmitBlocked}
              className="inline-flex h-[44px] items-center justify-center gap-2 rounded-full bg-[#0E7C6B] px-5.5 text-[14px] font-bold text-white shadow-xs transition-colors hover:bg-[#0A5F52] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckIcon size={16} strokeWidth={2.4} />
              <span>{eventSubmitLabel}</span>
            </button>
          </div>
        </form>
      </dialog>

      {/* Web Push Permission Request In-App Modal */}
      {showWebPushConfirmModal && (
        <WebPushConfirmModal
          isSubscribing={isSubscribingPush}
          onCancel={() => {
            setShowWebPushConfirmModal(false);
          }}
          onConfirm={() => {
            void handleConfirmEnableWebPush();
          }}
        />
      )}
    </div>
  );
};

export const EventFormModal = (props: { onSuccess: (message: string) => void }) => {
  const isModalOpen = useAppSelector((state) => state.calendar.isModalOpen);
  const editingEvent = useAppSelector((state) => state.calendar.editingEvent);
  const createDate = useAppSelector((state) => state.calendar.createDate);

  if (!isModalOpen) {
    return null;
  }

  return (
    <EventFormModalContent
      key={buildModalKey(editingEvent, createDate)}
      editingEvent={editingEvent}
      createDate={createDate}
      onSuccess={props.onSuccess}
    />
  );
};
