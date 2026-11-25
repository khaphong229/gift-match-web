'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { PlusIcon } from '@/components/icons';
import { SuccessToast } from '@/components/ui';
import { fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  clearError,
  fetchEvents,
  fetchUpcomingEvents,
  openCreateModal,
} from '../slices/calendarSlice';
import { CalendarView } from './CalendarView';
import { EventFormModal } from './EventFormModal';
import { UpcomingEventsSidebar } from './UpcomingEventsSidebar';

export const CalendarPageClient = () => {
  const t = useTranslations('CalendarPage');
  const dispatch = useAppDispatch();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const calendarError = useAppSelector((state) => state.calendar.errorMessage);
  const calendarRefreshKey = useAppSelector((state) => state.calendar.refreshKey);
  const recipientError = useAppSelector((state) => state.recipient.errorMessage);
  const user = useAppSelector((state) => state.auth.user);
  const currentUserId = user?.id ? Number(user.id) : 5;
  const errors = [calendarError, recipientError].filter((error): error is string => Boolean(error));

  useEffect(() => {
    void dispatch(fetchEvents({ userId: currentUserId }));
    void dispatch(fetchUpcomingEvents(currentUserId));
  }, [calendarRefreshKey, currentUserId, dispatch]);

  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  const handleOpenCreate = () => {
    dispatch(openCreateModal());
  };

  const handleRetry = () => {
    dispatch(clearError());
    void dispatch(fetchEvents({ userId: currentUserId }));
    void dispatch(fetchUpcomingEvents(currentUserId));
    void dispatch(fetchRecipients());
  };
  const closeToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-100px)] w-full max-w-[1600px] flex-col gap-4 px-4 py-5 sm:px-6 lg:h-[calc(100dvh-100px)] lg:min-h-0 lg:px-[30px]">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-[#1C1F26] sm:text-[28px]">
            {t('title')}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#5B6170] sm:text-sm">{t('subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex h-[42px] items-center justify-center gap-2 rounded-full border border-[#DAD6CE] bg-[#0E7C6B] px-5 text-[14px] font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all hover:bg-[#0A5F52]"
        >
          <PlusIcon size={16} strokeWidth={2.4} />
          <span>{t('add_event_button')}</span>
        </button>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9573D] bg-[#FCE8E2] px-4 py-2.5 text-sm font-semibold text-[#B5432C]"
        >
          <span>{errors.join(' · ')}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="shrink-0 underline underline-offset-2"
          >
            Thử tải lại
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[1fr_360px]">
        {/* Left Column: Month Calendar View */}
        <CalendarView />

        {/* Right Column: Upcoming Events List */}
        <UpcomingEventsSidebar onSuccess={setToastMessage} />
      </div>

      {/* Event Create / Edit Modal */}
      <EventFormModal onSuccess={setToastMessage} />
      {toastMessage && <SuccessToast message={toastMessage} onClose={closeToast} />}
    </div>
  );
};
