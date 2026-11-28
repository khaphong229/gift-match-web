'use client';

/**
 * Các hộp thoại thuộc Mục 4 — Quản lý Video nhận xu (`/admin/reward-videos`):
 * - `AdminRewardVideoFormModal`: Tải trực tiếp tệp video dọc (`POST /admin/reward-videos/upload`)
 *   và ảnh bìa thumbnail riêng (`POST /admin/reward-videos/upload-thumbnail`) lên Cloudinary
 *   (kèm fallback lưu cục bộ khi chưa cấu hình Cloudinary), lưu metadata (`POST / PATCH /admin/reward-videos`).
 * - `AdminVideoRewardSettingsModal`: Cấu hình chung xem video (`GET / PUT /admin/video-reward-settings`)
 *   với giới hạn lượt nhận xu miễn phí hằng ngày (`maxViewsPerDay`) và khóa cứng `repeatRewardAllowed = false`.
 * - `AdminVideoPreviewModal`: Xem thử video dọc 9:16 ngay trên trình duyệt.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal, Toast } from '@/components/ui';
import type {
  AdminCreateRewardVideoInput,
  AdminUpdateRewardVideoInput,
  AdminUpdateVideoRewardSettingsInput,
  AdminVideoRewardSettingsDto,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  AdminRewardVideoFormValidation,
  AdminVideoRewardSettingsValidation,
  ALLOWED_REWARD_THUMBNAIL_MIME_TYPES,
  ALLOWED_REWARD_VIDEO_MIME_TYPES,
  MAX_REWARD_THUMBNAIL_FILE_BYTES,
  MAX_REWARD_VIDEO_FILE_BYTES,
  validateAdminRewardThumbnailFile,
  validateAdminRewardVideoFile,
} from '@/validations/AdminBillingValidation';
import { parseFormInt, trimToNull, trimToUndefined } from '../utils/adminFormParsers';
import type { DetectedVideoMetadata } from '../utils/videoMetadata';
import {
  deriveVideoAspectRatio,
  isLandscapeVideo,
  isVerticalAspectRatio,
  readVideoFileMetadata,
  readVideoMetadataFromUrl,
} from '../utils/videoMetadata';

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
  videoWidth: number | null;
  videoHeight: number | null;
  displayOrder: string;
  status: EditableVideoStatus;
  reason: string;
};

type VideoMetadataStatus = 'idle' | 'loading' | 'ready' | 'failed';

/**
 * Checks whether a typed video URL looks complete enough to probe metadata automatically.
 *
 * @param rawUrl - Raw URL input value.
 * @returns `true` when URL starts with `https://`, `http://`, or local media path.
 */
const isProbableVideoUrl = (rawUrl: string): boolean => {
  const trimmed = rawUrl.trim();
  return /^https?:\/\/\S+\.\S+/iu.test(trimmed) || trimmed.startsWith('/api/v1/videos/media/');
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
 * New videos start without duration and aspect ratio until they are detected from the video.
 *
 * @param editing - Optional editing video DTO.
 * @returns Initial form draft state.
 */
const createInitialRewardVideoDraft = (
  editing: RewardVideoItemDto | null,
): RewardVideoFormDraft => {
  if (!editing) {
    return {
      title: '',
      description: '',
      videoUrl: '',
      thumbnailUrl: '',
      cloudinaryPublicId: '',
      durationSeconds: '',
      rewardCoin: '',
      aspectRatio: '',
      videoWidth: null,
      videoHeight: null,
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
    rewardCoin: editing.rewardCoin === null ? '' : String(editing.rewardCoin),
    aspectRatio: editing.aspectRatio,
    videoWidth: null,
    videoHeight: null,
    displayOrder: String(editing.displayOrder),
    status: toEditableVideoStatus(editing.status),
    reason: '',
  };
};

/**
 * Renders the video file picker dropbox inside `AdminRewardVideoFormModal`.
 *
 * @param props - Upload status, disabled state, and file change callback.
 * @returns Video file upload card.
 */
const RewardVideoUploadBox = (props: {
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  disabled: boolean;
  onSelectFile: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-dashed border-[#0E7C6B] bg-[#E8F6F3]/45 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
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
        className="mt-3 block w-full text-xs font-semibold text-[#1C1F26] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#0E7C6B] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white"
      />
    </div>
  );
};

/**
 * Renders the custom thumbnail image file picker dropbox with live preview inside `AdminRewardVideoFormModal`.
 *
 * @param props - Upload status, current thumbnail URL, disabled state, and file change callback.
 * @returns Thumbnail image upload card.
 */
const RewardThumbnailUploadBox = (props: {
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  thumbnailUrl: string;
  disabled: boolean;
  onSelectFile: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const trimmedThumb = props.thumbnailUrl.trim();

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[#C9C5BD] bg-[#FAF8F4] p-3.5">
      <div className="relative flex h-16 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DAD6CE] bg-[#EFECE6]">
        {trimmedThumb.length > 0 ? (
          <Image
            src={trimmedThumb}
            alt={t('videos_thumb_upload_title')}
            fill
            sizes="44px"
            className="object-cover"
            unoptimized
          />
        ) : (
          <AppIcon name="play" size={16} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-xs font-extrabold text-[#1C1F26]">{t('videos_thumb_upload_title')}</p>
          {props.uploadStatus === 'loading' && (
            <Badge variant="warning">{t('videos_uploading_badge')}</Badge>
          )}
          {props.uploadStatus === 'succeeded' && (
            <Badge variant="success">{t('videos_uploaded_badge')}</Badge>
          )}
        </div>
        <p className="mt-0.5 text-[11px] font-medium text-[#5B6170]">
          {t('videos_thumb_upload_hint')}
        </p>
        <input
          type="file"
          aria-label={t('videos_thumb_upload_title')}
          accept="image/jpeg,image/png,image/webp"
          disabled={props.disabled}
          onChange={props.onSelectFile}
          className="mt-2 block w-full text-xs font-semibold text-[#1C1F26] file:mr-2.5 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#1C1F26] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white"
        />
      </div>
    </div>
  );
};

/**
 * Renders the read-only, auto-detected duration and aspect ratio cells of the reward video form.
 *
 * @param props - Detected duration, aspect ratio, pixel dimensions, and detection status.
 * @returns Two grid cells (duration and aspect ratio).
 */
const DetectedVideoMetadataFields = (props: {
  durationSeconds: string;
  aspectRatio: string;
  videoWidth: number | null;
  videoHeight: number | null;
  status: VideoMetadataStatus;
}) => {
  const t = useTranslations('AdminBilling');
  const placeholder =
    props.status === 'loading' ? t('videos_metadata_loading') : t('videos_field_duration_pending');
  const readOnlyClass =
    'h-10 w-full cursor-not-allowed rounded-xl border border-[#DAD6CE] bg-[#EFECE6] px-3 text-sm font-bold text-[#1C1F26]';
  const aspectValue =
    props.aspectRatio.length > 0 && props.videoWidth !== null && props.videoHeight !== null
      ? t('videos_field_aspect_ratio_value', {
          ratio: props.aspectRatio,
          width: props.videoWidth,
          height: props.videoHeight,
        })
      : props.aspectRatio;

  return (
    <>
      <div>
        <label htmlFor="rv-duration" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('videos_field_duration')} *
        </label>
        <input
          id="rv-duration"
          type="text"
          readOnly
          aria-readonly="true"
          aria-describedby="rv-metadata-hint"
          value={props.durationSeconds}
          placeholder={placeholder}
          className={readOnlyClass}
        />
      </div>

      <div>
        <label htmlFor="rv-aspect" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('videos_field_aspect_ratio')} *
        </label>
        <input
          id="rv-aspect"
          type="text"
          readOnly
          aria-readonly="true"
          aria-describedby="rv-metadata-hint"
          value={aspectValue}
          placeholder={placeholder}
          className={readOnlyClass}
        />
      </div>
    </>
  );
};

/**
 * Renders the detection status / hint line below the auto-detected video metadata fields.
 *
 * @param props - Detection status.
 * @returns Hint paragraph.
 */
const DetectedVideoMetadataHint = (props: { status: VideoMetadataStatus }) => {
  const t = useTranslations('AdminBilling');

  if (props.status === 'loading') {
    return (
      <p id="rv-metadata-hint" aria-live="polite" className="text-[11px] font-bold text-[#0E7C6B]">
        {t('videos_metadata_loading')}
      </p>
    );
  }
  if (props.status === 'failed') {
    return (
      <p id="rv-metadata-hint" aria-live="polite" className="text-[11px] font-bold text-[#C2321F]">
        {t('videos_metadata_failed')}
      </p>
    );
  }
  return (
    <p id="rv-metadata-hint" className="text-[11px] font-medium text-[#5B6170]">
      {t('videos_field_duration_hint')}
    </p>
  );
};

/**
 * Renders the Create / Edit Reward Video modal with video and custom thumbnail upload integration.
 *
 * @param props - Modal open flag, editing video, upload states/handlers, and submit callbacks.
 * @returns Reward video creation/editing modal.
 */
export const AdminRewardVideoFormModal = (props: {
  isOpen: boolean;
  editingVideo: RewardVideoItemDto | null;
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  uploadError: string | null;
  uploadErrorCode: string | null;
  thumbnailUploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  thumbnailUploadError: string | null;
  thumbnailUploadErrorCode: string | null;
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onUploadFile: (file: File) => Promise<CloudinaryUploadRewardVideoResponseDto | null>;
  onUploadThumbnailFile: (file: File) => Promise<CloudinaryUploadRewardThumbnailResponseDto | null>;
  onSubmitCreate: (input: AdminCreateRewardVideoInput) => void;
  onSubmitUpdate: (input: AdminUpdateRewardVideoInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const editing = props.editingVideo;

  const [draft, setDraft] = useState<RewardVideoFormDraft>(() =>
    createInitialRewardVideoDraft(editing),
  );
  const [hasCustomThumbnail, setHasCustomThumbnail] = useState(Boolean(editing?.thumbnailUrl));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [metadataStatus, setMetadataStatus] = useState<VideoMetadataStatus>(
    editing ? 'ready' : 'idle',
  );
  const metadataRequestRef = useRef(0);
  const probedUrlRef = useRef(editing?.videoUrl ?? '');
  const urlProbeTimerRef = useRef<number | null>(null);

  const clearUrlProbeTimer = () => {
    if (urlProbeTimerRef.current !== null) {
      window.clearTimeout(urlProbeTimerRef.current);
      urlProbeTimerRef.current = null;
    }
  };

  const patchDraft = (patch: Partial<RewardVideoFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const isCloudinaryMissing =
    props.uploadErrorCode?.toUpperCase().includes('CLOUDINARY_NOT_CONFIGURED') === true ||
    props.thumbnailUploadErrorCode?.toUpperCase().includes('CLOUDINARY_NOT_CONFIGURED') === true;

  const isBusyUploading =
    props.uploadStatus === 'loading' || props.thumbnailUploadStatus === 'loading';

  const startMetadataRequest = () => {
    metadataRequestRef.current += 1;
    setMetadataStatus('loading');
    return metadataRequestRef.current;
  };

  const applyDetectedMetadata = (metadata: DetectedVideoMetadata) => {
    setValidationError(null);
    patchDraft({
      durationSeconds: String(metadata.durationSeconds),
      aspectRatio: metadata.aspectRatio,
      videoWidth: metadata.width,
      videoHeight: metadata.height,
    });
  };

  const clearDetectedMetadata = () => {
    patchDraft({ durationSeconds: '', aspectRatio: '', videoWidth: null, videoHeight: null });
  };

  const landscapeMessage = (width: number, height: number) =>
    t('videos_err_landscape', { width, height, ratio: deriveVideoAspectRatio(width, height) });

  const applyUploadedVideoMetadata = (uploaded: CloudinaryUploadRewardVideoResponseDto) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      videoUrl: uploaded.videoUrl,
      thumbnailUrl:
        hasCustomThumbnail && prev.thumbnailUrl.trim().length > 0
          ? prev.thumbnailUrl
          : uploaded.thumbnailUrl,
      cloudinaryPublicId: uploaded.cloudinaryPublicId,
      durationSeconds:
        uploaded.durationSeconds > 0
          ? String(Math.max(1, Math.round(uploaded.durationSeconds)))
          : prev.durationSeconds,
      aspectRatio: isVerticalAspectRatio(uploaded.aspectRatio)
        ? uploaded.aspectRatio
        : prev.aspectRatio,
      videoWidth: uploaded.width ?? prev.videoWidth,
      videoHeight: uploaded.height ?? prev.videoHeight,
    }));
  };

  /**
   * Reads duration and dimensions from the picked file before uploading.
   *
   * @param file - Picked video file.
   * @returns `'abort'` for landscape videos, `'detected'` when read, `'unknown'` when the browser cannot decode it.
   */
  const detectFileMetadata = async (file: File): Promise<'abort' | 'detected' | 'unknown'> => {
    const requestId = startMetadataRequest();
    try {
      const metadata = await readVideoFileMetadata(file);
      if (requestId !== metadataRequestRef.current) {
        return 'unknown';
      }
      if (isLandscapeVideo(metadata.width, metadata.height)) {
        clearDetectedMetadata();
        setMetadataStatus('failed');
        setValidationError(landscapeMessage(metadata.width, metadata.height));
        return 'abort';
      }
      applyDetectedMetadata(metadata);
      return 'detected';
    } catch {
      // Browser cannot decode this file; the upload response still carries the detected metadata.
      return 'unknown';
    }
  };

  const handleVideoFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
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

    clearUrlProbeTimer();
    const detection = await detectFileMetadata(file);
    if (detection === 'abort') {
      event.target.value = '';
      return;
    }

    const uploaded = await props.onUploadFile(file);
    if (uploaded) {
      probedUrlRef.current = uploaded.videoUrl;
      applyUploadedVideoMetadata(uploaded);
      setMetadataStatus('ready');
      return;
    }
    setMetadataStatus(detection === 'detected' ? 'ready' : 'failed');
  };

  const probeVideoUrl = async (rawUrl: string) => {
    const url = rawUrl.trim();
    if (url.length === 0 || url === probedUrlRef.current) {
      return;
    }
    probedUrlRef.current = url;
    const requestId = startMetadataRequest();
    try {
      const metadata = await readVideoMetadataFromUrl(url);
      if (requestId !== metadataRequestRef.current) {
        return;
      }
      if (isLandscapeVideo(metadata.width, metadata.height)) {
        clearDetectedMetadata();
        setMetadataStatus('failed');
        setValidationError(landscapeMessage(metadata.width, metadata.height));
        return;
      }
      applyDetectedMetadata(metadata);
      setMetadataStatus('ready');
    } catch {
      if (requestId === metadataRequestRef.current) {
        clearDetectedMetadata();
        setMetadataStatus('failed');
      }
    }
  };

  const handleThumbnailFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setValidationError(null);
    const check = validateAdminRewardThumbnailFile(file);
    if (!check.valid) {
      if (check.errorKey === 'invalid_mime') {
        setValidationError(
          t('videos_thumb_upload_err_mime', {
            formats: ALLOWED_REWARD_THUMBNAIL_MIME_TYPES.join(', '),
          }),
        );
        return;
      }
      const maxMb = Math.round(MAX_REWARD_THUMBNAIL_FILE_BYTES / (1024 * 1024));
      setValidationError(
        check.errorKey === 'exceeds_max_size'
          ? t('videos_upload_err_size', { maxMb })
          : t('videos_thumb_upload_err_empty'),
      );
      return;
    }

    const uploaded = await props.onUploadThumbnailFile(file);
    if (uploaded) {
      setHasCustomThumbnail(true);
      patchDraft({ thumbnailUrl: uploaded.thumbnailUrl });
    }
  };

  const resolveMetadataBlockMessage = (): string | null => {
    if (metadataStatus === 'loading') {
      return t('videos_metadata_wait');
    }
    if (draft.durationSeconds.length === 0 || draft.aspectRatio.length === 0) {
      return metadataStatus === 'failed'
        ? t('videos_metadata_failed')
        : t('videos_metadata_required');
    }
    return null;
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const metadataBlock = resolveMetadataBlockMessage();
    if (metadataBlock !== null) {
      setValidationError(metadataBlock);
      return;
    }

    const parsed = AdminRewardVideoFormValidation.safeParse({
      expectedVersion: editing?.version,
      title: draft.title.trim(),
      description: trimToNull(draft.description),
      videoUrl: draft.videoUrl.trim(),
      thumbnailUrl: draft.thumbnailUrl.trim(),
      cloudinaryPublicId: trimToNull(draft.cloudinaryPublicId),
      durationSeconds: parseFormInt(draft.durationSeconds, 0),
      rewardCoin: parseFormInt(draft.rewardCoin, 0),
      aspectRatio: draft.aspectRatio.trim(),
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

  const uploadAlertError = isCloudinaryMissing
    ? null
    : (props.uploadError ?? props.thumbnailUploadError);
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

        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <RewardVideoUploadBox
            uploadStatus={props.uploadStatus}
            disabled={isBusyUploading || props.isSubmitting}
            onSelectFile={(e) => {
              void handleVideoFileChange(e);
            }}
          />

          <RewardThumbnailUploadBox
            uploadStatus={props.thumbnailUploadStatus}
            thumbnailUrl={draft.thumbnailUrl}
            disabled={isBusyUploading || props.isSubmitting}
            onSelectFile={(e) => {
              void handleThumbnailFileChange(e);
            }}
          />
        </div>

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
              <option value="DRAFT">{t('status_draft')}</option>
              <option value="PUBLISHED">{t('status_published')}</option>
              <option value="PAUSED">{t('status_paused')}</option>
              <option value="UNPUBLISHED">{t('status_unpublished')}</option>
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
                const nextUrl = e.target.value;
                clearUrlProbeTimer();
                probedUrlRef.current = '';
                metadataRequestRef.current += 1;
                setMetadataStatus('idle');
                patchDraft({
                  videoUrl: nextUrl,
                  durationSeconds: '',
                  aspectRatio: '',
                  videoWidth: null,
                  videoHeight: null,
                });
                if (isProbableVideoUrl(nextUrl)) {
                  urlProbeTimerRef.current = window.setTimeout(() => {
                    urlProbeTimerRef.current = null;
                    void probeVideoUrl(nextUrl);
                  }, 450);
                }
              }}
              onBlur={() => {
                clearUrlProbeTimer();
                void probeVideoUrl(draft.videoUrl);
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
                setHasCustomThumbnail(e.target.value.trim().length > 0);
                patchDraft({ thumbnailUrl: e.target.value });
              }}
              placeholder="https://res.cloudinary.com/..."
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DetectedVideoMetadataFields
            durationSeconds={draft.durationSeconds}
            aspectRatio={draft.aspectRatio}
            videoWidth={draft.videoWidth}
            videoHeight={draft.videoHeight}
            status={metadataStatus}
          />

          <div>
            <label htmlFor="rv-reward-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_reward_coin')} *
            </label>
            <input
              id="rv-reward-coin"
              type="number"
              min={1}
              max={100_000}
              step={1}
              required
              value={draft.rewardCoin}
              onChange={(e) => {
                patchDraft({ rewardCoin: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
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

        <DetectedVideoMetadataHint status={metadataStatus} />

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
            disabled={isBusyUploading}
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
 * enforcing `repeatRewardAllowed = false` and configuring daily free reward views (`maxViewsPerDay`).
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
  onDismissError?: () => void;
  onSubmit: (input: AdminUpdateVideoRewardSettingsInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const cfg = props.settings;

  const [enabled, setEnabled] = useState(cfg?.enabled ?? true);
  const [maxViewsPerDay, setMaxViewsPerDay] = useState(String(cfg?.maxViewsPerDay ?? 5));
  const [changeReason, setChangeReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminVideoRewardSettingsValidation.safeParse({
      expectedVersion: cfg?.version,
      enabled,
      maxViewsPerDay: parseFormInt(maxViewsPerDay, 0),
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
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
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

        <div>
          <label htmlFor="vrs-free-views" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('videos_settings_max_free_views')} *
          </label>
          <input
            id="vrs-free-views"
            type="number"
            min={1}
            max={1000}
            step={1}
            value={maxViewsPerDay}
            onChange={(e) => {
              setMaxViewsPerDay(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
          />
          <p className="mt-1 text-[11px] font-medium text-[#5B6170]">
            {t('videos_settings_max_free_views_hint')}
          </p>
        </div>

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
