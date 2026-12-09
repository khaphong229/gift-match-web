'use client';

import { useEffect, useRef, useState } from 'react';
import { TrashIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
import type { Recipient } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useNow } from '../hooks/useNow';
import { deleteEventThunk, openCreateModal, openEditModal } from '../slices/calendarSlice';
import type { ReminderEvent } from '../types';
import { getRecipientBirthdayEvents } from '../utils/recipientBirthdayEvents';
import { getSpecialDates } from '../utils/specialDates';
import { getCalendarDayOffset, getCalendarMonthEvents } from '../utils/upcomingEvents';

type SidebarItem =
  | {
      kind: 'event';
      id: string;
      event: ReminderEvent;
      title: string;
      shortLabel: string;
      recipientName: string;
      day: number;
      month: number;
      daysLeft: number;
      repeatYearly: boolean;
    }
  | {
      kind: 'special';
      id: string;
      title: string;
      shortLabel: string;
      recipientNames: string[];
      day: number;
      month: number;
      daysLeft: number;
    };

const padTwo = (value: number): string => String(value).padStart(2, '0');

const formatShortVnd = (amount: number): string => {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    const formatted = Number.isInteger(millions) ? String(millions) : millions.toFixed(1);
    return `${formatted}Tr`;
  }
  if (amount >= 1000) {
    return `${Math.round(amount / 1000)}K`;
  }
  return `${amount}đ`;
};

const formatCountdown = (daysLeft: number): string => {
  if (daysLeft === 0) {
    return 'Hôm nay';
  }
  if (daysLeft === 1) {
    return 'Ngày mai';
  }
  if (daysLeft > 1) {
    return `Còn ${daysLeft} ngày`;
  }
  return `Đã qua ${Math.abs(daysLeft)} ngày`;
};

const formatEventHeadline = (item: SidebarItem): string => {
  if (item.kind === 'special') {
    return item.title;
  }
  const title = item.title.trim();
  const recipient = item.recipientName.trim();
  if (!recipient) {
    return title;
  }
  if (title.toLowerCase().includes(recipient.toLowerCase())) {
    return title;
  }
  return `${title} ${recipient}`;
};

const buildRealMetadataNote = (item: SidebarItem, recipients: Recipient[]): string => {
  if (item.kind === 'special') {
    if (item.recipientNames.length > 0) {
      return `Gợi ý cho ${item.recipientNames.slice(0, 2).join(', ')}`;
    }
    return 'Dịp lễ tặng quà';
  }

  const linkedRecipient = recipients.find((r) => Number(r.id) === item.event.recipientId);
  const realBudget = linkedRecipient?.budgetMax ?? linkedRecipient?.budgetMin;
  if (typeof realBudget === 'number' && realBudget > 0) {
    return `Ngân sách ~${formatShortVnd(realBudget)}`;
  }

  const parts: string[] = [];
  if (item.event.calendarType === 'LUNAR') {
    parts.push('Âm lịch');
  }
  if (item.event.remindDaysBefore.length > 0) {
    parts.push(`Nhắc trước ${item.event.remindDaysBefore.join(', ')} ngày`);
  } else if (item.repeatYearly) {
    parts.push('Lặp hằng năm');
  }

  return parts.length > 0 ? parts.join(' · ') : 'Nhắc lịch tự động';
};

const buildSuggestCta = (
  activeItem: SidebarItem,
  recipients: Recipient[],
): { label: string; href: string } => {
  if (activeItem.kind === 'event' && activeItem.event.recipientId > 0) {
    const targetName = activeItem.recipientName.trim() || activeItem.title.trim();
    return {
      label: `Gợi ý quà cho ${targetName} →`,
      href: `/goi-y-qua?recipientId=${activeItem.event.recipientId}`,
    };
  }

  if (activeItem.kind === 'special' && activeItem.recipientNames.length > 0) {
    const [firstName] = activeItem.recipientNames;
    const matchedRecipient = recipients.find((r) => r.name === firstName);
    if (matchedRecipient) {
      return {
        label: `Gợi ý quà cho ${matchedRecipient.name} →`,
        href: `/goi-y-qua?recipientId=${matchedRecipient.id}`,
      };
    }
  }

  return {
    label: `Gợi ý quà dịp ${activeItem.shortLabel} →`,
    href: `/goi-y-qua?q=${encodeURIComponent(activeItem.shortLabel)}`,
  };
};

/**
 * Cột Sự kiện tháng theo Figma `11:2545`: liệt kê toàn bộ dịp của tháng đang xem,
 * đồng bộ chọn thẻ để cập nhật nút `"Gợi ý quà cho ... →"` và giữ đủ thao tác Sửa / Xóa.
 *
 * @param props - Khóa dịp đang chọn, hàm chọn dịp và callback thông báo xóa thành công.
 * @returns Thẻ cột phải danh sách sự kiện tháng kèm CTA nối sang luồng gợi ý quà.
 */
export const UpcomingEventsSidebar = (props: {
  selectedItemKey: string | null;
  onSelectItem: (key: string) => void;
  onSuccess: (message: string) => void;
}) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const upcomingEvents = useAppSelector((state) => state.calendar.upcomingEvents);
  const recipients = useAppSelector((state) => state.recipient.items);
  const selectedMonth = useAppSelector((state) => state.calendar.selectedMonth);
  const selectedYear = useAppSelector((state) => state.calendar.selectedYear);
  const todayYear = useNow(60_000).getFullYear();

  const [deletingEventIds, setDeletingEventIds] = useState<Set<number>>(() => new Set());
  const deletingEventIdsRef = useRef(new Set<number>());
  const [confirmingDeleteEventId, setConfirmingDeleteEventId] = useState<number | null>(null);
  const deleteTooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        confirmingDeleteEventId === null ||
        deletingEventIdsRef.current.has(confirmingDeleteEventId) ||
        (event.target instanceof Node && deleteTooltipRef.current?.contains(event.target))
      ) {
        return;
      }

      setConfirmingDeleteEventId(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [confirmingDeleteEventId]);

  const eventsById = new Map<number, ReminderEvent>();
  for (const event of [...events, ...upcomingEvents]) {
    eventsById.set(event.id, event);
  }
  const manualList = [...eventsById.values()];
  const profileBirthdays = getRecipientBirthdayEvents(recipients, selectedYear, manualList);
  for (const bday of profileBirthdays) {
    eventsById.set(bday.id, bday);
  }
  const allUserEvents = [...eventsById.values()];

  const userEvents: SidebarItem[] = getCalendarMonthEvents(
    allUserEvents,
    selectedMonth,
    selectedYear,
  ).map(({ event, daysLeft, solarDay, solarMonth }) => ({
    kind: 'event',
    id: `event-${event.id}`,
    event,
    title: event.title,
    shortLabel: event.recipientNameSnapshot.trim() || event.title.trim(),
    recipientName: event.recipientNameSnapshot,
    day: solarDay,
    month: solarMonth,
    daysLeft,
    repeatYearly: event.repeatYearly,
  }));

  const specialEvents: SidebarItem[] = getSpecialDates(selectedYear, recipients)
    .filter((specialDate) => specialDate.month === selectedMonth)
    .map((specialDate) => ({
      kind: 'special',
      id: specialDate.id,
      title: specialDate.title,
      shortLabel: specialDate.calendarLabel,
      recipientNames: specialDate.recipientNames,
      day: specialDate.day,
      month: specialDate.month,
      daysLeft: getCalendarDayOffset(specialDate.day, specialDate.month, selectedYear),
    }));

  const items = [...userEvents, ...specialEvents].toSorted((a, b) => {
    if (a.daysLeft < 0 !== b.daysLeft < 0) {
      return a.daysLeft < 0 ? 1 : -1;
    }
    return a.daysLeft < 0 ? b.daysLeft - a.daysLeft : a.daysLeft - b.daysLeft;
  });

  const activeItem =
    items.find((item) => item.id === props.selectedItemKey) ??
    items.find((item) => item.daysLeft >= 0) ??
    items[0] ??
    null;

  const handleConfirmDelete = async (id: number) => {
    if (deletingEventIdsRef.current.has(id)) {
      return;
    }

    deletingEventIdsRef.current.add(id);
    setDeletingEventIds(new Set(deletingEventIdsRef.current));
    try {
      await dispatch(deleteEventThunk(id)).unwrap();
      props.onSuccess('Đã xóa sự kiện.');
    } catch {
      // Lỗi đã được lưu trong calendar slice để hiển thị InlineAlert.
    } finally {
      deletingEventIdsRef.current.delete(id);
      setDeletingEventIds(new Set(deletingEventIdsRef.current));
      setConfirmingDeleteEventId(null);
    }
  };

  const cta = activeItem ? buildSuggestCta(activeItem, recipients) : null;

  return (
    <aside className="flex flex-col">
      <div className="flex flex-col gap-3.5 rounded-[24px] border border-gm-outline bg-white p-5 shadow-gm-card-sm sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <h2 className="text-lg leading-6 font-bold tracking-tight text-gm-ink">
              Sự kiện tháng {selectedMonth}
            </h2>
            {selectedYear !== todayYear && (
              <span className="text-sm font-semibold text-gm-ink-muted tabular-nums">
                ({selectedYear})
              </span>
            )}
          </div>
          {items.length > 0 && <Badge variant="neutral">{`${items.length} dịp`}</Badge>}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gm-outline bg-gm-canvas px-4 py-6 text-center">
            <p className="text-sm font-medium text-gm-ink-muted">
              Chưa có dịp tặng quà nào trong tháng {selectedMonth}.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                dispatch(openCreateModal({ day: 1, month: selectedMonth, year: selectedYear }));
              }}
            >
              + Thêm dịp mới
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {items.map((item, index) => {
                const isSelected = activeItem?.id === item.id;
                const isPast = item.daysLeft < 0;
                const headline = `${padTwo(item.day)}/${padTwo(item.month)} • ${formatEventHeadline(item)}`;
                const countdown = formatCountdown(item.daysLeft);
                const metaNote = buildRealMetadataNote(item, recipients);
                const isDeleting = item.kind === 'event' && deletingEventIds.has(item.event.id);
                const isConfirmingDelete =
                  item.kind === 'event' && confirmingDeleteEventId === item.event.id;
                const isBusy = deletingEventIds.size > 0 || isConfirmingDelete;

                let cardSurfaceClass = 'border-transparent bg-gm-canvas hover:border-gm-outline';
                if (isSelected) {
                  cardSurfaceClass = 'border-gm-primary bg-gm-primary-soft';
                }

                return (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${cardSurfaceClass} ${
                      isPast && !isSelected ? 'opacity-75' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        props.onSelectItem(item.id);
                      }}
                      className="min-w-0 flex-1 cursor-pointer text-left focus:outline-hidden"
                    >
                      <p className="text-[15px] leading-[22px] font-bold text-gm-ink">{headline}</p>
                      <p
                        className={`mt-1 text-xs leading-[18px] font-semibold ${
                          isSelected && !isPast ? 'text-gm-primary-ink' : 'text-gm-ink-muted'
                        }`}
                      >
                        {`${countdown} · ${metaNote}`}
                      </p>
                    </button>

                    {item.kind === 'event' && (
                      <div className="flex shrink-0 items-center gap-1 pt-0.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            dispatch(openEditModal(item.event));
                          }}
                          title="Chỉnh sửa sự kiện"
                          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-white px-3 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:text-gm-primary-ink disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Sửa
                        </button>

                        {item.event.id > 0 && (
                          <div
                            ref={isConfirmingDelete ? deleteTooltipRef : null}
                            className="relative"
                          >
                            <button
                              type="button"
                              aria-label="Xóa sự kiện"
                              aria-expanded={isConfirmingDelete}
                              aria-controls={`delete-tooltip-${item.event.id}`}
                              disabled={isBusy}
                              onClick={() => {
                                setConfirmingDeleteEventId(item.event.id);
                              }}
                              title="Xóa sự kiện"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted transition-colors hover:bg-white hover:text-gm-primary-ink disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <TrashIcon size={14} />
                            </button>

                            {isConfirmingDelete && (
                              <fieldset
                                id={`delete-tooltip-${item.event.id}`}
                                className={`absolute right-0 z-30 flex w-[228px] flex-col gap-2 rounded-2xl border border-gm-primary-soft bg-white p-3 shadow-[0_8px_24px_rgba(28,31,38,0.16)] ${
                                  index === 0 ? 'top-full mt-2' : 'bottom-full mb-2'
                                }`}
                              >
                                <legend className="sr-only">Xác nhận xóa {item.title}</legend>
                                <span className="text-xs font-semibold text-gm-primary-ink">
                                  Xóa sự kiện này?
                                </span>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      setConfirmingDeleteEventId(null);
                                    }}
                                    className="cursor-pointer rounded-full border border-gm-outline bg-white px-3 py-1.5 text-xs font-semibold text-gm-ink disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      void handleConfirmDelete(item.event.id);
                                    }}
                                    className="cursor-pointer rounded-full bg-gm-primary-ink px-3 py-1.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {isDeleting ? 'Đang xóa...' : 'Xóa'}
                                  </button>
                                </div>
                              </fieldset>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {cta && (
              <Button href={cta.href} variant="primary" size="md" fullWidth className="mt-1">
                {cta.label}
              </Button>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
