'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppIcon, MoreVerticalIcon } from '@/components/icons';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { deleteEventThunk, openEditModal } from '../slices/calendarSlice';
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
      recipientName: string;
      recipientIds: string[];
      day: number;
      month: number;
      year: number;
      daysLeft: number;
    };

const getDaysLeftText = (item: SidebarItem) => {
  if (item.daysLeft > 0) {
    return `còn ${item.daysLeft} ngày`;
  }
  if (item.daysLeft === 0) {
    return 'hôm nay';
  }
  if (item.kind === 'event') {
    const annualNote = item.repeatYearly ? 'lặp hằng năm' : 'không nhắc';
    return `đã qua ${Math.abs(item.daysLeft)} ngày · ${annualNote}`;
  }
  return `đã qua ${Math.abs(item.daysLeft)} ngày`;
};

const getGiftSuggestionHref = (event: ReminderEvent) => {
  const occasionByType: Record<string, string> = {
    BIRTHDAY: 'Sinh nhật',
    ANNIVERSARY: 'Kỷ niệm',
    WORK_ANNIVERSARY: 'Kỷ niệm',
  };
  const params = new URLSearchParams({
    recipientId: String(event.recipientId),
    occasion: occasionByType[event.eventType] ?? event.title,
    occasionDate: event.nextOccurrenceSolar,
    eventTitle: event.title,
  });
  return `/goi-y-qua?${params.toString()}`;
};

const getSpecialGiftSuggestionHref = (item: Extract<SidebarItem, { kind: 'special' }>) => {
  const params = new URLSearchParams({
    occasion: item.title,
    occasionDate: `${item.year}-${String(item.month).padStart(2, '0')}-${String(item.day).padStart(2, '0')}`,
    eventTitle: item.title,
  });
  if (item.recipientIds.length === 1 && item.recipientIds[0]) {
    params.set('recipientId', item.recipientIds[0]);
  }
  return `/goi-y-qua?${params.toString()}`;
};

export const UpcomingEventsSidebar = (props: { onSuccess: (message: string) => void }) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const upcomingEvents = useAppSelector((state) => state.calendar.upcomingEvents);
  const recipients = useAppSelector((state) => state.recipient.items);
  const selectedMonth = useAppSelector((state) => state.calendar.selectedMonth);
  const selectedYear = useAppSelector((state) => state.calendar.selectedYear);
  const [deletingEventIds, setDeletingEventIds] = useState<Set<number>>(() => new Set());
  const deletingEventIdsRef = useRef(new Set<number>());
  const [openMenuEventId, setOpenMenuEventId] = useState<number | null>(null);
  const eventMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        openMenuEventId === null ||
        (event.target instanceof Node && eventMenuRef.current?.contains(event.target))
      ) {
        return;
      }

      setOpenMenuEventId(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuEventId(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuEventId]);

  const allUserEvents = useMemo(() => {
    const eventsById = new Map<number, ReminderEvent>();
    for (const event of [...events, ...upcomingEvents]) {
      eventsById.set(event.id, event);
    }
    const manualList = [...eventsById.values()];
    const profileBirthdays = getRecipientBirthdayEvents(recipients, selectedYear, manualList);
    for (const bday of profileBirthdays) {
      eventsById.set(bday.id, bday);
    }
    return [...eventsById.values()];
  }, [events, upcomingEvents, recipients, selectedYear]);
  const items = useMemo<SidebarItem[]>(() => {
    const userEvents: SidebarItem[] = getCalendarMonthEvents(
      allUserEvents,
      selectedMonth,
      selectedYear,
    ).map(({ event, daysLeft }) => ({
      kind: 'event',
      id: `event-${event.id}`,
      event,
      title: event.title,
      recipientName: event.recipientNameSnapshot,
      day: event.eventDay,
      month: event.eventMonth,
      daysLeft,
      repeatYearly: event.repeatYearly,
    }));
    const specialEvents: SidebarItem[] = getSpecialDates(selectedYear, recipients)
      .filter((specialDate) => specialDate.month === selectedMonth)
      .map((specialDate) => ({
        kind: 'special',
        id: specialDate.id,
        title: specialDate.title,
        recipientName: specialDate.recipientNames.join(', '),
        recipientIds: recipients
          .filter((recipient) => specialDate.recipientNames.includes(recipient.name))
          .map((recipient) => recipient.id),
        day: specialDate.day,
        month: specialDate.month,
        year: specialDate.year,
        daysLeft: getCalendarDayOffset(specialDate.day, specialDate.month, selectedYear),
      }));

    return [...userEvents, ...specialEvents].toSorted((a, b) => {
      if (a.daysLeft < 0 !== b.daysLeft < 0) {
        return a.daysLeft < 0 ? 1 : -1;
      }
      return a.daysLeft < 0 ? b.daysLeft - a.daysLeft : a.daysLeft - b.daysLeft;
    });
  }, [allUserEvents, recipients, selectedMonth, selectedYear]);

  const handleDelete = async (id: number) => {
    if (deletingEventIdsRef.current.has(id)) {
      return;
    }

    deletingEventIdsRef.current.add(id);
    setDeletingEventIds(new Set(deletingEventIdsRef.current));
    try {
      await dispatch(deleteEventThunk(id)).unwrap();
      props.onSuccess('Đã xóa sự kiện.');
    } catch {
      // The rejected thunk updates the calendar error shown on the page.
    } finally {
      deletingEventIdsRef.current.delete(id);
      setDeletingEventIds(new Set(deletingEventIdsRef.current));
      setOpenMenuEventId(null);
    }
  };

  const handleEdit = (event: ReminderEvent) => {
    dispatch(openEditModal(event));
  };

  return (
    <aside className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-6 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] leading-6 font-bold tracking-[-0.02em] text-[#23272D]">
            Sắp tới
          </h2>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <p className="text-sm font-medium text-[#7D828A]">
              Chưa có sự kiện nào trong tháng này.
            </p>
          </div>
        ) : (
          <div className="flex max-h-[calc(100vh-250px)] flex-col divide-y divide-[#F3EFE6] overflow-y-auto pr-1">
            {items.map((item, index) => {
              const monthLabel = `THG ${item.month}`;
              const dayStr = String(item.day).padStart(2, '0');
              const daysLeftText = getDaysLeftText(item);
              const isDeleting = item.kind === 'event' && deletingEventIds.has(item.event.id);
              const isMenuOpen = item.kind === 'event' && openMenuEventId === item.event.id;
              const isBusy = deletingEventIds.size > 0;

              return (
                <div key={item.id} className="group py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    {/* Calendar Mini Card */}
                    <div className="w-[60px] shrink-0 overflow-hidden rounded-[16px] border border-[#ECE6DA] bg-white text-center shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]">
                      <div className="border-b border-[#ECE6DA] bg-[#FDE8E1] text-[11px] leading-5 font-bold tracking-[0.08em] text-[#23272D]">
                        {monthLabel}
                      </div>
                      <div className="text-[26px] leading-9 font-bold text-[#23272D]">{dayStr}</div>
                    </div>

                    {/* Event Details */}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-left text-[15px] leading-[21px] font-bold break-words text-[#23272D]">
                        {item.recipientName || item.title}
                      </span>
                      <div className="text-[13px] leading-[18px] font-semibold break-words text-[#7D828A]">
                        {item.kind === 'special'
                          ? `${item.recipientName ? `Dành cho: ${item.recipientName} · ` : ''}${daysLeftText}`
                          : `${item.title.includes('Sinh nhật') ? 'Sinh nhật' : item.title} · ${daysLeftText}`}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {item.kind === 'event' && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          href={getGiftSuggestionHref(item.event)}
                          className="inline-flex h-8 items-center justify-center rounded-full bg-[#FDE8E1] px-3 text-[12px] font-bold text-[#D95D4C] transition-colors hover:bg-[#EF6B5B] hover:text-white"
                        >
                          Gợi ý
                        </Link>
                        {item.event.id > 0 && (
                          <div ref={isMenuOpen ? eventMenuRef : null} className="relative">
                            <button
                              type="button"
                              aria-label={`Tùy chọn ${item.title}`}
                              aria-expanded={isMenuOpen}
                              aria-controls={`event-menu-${item.event.id}`}
                              disabled={isBusy}
                              onClick={() => {
                                setOpenMenuEventId(isMenuOpen ? null : item.event.id);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#7D828A] transition-all hover:bg-[#FDE8E1] hover:text-[#D95D4C] disabled:cursor-not-allowed disabled:opacity-60"
                              title="Tùy chọn sự kiện"
                            >
                              <MoreVerticalIcon size={16} />
                            </button>
                            {isMenuOpen && (
                              <div
                                id={`event-menu-${item.event.id}`}
                                className={`absolute right-0 z-30 flex w-36 flex-col rounded-xl border border-[#ECE6DA] bg-white p-1.5 shadow-[0_8px_24px_rgba(28,31,38,0.16)] ${
                                  index === 0 ? 'top-full mt-2' : 'bottom-full mb-2'
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setOpenMenuEventId(null);
                                    handleEdit(item.event);
                                  }}
                                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-semibold text-[#23272D] transition-colors hover:bg-[#FCF9F2] disabled:opacity-60"
                                >
                                  <AppIcon name="edit" size={14} />
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => {
                                    void handleDelete(item.event.id);
                                  }}
                                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-semibold text-[#C83E3B] transition-colors hover:bg-[#FEF2F2] disabled:opacity-60"
                                >
                                  <AppIcon name="trash" size={14} />
                                  {isDeleting ? 'Đang xóa...' : 'Xóa'}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {item.kind === 'special' && (
                      <Link
                        href={getSpecialGiftSuggestionHref(item)}
                        className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#EF6B5B] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#D95D4C]"
                      >
                        Gợi ý
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
