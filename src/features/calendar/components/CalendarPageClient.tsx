'use client';

import { useEffect, useState } from 'react';
import { PlusIcon } from '@/components/icons';
import { Button, InlineAlert, toast } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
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

const showSuccess = (message: string) => {
  toast.success('Thành công', { message });
};

/**
 * Trang Lịch nhắc dịp đặc biệt (`/lich`, Figma `11:2411`) kết hợp bảng lịch tháng Âm/Dương
 * và cột Sự kiện tháng kèm nút nối thẳng sang luồng gợi ý quà GiGi.
 *
 * @returns Giao diện 2 cột cân đối không cuộn lồng nhau.
 */
export const CalendarPageClient = () => {
  const dispatch = useAppDispatch();
  const calendarError = useAppSelector((state) => state.calendar.errorMessage);
  const calendarRefreshKey = useAppSelector((state) => state.calendar.refreshKey);
  const recipientError = useAppSelector((state) => state.recipient.errorMessage);
  const user = useAppSelector((state) => state.auth.user);
  const currentUserId = user?.id ? Number(user.id) : 5;
  const errors = [calendarError, recipientError].filter((error): error is string => Boolean(error));

  const [selectedItemKey, setSelectedItemKey] = useState<string | null>(null);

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

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Header 1 hàng gọn theo Figma 11:2449 */}
      <UserPageHeader
        title="Lịch nhắc dịp đặc biệt"
        actions={
          <Button
            variant="primary"
            size="md"
            leftIcon={<PlusIcon size={16} strokeWidth={2.4} />}
            onClick={handleOpenCreate}
          >
            Thêm dịp mới
          </Button>
        }
      />

      {errors.length > 0 && (
        <InlineAlert
          variant="error"
          message={errors.join(' · ')}
          actionLabel="Thử tải lại"
          onActionClick={handleRetry}
        />
      )}

      {/* Bố cục 2 cột cân đối không cuộn lồng nhau (Figma 11:2453) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CalendarView selectedItemKey={selectedItemKey} onSelectItem={setSelectedItemKey} />
        </div>

        <div className="lg:col-span-5">
          <UpcomingEventsSidebar
            selectedItemKey={selectedItemKey}
            onSelectItem={setSelectedItemKey}
            onSuccess={showSuccess}
          />
        </div>
      </div>

      {/* Modal tạo / chỉnh sửa sự kiện SVC-4 */}
      <EventFormModal onSuccess={showSuccess} />
    </div>
  );
};
