'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SettingsIcon, SparkleIcon, TrashIcon } from '@/components/icons';
import {
  fetchNotificationSettings,
  openSettingsModal,
} from '@/features/notification/slices/notificationSlice';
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
      day: number;
      month: number;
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

export const UpcomingEventsSidebar = (props: { onSuccess: (message: string) => void }) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const upcomingEvents = useAppSelector((state) => state.calendar.upcomingEvents);
  const recipients = useAppSelector((state) => state.recipient.items);
  const selectedMonth = useAppSelector((state) => state.calendar.selectedMonth);
  const selectedYear = useAppSelector((state) => state.calendar.selectedYear);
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
        day: specialDate.day,
        month: specialDate.month,
        daysLeft: getCalendarDayOffset(specialDate.day, specialDate.month, selectedYear),
      }));

    return [...userEvents, ...specialEvents].toSorted((a, b) => {
      if (a.daysLeft < 0 !== b.daysLeft < 0) {
        return a.daysLeft < 0 ? 1 : -1;
      }
      return a.daysLeft < 0 ? b.daysLeft - a.daysLeft : a.daysLeft - b.daysLeft;
    });
  }, [allUserEvents, recipients, selectedMonth, selectedYear]);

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
      // The rejected thunk updates the calendar error shown on the page.
    } finally {
      deletingEventIdsRef.current.delete(id);
      setDeletingEventIds(new Set(deletingEventIdsRef.current));
      setConfirmingDeleteEventId(null);
    }
  };

  const handleEdit = (event: ReminderEvent) => {
    dispatch(openEditModal(event));
  };

  const handleOpenSettings = () => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  };

  return (
    <aside className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] leading-6 font-bold tracking-[-0.02em] text-[#1C1F26]">
            Sắp tới
          </h2>
          <button
            type="button"
            onClick={handleOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-[#F7F6F2] px-3 py-1.5 text-[12px] font-bold text-[#1C1F26] shadow-xs transition hover:border-[#0E7C6B] hover:bg-[#E2F1EE] hover:text-[#0E7C6B]"
            title="Cài đặt thông báo & kênh nhắc nhở"
          >
            <SettingsIcon size={13} />
            <span>Cài đặt nhắc</span>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <p className="text-sm font-medium text-[#5B6170]">
              Chưa có sự kiện nào trong tháng này.
            </p>
            <button
              type="button"
              onClick={handleOpenSettings}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] hover:underline"
            >
              <SettingsIcon size={13} />
              <span>Cấu hình thông báo nhắc nhở</span>
            </button>
          </div>
        ) : (
          <div className="flex max-h-[calc(100vh-250px)] flex-col divide-y divide-[#EFECE6] overflow-y-auto pr-1">
            {items.map((item, index) => {
              const monthLabel = `THG ${item.month}`;
              const dayStr = String(item.day).padStart(2, '0');
              const daysLeftText = getDaysLeftText(item);
              const isDeleting = item.kind === 'event' && deletingEventIds.has(item.event.id);
              const isConfirmingDelete =
                item.kind === 'event' && confirmingDeleteEventId === item.event.id;
              const isBusy = deletingEventIds.size > 0 || isConfirmingDelete;

              return (
                <div key={item.id} className="group py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    {/* Calendar Mini Card */}
                    <div className="w-[60px] shrink-0 overflow-hidden rounded-[16px] border border-[#DAD6CE] bg-white text-center shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]">
                      <div className="border-b border-[#DAD6CE] bg-[#8FD3C7] text-[11px] leading-5 font-bold tracking-[0.08em] text-[#1C1F26]">
                        {monthLabel}
                      </div>
                      <div className="text-[26px] leading-9 font-bold text-[#1C1F26]">{dayStr}</div>
                    </div>

                    {/* Event Details */}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {item.kind === 'event' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            handleEdit(item.event);
                          }}
                          title="Bấm để chỉnh sửa sự kiện"
                          className="text-left text-[15px] leading-[21px] font-bold break-words text-[#1C1F26] transition-colors hover:text-[#0E7C6B] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {item.recipientName || item.title}
                        </button>
                      ) : (
                        <span className="text-[15px] leading-[21px] font-bold break-words text-[#1C1F26]">
                          {item.title}
                        </span>
                      )}
                      <div className="text-[13px] leading-[18px] font-semibold break-words text-[#5B6170]">
                        {item.kind === 'special'
                          ? `${item.recipientName ? `Dành cho: ${item.recipientName} · ` : ''}${daysLeftText}`
                          : `${item.title.includes('Sinh nhật') ? 'Sinh nhật' : item.title} · ${daysLeftText}`}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {item.kind === 'event' && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          href={`/trang-chu?recipientId=${item.event.recipientId}`}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-full bg-[#0E7C6B] px-3 text-[12px] font-bold text-white shadow-sm transition-colors hover:bg-[#0A5F52]"
                          title="Gợi ý quà tặng cho dịp này"
                        >
                          <SparkleIcon size={12} />
                          <span>Gợi ý</span>
                        </Link>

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
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#7C8293] opacity-0 transition-all group-hover:opacity-100 hover:bg-[#FCE8E2] hover:text-[#B5432C] disabled:cursor-not-allowed disabled:opacity-60"
                              title="Xóa sự kiện"
                            >
                              <TrashIcon size={14} />
                            </button>
                            {isConfirmingDelete && (
                              <fieldset
                                id={`delete-tooltip-${item.event.id}`}
                                className={`absolute right-0 z-30 flex w-[228px] flex-col gap-2 rounded-2xl border border-[#F0D5D0] bg-white p-3 shadow-[0_8px_24px_rgba(28,31,38,0.16)] ${
                                  index === 0 ? 'top-full mt-2' : 'bottom-full mb-2'
                                }`}
                              >
                                <legend className="sr-only">Xác nhận xóa {item.title}</legend>
                                <span className="text-[12px] font-semibold text-[#7C3022]">
                                  Xóa sự kiện này?
                                </span>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      setConfirmingDeleteEventId(null);
                                    }}
                                    className="rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1C1F26] disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      void handleConfirmDelete(item.event.id);
                                    }}
                                    className="rounded-full bg-[#B5432C] px-3 py-1.5 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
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
                </div>
              );
            })}
          </div>
        )}

        {items.length > 0 && (
          <div className="border-t border-[#EFECE6] pt-3 text-center">
            <button
              type="button"
              onClick={handleOpenSettings}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#5B6170] transition-colors hover:text-[#0E7C6B]"
            >
              <SettingsIcon size={13} />
              <span>Tùy chỉnh kênh nhận & mốc ngày nhắc</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
