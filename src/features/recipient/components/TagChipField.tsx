'use client';

/**
 * TagChipField — Nhóm chip chọn nhiều tag (sở thích / điều cần tránh), kèm chip "+ Thêm" để tự nhập.
 *
 * Mục tự nhập được đổi thành slug; nếu trùng slug với mục có sẵn thì chỉ chọn mục đó.
 */

import { useState } from 'react';
import { Chip } from '@/components/ui';
import type { ChipTone } from '@/components/ui';
import type { Option } from '../utils/recipientOptions';
import { humanizeSlug, toTagSlug } from '../utils/recipientOptions';
import { AddChipInput } from './AddChipInput';
import { ChipField } from './ChipField';

/**
 * Nhóm chip chọn nhiều tag có thể tự thêm mục mới.
 *
 * @param props - Nhãn nhóm, danh sách có sẵn, slug đang chọn, tông màu khi chọn, giới hạn số mục, lỗi và hàm đổi giá trị.
 * @returns Nhóm chip tag.
 */
export const TagChipField = (props: {
  label: string;
  addLabel: string;
  options: Option[];
  selected: string[];
  selectedTone: ChipTone;
  max?: number;
  error?: string;
  onChange: (slugs: string[]) => void;
}) => {
  const [customOptions, setCustomOptions] = useState<Option[]>([]);
  const knownOptions = [...props.options, ...customOptions];
  // Mục đã lưu từ trước nhưng không có trong danh sách (khi sửa hồ sơ) vẫn hiện để bỏ chọn được
  const savedOptions = props.selected
    .filter((slug) => !knownOptions.some((option) => option.value === slug))
    .map((slug) => ({ value: slug, label: humanizeSlug(slug) }));
  const options = [...knownOptions, ...savedOptions];
  const isFull = props.max !== undefined && props.selected.length >= props.max;

  const toggle = (slug: string) => {
    if (props.selected.includes(slug)) {
      props.onChange(props.selected.filter((item) => item !== slug));
      return;
    }
    // Đã đủ số mục tối đa thì chỉ cho bỏ chọn
    if (!isFull) {
      props.onChange([...props.selected, slug]);
    }
  };

  const add = (label: string) => {
    const slug = toTagSlug(label);
    if (!slug) {
      return;
    }
    if (!options.some((option) => option.value === slug)) {
      setCustomOptions([...customOptions, { value: slug, label }]);
    }
    if (!props.selected.includes(slug) && !isFull) {
      props.onChange([...props.selected, slug]);
    }
  };

  return (
    <ChipField label={props.label} error={props.error}>
      {options.map((option) => (
        <Chip
          key={option.value}
          tone="filter"
          isSelected={props.selected.includes(option.value)}
          selectedTone={props.selectedTone}
          onClick={() => {
            toggle(option.value);
          }}
        >
          {option.label}
        </Chip>
      ))}
      {!isFull && <AddChipInput label={props.addLabel} onAdd={add} />}
    </ChipField>
  );
};
