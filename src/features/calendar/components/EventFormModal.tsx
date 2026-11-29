'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  PlusIcon,
} from '@/components/icons';
import { subscribeToPushNotifications } from '@/features/notification/services/pushNotification';
import {
  fetchNotificationSettings,
  updateNotificationSettingsThunk,
} from '@/features/notification/slices/notificationSlice';
import { createRecipient } from '@/features/recipient/slices/recipientSlice';
import type { RecipientRelationship } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { normalizeSearchText } from '@/utils/normalizeSearchText';
import { useNow } from '../hooks/useNow';
import {
  closeModal,
  createEventThunk,
  deleteEventThunk,
  updateEventThunk,
} from '../slices/calendarSlice';
import type { CalendarType } from '../types';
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

    useEffect(() => {
      if (props.selectedType) {
        setQuery(
          props.selectedType === 'OTHER'
            ? props.selectedCustomType
            : getEventTypeLabel(props.selectedType, props.options),
        );
        setIsOpen(false);
      }
    }, [props.options, props.selectedType, props.selectedCustomType]);

    useEffect(() => {
      if (!isOpen) {
        return;
      }
      const handlePointerDown = (event: PointerEvent) => {
        if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
          setIsOpen(false);
        }
      };
      document.addEventListener('pointerdown', handlePointerDown);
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

const formatDateInput = (value: string) => {
  const digits = value.replaceAll(/\D/gu, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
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
  const [selectedRecipient, setSelectedRecipient] = useState<{
    id: number;
    name: string;
    role?: string;
    isNew?: boolean;
  } | null>(null);

  // New recipient addition state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientRelation, setNewRecipientRelation] = useState('Gia đình');
  const [customRecipientRelation, setCustomRecipientRelation] = useState('');
  const [isCreatingRecipient, setIsCreatingRecipient] = useState(false);
  const isCreatingRecipientRef = useRef(false);
  const [customEventType, setCustomEventType] = useState('');
  const [eventTypeQuery, setEventTypeQuery] = useState('');

  // Event details
  const [selectedEventType, setSelectedEventType] = useState('');
  const [titleValue, setTitleValue] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [datePickerValue, setDatePickerValue] = useState('');
  const datePickerRef = useRef<HTMLInputElement>(null);
  const [yearStr, setYearStr] = useState('');
  const [calendarType, setCalendarType] = useState<CalendarType>('SOLAR');
  const [repeatYearly, setRepeatYearly] = useState(true);
  const [selectedRemindOffset, setSelectedRemindOffset] = useState<number>(3);

  // Thời điểm hiện tại tự cập nhật mỗi 30s (và khi quay lại tab) để mốc/khung giờ nhắc luôn realtime
  const now = useNow(30_000);
  const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const hoursLeftToday = AVAILABLE_REMIND_HOURS.filter((h) => h > currentTimeStr);

  // Số ngày từ hôm nay đến lần diễn ra kế tiếp của sự kiện (null = ngày không hợp lệ / đã qua)
  const parsedEventDate = parseEventDate(dateStr, yearStr, selectedEventType);
  const daysUntilEvent =
    'error' in parsedEventDate
      ? null
      : getDaysUntilEvent({ eventDate: parsedEventDate, calendarType, repeatYearly, today: now });

  // Mốc "Nhắc trước N ngày" bị tắt trong Cấu hình thông báo → disable trong form; bật lại → mở lại
  const isReminderOptionTurnedOff = (value: number): boolean => {
    if (value === 7) {
      return ! notificationSettings?.remindEvent7Days;
    }
    if (value === 3) {
      return ! notificationSettings?.remindEvent3Days;
    }
    if (value === 1) {
      return ! notificationSettings?.remindEvent1Day;
    }
    if (value === 0) {
      return ! notificationSettings?.remindEventSameDay;
    }
    return false;
  };

  // Mốc vượt quá số ngày còn lại tới sự kiện (vd còn 5 ngày → không thể nhắc trước 7 ngày),
  // hoặc mốc đầu tiên rơi vào hôm nay nhưng đã hết khung giờ trong ngày
  const isReminderOptionOutOfRange = (value: number): boolean => {
    if (value < 0 || daysUntilEvent === null) {
      return false;
    }
    return value > daysUntilEvent || (value === daysUntilEvent && hoursLeftToday.length === 0);
  };

  const isReminderOptionDisabled = (value: number): boolean =>
    isReminderOptionTurnedOff(value) || isReminderOptionOutOfRange(value);

  // Ghi chú lý do lựa chọn bị disable, hiển thị cạnh nhãn trong dropdown
  const getReminderOptionNote = (value: number): string => {
    if (isReminderOptionTurnedOff(value)) {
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
  const remindOffset = isReminderOptionDisabled(selectedRemindOffset)
    ? (reminderOptions.find(
        (opt) => opt.value < selectedRemindOffset && !isReminderOptionDisabled(opt.value),
      )?.value ?? -1)
    : selectedRemindOffset;
  // Lần nhắc đầu tiên rơi vào hôm nay → chỉ cho chọn khung giờ sau thời điểm hiện tại
  const isFirstReminderToday = remindOffset >= 0 && daysUntilEvent === remindOffset;
  const [remindTime, setRemindTime] = useState<string>('08:00');
  const [channels, setChannels] = useState<string[]>(['EMAIL']);
  const [notesValue, setNotesValue] = useState('');
  const [showWebPushConfirmModal, setShowWebPushConfirmModal] = useState(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);

  // UI status helpers
  const [formError, setFormError] = useState<string | null>(null);
  const [validationField, setValidationField] = useState<ValidationField | null>(null);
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
  const validationTargetRef = useRef<HTMLElement | null>(null);

  const getValidationTarget = (field: ValidationField) => {
    switch (field) {
      case 'recipient':
      case 'relationship': {
        return recipientRef.current;
      }
      case 'eventTitle': {
        return titleRef.current;
      }
      case 'eventType': {
        return eventTypeRef.current;
      }
      case 'customEventType': {
        return eventTypeRef.current;
      }
      case 'date': {
        return dateRef.current;
      }
      case 'year': {
        return yearRef.current;
      }
      case 'channels': {
        return channelsRef.current;
      }
    }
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

  const reportValidationError = (field: ValidationField, message: string) => {
    const target = getValidationTarget(field);
    validationTargetRef.current = target;
    setValidationField(field);
    setFormError(message);
    requestAnimationFrame(() => {
      focusValidationTarget(target);
    });
  };

  const clearValidationError = () => {
    setFormError(null);
    setValidationField(null);
    validationTargetRef.current = null;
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

  // Close modal when pressing Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingRef.current && !isCreatingRecipientRef.current) {
        dispatch(closeModal());
      }
    };
    if (isModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, dispatch]);

  useEffect(() => {
    if (!isSearchOpen) {
      return;
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !recipientRef.current?.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isDeleteConfirmOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node) ||
        !modalDeleteConfirmationRef.current?.contains(event.target)
      ) {
        setIsDeleteConfirmOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isDeleteConfirmOpen]);

  // Sync form when modal opens or editingEvent changes
  useEffect(() => {
    setIsDeleteConfirmOpen(false);

    if (editingEvent) {
      setSelectedRecipient({
        id: editingEvent.recipientId,
        name: editingEvent.recipientNameSnapshot || `Người nhận #${editingEvent.recipientId}`,
        role: editingEvent.recipientRelationship || 'Người nhận',
        isNew: false,
      });
      setIsAddingNew(false);
      setIsSearchOpen(false);
      const matchingType = findMatchingEventType(editingEvent.eventType, [
        { id: editingEvent.eventType, label: editingEvent.eventType },
        ...builtInEventTypes,
      ]);
      const isBuiltInType = builtInEventTypes.some((type) => type.id === matchingType?.id);
      setSelectedEventType(isBuiltInType ? (matchingType?.id ?? '') : 'OTHER');
      setCustomEventType(isBuiltInType ? '' : (matchingType?.id ?? editingEvent.eventType));
      setEventTypeQuery(matchingType?.label ?? editingEvent.eventType);
      setTitleValue(editingEvent.title);
      setDateStr(
        `${String(editingEvent.eventDay).padStart(2, '0')}/${String(
          editingEvent.eventMonth,
        ).padStart(2, '0')}`,
      );
      setDatePickerValue(
        `${editingEvent.eventYear ?? new Date().getFullYear()}-${String(editingEvent.eventMonth).padStart(2, '0')}-${String(editingEvent.eventDay).padStart(2, '0')}`,
      );
      setYearStr(editingEvent.eventYear ? String(editingEvent.eventYear) : '');
      setCalendarType(editingEvent.calendarType);
      setRepeatYearly(editingEvent.repeatYearly);

      // Determine remind offset
      const maxRemind = Math.max(...(editingEvent.remindDaysBefore || [3]));
      const matchedOption = reminderOptions.find((opt) => opt.value === maxRemind);
      setSelectedRemindOffset(matchedOption ? matchedOption.value : 3);
      setRemindTime(editingEvent.remindTime || '08:00');

      setChannels(editingEvent.notifyChannels || ['WEB_PUSH', 'EMAIL']);
      setNotesValue(editingEvent.notes || '');
      setFormError(null);
    } else {
      resetBlankForm();
      if (createDate) {
        setDateStr(
          `${String(createDate.day).padStart(2, '0')}/${String(createDate.month).padStart(2, '0')}`,
        );
        setDatePickerValue(
          `${createDate.year}-${String(createDate.month).padStart(2, '0')}-${String(createDate.day).padStart(2, '0')}`,
        );
        setYearStr(String(createDate.year));
      } else {
        setYearStr(String(new Date().getFullYear()));
      }
    }
  }, [createDate, editingEvent, isModalOpen]);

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

  const yearError = validateYear(yearStr, selectedEventType);
  const dateError =
    (dateStr.length === 5 && dateStr.includes('/')) || validationField === 'date'
      ? validateDateParts(dateStr, yearStr)
      : null;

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

  const availableRemindHours = isFirstReminderToday ? hoursLeftToday : AVAILABLE_REMIND_HOURS;

  // Lần nhắc đầu tiên là hôm nay và remindTime đang là giờ đã qua -> tự động chọn giờ hợp lệ kế tiếp
  useEffect(() => {
    if (
      isFirstReminderToday &&
      availableRemindHours.length > 0 &&
      availableRemindHours[0] &&
      !availableRemindHours.includes(remindTime)
    ) {
      setRemindTime(availableRemindHours[0]);
    }
  }, [isFirstReminderToday, availableRemindHours, remindTime]);

  // Luôn lấy Cấu hình thông báo mới nhất mỗi khi mở form (tạo / sửa)
  useEffect(() => {
    if (isModalOpen) {
      void dispatch(fetchNotificationSettings());
    }
  }, [dispatch, isModalOpen]);

  const handleSelectRecipient = (r: { id: number; name: string; role: string }) => {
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

    const customRelationship =
      newRecipientRelation === 'Khác'
        ? customRecipientRelation.trim()
        : (relationshipCategories[newRecipientRelation]
          ? undefined
          : newRecipientRelation);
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
      let recipientCreationErrorMessage = 'Không thể tạo hồ sơ người nhận';
      if (typeof error === 'string' && error.trim()) {
        recipientCreationErrorMessage = error;
      } else if (error instanceof Error && error.message) {
        recipientCreationErrorMessage = error.message;
      }
      setFormError(recipientCreationErrorMessage);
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

  const handleEventTypeChange = useCallback(
    (type: string) => {
      setSelectedEventType(type);
      setCustomEventType('');
      setEventTypeQuery(getEventTypeLabel(type, eventTypeOptions));
      setFormError(null);
    },
    [eventTypeOptions],
  );

  const handleAddCustomEventType = useCallback(
    (type: string) => {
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
    },
    [eventTypeOptions],
  );

  const handleSearchEventType = useCallback(
    (query: string) => {
      const existingType = findMatchingEventType(query, eventTypeOptions);
      setSelectedEventType(existingType?.id ?? '');
      setCustomEventType('');
      setEventTypeQuery(query);
      setFormError(null);
    },
    [eventTypeOptions],
  );

  const handleConfirmEnableWebPush = async () => {
    setIsSubscribingPush(true);
    try {
      const currentUserId = user?.id ? Number(user.id) : 5;
      const currentUserEmail = user?.email || 'tranghz2003@gmail.com';
      const res = await subscribeToPushNotifications(currentUserId, currentUserEmail);
      if (res.success && res.permission === 'granted') {
        setChannels((prev) => [...new Set([...prev, 'WEB_PUSH'])]);
        // Tự động bật và lưu cấu hình Web Push cho mọi lần sau
        await dispatch(updateNotificationSettingsThunk({ channelWebPush: true })).unwrap();
        setShowWebPushConfirmModal(false);
      } else {
        if (res.permission === 'denied') {
          reportValidationError(
            'channels',
            'Bạn đã từ chối nhận thông báo trình duyệt. Vui lòng bấm vào biểu tượng ổ khóa 🔒 trên thanh địa chỉ để Cho phép thông báo.',
          );
        } else if (res.error) {
          reportValidationError('channels', res.error);
        }
        setShowWebPushConfirmModal(false);
      }
    } catch {
      setShowWebPushConfirmModal(false);
    } finally {
      setIsSubscribingPush(false);
    }
  };

  const toggleChannel = async (channel: string) => {
    if (isPastNonRecurringDate) {
      return;
    }

    clearValidationError();

    if (channel === 'WEB_PUSH') {
      if (channels.includes('WEB_PUSH')) {
        // Tắt Web Push
        setChannels((prev) => prev.filter((c) => c !== 'WEB_PUSH'));
        return;
      }

      // Người dùng bấm chọn Web Push:
      // Nếu trình duyệt đã được cấp quyền và user đã bật Web Push trước đó -> Bật luôn, KHÔNG mở lại popup xin quyền
      const isAlreadyGranted =
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        Boolean(notificationSettings?.channelWebPush);

      if (isAlreadyGranted) {
        setChannels((prev) => [...new Set([...prev, 'WEB_PUSH'])]);
        return;
      }

      // Nếu trình duyệt đang chặn thông báo
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'denied'
      ) {
        reportValidationError(
          'channels',
          'Trình duyệt đang chặn thông báo. Vui lòng bấm vào biểu tượng ổ khóa 🔒 trên thanh địa chỉ để Cho phép thông báo.',
        );
        return;
      }

      // Chỉ hiển thị popup xin quyền lần đầu khi user chưa bật Web Push
      setShowWebPushConfirmModal(true);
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

  // Submit action
  const handleSave = async () => {
    if (isSavingRef.current || isCreatingRecipientRef.current || status === 'loading') {
      return;
    }

    setFormError(null);
    setValidationField(null);
    validationTargetRef.current = null;

    // 1. Validate Recipient
    if (!selectedRecipient) {
      reportValidationError(
        'recipient',
        'Vui lòng tìm và chọn người nhận (hoặc nhập tên và lưu người nhận mới)',
      );
      return;
    }

    // 2. Validate Event Type & Title
    const typeQuery = selectedEventType === 'OTHER' ? customEventType : eventTypeQuery;
    const matchedEventType = findMatchingEventType(typeQuery, eventTypeOptions);
    const resolvedEventType = matchedEventType?.id ?? selectedEventType;
    const eventType = resolvedEventType === 'OTHER' ? customEventType.trim() : resolvedEventType;

    if (!resolvedEventType) {
      reportValidationError('eventType', 'Vui lòng chọn loại sự kiện');
      return;
    }
    if (resolvedEventType === 'OTHER' && !eventType) {
      reportValidationError('customEventType', 'Vui lòng nhập loại sự kiện');
      return;
    }
    if (!titleValue.trim()) {
      reportValidationError('eventTitle', 'Vui lòng nhập tên sự kiện');
      return;
    }

    // 3. Validate Date
    const parsedDate = parseEventDate(dateStr, yearStr, resolvedEventType);
    if ('error' in parsedDate) {
      reportValidationError(
        validateYear(yearStr, resolvedEventType) ? 'year' : 'date',
        parsedDate.error,
      );
      return;
    }

    // 4. Map reminder offset to array
    const selectedRemind = reminderOptions.find((opt) => opt.value === remindOffset);
    const isNoReminder = remindOffset === -1;
    const remindDaysBefore = selectedRemind ? selectedRemind.days : [3, 1, 0];

    if (isFirstReminderToday && !isNoReminder && remindTime <= currentTimeStr) {
      reportValidationError(
        'date',
        'Khung giờ thông báo cho ngày hôm nay đã qua. Vui lòng chọn khung giờ sau thời điểm hiện tại.',
      );
      return;
    }

    if (!isNoReminder && channels.length === 0 && !isPastNonRecurringDate) {
      reportValidationError('channels', 'Vui lòng chọn ít nhất 1 kênh nhận thông báo');
      return;
    }

    let finalChannels = isNoReminder ? [] : [...channels];
    if (finalChannels.includes('WEB_PUSH') && !isPastNonRecurringDate) {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission !== 'granted') {
          const currentUserId = user?.id ? Number(user.id) : 5;
          const currentUserEmail = user?.email || 'tranghz2003@gmail.com';
          try {
            const subRes = await subscribeToPushNotifications(currentUserId, currentUserEmail);
            if (!subRes.success) {
              finalChannels = finalChannels.filter((c) => c !== 'WEB_PUSH');
              if (finalChannels.length === 0) {
                finalChannels = ['EMAIL'];
              }
            }
          } catch {
            finalChannels = finalChannels.filter((c) => c !== 'WEB_PUSH');
            if (finalChannels.length === 0) {
              finalChannels = ['EMAIL'];
            }
          }
        }
      }
    }

    const payload = {
      userId: user?.id ? Number(user.id) : 5,
      userEmail: user?.email || 'tranghz2003@gmail.com',
      recipientId: selectedRecipient.id,
      recipientNameSnapshot: selectedRecipient.name,
      recipientRelationship: selectedRecipient.role,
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
      await (editingEvent
        ? dispatch(updateEventThunk({ id: editingEvent.id, payload })).unwrap()
        : dispatch(createEventThunk(payload)).unwrap());
      props.onSuccess(editingEvent ? 'Đã cập nhật sự kiện.' : 'Đã tạo sự kiện.');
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
      !editingEvent ||
      isSavingRef.current ||
      isCreatingRecipientRef.current ||
      status === 'loading'
    ) {
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      await dispatch(deleteEventThunk(editingEvent.id)).unwrap();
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

  let recipientSubmitLabel = 'Lưu người nhận';
  if (recipientStatus === 'loading') {
    recipientSubmitLabel = 'Đang tải hồ sơ...';
  }
  if (isCreatingRecipient) {
    recipientSubmitLabel = 'Đang tạo hồ sơ...';
  }

  let eventSubmitLabel = editingEvent ? 'Lưu thay đổi' : 'Lưu sự kiện';
  if (isSaving || status === 'loading') {
    eventSubmitLabel = 'Đang lưu...';
  }
  if (isCreatingRecipient) {
    eventSubmitLabel = 'Đang tạo hồ sơ...';
  }

  if (!isModalOpen) {
    return null;
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving && !isCreatingRecipient) {
          dispatch(closeModal());
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F26]/50 p-4 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          e.stopPropagation();
        }}
        className="relative flex max-h-[92vh] min-h-0 w-full max-w-[620px] flex-col gap-4 overflow-hidden rounded-[24px] bg-white p-6 shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:p-7"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#EFECE6] pb-3.5">
          <div>
            <h2 className="text-[22px] leading-7 font-bold tracking-[-0.02em] text-[#1C1F26]">
              {editingEvent ? 'Chỉnh sửa sự kiện' : 'Thêm ngày quan trọng'}
            </h2>
            <p className="mt-0.5 text-xs text-[#5B6170]">
              {editingEvent
                ? 'Cập nhật lại thông tin ngày kỷ niệm hoặc lịch nhắc quà'
                : 'GiGi sẽ tự động nhắc nhở và chuẩn bị gợi ý quà tặng trước ngày này'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng popup"
            onClick={() => dispatch(closeModal())}
            disabled={isSaving || isCreatingRecipient}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F5F0] text-[#1C1F26] transition-colors hover:bg-[#E2DED6]"
          >
            <CloseIcon size={17} strokeWidth={2.4} />
          </button>
        </div>

        {/* Error Messages */}
        {Boolean(formError || errorMessage) && (
          <div
            role="alert"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9573D] bg-[#FCE8E2] px-4 py-2.5 text-sm font-semibold text-[#B5432C]"
          >
            <span>{formError ?? errorMessage}</span>
            {validationTargetRef.current && (
              <button
                type="button"
                onClick={() => {
                  focusValidationTarget(validationTargetRef.current);
                }}
                className="shrink-0 underline underline-offset-2"
              >
                Đi tới mục cần sửa
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain"
        >
          {/* Section 1: Người nhận (Search Input & Inline Add) */}
          <div
            ref={recipientRef}
            className="flex flex-col gap-2 rounded-[16px] border border-[#EFECE6] bg-[#FAF9F5] p-3.5"
          >
            <span className="text-[13px] font-bold text-[#1C1F26]">
              Người nhận <span className="text-[#C2321F]">*</span>
            </span>

            {/* State A: Người nhận đã được chọn */}
            {selectedRecipient && !isAddingNew && (
              <div className="flex h-[46px] items-center justify-between rounded-[12px] border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] px-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7C6B] text-[12px] font-bold text-white">
                    {selectedRecipient.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-[14px] font-bold text-[#1C1F26]">
                    {selectedRecipient.name}
                  </span>
                  <span className="text-[12px] font-semibold text-[#0A5F52]">
                    · {selectedRecipient.role}
                    {selectedRecipient.isNew ? ' (Mới)' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleChangeRecipient}
                  className="rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#5B6170] shadow-2xs transition-colors hover:text-[#0E7C6B]"
                >
                  Đổi
                </button>
              </div>
            )}

            {/* State B: Đang thêm người nhận mới (Nhập quan hệ rồi lưu) */}
            {isAddingNew && (
              <div className="flex flex-col gap-2.5 rounded-[12px] border-[1.5px] border-[#0E7C6B] bg-white p-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#1C1F26]">
                    Thêm người nhận mới:{' '}
                    <span className="font-bold text-[#0E7C6B]">{newRecipientName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingNew(false);
                    }}
                    className="text-[12px] font-semibold text-[#5B6170] hover:text-[#1C1F26]"
                  >
                    Huỷ
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex flex-1 items-center gap-2">
                    <span className="shrink-0 text-[13px] font-medium text-[#1C1F26]">
                      Mối quan hệ:
                    </span>
                    <div className="relative min-w-0 flex-1">
                      <select
                        value={newRecipientRelation}
                        onChange={(e) => {
                          setNewRecipientRelation(e.target.value);
                          setCustomRecipientRelation('');
                          setFormError(null);
                        }}
                        className="h-[38px] w-full appearance-none rounded-[10px] border border-[#C9C5BD] bg-white py-2 pr-10 pl-3 text-[13px] font-semibold text-[#1C1F26] outline-none focus:border-[#0E7C6B]"
                      >
                        {relationshipOptions.map((rel) => (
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

                  {newRecipientRelation === 'Khác' && (
                    <label className="flex w-full flex-col gap-1">
                      <span className="text-[12px] font-medium text-[#5B6170]">
                        Nhập mối quan hệ
                      </span>
                      <div className="flex h-[38px] items-center justify-between rounded-[10px] border border-[#C9C5BD] bg-white px-3 focus-within:border-[#0E7C6B]">
                        <input
                          type="text"
                          value={customRecipientRelation}
                          maxLength={maxRelationshipLength}
                          onChange={(e) => {
                            setCustomRecipientRelation(e.target.value);
                            setFormError(null);
                          }}
                          placeholder="Ví dụ: Hàng xóm"
                          className="w-full bg-transparent text-[13px] font-medium text-[#1C1F26] outline-none"
                        />
                        <span className="shrink-0 text-[11px] text-[#5B6170]">
                          {customRecipientRelation.length}/{maxRelationshipLength}
                        </span>
                      </div>
                    </label>
                  )}

                  <button
                    type="button"
                    disabled={isCreatingRecipient || recipientStatus === 'loading'}
                    onClick={handleConfirmAddNew}
                    className="inline-flex h-[38px] items-center justify-center rounded-[10px] bg-[#0E7C6B] px-4 text-[13px] font-bold text-white shadow-2xs transition-colors hover:bg-[#0A5F52] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {recipientSubmitLabel}
                  </button>
                </div>
              </div>
            )}

            {/* State C: Search Input combobox (khi chưa chọn hoặc đang tìm) */}
            {!selectedRecipient && !isAddingNew && (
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
                    value={recipientSearchText}
                    onFocus={() => {
                      setIsSearchOpen(true);
                    }}
                    onChange={(e) => {
                      setRecipientSearchText(e.target.value);
                      setIsSearchOpen(true);
                      setFormError(null);
                    }}
                    className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
                  />
                </div>

                {/* Dropdown Menu */}
                {isSearchOpen && (
                  <div className="absolute top-[50px] right-0 left-0 z-30 flex max-h-[220px] flex-col divide-y divide-[#EFECE6] overflow-y-auto rounded-[14px] border border-[#DAD6CE] bg-white shadow-xl">
                    {filteredRecipients.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          handleSelectRecipient(r);
                        }}
                        className="flex items-center justify-between px-4 py-2.5 text-left text-[14px] transition-colors hover:bg-[#E2F1EE]"
                      >
                        <span className="font-bold text-[#1C1F26]">{r.name}</span>
                        <span className="text-[12px] font-semibold text-[#5B6170]">{r.role}</span>
                      </button>
                    ))}

                    {filteredRecipients.length === 0 && recipientSearchText.trim() && (
                      <div className="px-4 py-2.5">
                        <p className="mb-2 text-[13px] text-[#5B6170]">
                          Không tìm thấy người nhận phù hợp.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            handleStartAddNew(recipientSearchText.trim());
                          }}
                          className="flex items-center gap-2 text-left text-[13px] font-bold text-[#0E7C6B] hover:text-[#0A5F52]"
                        >
                          <PlusIcon size={14} strokeWidth={2.4} />
                          <span>Thêm người nhận mới</span>
                        </button>
                      </div>
                    )}
                    {validationField === 'relationship' && formError && (
                      <span className="text-[11px] text-[#B5432C]">{formError}</span>
                    )}
                    {validationField === 'recipient' && formError && (
                      <span className="text-[11px] text-[#B5432C]">{formError}</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Tên sự kiện & Loại sự kiện */}
          <div className="flex flex-col gap-3.5">
            <label ref={titleRef} className="flex w-full flex-col gap-1">
              <span className="text-[13px] font-semibold text-[#1C1F26]">
                Tên sự kiện <span className="text-[#C2321F]">*</span>
              </span>
              <div className="flex h-[44px] min-w-0 items-center justify-between rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
                <input
                  type="text"
                  placeholder="Ví dụ: Sinh nhật mẹ, Kỷ niệm ngày cưới..."
                  value={titleValue}
                  maxLength={60}
                  onChange={(e) => {
                    setTitleValue(e.target.value);
                    clearValidationError();
                  }}
                  className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
                />
                <span className="shrink-0 pl-2 text-[11px] text-[#5B6170]">
                  {titleValue.length}/60
                </span>
              </div>
              {validationField === 'eventTitle' && formError && (
                <span className="text-[11px] text-[#B5432C]">{formError}</span>
              )}
            </label>

            <div ref={eventTypeRef} className="flex w-full flex-col gap-1">
              <label className="text-[13px] font-semibold text-[#1C1F26]">
                Loại sự kiện <span className="text-[#C2321F]">*</span>
              </label>
              <EventTypeSearch
                selectedType={selectedEventType}
                selectedCustomType={customEventType}
                options={eventTypeOptions}
                onSelect={handleEventTypeChange}
                onAddCustom={handleAddCustomEventType}
                onSearch={handleSearchEventType}
              />
              {(validationField === 'eventType' || validationField === 'customEventType') &&
                formError && <span className="text-[11px] text-[#B5432C]">{formError}</span>}
            </div>
          </div>

          {/* Section 3: Ngày + Năm + Lịch Âm/Dương */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-end gap-3">
              <label ref={dateRef} className="flex w-[150px] flex-col gap-1">
                <span className="text-[13px] font-semibold text-[#1C1F26]">
                  Ngày <span className="text-[#C2321F]">*</span>
                </span>
                <div
                  className={`flex h-[44px] items-center gap-2 rounded-[12px] border-[1.5px] bg-white px-3 focus-within:border-[#0E7C6B] ${
                    dateError ? 'border-[#D9573D]' : 'border-[#C9C5BD]'
                  }`}
                >
                  <input
                    type="text"
                    placeholder="dd/mm"
                    value={dateStr}
                    maxLength={5}
                    inputMode="numeric"
                    onChange={(e) => {
                      setDateStr(formatDateInput(e.target.value));
                      clearValidationError();
                    }}
                    className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
                  />
                  <input
                    ref={datePickerRef}
                    type="date"
                    value={datePickerValue}
                    aria-label="Chọn ngày"
                    onChange={(e) => {
                      const [year, month, day] = e.target.value.split('-');
                      if (year && month && day) {
                        setDateStr(`${day}/${month}`);
                        setYearStr(year);
                        setDatePickerValue(e.target.value);
                        setCalendarType('SOLAR');
                        clearValidationError();
                      }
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
                {dateError && <span className="text-[11px] text-[#B5432C]">{dateError}</span>}
              </label>

              <label ref={yearRef} className="flex w-[120px] flex-col gap-1">
                <span className="text-[13px] font-semibold text-[#1C1F26]">
                  {selectedEventType === 'BIRTHDAY' ? 'Năm sinh (tuỳ chọn)' : 'Năm (tuỳ chọn)'}
                </span>
                <div
                  className={`flex h-[44px] items-center rounded-[12px] border-[1.5px] bg-white px-3.5 focus-within:border-[#0E7C6B] ${
                    yearError ? 'border-[#D9573D]' : 'border-[#C9C5BD]'
                  }`}
                >
                  <input
                    type="text"
                    placeholder="yyyy"
                    value={yearStr}
                    maxLength={4}
                    inputMode="numeric"
                    onChange={(e) => {
                      setYearStr(e.target.value.replaceAll(/\D/gu, '').slice(0, 4));
                      clearValidationError();
                    }}
                    className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
                  />
                </div>
                {yearError && <span className="text-[11px] text-[#B5432C]">{yearError}</span>}
              </label>

              {/* Dương lịch / Âm lịch Selector */}
              <div className="flex min-h-[44px] flex-1 items-end justify-center gap-1.5 pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setCalendarType('SOLAR');
                  }}
                  className={`h-[42px] rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                    calendarType === 'SOLAR'
                      ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                  }`}
                >
                  Dương lịch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalendarType('LUNAR');
                  }}
                  className={`h-[42px] rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                    calendarType === 'LUNAR'
                      ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                  }`}
                >
                  Âm lịch
                </button>
              </div>
            </div>

            {/* Dynamic Real-time Lunar/Solar conversion feedback */}
            {lunarPreview && (
              <div className="mt-1 flex items-center gap-2 rounded-lg bg-[#F7F5F0] px-3 py-1.5 text-[12px] font-medium text-[#0A5F52]">
                <span>{lunarPreview}</span>
              </div>
            )}
          </div>

          {/* Section 4: Lặp lại hằng năm Switch */}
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
              aria-checked={repeatYearly}
              onClick={() => {
                setRepeatYearly(!repeatYearly);
              }}
              className={`relative inline-flex h-[24px] w-[42px] shrink-0 cursor-pointer rounded-full transition-colors ${
                repeatYearly ? 'bg-[#0E7C6B]' : 'bg-[#C9C5BD]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                  repeatYearly ? 'translate-x-[20px]' : 'translate-x-[2px]'
                } mt-[2px]`}
              />
            </button>
          </div>

          {/* Section 5: Nhắc trước & Khung giờ nhắc */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Nhắc trước (Dropdown Select) */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-[#1C1F26]">
                Nhắc trước <span className="text-[#C2321F]">*</span>
              </span>
              <div className="relative w-full min-w-0">
                <select
                  value={remindOffset}
                  disabled={isPastNonRecurringDate}
                  onChange={(e) => {
                    setSelectedRemindOffset(Number(e.target.value));
                  }}
                  className="h-[44px] w-full min-w-0 appearance-none rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white py-2 pr-12 pl-3.5 text-[14px] font-medium text-[#1C1F26] outline-none focus:border-[#0E7C6B] disabled:cursor-not-allowed disabled:bg-[#F7F5F0] disabled:text-[#8C919C]"
                >
                  {reminderOptions.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      disabled={isReminderOptionDisabled(opt.value)}
                    >
                      {opt.label}
                      {getReminderOptionNote(opt.value)}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon
                  size={16}
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#5B6170]"
                  strokeWidth={2}
                />
              </div>
              {isPastNonRecurringDate && (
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
                  value={remindTime}
                  disabled={
                    isPastNonRecurringDate ||
                    remindOffset === -1 ||
                    availableRemindHours.length === 0
                  }
                  onChange={(e) => {
                    setRemindTime(e.target.value);
                  }}
                  className="h-[44px] w-full min-w-0 appearance-none rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white py-2 pr-12 pl-3.5 text-[14px] font-medium text-[#1C1F26] outline-none focus:border-[#0E7C6B] disabled:cursor-not-allowed disabled:bg-[#F7F5F0] disabled:text-[#8C919C]"
                >
                  {availableRemindHours.length === 0 ? (
                    <option value="" disabled>
                      Không còn khung giờ hôm nay
                    </option>
                  ) : (
                    availableRemindHours.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDownIcon
                  size={16}
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#5B6170]"
                  strokeWidth={2}
                />
              </div>
              <p className="text-[11px] font-medium text-[#5B6170]">
                {remindOffset === -1
                  ? 'Không áp dụng khi chọn Không nhắc nhở'
                  : isFirstReminderToday && availableRemindHours.length === 0
                    ? 'Các khung giờ trong ngày hôm nay đã qua. Vui lòng chọn Không nhắc nhở hoặc chọn ngày khác.'
                    : isFirstReminderToday
                      ? 'Lần nhắc đầu tiên là hôm nay: chỉ hiển thị các khung giờ sau thời điểm hiện tại.'
                      : 'Hệ thống sẽ quét và gửi thông báo vào khung giờ này.'}
              </p>
            </div>
          </div>

          {/* Section 6: Kênh nhắc */}
          <div ref={channelsRef} className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#1C1F26]">
              Kênh nhận nhắc nhở {remindOffset !== -1 && <span className="text-[#C2321F]">*</span>}
            </span>
            {remindOffset === -1 ? (
              <p className="text-[12px] font-medium text-[#5B6170]">
                Đã chọn không nhắc nhở: Sự kiện sẽ chỉ lưu vào lịch cá nhân, không gửi thông báo qua
                Email hoặc Web Push.
              </p>
            ) : (
              <div className="flex gap-2">
                {[
                  { id: 'WEB_PUSH', label: 'Web Push (Trình duyệt)' },
                  { id: 'EMAIL', label: 'Email' },
                ].map((ch) => {
                  const active = channels.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={isPastNonRecurringDate}
                      onClick={() => {
                        void toggleChannel(ch.id);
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
            {validationField === 'channels' && formError && (
              <span className="text-[11px] text-[#B5432C]">{formError}</span>
            )}
            {isPastNonRecurringDate && (
              <p className="text-[11px] font-medium text-[#5B6170]">
                Ngày đã qua và không lặp hằng năm; kênh nhắc nhở không khả dụng.
              </p>
            )}
          </div>

          {/* Section 7: Ghi chú */}
          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-[#1C1F26]">
              Ghi chú thêm (tuỳ chọn)
            </span>
            <div className="flex h-[44px] items-center justify-between rounded-[12px] border-[1.5px] border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
              <input
                type="text"
                placeholder="Ghi chú sở thích, quà đã tặng các năm trước..."
                value={notesValue}
                maxLength={200}
                onChange={(e) => {
                  setNotesValue(e.target.value);
                }}
                className="w-full bg-transparent text-[14px] font-medium text-[#1C1F26] outline-none"
              />
              <span className="shrink-0 text-[11px] text-[#5B6170]">{notesValue.length}/200</span>
            </div>
          </label>

          {/* Footer Actions */}
          <div className="sticky bottom-0 z-10 -mx-6 mt-2 flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE6] bg-white px-6 pt-3.5 pb-1 sm:-mx-7 sm:px-7">
            {editingEvent && (
              <div ref={modalDeleteConfirmationRef} className="relative mr-auto">
                <button
                  type="button"
                  disabled={isSaving || isCreatingRecipient || status === 'loading'}
                  onClick={() => {
                    setIsDeleteConfirmOpen(true);
                  }}
                  className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#F0D5D0] bg-white px-5 text-[14px] font-semibold text-[#B5432C] transition-colors hover:bg-[#FCE8E2] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Xóa sự kiện
                </button>
                {isDeleteConfirmOpen && (
                  <fieldset className="absolute bottom-full left-0 z-30 mb-2 flex w-[240px] flex-col gap-2 rounded-2xl border border-[#F0D5D0] bg-white p-3 shadow-[0_8px_24px_rgba(28,31,38,0.16)]">
                    <legend className="sr-only">Xác nhận xóa {editingEvent.title}</legend>
                    <span className="text-[13px] font-semibold text-[#7C3022]">
                      Xóa sự kiện này?
                    </span>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          setIsDeleteConfirmOpen(false);
                        }}
                        className="rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1C1F26] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          void handleDeleteEvent();
                        }}
                        className="rounded-full bg-[#B5432C] px-3 py-1.5 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSaving ? 'Đang xóa...' : 'Xác nhận xóa'}
                      </button>
                    </div>
                  </fieldset>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => dispatch(closeModal())}
              disabled={isSaving || isCreatingRecipient}
              className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#C9C5BD] bg-white px-5 text-[14px] font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
            >
              Huỷ
            </button>

            <button
              type="submit"
              disabled={isSaving || isCreatingRecipient || status === 'loading'}
              className="inline-flex h-[44px] items-center justify-center gap-2 rounded-full bg-[#0E7C6B] px-5.5 text-[14px] font-bold text-white shadow-xs transition-colors hover:bg-[#0A5F52] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckIcon size={16} strokeWidth={2.4} />
              <span>{eventSubmitLabel}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Web Push Permission Request In-App Modal */}
      {showWebPushConfirmModal && (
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
              GiftMatch sẽ gửi thông báo đẩy đến trình duyệt của bạn vào đúng giờ nhắc hẹn (kể cả
              khi bạn không mở trang web) để bạn không bao giờ quên tặng quà cho những người thân
              yêu.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowWebPushConfirmModal(false);
                }}
                className="rounded-full border border-[#DAD6CE] bg-white px-4 py-2 text-xs font-bold text-[#1C1F26] transition hover:bg-[#F7F5F0]"
              >
                Để sau
              </button>
              <button
                type="button"
                disabled={isSubscribingPush}
                onClick={() => {
                  void handleConfirmEnableWebPush();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#0E7C6B] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0A5F52] disabled:opacity-60"
              >
                {isSubscribingPush ? 'Đang kích hoạt...' : 'Đồng ý & Bật thông báo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
