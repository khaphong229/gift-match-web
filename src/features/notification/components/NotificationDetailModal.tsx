'use client';

import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import type { NotificationItem } from '../types';

const formatEventDate = (value?: string | null): string | null => {
  if (!value) {
    return null;
  }
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatReminderDateTime = (value?: string | null): string | null => {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

const NotificationMetadata = ({ notification }: { notification: NotificationItem }) => {
  const eventDate = formatEventDate(notification.eventDate ?? notification.occurrenceDate);
  const reminderDateTime = formatReminderDateTime(notification.scheduledAt);
  const hasMetadata =
    [notification.recipientName, notification.eventTitle, eventDate, reminderDateTime].some(
      Boolean,
    ) || typeof notification.daysBefore === 'number';

  if (!hasMetadata) {
    return null;
  }

  return (
    <dl className="grid gap-3 rounded-2xl bg-[#FCF9F2] p-4 text-sm sm:grid-cols-2">
      {notification.recipientName && (
        <div>
          <dt className="text-xs font-semibold text-[#7D828A]">Người nhận</dt>
          <dd className="mt-1 font-bold text-[#23272D]">{notification.recipientName}</dd>
        </div>
      )}
      {notification.eventTitle && (
        <div>
          <dt className="text-xs font-semibold text-[#7D828A]">Dịp đặc biệt</dt>
          <dd className="mt-1 font-bold text-[#23272D]">{notification.eventTitle}</dd>
        </div>
      )}
      {eventDate && (
        <div>
          <dt className="text-xs font-semibold text-[#7D828A]">Ngày diễn ra</dt>
          <dd className="mt-1 font-bold text-[#23272D]">{eventDate}</dd>
        </div>
      )}
      {reminderDateTime && (
        <div>
          <dt className="text-xs font-semibold text-[#7D828A]">Thời gian nhắc</dt>
          <dd className="mt-1 font-bold text-[#23272D]">{reminderDateTime}</dd>
        </div>
      )}
      {typeof notification.daysBefore === 'number' && (
        <div>
          <dt className="text-xs font-semibold text-[#7D828A]">Mốc nhắc</dt>
          <dd className="mt-1 font-bold text-[#23272D]">
            {notification.daysBefore === 0 ? 'Đúng ngày' : `Trước ${notification.daysBefore} ngày`}
          </dd>
        </div>
      )}
    </dl>
  );
};

const NotificationUserNote = ({ note }: { note?: string | null }) => {
  const value = note?.trim();
  if (!value) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
      <h3 className="text-xs font-semibold text-[#7D828A]">Ghi chú của bạn</h3>
      <p className="mt-1 text-sm leading-6 whitespace-pre-line text-[#23272D]">{value}</p>
    </section>
  );
};

const NotificationGiftSuggestions = ({
  notification,
  onClose,
}: {
  notification: NotificationItem;
  onClose: () => void;
}) => (
  <section aria-labelledby="notification-gift-suggestions">
    <h3 id="notification-gift-suggestions" className="mb-3 text-base font-extrabold text-[#23272D]">
      Gợi ý quà tặng từ GiGi
    </h3>
    {notification.suggestedProducts && notification.suggestedProducts.length > 0 ? (
      <ul className="space-y-2">
        {notification.suggestedProducts.map((product) => (
          <li
            key={product.id}
            className="rounded-2xl border border-[#ECE6DA] bg-white transition-colors hover:border-[#EF6B5B]"
          >
            <Link
              href={`/products/${product.id}`}
              onClick={onClose}
              className="flex min-h-14 items-center justify-between gap-4 p-4"
              aria-label={`Xem chi tiết ${product.name}`}
            >
              <span className="font-semibold text-[#23272D]">{product.name}</span>
              <span className="shrink-0 text-sm font-bold text-[#D95D4C]">
                {new Intl.NumberFormat('vi-VN').format(product.price)} đ
              </span>
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <p className="rounded-2xl border border-dashed border-[#ECE6DA] bg-[#FCF9F2] p-4 text-sm text-[#7D828A]">
        Chưa có gợi ý quà cho thông báo này. GiGi sẵn sàng giúp bạn tìm món quà phù hợp.
      </p>
    )}
  </section>
);

export const NotificationDetailModal = (props: {
  notification: NotificationItem | null;
  onClose: () => void;
}) => {
  const { notification, onClose } = props;

  return (
    <Modal
      isOpen={notification !== null}
      onClose={onClose}
      title={notification?.title}
      subtitle="Chi tiết thông báo từ GiGi"
      size="md"
    >
      {notification && (
        <div className="space-y-5">
          <p className="text-sm leading-7 whitespace-pre-line text-[#4B5159]">
            {notification.body}
          </p>
          <NotificationMetadata notification={notification} />
          <NotificationUserNote note={notification.userNote} />

          {notification.category === 'REMINDER' && (
            <NotificationGiftSuggestions notification={notification} onClose={onClose} />
          )}

          {notification.actionUrl && (
            <Link
              href={notification.actionUrl}
              onClick={onClose}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D95D4C]"
            >
              {notification.actionLabel ?? 'Xem thêm'}
            </Link>
          )}
        </div>
      )}
    </Modal>
  );
};
