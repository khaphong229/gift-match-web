'use client';

/**
 * RecipientCard — Hiển thị thông tin tóm tắt của 1 người nhận quà.
 *
 * Component này nhận recipient data và callbacks từ parent (RecipientList).
 * Không tự dispatch Redux action — logic đó thuộc về parent.
 */

import { useTranslations } from 'next-intl';
import type { Recipient } from '../types';

/** Map mối quan hệ sang emoji để hiển thị trực quan */
const RELATIONSHIP_EMOJI: Record<Recipient['relationship'], string> = {
  friend: '👫',
  family: '👨‍👩‍👧',
  colleague: '💼',
  teacher: '📚',
  other: '🤝',
};

type RecipientCardProps = {
  /** Dữ liệu người nhận quà */
  recipient: Recipient;
  /** Callback khi user chọn người nhận này */
  onSelect: (id: string) => void;
  /** Callback khi user muốn xóa người nhận này */
  onDelete: (id: string) => void;
  /** Có đang được chọn không — ảnh hưởng đến style */
  isSelected?: boolean;
};

/**
 * Card hiển thị thông tin một người nhận.
 * Hỗ trợ trạng thái selected với border highlight.
 *
 * @param props - Component props bao gồm recipient data và callbacks.
 * @returns Card element hiển thị thông tin người nhận.
 */
export const RecipientCard = (props: RecipientCardProps) => {
  const t = useTranslations('Recipient');
  const emoji = RELATIONSHIP_EMOJI[props.recipient.relationship];

  return (
    <div
      className={[
        'rounded-xl border p-4 transition-all duration-200',
        props.isSelected
          ? 'border-blue-500 bg-blue-50 shadow-sm'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md',
      ].join(' ')}
    >
      {/* Header: emoji + tên + badge mối quan hệ */}
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            props.onSelect(props.recipient.id);
          }}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus:outline-none"
        >
          <span className="text-2xl" aria-hidden="true">
            {emoji}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900">{props.recipient.name}</p>
            <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
              {props.recipient.customRelationship ??
                t(`relationship_${props.recipient.relationship}`)}
            </span>
          </div>
        </button>

        {/* Nút xóa — stopPropagation để không trigger onSelect */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            // TODO: [Team] Thêm dialog xác nhận trước khi xóa
            props.onDelete(props.recipient.id);
          }}
          aria-label={t('delete_label', { name: props.recipient.name })}
          className="shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 focus:ring-2 focus:ring-red-400 focus:outline-none"
        >
          {/* Icon thùng rác đơn giản bằng SVG */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="size-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </div>

      {/* Ngày sinh (nếu có) */}
      {props.recipient.birthday && (
        <p className="mt-2 text-sm text-gray-500">
          🎂 {t('birthday_label')}: {props.recipient.birthday}
        </p>
      )}

      {/* Ghi chú (nếu có) */}
      {props.recipient.notes && (
        <p className="mt-1 line-clamp-2 text-sm text-gray-500">📝 {props.recipient.notes}</p>
      )}
    </div>
  );
};
