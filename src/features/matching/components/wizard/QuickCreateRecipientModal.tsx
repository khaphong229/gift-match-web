'use client';

import { useState } from 'react';
import { Button, Modal, TextField, toast } from '@/components/ui';
import { createRecipient } from '@/features/recipient/slices/recipientSlice';
import type { Recipient, RecipientAgeGroup, RecipientGender } from '@/features/recipient/types';
import { useAppDispatch } from '@/stores/hooks';
import {
  QUICK_RECIPIENT_AGE_OPTIONS,
  QUICK_RECIPIENT_GENDER_OPTIONS,
  QUICK_RECIPIENT_ROLE_OPTIONS,
} from '../../constants/wizardOptions';
import type { MatchingRelationship } from '../../types';
import { AGE_GROUP_ESTIMATE_MAP } from '../../utils/recipientCriteria';

type QuickCreateRecipientModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreatedSaved: (recipient: Recipient) => void;
  onCreatedFallback: (fallback: {
    recipientName: string;
    relationship: MatchingRelationship;
    gender: 'male' | 'female' | 'unknown';
    estimatedAge?: number;
  }) => void;
};

export const QuickCreateRecipientModal = ({
  isOpen,
  onClose,
  onCreatedSaved,
  onCreatedFallback,
}: QuickCreateRecipientModalProps) => {
  const dispatch = useAppDispatch();
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientRoleId, setNewRecipientRoleId] = useState('mother');
  const [newRecipientGender, setNewRecipientGender] = useState<RecipientGender>('female');
  const [newRecipientAgeGroup, setNewRecipientAgeGroup] = useState<RecipientAgeGroup>('26_40');
  const [newRecipientNameError, setNewRecipientNameError] = useState<string | undefined>();
  const [isCreatingRecipient, setIsCreatingRecipient] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const trimmedName = newRecipientName.trim();
    if (!trimmedName) {
      setNewRecipientNameError('Vui lòng nhập tên người nhận');
      return;
    }
    setNewRecipientNameError(undefined);

    const roleOption =
      QUICK_RECIPIENT_ROLE_OPTIONS.find((item) => item.id === newRecipientRoleId) ??
      QUICK_RECIPIENT_ROLE_OPTIONS[0];
    if (!roleOption) {
      return;
    }

    setIsCreatingRecipient(true);
    const resultAction = await dispatch(
      createRecipient({
        name: trimmedName,
        relationship: roleOption.relationship,
        ...(roleOption.relationshipCode ? { relationshipCode: roleOption.relationshipCode } : {}),
        gender: newRecipientGender,
        ageGroup: newRecipientAgeGroup,
      }),
    );
    setIsCreatingRecipient(false);

    const { payload } = resultAction;
    if (resultAction.type === createRecipient.fulfilled.type && payload && 'name' in payload) {
      toast.success(`Đã lưu hồ sơ ${payload.name}`);
      onClose();
      setNewRecipientName('');
      onCreatedSaved(payload);
      return;
    }

    const fallbackError =
      payload && 'message' in payload
        ? payload.message
        : 'Chưa lưu được lên tài khoản, GiGi vẫn ghi nhận tạm cho phiên này';
    toast.error(fallbackError);
    onClose();
    setNewRecipientName('');
    onCreatedFallback({
      recipientName: trimmedName,
      relationship: roleOption.matchingRelationship,
      gender: newRecipientGender === 'other' ? 'unknown' : newRecipientGender,
      estimatedAge: AGE_GROUP_ESTIMATE_MAP[newRecipientAgeGroup],
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isCreatingRecipient) {
          onClose();
        }
      }}
      size="sm"
      title="Tạo hồ sơ người nhận mới"
      subtitle="Lưu nhanh thông tin để GiGi matching chuẩn xác hơn cho lần sau."
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" disabled={isCreatingRecipient} onClick={onClose}>
            Huỷ
          </Button>
          <Button
            type="submit"
            form="quick-create-recipient-form"
            variant="primary"
            size="sm"
            isLoading={isCreatingRecipient}
          >
            Lưu & Tiếp tục
          </Button>
        </div>
      }
    >
      <form id="quick-create-recipient-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="wizard-new-recipient-name"
          label="Tên hoặc biệt danh"
          placeholder="Ví dụ: Mẹ Hoa, Chị Lan, Minh..."
          required
          value={newRecipientName}
          error={newRecipientNameError}
          onChange={(e) => {
            setNewRecipientName(e.target.value);
            if (newRecipientNameError) {
              setNewRecipientNameError(undefined);
            }
          }}
        />

        <div className="space-y-1.5">
          <span className="text-[13px] font-medium text-gm-ink">Mối quan hệ</span>
          <div className="flex flex-wrap gap-2">
            {QUICK_RECIPIENT_ROLE_OPTIONS.map((opt) => {
              const isSelected = newRecipientRoleId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setNewRecipientRoleId(opt.id);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                      : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-gm-ink">Giới tính</span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_RECIPIENT_GENDER_OPTIONS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => {
                    setNewRecipientGender(g.value);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    newRecipientGender === g.value
                      ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                      : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-gm-ink">Độ tuổi</span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_RECIPIENT_AGE_OPTIONS.map((age) => (
                <button
                  key={age.value}
                  type="button"
                  onClick={() => {
                    setNewRecipientAgeGroup(age.value);
                  }}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    newRecipientAgeGroup === age.value
                      ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                      : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                  }`}
                >
                  {age.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};
