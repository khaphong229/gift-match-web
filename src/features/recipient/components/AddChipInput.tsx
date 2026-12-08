'use client';

/**
 * AddChipInput — Chip "+ Thêm" bấm vào thì thành ô nhập ngay trong hàng chip.
 * Nhấn Enter để thêm và nhập tiếp, Esc để hủy, rời ô thì thêm chữ đang nhập rồi đóng.
 */

import { useState } from 'react';
import { Chip } from '@/components/ui';

/** Độ dài tối đa của một mục tự nhập */
const MAX_LABEL_LENGTH = 30;

/**
 * Chip thêm mục tự nhập vào một nhóm chip.
 *
 * @param props - Nhãn của ô nhập (dùng cho trình đọc màn hình và placeholder) và hàm nhận chữ vừa nhập.
 * @returns Chip "+ Thêm" hoặc ô nhập.
 */
export const AddChipInput = (props: { label: string; onAdd: (label: string) => void }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState('');

  const commit = () => {
    const label = text.trim();
    if (label) {
      props.onAdd(label);
    }
    setText('');
  };

  if (!isEditing) {
    return (
      <Chip
        tone="filter"
        selectedTone="primary"
        onClick={() => {
          setIsEditing(true);
        }}
      >
        + Thêm
      </Chip>
    );
  }

  return (
    <input
      type="text"
      // Ô chỉ hiện sau khi người dùng bấm "+ Thêm" nên đưa con trỏ vào luôn
      autoFocus
      value={text}
      maxLength={MAX_LABEL_LENGTH}
      placeholder={props.label}
      aria-label={props.label}
      onChange={(event) => {
        setText(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          // Không để Enter submit form cha
          event.preventDefault();
          commit();
        }
        if (event.key === 'Escape') {
          setText('');
          setIsEditing(false);
        }
      }}
      onBlur={() => {
        commit();
        setIsEditing(false);
      }}
      className="h-8 w-44 rounded-full border border-gm-ink bg-white px-3 text-[13px] font-medium text-gm-ink outline-none placeholder:font-normal placeholder:text-gm-ink-muted focus:ring-3 focus:ring-gm-primary/15"
    />
  );
};
