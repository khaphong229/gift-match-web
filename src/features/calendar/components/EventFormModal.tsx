'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarIcon, CheckIcon, ChevronDownIcon, CloseIcon, PlusIcon } from '@/components/icons';
import { createRecipient } from '@/features/recipient/slices/recipientSlice';
import type { Recipient, RecipientRelationship } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { normalizeSearchText } from '@/utils/normalizeSearchText';
import {
  closeModal,
  createEventThunk,
  deleteEventThunk,
  updateEventThunk,
} from '../slices/calendarSlice';
import type {
  CalendarDateSelection,
  CalendarType,
  CreateEventPayload,
  ReminderEvent,
} from '../types';
import { isEventDateInPast } from '../utils/eventDates';
import type { EventTypeOption } from '../utils/eventTypes';
import { builtInEventTypes, findMatchingEventType, getEventTypeOptions } from '../utils/eventTypes';
import { getLunarDate } from '../utils/lunarCalendar';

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
const maxRelationshipLength = 40;

const reminderOptions = [
  {
    value: 7,
    label: 'Nhắc nhở trước 7 ngày',
    days: [7, 3, 1],
  },
  {
    value: 3,
    label: 'Nhắc nhở trước 3 ngày',
    days: [3, 1],
  },
  {
    value: 1,
    label: 'Nhắc nhở trước 1 ngày',
    days: [1],
  },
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

type InitialEventFormState = {
  selectedRecipient: SelectedRecipient | null;
  selectedEventType: string;
  customEventType: string;
  eventTypeQuery: string;
  titleValue: string;
  dateStr: string;
  datePickerValue: string;
  yearStr: string;
  calendarType: CalendarType;
  repeatYearly: boolean;
  remindOffset: number;
  channels: string[];
  notesValue: string;
};

const getEventTypeLabel = (id: string, options: EventTypeOption[]) =>
  options.find((type) => type.id === id)?.label ?? '';

const formatDateInput = (value: string) => {
  const digits = value.replaceAll(/\D/gu, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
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

const focusValidationTarget = (target: HTMLElement | null) => {
  if (!target) {
    return;
  }
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target.querySelector<HTMLElement>('input:not([type="date"]), select, button')?.focus({
    preventScroll: true,
  });
};

const resolveCustomRelationship = (
  relation: string,
  customRelation: string,
): string | undefined => {
  if (relation === 'Khác') {
    return customRelation.trim();
  }
  return relationshipCategories[relation] ? undefined : relation;
};

const extractCreationErrorMessage = (error: unknown): string => {
  if (typeof error === 'string' && error.trim()) {
    return error;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Không thể tạo hồ sơ người nhận';
};

const buildModalKey = (
  editingEvent: ReminderEvent | null,
  createDate: CalendarDateSelection | null,
): string => {
  if (editingEvent) {
    return `edit-${editingEvent.id}`;
  }
  if (createDate) {
    return `create-${createDate.year}-${createDate.month}-${createDate.day}`;
  }
  return 'create-blank';
};

const buildEditFormState = (editingEvent: ReminderEvent): InitialEventFormState => {
  const matchingType = findMatchingEventType(editingEvent.eventType, [
    { id: editingEvent.eventType, label: editingEvent.eventType },
    ...builtInEventTypes,
  ]);
  const isBuiltInType = builtInEventTypes.some((type) => type.id === matchingType?.id);
  const remindDays = editingEvent.remindDaysBefore.length > 0 ? editingEvent.remindDaysBefore : [3];
  const maxRemind = Math.max(...remindDays);
  const matchedOption = reminderOptions.find((opt) => opt.value === maxRemind);
  const paddedDay = String(editingEvent.eventDay).padStart(2, '0');
  const paddedMonth = String(editingEvent.eventMonth).padStart(2, '0');

  return {
    selectedRecipient: {
      id: editingEvent.recipientId,
      name: editingEvent.recipientNameSnapshot || `Người nhận #${editingEvent.recipientId}`,
      role: editingEvent.recipientRelationship ?? 'Người nhận',
      isNew: false,
    },
    selectedEventType: isBuiltInType ? (matchingType?.id ?? '') : 'OTHER',
    customEventType: isBuiltInType ? '' : (matchingType?.id ?? editingEvent.eventType),
    eventTypeQuery: matchingType?.label ?? editingEvent.eventType,
    titleValue: editingEvent.title,
    dateStr: `${paddedDay}/${paddedMonth}`,
    datePickerValue: `${editingEvent.eventYear ?? new Date().getFullYear()}-${paddedMonth}-${paddedDay}`,
    yearStr: editingEvent.eventYear ? String(editingEvent.eventYear) : '',
    calendarType: editingEvent.calendarType,
    repeatYearly: editingEvent.repeatYearly,
    remindOffset: matchedOption ? matchedOption.value : 3,
    channels: editingEvent.notifyChannels,
    notesValue: editingEvent.notes ?? '',
  };
};

const buildInitialFormState = (
  editingEvent: ReminderEvent | null,
  createDate: CalendarDateSelection | null,
): InitialEventFormState => {
  if (editingEvent) {
    return buildEditFormState(editingEvent);
  }

  const paddedDay = createDate ? String(createDate.day).padStart(2, '0') : '';
  const paddedMonth = createDate ? String(createDate.month).padStart(2, '0') : '';

  return {
    selectedRecipient: null,
    selectedEventType: '',
    customEventType: '',
    eventTypeQuery: '',
    titleValue: '',
    dateStr: createDate ? `${paddedDay}/${paddedMonth}` : '',
    datePickerValue: createDate ? `${createDate.year}-${paddedMonth}-${paddedDay}` : '',
    yearStr: createDate ? String(createDate.year) : '',
    calendarType: 'SOLAR',
    repeatYearly: true,
    remindOffset: 3,
    channels: ['WEB_PUSH', 'EMAIL'],
    notesValue: '',
  };
};

const buildRecipientOptions = (recipientItems: Recipient[]): RecipientOption[] =>
  recipientItems.map((recipient) => ({
    id: Number(recipient.id),
    name: recipient.name,
    role: recipient.customRelationship ?? relationshipLabels[recipient.relationship],
  }));

const buildRelationshipOptions = (recipients: RecipientOption[]): string[] => {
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
};

const filterRecipientOptions = (
  recipients: RecipientOption[],
  searchText: string,
): RecipientOption[] => {
  const q = normalizeSearchText(searchText);
  if (!q) {
    return recipients;
  }
  return recipients.filter(
    (r) => normalizeSearchText(r.name).includes(q) || normalizeSearchText(r.role).includes(q),
  );
};

const computeLunarPreview = (
  dateStr: string,
  yearStr: string,
  calendarType: CalendarType,
  selectedEventType: string,
): string | null => {
  const date = parseEventDate(dateStr, yearStr, selectedEventType);
  if ('error' in date) {
    return null;
  }
  if (calendarType === 'SOLAR') {
    const res = getLunarDate(date.day, date.month, date.year ?? 2026);
    return `🌙 Âm lịch tương ứng: Ngày ${res.lunarDay} tháng ${res.lunarMonth} (năm ${res.lunarYear})`;
  }
  return '☀️ Sự kiện tính theo Âm lịch (tự động quy đổi sang Dương lịch mỗi năm)';
};

const computeIsPastNonRecurring = (
  repeatYearly: boolean,
  dateStr: string,
  yearStr: string,
  selectedEventType: string,
  calendarType: CalendarType,
): boolean => {
  if (repeatYearly) {
    return false;
  }
  const eventDate = parseEventDate(dateStr, yearStr, selectedEventType);
  return !('error' in eventDate) && isEventDateInPast(eventDate, calendarType);
};

const computeRecipientSubmitLabel = (
  recipientStatus: string,
  isCreatingRecipient: boolean,
): string => {
  if (isCreatingRecipient) {
    return 'Đang tạo hồ sơ...';
  }
  if (recipientStatus === 'loading') {
    return 'Đang tải hồ sơ...';
  }
  return 'Lưu người nhận';
};

const computeEventSubmitLabel = (options: {
  editingEvent: ReminderEvent | null;
  isSaving: boolean;
  status: string;
  isCreatingRecipient: boolean;
}): string => {
  if (options.isCreatingRecipient) {
    return 'Đang tạo hồ sơ...';
  }
  if (options.isSaving || options.status === 'loading') {
    return 'Đang lưu...';
  }
  return options.editingEvent ? 'Lưu thay đổi' : 'Lưu sự kiện';
};

type ValidatedEventTypeResult =
  | { field: ValidationField; message: string }
  | { resolvedEventType: string; eventType: string };

const resolveValidatedEventType = (
  selectedEventType: string,
  customEventType: string,
  eventTypeQuery: string,
  eventTypeOptions: EventTypeOption[],
): ValidatedEventTypeResult => {
  const typeQuery = selectedEventType === 'OTHER' ? customEventType : eventTypeQuery;
  const matchedEventType = findMatchingEventType(typeQuery, eventTypeOptions);
  const resolvedEventType = matchedEventType?.id ?? selectedEventType;
  const eventType = resolvedEventType === 'OTHER' ? customEventType.trim() : resolvedEventType;

  if (!resolvedEventType) {
    return { field: 'eventType', message: 'Vui lòng chọn loại sự kiện' };
  }
  if (resolvedEventType === 'OTHER' && !eventType) {
    return { field: 'customEventType', message: 'Vui lòng nhập loại sự kiện' };
  }
  return { resolvedEventType, eventType };
};

type BuildPayloadResult =
  | { field: ValidationField; message: string }
  | { payload: CreateEventPayload };

const buildValidatedEventPayload = (input: {
  selectedRecipient: SelectedRecipient | null;
  selectedEventType: string;
  customEventType: string;
  eventTypeQuery: string;
  eventTypeOptions: EventTypeOption[];
  titleValue: string;
  dateStr: string;
  yearStr: string;
  calendarType: CalendarType;
  repeatYearly: boolean;
  remindOffset: number;
  channels: string[];
  isPastNonRecurringDate: boolean;
  notesValue: string;
}): BuildPayloadResult => {
  if (!input.selectedRecipient) {
    return {
      field: 'recipient',
      message: 'Vui lòng tìm và chọn người nhận (hoặc nhập tên và lưu người nhận mới)',
    };
  }

  const eventTypeResult = resolveValidatedEventType(
    input.selectedEventType,
    input.customEventType,
    input.eventTypeQuery,
    input.eventTypeOptions,
  );
  if ('field' in eventTypeResult) {
    return eventTypeResult;
  }

  if (!input.titleValue.trim()) {
    return { field: 'eventTitle', message: 'Vui lòng nhập tên sự kiện' };
  }

  const parsedDate = parseEventDate(
    input.dateStr,
    input.yearStr,
    eventTypeResult.resolvedEventType,
  );
  if ('error' in parsedDate) {
    return {
      field: validateYear(input.yearStr, eventTypeResult.resolvedEventType) ? 'year' : 'date',
      message: parsedDate.error,
    };
  }

  if (input.channels.length === 0 && !input.isPastNonRecurringDate) {
    return { field: 'channels', message: 'Vui lòng chọn ít nhất 1 kênh nhận thông báo' };
  }

  const selectedRemind = reminderOptions.find((opt) => opt.value === input.remindOffset);
  const remindDaysBefore = selectedRemind ? selectedRemind.days : [3, 2, 1];

  return {
    payload: {
      userId: 1,
      recipientId: input.selectedRecipient.id,
      recipientNameSnapshot: input.selectedRecipient.name,
      recipientRelationship: input.selectedRecipient.role,
      title: input.titleValue.trim(),
      eventType: eventTypeResult.eventType,
      calendarType: input.calendarType,
      eventDay: parsedDate.day,
      eventMonth: parsedDate.month,
      eventYear: parsedDate.year,
      isLeapLunarMonth: false,
      repeatYearly: input.repeatYearly,
      remindDaysBefore: input.isPastNonRecurringDate ? [] : remindDaysBefore,
      remindTime: '08:00',
      notifyChannels: input.isPastNonRecurringDate ? [] : input.channels,
      notes: input.notesValue.trim() || undefined,
    },
  };
};

const EventTypeSearch = (props: {
  inputId: string;
  query: string;
  selectedType: string;
  selectedCustomType: string;
  options: EventTypeOption[];
  onSelect: (type: string) => void;
  onAddCustom: (type: string) => void;
  onSearch: (query: string) => void;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const normalizedQuery = normalizeSearchText(props.query);
  const filteredTypes = props.options.filter((type) =>
    normalizeSearchText(type.label).includes(normalizedQuery),
  );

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
    setIsOpen(false);
    props.onSelect(type);
  };

  const customType = props.query.trim();

  return (
    <div ref={rootRef} className="relative">
      <div className="flex h-[44px] min-w-0 items-center gap-2 rounded-[12px] border-[1.5px] border-[#ECE6DA] bg-white px-3.5 focus-within:border-[#EF6B5B]">
        <input
          id={props.inputId}
          type="text"
          placeholder="Tìm hoặc chọn loại sự kiện..."
          value={props.query}
          maxLength={maxCustomEventTypeLength}
          onFocus={() => {
            setIsOpen(true);
          }}
          onChange={(e) => {
            setIsOpen(true);
            props.onSearch(e.target.value);
          }}
          className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
        />
        {props.selectedType === 'OTHER' && (
          <span className="shrink-0 text-[11px] text-[#7D828A]">
            {props.selectedCustomType.length}/{maxCustomEventTypeLength}
          </span>
        )}
        <ChevronDownIcon size={16} className="shrink-0 text-[#7D828A]" strokeWidth={2} />
      </div>

      {isOpen && (
        <div className="absolute top-[50px] right-0 left-0 z-30 flex max-h-[220px] flex-col overflow-y-auto rounded-[14px] border border-[#ECE6DA] bg-white shadow-xl">
          {filteredTypes.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() => {
                handleSelect(type.id);
              }}
              className="border-b border-[#F3EFE6] px-4 py-2.5 text-left text-[14px] font-medium text-[#23272D] last:border-0 hover:bg-[#FDE8E1]"
            >
              {type.label}
            </button>
          ))}

          {filteredTypes.length === 0 && customType && (
            <div className="px-4 py-2.5">
              <p className="mb-2 text-[13px] text-[#7D828A]">
                Không tìm thấy loại sự kiện phù hợp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  props.onAddCustom(customType);
                }}
                className="flex items-center gap-2 text-left text-[13px] font-bold text-[#EF6B5B] hover:text-[#D95D4C]"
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
};

const NewRecipientInlineForm = (props: {
  newRecipientName: string;
  newRecipientRelation: string;
  customRecipientRelation: string;
  relationshipOptions: string[];
  isCreatingRecipient: boolean;
  recipientStatus: string;
  recipientSubmitLabel: string;
  onCancel: () => void;
  onRelationChange: (value: string) => void;
  onCustomRelationChange: (value: string) => void;
  onConfirm: () => void;
}) => (
  <div className="flex flex-col gap-2.5 rounded-[12px] border-[1.5px] border-[#EF6B5B] bg-white p-3 shadow-xs">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-bold text-[#23272D]">
        Thêm người nhận mới:{' '}
        <span className="font-bold text-[#EF6B5B]">{props.newRecipientName}</span>
      </span>
      <button
        type="button"
        onClick={props.onCancel}
        className="text-[12px] font-semibold text-[#7D828A] hover:text-[#23272D]"
      >
        Huỷ
      </button>
    </div>

    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex flex-1 items-center gap-2">
        <span className="shrink-0 text-[13px] font-medium text-[#23272D]">Mối quan hệ:</span>
        <div className="relative min-w-0 flex-1">
          <select
            value={props.newRecipientRelation}
            onChange={(e) => {
              props.onRelationChange(e.target.value);
            }}
            className="h-[38px] w-full appearance-none rounded-[10px] border border-[#ECE6DA] bg-white py-2 pr-10 pl-3 text-[13px] font-semibold text-[#23272D] outline-none focus:border-[#EF6B5B]"
          >
            {props.relationshipOptions.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            size={15}
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#7D828A]"
            strokeWidth={2}
          />
        </div>
      </div>

      {props.newRecipientRelation === 'Khác' && (
        <label className="flex w-full flex-col gap-1">
          <span className="text-[12px] font-medium text-[#7D828A]">Nhập mối quan hệ</span>
          <div className="flex h-[38px] items-center justify-between rounded-[10px] border border-[#ECE6DA] bg-white px-3 focus-within:border-[#EF6B5B]">
            <input
              type="text"
              value={props.customRecipientRelation}
              maxLength={maxRelationshipLength}
              onChange={(e) => {
                props.onCustomRelationChange(e.target.value);
              }}
              placeholder="Ví dụ: Hàng xóm"
              className="w-full bg-transparent text-[13px] font-medium text-[#23272D] outline-none"
            />
            <span className="shrink-0 text-[11px] text-[#7D828A]">
              {props.customRecipientRelation.length}/{maxRelationshipLength}
            </span>
          </div>
        </label>
      )}

      <button
        type="button"
        disabled={props.isCreatingRecipient || props.recipientStatus === 'loading'}
        onClick={props.onConfirm}
        className="inline-flex h-[38px] items-center justify-center rounded-[10px] bg-[#EF6B5B] px-4 text-[13px] font-bold text-white shadow-2xs transition-colors hover:bg-[#D95D4C] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.recipientSubmitLabel}
      </button>
    </div>
  </div>
);

const EventRecipientSection = (props: {
  selectedRecipient: SelectedRecipient | null;
  isAddingNew: boolean;
  isSearchOpen: boolean;
  recipientSearchText: string;
  filteredRecipients: RecipientOption[];
  newRecipientName: string;
  newRecipientRelation: string;
  customRecipientRelation: string;
  relationshipOptions: string[];
  isCreatingRecipient: boolean;
  recipientStatus: string;
  recipientSubmitLabel: string;
  validationField: ValidationField | null;
  formError: string | null;
  onChangeRecipient: () => void;
  onCancelAddNew: () => void;
  onRelationChange: (value: string) => void;
  onCustomRelationChange: (value: string) => void;
  onConfirmAddNew: () => void;
  onSearchFocus: () => void;
  onCloseSearch: () => void;
  onSearchChange: (value: string) => void;
  onSelectRecipient: (recipient: RecipientOption) => void;
  onStartAddNew: (name: string) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isSearchOpen, onCloseSearch } = props;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !containerRef.current?.contains(event.target)) {
        onCloseSearch();
      }
    };
    if (isSearchOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isSearchOpen, onCloseSearch]);

  const showRelationshipError = props.validationField === 'relationship' && props.formError;
  const showRecipientError = props.validationField === 'recipient' && props.formError;

  return (
    <div
      ref={containerRef}
      data-validation-target="recipient"
      className="flex flex-col gap-2 rounded-[16px] border border-[#F3EFE6] bg-[#FCF9F2] p-3.5"
    >
      <span className="text-[13px] font-bold text-[#23272D]">
        Người nhận <span className="text-[#C83E3B]">*</span>
      </span>

      {props.selectedRecipient && !props.isAddingNew && (
        <div className="flex h-[46px] items-center justify-between rounded-[12px] border-[1.5px] border-[#EF6B5B] bg-[#FDE8E1] px-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EF6B5B] text-[12px] font-bold text-white">
              {props.selectedRecipient.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-[14px] font-bold text-[#23272D]">
              {props.selectedRecipient.name}
            </span>
            <span className="text-[12px] font-semibold text-[#D95D4C]">
              · {props.selectedRecipient.role}
              {props.selectedRecipient.isNew ? ' (Mới)' : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={props.onChangeRecipient}
            className="rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#7D828A] shadow-2xs transition-colors hover:text-[#EF6B5B]"
          >
            Đổi
          </button>
        </div>
      )}

      {props.isAddingNew && (
        <NewRecipientInlineForm
          newRecipientName={props.newRecipientName}
          newRecipientRelation={props.newRecipientRelation}
          customRecipientRelation={props.customRecipientRelation}
          relationshipOptions={props.relationshipOptions}
          isCreatingRecipient={props.isCreatingRecipient}
          recipientStatus={props.recipientStatus}
          recipientSubmitLabel={props.recipientSubmitLabel}
          onCancel={props.onCancelAddNew}
          onRelationChange={props.onRelationChange}
          onCustomRelationChange={props.onCustomRelationChange}
          onConfirm={props.onConfirmAddNew}
        />
      )}

      {!props.selectedRecipient && !props.isAddingNew && (
        <div className="relative">
          <div className="flex h-[46px] items-center gap-2 rounded-[12px] border-[1.5px] border-[#ECE6DA] bg-white px-3.5 focus-within:border-[#EF6B5B]">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7D828A"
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
              value={props.recipientSearchText}
              onFocus={props.onSearchFocus}
              onChange={(e) => {
                props.onSearchChange(e.target.value);
              }}
              className="w-full bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
            />
          </div>

          {props.isSearchOpen && (
            <div className="absolute top-[50px] right-0 left-0 z-30 flex max-h-[220px] flex-col divide-y divide-[#F3EFE6] overflow-y-auto rounded-[14px] border border-[#ECE6DA] bg-white shadow-xl">
              {props.filteredRecipients.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    props.onSelectRecipient(r);
                  }}
                  className="flex items-center justify-between px-4 py-2.5 text-left text-[14px] transition-colors hover:bg-[#FDE8E1]"
                >
                  <span className="font-bold text-[#23272D]">{r.name}</span>
                  <span className="text-[12px] font-semibold text-[#7D828A]">{r.role}</span>
                </button>
              ))}

              {props.filteredRecipients.length === 0 && props.recipientSearchText.trim() && (
                <div className="px-4 py-2.5">
                  <p className="mb-2 text-[13px] text-[#7D828A]">
                    Không tìm thấy người nhận phù hợp.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      props.onStartAddNew(props.recipientSearchText.trim());
                    }}
                    className="flex items-center gap-2 text-left text-[13px] font-bold text-[#EF6B5B] hover:text-[#D95D4C]"
                  >
                    <PlusIcon size={14} strokeWidth={2.4} />
                    <span>Thêm người nhận mới</span>
                  </button>
                </div>
              )}
              {showRelationshipError && (
                <span className="text-[11px] text-[#D95D4C]">{props.formError}</span>
              )}
              {showRecipientError && (
                <span className="text-[11px] text-[#D95D4C]">{props.formError}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EventDateSection = (props: {
  dateStr: string;
  datePickerValue: string;
  yearStr: string;
  selectedEventType: string;
  calendarType: CalendarType;
  dateError: string | null;
  yearError: string | null;
  lunarPreview: string | null;
  onDateChange: (value: string) => void;
  onDatePickerSelect: (value: string) => void;
  onYearChange: (value: string) => void;
  onCalendarTypeChange: (type: CalendarType) => void;
}) => {
  const datePickerRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-end gap-3">
        <label data-validation-target="date" className="flex w-[150px] flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#23272D]">
            Ngày <span className="text-[#C83E3B]">*</span>
          </span>
          <div
            className={`flex h-[44px] items-center gap-2 rounded-[12px] border-[1.5px] bg-white px-3 focus-within:border-[#EF6B5B] ${
              props.dateError ? 'border-[#D95D4C]' : 'border-[#ECE6DA]'
            }`}
          >
            <input
              type="text"
              placeholder="dd/mm"
              value={props.dateStr}
              maxLength={5}
              inputMode="numeric"
              onChange={(e) => {
                props.onDateChange(formatDateInput(e.target.value));
              }}
              className="w-full bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
            />
            <input
              ref={datePickerRef}
              type="date"
              value={props.datePickerValue}
              aria-label="Chọn ngày"
              onChange={(e) => {
                props.onDatePickerSelect(e.target.value);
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
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7D828A] transition-colors hover:bg-[#FCF9F2] hover:text-[#EF6B5B]"
            >
              <CalendarIcon size={16} strokeWidth={2} />
            </button>
          </div>
          {props.dateError && <span className="text-[11px] text-[#D95D4C]">{props.dateError}</span>}
        </label>

        <label data-validation-target="year" className="flex w-[120px] flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#23272D]">
            {props.selectedEventType === 'BIRTHDAY' ? 'Năm sinh (tuỳ chọn)' : 'Năm (tuỳ chọn)'}
          </span>
          <div
            className={`flex h-[44px] items-center rounded-[12px] border-[1.5px] bg-white px-3.5 focus-within:border-[#EF6B5B] ${
              props.yearError ? 'border-[#D95D4C]' : 'border-[#ECE6DA]'
            }`}
          >
            <input
              type="text"
              placeholder="yyyy"
              value={props.yearStr}
              maxLength={4}
              inputMode="numeric"
              onChange={(e) => {
                props.onYearChange(e.target.value.replaceAll(/\D/gu, '').slice(0, 4));
              }}
              className="w-full bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
            />
          </div>
          {props.yearError && <span className="text-[11px] text-[#D95D4C]">{props.yearError}</span>}
        </label>

        <div className="flex min-h-[44px] flex-1 items-end justify-center gap-1.5 pb-0.5">
          <button
            type="button"
            onClick={() => {
              props.onCalendarTypeChange('SOLAR');
            }}
            className={`h-[42px] rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
              props.calendarType === 'SOLAR'
                ? 'border-[1.5px] border-[#EF6B5B] bg-[#FDE8E1] text-[#D95D4C]'
                : 'border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
            }`}
          >
            Dương lịch
          </button>
          <button
            type="button"
            onClick={() => {
              props.onCalendarTypeChange('LUNAR');
            }}
            className={`h-[42px] rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
              props.calendarType === 'LUNAR'
                ? 'border-[1.5px] border-[#EF6B5B] bg-[#FDE8E1] text-[#D95D4C]'
                : 'border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
            }`}
          >
            Âm lịch
          </button>
        </div>
      </div>

      {props.lunarPreview && (
        <div className="mt-1 flex items-center gap-2 rounded-lg bg-[#FCF9F2] px-3 py-1.5 text-[12px] font-medium text-[#D95D4C]">
          <span>{props.lunarPreview}</span>
        </div>
      )}
    </div>
  );
};

const EventReminderChannelsSection = (props: {
  repeatYearly: boolean;
  remindOffset: number;
  channels: string[];
  isPastNonRecurringDate: boolean;
  channelsError: string | null;
  onToggleRepeat: () => void;
  onRemindOffsetChange: (value: number) => void;
  onToggleChannel: (channel: string) => void;
}) => (
  <>
    <div className="flex items-center justify-between rounded-[14px] bg-[#FCF9F2] px-3.5 py-2.5">
      <div>
        <span className="text-[14px] font-semibold text-[#23272D]">Lặp lại hằng năm</span>
        <p className="text-[11px] text-[#7D828A]">
          Tự động lên lịch nhắc lại mỗi năm theo đúng ngày Âm/Dương lịch
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-label="Lặp lại hằng năm"
        aria-checked={props.repeatYearly}
        onClick={props.onToggleRepeat}
        className={`relative inline-flex h-[24px] w-[42px] shrink-0 cursor-pointer rounded-full transition-colors ${
          props.repeatYearly ? 'bg-[#EF6B5B]' : 'bg-[#ECE6DA]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
            props.repeatYearly ? 'translate-x-[20px]' : 'translate-x-[2px]'
          } mt-[2px]`}
        />
      </button>
    </div>

    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-[#23272D]">
        Nhắc trước <span className="text-[#C83E3B]">*</span>
      </span>
      <div className="relative w-full min-w-0">
        <select
          value={props.remindOffset}
          disabled={props.isPastNonRecurringDate}
          onChange={(e) => {
            props.onRemindOffsetChange(Number(e.target.value));
          }}
          className="h-[44px] w-full min-w-0 appearance-none rounded-[12px] border-[1.5px] border-[#ECE6DA] bg-white py-2 pr-12 pl-3.5 text-[14px] font-medium text-[#23272D] outline-none focus:border-[#EF6B5B] disabled:cursor-not-allowed disabled:bg-[#FCF9F2] disabled:text-[#7D828A]"
        >
          {reminderOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon
          size={16}
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#7D828A]"
          strokeWidth={2}
        />
      </div>
      {props.isPastNonRecurringDate && (
        <p className="text-[11px] font-medium text-[#7D828A]">
          Ngày đã qua và không lặp hằng năm; nhắc trước không khả dụng.
        </p>
      )}
    </div>

    <div data-validation-target="channels" className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-[#23272D]">
        Kênh nhận nhắc nhở <span className="text-[#C83E3B]">*</span>
      </span>
      <div className="flex gap-2">
        {notificationChannels.map((ch) => {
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
                  ? 'border-[1.5px] border-[#EF6B5B] bg-[#FDE8E1] text-[#D95D4C]'
                  : 'border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {active && <CheckIcon size={13} strokeWidth={2.4} />}
              <span>{ch.label}</span>
            </button>
          );
        })}
      </div>
      {props.channelsError && (
        <span className="text-[11px] text-[#D95D4C]">{props.channelsError}</span>
      )}
      {props.isPastNonRecurringDate && (
        <p className="text-[11px] font-medium text-[#7D828A]">
          Ngày đã qua và không lặp hằng năm; kênh nhắc nhở không khả dụng.
        </p>
      )}
    </div>
  </>
);

const EventModalFooter = (props: {
  editingEvent: ReminderEvent | null;
  isDeleteConfirmOpen: boolean;
  isSaving: boolean;
  isCreatingRecipient: boolean;
  status: string;
  eventSubmitLabel: string;
  onOpenDeleteConfirm: () => void;
  onCloseDeleteConfirm: () => void;
  onDelete: () => void;
  onClose: () => void;
}) => {
  const deleteConfirmRef = useRef<HTMLDivElement>(null);
  const { isDeleteConfirmOpen, onCloseDeleteConfirm } = props;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !deleteConfirmRef.current?.contains(event.target)) {
        onCloseDeleteConfirm();
      }
    };
    if (isDeleteConfirmOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isDeleteConfirmOpen, onCloseDeleteConfirm]);

  const isBusy = props.isSaving || props.isCreatingRecipient || props.status === 'loading';

  return (
    <div className="sticky bottom-0 z-10 -mx-6 mt-2 flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#F3EFE6] bg-white px-6 pt-3.5 pb-1 sm:-mx-7 sm:px-7">
      {props.editingEvent && (
        <div ref={deleteConfirmRef} className="relative mr-auto">
          <button
            type="button"
            disabled={isBusy}
            onClick={props.onOpenDeleteConfirm}
            className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#FDE8E1] bg-white px-5 text-[14px] font-semibold text-[#D95D4C] transition-colors hover:bg-[#FDE8E1] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Xóa sự kiện
          </button>
          {props.isDeleteConfirmOpen && (
            <fieldset className="absolute bottom-full left-0 z-30 mb-2 flex w-[240px] flex-col gap-2 rounded-2xl border border-[#FDE8E1] bg-white p-3 shadow-[0_8px_24px_rgba(28,31,38,0.16)]">
              <legend className="sr-only">Xác nhận xóa {props.editingEvent.title}</legend>
              <span className="text-[13px] font-semibold text-[#D95D4C]">Xóa sự kiện này?</span>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={props.isSaving}
                  onClick={props.onCloseDeleteConfirm}
                  className="rounded-full border border-[#ECE6DA] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#23272D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={props.isSaving}
                  onClick={props.onDelete}
                  className="rounded-full bg-[#D95D4C] px-3 py-1.5 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {props.isSaving ? 'Đang xóa...' : 'Xác nhận xóa'}
                </button>
              </div>
            </fieldset>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={props.onClose}
        disabled={props.isSaving || props.isCreatingRecipient}
        className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#ECE6DA] bg-white px-5 text-[14px] font-semibold text-[#23272D] transition-colors hover:bg-[#FCF9F2]"
      >
        Huỷ
      </button>

      <button
        type="submit"
        disabled={isBusy}
        className="inline-flex h-[44px] items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-5.5 text-[14px] font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <CheckIcon size={16} strokeWidth={2.4} />
        <span>{props.eventSubmitLabel}</span>
      </button>
    </div>
  );
};

const EventFormModalContent = (props: {
  editingEvent: ReminderEvent | null;
  createDate: CalendarDateSelection | null;
  onSuccess: (message: string) => void;
}) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const status = useAppSelector((state) => state.calendar.status);
  const errorMessage = useAppSelector((state) => state.calendar.errorMessage);
  const recipientItems = useAppSelector((state) => state.recipient.items);
  const recipientStatus = useAppSelector((state) => state.recipient.status);

  const recipients = buildRecipientOptions(recipientItems);
  const relationshipOptions = buildRelationshipOptions(recipients);
  const eventTypeOptions = getEventTypeOptions(events.map((event) => event.eventType));
  const initialState = buildInitialFormState(props.editingEvent, props.createDate);

  // Recipient search & selection state
  const [recipientSearchText, setRecipientSearchText] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<SelectedRecipient | null>(
    initialState.selectedRecipient,
  );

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
  const [selectedEventType, setSelectedEventType] = useState(initialState.selectedEventType);
  const [titleValue, setTitleValue] = useState(initialState.titleValue);
  const [dateStr, setDateStr] = useState(initialState.dateStr);
  const [datePickerValue, setDatePickerValue] = useState(initialState.datePickerValue);
  const [yearStr, setYearStr] = useState(initialState.yearStr);
  const [calendarType, setCalendarType] = useState<CalendarType>(initialState.calendarType);
  const [repeatYearly, setRepeatYearly] = useState(initialState.repeatYearly);
  const [remindOffset, setRemindOffset] = useState<number>(initialState.remindOffset);
  const [channels, setChannels] = useState<string[]>(initialState.channels);
  const [notesValue, setNotesValue] = useState(initialState.notesValue);

  // UI status helpers
  const [formError, setFormError] = useState<string | null>(null);
  const [validationField, setValidationField] = useState<ValidationField | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const getValidationTarget = (field: ValidationField): HTMLElement | null => {
    const targetNameMap: Record<ValidationField, string> = {
      recipient: 'recipient',
      relationship: 'recipient',
      eventTitle: 'eventTitle',
      eventType: 'eventType',
      customEventType: 'eventType',
      date: 'date',
      year: 'year',
      channels: 'channels',
    };
    const targetName = targetNameMap[field];
    return (
      formRef.current?.querySelector<HTMLElement>(`[data-validation-target="${targetName}"]`) ??
      null
    );
  };

  const reportValidationError = (field: ValidationField, message: string) => {
    const target = getValidationTarget(field);
    setValidationField(field);
    setFormError(message);
    requestAnimationFrame(() => {
      focusValidationTarget(target);
    });
  };

  const clearValidationError = () => {
    setFormError(null);
    setValidationField(null);
  };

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
  }, [dispatch]);

  const filteredRecipients = filterRecipientOptions(recipients, recipientSearchText);
  const yearError = validateYear(yearStr, selectedEventType);
  const shouldValidateDate =
    (dateStr.length === 5 && dateStr.includes('/')) || validationField === 'date';
  const dateError = shouldValidateDate ? validateDateParts(dateStr, yearStr) : null;
  const lunarPreview = computeLunarPreview(dateStr, yearStr, calendarType, selectedEventType);
  const isPastNonRecurringDate = computeIsPastNonRecurring(
    repeatYearly,
    dateStr,
    yearStr,
    selectedEventType,
    calendarType,
  );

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

    const customRelationship = resolveCustomRelationship(
      newRecipientRelation,
      customRecipientRelation,
    );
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

  const toggleChannel = (channel: string) => {
    if (isPastNonRecurringDate) {
      return;
    }

    clearValidationError();
    const updated = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel];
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

    clearValidationError();

    const validationResult = buildValidatedEventPayload({
      selectedRecipient,
      selectedEventType,
      customEventType,
      eventTypeQuery,
      eventTypeOptions,
      titleValue,
      dateStr,
      yearStr,
      calendarType,
      repeatYearly,
      remindOffset,
      channels,
      isPastNonRecurringDate,
      notesValue,
    });

    if ('field' in validationResult) {
      reportValidationError(validationResult.field, validationResult.message);
      return;
    }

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

  const recipientSubmitLabel = computeRecipientSubmitLabel(recipientStatus, isCreatingRecipient);
  const eventSubmitLabel = computeEventSubmitLabel({
    editingEvent: props.editingEvent,
    isSaving,
    status,
    isCreatingRecipient,
  });
  const activeError = formError ?? errorMessage;
  const eventTypeError =
    validationField === 'eventType' || validationField === 'customEventType' ? formError : null;
  const channelsError = validationField === 'channels' ? formError : null;
  const modalTitle = props.editingEvent ? 'Chỉnh sửa sự kiện' : 'Thêm ngày quan trọng';
  const modalSubtitle = props.editingEvent
    ? 'Cập nhật lại thông tin ngày kỷ niệm hoặc lịch nhắc quà'
    : 'GiGi sẽ tự động nhắc nhở và chuẩn bị gợi ý quà tặng trước ngày này';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng popup"
        onClick={() => {
          if (!isSaving && !isCreatingRecipient) {
            dispatch(closeModal());
          }
        }}
        className="fixed inset-0 bg-[#23272D]/50 backdrop-blur-xs"
      />
      <dialog
        open
        aria-modal="true"
        className="relative z-10 m-0 flex max-h-[92vh] min-h-0 w-full max-w-[620px] flex-col gap-4 overflow-hidden rounded-[24px] bg-white p-6 text-left shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:p-7"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#F3EFE6] pb-3.5">
          <div>
            <h2 className="text-[22px] leading-7 font-bold tracking-[-0.02em] text-[#23272D]">
              {modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#7D828A]">{modalSubtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Đóng popup"
            onClick={() => dispatch(closeModal())}
            disabled={isSaving || isCreatingRecipient}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCF9F2] text-[#23272D] transition-colors hover:bg-[#ECE6DA]"
          >
            <CloseIcon size={17} strokeWidth={2.4} />
          </button>
        </div>

        {activeError && (
          <div
            role="alert"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D95D4C] bg-[#FDE8E1] px-4 py-2.5 text-sm font-semibold text-[#D95D4C]"
          >
            <span>{activeError}</span>
            {validationField !== null && (
              <button
                type="button"
                onClick={() => {
                  focusValidationTarget(getValidationTarget(validationField));
                }}
                className="shrink-0 underline underline-offset-2"
              >
                Đi tới mục cần sửa
              </button>
            )}
          </div>
        )}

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

          <div className="flex flex-col gap-3.5">
            <label data-validation-target="eventTitle" className="flex w-full flex-col gap-1">
              <span className="text-[13px] font-semibold text-[#23272D]">
                Tên sự kiện <span className="text-[#C83E3B]">*</span>
              </span>
              <div className="flex h-[44px] min-w-0 items-center justify-between rounded-[12px] border-[1.5px] border-[#ECE6DA] bg-white px-3.5 focus-within:border-[#EF6B5B]">
                <input
                  type="text"
                  placeholder="Ví dụ: Sinh nhật mẹ, Kỷ niệm ngày cưới..."
                  value={titleValue}
                  maxLength={60}
                  onChange={(e) => {
                    setTitleValue(e.target.value);
                    clearValidationError();
                  }}
                  className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
                />
                <span className="shrink-0 pl-2 text-[11px] text-[#7D828A]">
                  {titleValue.length}/60
                </span>
              </div>
              {validationField === 'eventTitle' && formError && (
                <span className="text-[11px] text-[#D95D4C]">{formError}</span>
              )}
            </label>

            <div data-validation-target="eventType" className="flex w-full flex-col gap-1">
              <label
                htmlFor="event-type-search"
                className="text-[13px] font-semibold text-[#23272D]"
              >
                Loại sự kiện <span className="text-[#C83E3B]">*</span>
              </label>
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
              {eventTypeError && (
                <span className="text-[11px] text-[#D95D4C]">{eventTypeError}</span>
              )}
            </div>
          </div>

          <EventDateSection
            dateStr={dateStr}
            datePickerValue={datePickerValue}
            yearStr={yearStr}
            selectedEventType={selectedEventType}
            calendarType={calendarType}
            dateError={dateError}
            yearError={yearError}
            lunarPreview={lunarPreview}
            onDateChange={(value) => {
              setDateStr(value);
              clearValidationError();
            }}
            onDatePickerSelect={handleDatePickerSelect}
            onYearChange={(value) => {
              setYearStr(value);
              clearValidationError();
            }}
            onCalendarTypeChange={setCalendarType}
          />

          <EventReminderChannelsSection
            repeatYearly={repeatYearly}
            remindOffset={remindOffset}
            channels={channels}
            isPastNonRecurringDate={isPastNonRecurringDate}
            channelsError={channelsError}
            onToggleRepeat={() => {
              setRepeatYearly(!repeatYearly);
            }}
            onRemindOffsetChange={setRemindOffset}
            onToggleChannel={toggleChannel}
          />

          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-[#23272D]">
              Ghi chú thêm (tuỳ chọn)
            </span>
            <div className="flex h-[44px] items-center justify-between rounded-[12px] border-[1.5px] border-[#ECE6DA] bg-white px-3.5 focus-within:border-[#EF6B5B]">
              <input
                type="text"
                placeholder="Ghi chú sở thích, quà đã tặng các năm trước..."
                value={notesValue}
                maxLength={200}
                onChange={(e) => {
                  setNotesValue(e.target.value);
                }}
                className="w-full bg-transparent text-[14px] font-medium text-[#23272D] outline-none"
              />
              <span className="shrink-0 text-[11px] text-[#7D828A]">{notesValue.length}/200</span>
            </div>
          </label>

          <EventModalFooter
            editingEvent={props.editingEvent}
            isDeleteConfirmOpen={isDeleteConfirmOpen}
            isSaving={isSaving}
            isCreatingRecipient={isCreatingRecipient}
            status={status}
            eventSubmitLabel={eventSubmitLabel}
            onOpenDeleteConfirm={() => {
              setIsDeleteConfirmOpen(true);
            }}
            onCloseDeleteConfirm={() => {
              setIsDeleteConfirmOpen(false);
            }}
            onDelete={() => {
              void handleDeleteEvent();
            }}
            onClose={() => dispatch(closeModal())}
          />
        </form>
      </dialog>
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
