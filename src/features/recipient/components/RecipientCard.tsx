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
const RELATIONSHIP_EMOJI: Record<string, string> = {
  friend: '👫',
  family: '👨‍👩‍👧',
  colleague: '💼',
  teacher: '📚',
  other: '🤝',
  mother: '👩‍👧',
  father: '👨‍👧',
  parent: '👨‍👩‍👧',
  lover: '❤️',
  partner: '🤝',
  boss: '👔',
  child: '👶',
  MOTHER: '👩‍👧',
  FATHER: '👨‍👧',
  PARENT: '👨‍👩‍👧',
  LOVER: '❤️',
  PARTNER: '🤝',
  BOSS: '👔',
  COLLEAGUE: '💼',
  FRIEND: '👫',
  CHILD: '👶',
  OTHER: '🤝',
};

const RELATIONSHIP_LABELS: Record<string, string> = {
  friend: 'Bạn bè',
  family: 'Gia đình',
  colleague: 'Đồng nghiệp',
  other: 'Khác',
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  partner: 'Đối tác / Bạn đời',
  boss: 'Sếp',
  child: 'Trẻ em / Bé yêu',
  MOTHER: 'Mẹ',
  FATHER: 'Bố',
  PARENT: 'Bố mẹ',
  LOVER: 'Người yêu',
  PARTNER: 'Đối tác / Bạn đời',
  BOSS: 'Sếp',
  COLLEAGUE: 'Đồng nghiệp',
  FRIEND: 'Bạn bè',
  CHILD: 'Trẻ em / Bé yêu',
  OTHER: 'Khác',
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
  const relKey = (props.recipient.relationship ?? 'other').toLowerCase();
  const emoji =
    RELATIONSHIP_EMOJI[props.recipient.relationship] ?? RELATIONSHIP_EMOJI[relKey] ?? '🎁';

  let relationshipLabel =
    RELATIONSHIP_LABELS[props.recipient.relationship] ??
    RELATIONSHIP_LABELS[relKey] ??
    props.recipient.relationship;

  if (relKey === 'friend') {
    relationshipLabel = t('relationship_friend');
  } else if (relKey === 'family') {
    relationshipLabel = t('relationship_family');
  } else if (relKey === 'colleague') {
    relationshipLabel = t('relationship_colleague');
  } else if (relKey === 'other') {
    relationshipLabel = t('relationship_other');
  }

  return (
    <div
      className={[
        'rounded-xl border p-4 transition-all duration-200',
        props.isSelected
          ? 'border-[#EF6B5B] bg-[#FDE8E1]/50 shadow-sm'
          : 'border-[#ECE6DA] bg-white hover:border-[#EF6B5B]/40 hover:shadow-md',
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
            <p className="truncate font-semibold text-[#23272D]">{props.recipient.name}</p>
            <span className="inline-block rounded-full bg-[#F3EFE6] px-2 py-0.5 text-xs text-[#7D828A]">
              {props.recipient.customRelationship ?? relationshipLabel}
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
          className="shrink-0 rounded-lg p-1.5 text-[#7D828A] transition-colors hover:bg-[#FEF2F2] hover:text-[#C83E3B] focus:ring-2 focus:ring-[#EF6B5B]/30 focus:outline-none"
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
        <p className="mt-2 text-sm text-[#7D828A]">
          🎂 {t('birthday_label')}: {props.recipient.birthday}
        </p>
      )}

      {/* Ghi chú (nếu có) */}
      {props.recipient.notes && (
        <p className="mt-1 line-clamp-2 text-sm text-[#7D828A]">📝 {props.recipient.notes}</p>
      )}
    </div>
  );
};
