'use client';

/**
 * Các hộp thoại thuộc Mục 4 — Quản lý Video nhận xu (`/admin/reward-videos`):
 * - `AdminRewardVideoFormModal`: Upload tệp video dọc lên Cloudinary (`POST /admin/reward-videos/upload`)
 *   kèm tự động điền `videoUrl`, `thumbnailUrl`, `cloudinaryPublicId`, `durationSeconds`, `aspectRatio`,
 *   và lưu metadata (`POST / PATCH /admin/reward-videos`).
 * - `AdminVideoRewardSettingsModal`: Cấu hình chung xem video (`GET / PUT /admin/video-reward-settings`)
 *   với `repeatRewardAllowed = false` khóa cứng.
 * - `AdminVideoPreviewModal`: Xem thử video dọc 9:16 ngay trên trình duyệt.
 */

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import type {
  AdminCreateRewardVideoInput,
  AdminUpdateRewardVideoInput,
  AdminUpdateVideoRewardSettingsInput,
  AdminVideoRewardSettingsDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  AdminRewardVideoFormValidation,
  AdminVideoRewardSettingsValidation,
  ALLOWED_REWARD_VIDEO_MIME_TYPES,
  MAX_REWARD_VIDEO_FILE_BYTES,
  validateAdminRewardVideoFile,
} from '@/validations/AdminBillingValidation';
import { parseFormInt, trimToNull, trimToUndefined } from '../utils/adminFormParsers';

type EditableVideoStatus = 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'UNPUBLISHED';

type RewardVideoFormDraft = {
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  cloudinaryPublicId: string;
  durationSeconds: string;
  rewardCoin: string;
  aspectRatio: string;
  displayOrder: string;
  status: EditableVideoStatus;
  reason: string;
};

/**
 * Normalizes a reward video's status into one of the four editable form statuses.
 *
 * @param status - Raw video status.
 * @returns Editable status value.
 */
const toEditableVideoStatus = (status: string | undefined): EditableVideoStatus => {
  if (status === 'PUBLISHED' || status === 'PAUSED' || status === 'UNPUBLISHED') {
    return status;
  }
  return 'DRAFT';
};

/**
 * Builds the initial controlled draft state for `AdminRewardVideoFormModal`.
 *
 * @param editing - Optional editing video DTO.
 * @param defaultCoinPerView - Default reward coin fallback.
 * @returns Initial form draft state.
 */
const createInitialRewardVideoDraft = (
  editing: RewardVideoItemDto | null,
  defaultCoinPerView: number,
): RewardVideoFormDraft => {
  if (!editing) {
    return {
      title: '',
      description: '',
      videoUrl: '',
      thumbnailUrl: '',
      cloudinaryPublicId: '',
      durationSeconds: '15',
      rewardCoin: String(Math.max(1, defaultCoinPerView)),
      aspectRatio: '9:16',
      displayOrder: '0',
      status: 'DRAFT',
      reason: '',
    };
  }

  return {
    title: editing.title,
    description: editing.description ?? '',
    videoUrl: editing.videoUrl,
    thumbnailUrl: editing.thumbnailUrl,
    cloudinaryPublicId: editing.cloudinaryPublicId ?? '',
    durationSeconds: String(editing.durationSeconds),
    rewardCoin: String(editing.rewardCoin),
    aspectRatio: editing.aspectRatio,
    displayOrder: String(editing.displayOrder),
    status: toEditableVideoStatus(editing.status),
    reason: '',
  };
};

/**
 * Renders the Cloudinary file picker dropbox inside `AdminRewardVideoFormModal`.
 *
 * @param props - Upload status, disabled state, and file change callback.
 * @returns File upload card.
 */
const RewardVideoUploadBox = (props: {
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  disabled: boolean;
  onSelectFile: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-dashed border-[#0E7C6B] bg-[#E8F6F3]/45 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-[#0B6456]">{t('videos_upload_box_title')}</p>
          <p className="mt-0.5 text-[11px] font-medium text-[#5B6170]">
            {t('videos_upload_box_hint')}
          </p>
        </div>
        {props.uploadStatus === 'loading' && (
          <Badge variant="warning">{t('videos_uploading_badge')}</Badge>
        )}
        {props.uploadStatus === 'succeeded' && (
          <Badge variant="success">{t('videos_uploaded_badge')}</Badge>
        )}
      </div>

      <input
        type="file"
        aria-label={t('videos_upload_box_title')}
        accept="video/mp4,video/webm,video/quicktime"
        disabled={props.disabled}
        onChange={props.onSelectFile}
        className="mt-3 block w-full text-xs font-semibold text-[#1C1F26] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#0E7C6B] file:px-4 file:py-2 file:text-xs file:font-bold file:text-white"
      />
    </div>
  );
};

/**
 * Renders the Create / Edit Reward Video modal with Cloudinary file upload integration.
 *
 * @param props - Modal open flag, editing video, Cloudinary upload state/handlers, and submit callbacks.
 * @returns Reward video creation/editing modal.
 */
export const AdminRewardVideoFormModal = (props: {
  isOpen: boolean;
  editingVideo: RewardVideoItemDto | null;
  defaultCoinPerView: number;
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  uploadError: string | null;
  uploadErrorCode: string | null;
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onUploadFile: (file: File) => Promise<CloudinaryUploadRewardVideoResponseDto | null>;
  onSubmitCreate: (input: AdminCreateRewardVideoInput) => void;
  onSubmitUpdate: (input: AdminUpdateRewardVideoInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const editing = props.editingVideo;

  const [draft, setDraft] = useState<RewardVideoFormDraft>(() =>
    createInitialRewardVideoDraft(editing, props.defaultCoinPerView),
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<RewardVideoFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const isCloudinaryMissing =
    props.uploadErrorCode?.toUpperCase().includes('CLOUDINARY_NOT_CONFIGURED') === true;

  const applyUploadedMetadata = (uploaded: CloudinaryUploadRewardVideoResponseDto) => {
    patchDraft({
      videoUrl: uploaded.videoUrl,
      thumbnailUrl: uploaded.thumbnailUrl,
      cloudinaryPublicId: uploaded.cloudinaryPublicId,
      durationSeconds:
        uploaded.durationSeconds > 0
          ? String(Math.round(uploaded.durationSeconds))
          : draft.durationSeconds,
      aspectRatio:
        uploaded.aspectRatio.trim().length > 0 ? uploaded.aspectRatio : draft.aspectRatio,
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setValidationError(null);
    const check = validateAdminRewardVideoFile(file);
    if (!check.valid) {
      if (check.errorKey === 'invalid_mime') {
        setValidationError(
          t('videos_upload_err_mime', { formats: ALLOWED_REWARD_VIDEO_MIME_TYPES.join(', ') }),
        );
        return;
      }
      const maxMb = Math.round(MAX_REWARD_VIDEO_FILE_BYTES / (1024 * 1024));
      setValidationError(
        check.errorKey === 'exceeds_max_size'
          ? t('videos_upload_err_size', { maxMb })
          : t('videos_upload_err_empty'),
      );
      return;
    }

    const uploaded = await props.onUploadFile(file);
    if (uploaded) {
      applyUploadedMetadata(uploaded);
    }
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminRewardVideoFormValidation.safeParse({
      expectedVersion: editing?.version,
      title: draft.title.trim(),
      description: trimToNull(draft.description),
      videoUrl: draft.videoUrl.trim(),
      thumbnailUrl: draft.thumbnailUrl.trim(),
      cloudinaryPublicId: trimToNull(draft.cloudinaryPublicId),
      durationSeconds: parseFormInt(draft.durationSeconds, 0),
      rewardCoin: parseFormInt(draft.rewardCoin, 0),
      aspectRatio: trimToNull(draft.aspectRatio) ?? '9:16',
      displayOrder: parseFormInt(draft.displayOrder, 0),
      status: draft.status,
      reason: trimToUndefined(draft.reason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    if (editing) {
      props.onSubmitUpdate({
        videoId: editing.videoId,
        expectedVersion: editing.version,
        ...parsed.data,
      });
      return;
    }

    props.onSubmitCreate(parsed.data);
  };

  const uploadAlertError = isCloudinaryMissing ? null : props.uploadError;
  const alertMessage = validationError ?? props.mutationError ?? uploadAlertError;
  const modalSubtitle = editing
    ? t('videos_edit_modal_subtitle', { id: editing.videoId, version: editing.version })
    : t('videos_create_modal_subtitle');

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      onClose={props.onClose}
      title={editing ? t('videos_edit_modal_title') : t('videos_create_modal_title')}
      subtitle={modalSubtitle}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {isCloudinaryMissing && (
          <InlineAlert
            variant="warning"
            title={t('videos_cloudinary_missing_title')}
            message={t('videos_cloudinary_missing_desc')}
          />
        )}

        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <RewardVideoUploadBox
          uploadStatus={props.uploadStatus}
          disabled={props.uploadStatus === 'loading' || props.isSubmitting}
          onSelectFile={(e) => {
            void handleFileChange(e);
          }}
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="rv-title" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_title')} *
            </label>
            <input
              id="rv-title"
              type="text"
              value={draft.title}
              onChange={(e) => {
                patchDraft({ title: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="rv-status" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('common_status')} *
            </label>
            <select
              id="rv-status"
              value={draft.status}
              onChange={(e) => {
                patchDraft({ status: toEditableVideoStatus(e.target.value) });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold text-[#1C1F26]"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="PAUSED">PAUSED</option>
              <option value="UNPUBLISHED">UNPUBLISHED</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="rv-video-url" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_video_url')} *
            </label>
            <input
              id="rv-video-url"
              type="url"
              value={draft.videoUrl}
              onChange={(e) => {
                patchDraft({ videoUrl: e.target.value });
              }}
              placeholder="https://res.cloudinary.com/..."
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="rv-thumb-url" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_thumb_url')} *
            </label>
            <input
              id="rv-thumb-url"
              type="url"
              value={draft.thumbnailUrl}
              onChange={(e) => {
                patchDraft({ thumbnailUrl: e.target.value });
              }}
              placeholder="https://res.cloudinary.com/..."
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="rv-duration" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_duration')} *
            </label>
            <input
              id="rv-duration"
              type="number"
              min={1}
              max={3600}
              value={draft.durationSeconds}
              onChange={(e) => {
                patchDraft({ durationSeconds: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="rv-reward-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_reward_coin')} *
            </label>
            <input
              id="rv-reward-coin"
              type="number"
              min={1}
              value={draft.rewardCoin}
              onChange={(e) => {
                patchDraft({ rewardCoin: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
            />
          </div>

          <div>
            <label htmlFor="rv-aspect" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_aspect_ratio')}
            </label>
            <input
              id="rv-aspect"
              type="text"
              value={draft.aspectRatio}
              onChange={(e) => {
                patchDraft({ aspectRatio: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="rv-order" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('banks_field_display_order')}
            </label>
            <input
              id="rv-order"
              type="number"
              min={0}
              value={draft.displayOrder}
              onChange={(e) => {
                patchDraft({ displayOrder: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="rv-desc" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('plans_field_description')}
          </label>
          <textarea
            id="rv-desc"
            rows={2}
            value={draft.description}
            onChange={(e) => {
              patchDraft({ description: e.target.value });
            }}
            className="w-full rounded-xl border border-[#C9C5BD] bg-white p-2.5 text-xs text-[#1C1F26]"
          />
        </div>

        <div>
          <label htmlFor="rv-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="rv-reason"
            type="text"
            value={draft.reason}
            onChange={(e) => {
              patchDraft({ reason: e.target.value });
            }}
            placeholder={t('common_audit_reason_placeholder')}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={props.uploadStatus === 'loading'}
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {t('common_save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders the Global Reward Video Settings modal (`PUT /admin/video-reward-settings`),
 * enforcing `repeatRewardAllowed = false`.
 *
 * @param props - Open flag, current settings DTO, loading/error states, and submit callback.
 * @returns Global video reward settings modal.
 */
export const AdminVideoRewardSettingsModal = (props: {
  isOpen: boolean;
  settings: AdminVideoRewardSettingsDto | null;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: AdminUpdateVideoRewardSettingsInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const cfg = props.settings;

  const [enabled, setEnabled] = useState(cfg?.enabled ?? true);
  const [coinPerView, setCoinPerView] = useState(String(cfg?.coinPerView ?? 15));
  const [minWatchSeconds, setMinWatchSeconds] = useState(String(cfg?.minWatchSeconds ?? 15));
  const [maxCoinPerDay, setMaxCoinPerDay] = useState(String(cfg?.maxCoinPerDay ?? 150));
  const [changeReason, setChangeReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminVideoRewardSettingsValidation.safeParse({
      expectedVersion: cfg?.version,
      enabled,
      coinPerView: parseFormInt(coinPerView, 0),
      minWatchSeconds: parseFormInt(minWatchSeconds, 0),
      maxCoinPerDay: parseFormInt(maxCoinPerDay, 0),
      repeatRewardAllowed: false,
      changeReason: trimToUndefined(changeReason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmit(parsed.data);
  };

  const alertMessage = validationError ?? props.error;

  return (
    <Modal
      isOpen={props.isOpen}
      size="md"
      onClose={props.onClose}
      title={t('videos_settings_modal_title')}
      subtitle={t('videos_settings_modal_subtitle', { version: cfg?.version ?? 1 })}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <InlineAlert
          variant="info"
          title={t('videos_hard_rule_title')}
          message={t('videos_hard_rule_desc')}
        />

        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked);
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>{t('videos_settings_enabled_label')}</span>
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="vrs-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_settings_coin_per_view')}
            </label>
            <input
              id="vrs-coin"
              type="number"
              min={1}
              value={coinPerView}
              onChange={(e) => {
                setCoinPerView(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="vrs-min-sec" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_settings_min_watch')}
            </label>
            <input
              id="vrs-min-sec"
              type="number"
              min={1}
              value={minWatchSeconds}
              onChange={(e) => {
                setMinWatchSeconds(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="vrs-max-day" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_settings_max_day')}
            </label>
            <input
              id="vrs-max-day"
              type="number"
              min={1}
              value={maxCoinPerDay}
              onChange={(e) => {
                setMaxCoinPerDay(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-[#E2DED6] bg-[#EFECE6] p-3 text-xs font-bold text-[#5B6170]">
          <input type="checkbox" checked={false} readOnly disabled className="h-4 w-4" />
          <span>{t('videos_settings_repeat_locked')}</span>
        </label>

        <div>
          <label htmlFor="vrs-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="vrs-reason"
            type="text"
            value={changeReason}
            onChange={(e) => {
              setChangeReason(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            {t('common_save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders a 9:16 vertical video preview player inside a modal.
 *
 * @param props - Selected `RewardVideoItemDto` and close handler.
 * @returns Vertical video preview modal.
 */
export const AdminVideoPreviewModal = (props: {
  video: RewardVideoItemDto | null;
  onClose: () => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <Modal
      isOpen={Boolean(props.video)}
      size="sm"
      onClose={props.onClose}
      title={props.video?.title ?? t('videos_preview_modal_title')}
      subtitle={props.video ? `${props.video.aspectRatio} · ${props.video.durationSeconds}s` : ''}
    >
      {props.video && (
        <div className="flex flex-col items-center gap-3">
          <div className="aspect-9/16 w-full max-w-68 overflow-hidden rounded-2xl bg-black">
            <video
              src={props.video.videoUrl}
              poster={props.video.thumbnailUrl}
              controls
              playsInline
              className="h-full w-full object-cover"
            >
              <track kind="captions" />
            </video>
          </div>
          <p className="text-center text-xs font-medium text-[#5B6170]">
            {props.video.description ?? props.video.videoUrl}
          </p>
        </div>
      )}
    </Modal>
  );
};
