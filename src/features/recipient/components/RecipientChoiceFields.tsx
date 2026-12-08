/**
 * RecipientChoiceFields — Các nhóm chip trên form thêm người nhận:
 * quan hệ, giới tính, nhóm tuổi, sở thích và điều cần tránh.
 */

import { Chip, TextField } from '@/components/ui';
import type { RecipientFormErrors } from '@/validations/RecipientValidation';
import type { RecipientFormState } from '../utils/recipientForm';
import type { Option } from '../utils/recipientOptions';
import {
  AGE_GROUP_OPTIONS,
  AVOID_OPTIONS,
  GENDER_OPTIONS,
  INTEREST_OPTIONS,
  MAX_INTERESTS,
  RELATIONSHIP_CODE_OPTIONS,
} from '../utils/recipientOptions';
import { ChipField } from './ChipField';
import { TagChipField } from './TagChipField';

/**
 * Các nhóm lựa chọn dạng chip của form người nhận.
 *
 * @param props - Giá trị form, lỗi, chế độ nhập quan hệ khác và hàm cập nhật.
 * @returns Các nhóm chip của form.
 */
export const RecipientChoiceFields = (props: {
  values: RecipientFormState;
  errors: RecipientFormErrors;
  customRelationshipOptions?: Option[];
  isCustomRelationship: boolean;
  onCustomRelationshipChange: (isCustom: boolean) => void;
  onChange: (patch: Partial<RecipientFormState>) => void;
}) => (
  <>
    <ChipField label="Quan hệ" required error={props.errors.relationship}>
      {RELATIONSHIP_CODE_OPTIONS.map((option) => (
        <Chip
          key={option.value}
          tone="filter"
          selectedTone="primary"
          isSelected={!props.isCustomRelationship && props.values.relationship === option.value}
          onClick={() => {
            props.onCustomRelationshipChange(false);
            props.onChange({ relationship: option.value });
          }}
        >
          {option.label}
        </Chip>
      ))}
      {props.customRelationshipOptions?.map((option) => (
        <Chip
          key={option.value}
          selectedTone="coral"
          isSelected={!props.isCustomRelationship && props.values.relationship === option.value}
          onClick={() => {
            props.onCustomRelationshipChange(false);
            props.onChange({ relationship: option.value });
          }}
        >
          {option.label}
        </Chip>
      ))}
      <Chip
        tone="filter"
        selectedTone="primary"
        isSelected={props.isCustomRelationship}
        onClick={() => {
          props.onCustomRelationshipChange(true);
          props.onChange({ relationship: '' });
        }}
      >
        + Thêm
      </Chip>
    </ChipField>

    {props.isCustomRelationship && (
      <TextField
        id="recipient-custom-relationship"
        label="Quan hệ khác"
        shape="rounded"
        value={props.values.relationship}
        placeholder="Ví dụ: Hàng xóm"
        onChange={(event) => {
          props.onChange({ relationship: event.target.value });
        }}
      />
    )}

    <div className="grid grid-cols-1 gap-5.5 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-6">
      <ChipField label="Giới tính" required error={props.errors.gender}>
        {GENDER_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            tone="filter"
            selectedTone="primary"
            isSelected={props.values.gender === option.value}
            onClick={() => {
              props.onChange({ gender: option.value });
            }}
          >
            {option.label}
          </Chip>
        ))}
      </ChipField>

      <ChipField label="Nhóm tuổi" required error={props.errors.ageGroup}>
        {AGE_GROUP_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            tone="filter"
            selectedTone="primary"
            isSelected={props.values.ageGroup === option.value}
            onClick={() => {
              props.onChange({ ageGroup: option.value });
            }}
          >
            {option.label}
          </Chip>
        ))}
      </ChipField>
    </div>

    <TagChipField
      label={`Sở thích (tối đa ${MAX_INTERESTS})`}
      addLabel="Nhập sở thích khác"
      options={INTEREST_OPTIONS}
      selected={props.values.interestSlugs}
      selectedTone="primary"
      max={MAX_INTERESTS}
      error={props.errors.interestSlugs}
      onChange={(slugs) => {
        props.onChange({ interestSlugs: slugs });
      }}
    />

    <TagChipField
      label="Điều cần tránh"
      addLabel="Nhập điều cần tránh"
      options={AVOID_OPTIONS}
      selected={props.values.avoidSlugs}
      selectedTone="primary"
      error={props.errors.avoidSlugs}
      onChange={(slugs) => {
        props.onChange({ avoidSlugs: slugs });
      }}
    />
  </>
);
