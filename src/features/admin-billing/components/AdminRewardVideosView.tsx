'use client';

/**
 * MỤC 4 — Màn hình Quản lý Video nhận xu & Cấu hình xem video (`/admin/reward-videos`):
 * - Hiển thị quy tắc nghiệp vụ cứng: xem đủ 100% thời lượng (`durationSeconds`) không tua nhanh,
 *   và mỗi video thưởng tối đa 1 lần / 1 tài khoản / 1 ngày (`VIDEO_REPEAT_REWARD_NOT_ALLOWED`).
 * - Hỗ trợ upload file video lên Cloudinary (`POST /admin/reward-videos/upload`), xem trước 9:16,
 *   bật/tắt nhanh `PUBLISHED` / `UNPUBLISHED`, cấu hình chung xem video và xóa qua `AdminDeleteConfirmModal`.
 */

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  AdminDataCard,
  AdminPagination,
  AdminSearchInput,
  AdminStatCard,
  AdminStatGrid,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, IconButton, InlineAlert, Select, toast } from '@/components/ui';
import {
  AdminRewardVideoFormModal,
  AdminVideoPreviewModal,
  AdminVideoRewardSettingsModal,
} from '@/features/admin-billing/components/AdminRewardVideoModals';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import {
  clearAdminListErrors,
  clearAdminModuleErrors,
  clearUploadedRewardVideo,
  createAdminRewardVideo,
  fetchAdminRewardVideos,
  fetchAdminVideoRewardSettings,
  requestAdminDeleteConfirm,
  updateAdminRewardVideo,
  updateAdminVideoRewardSettings,
  uploadAdminRewardThumbnail,
  uploadAdminRewardVideo,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminCreateRewardVideoInput,
  AdminRewardVideoStatus,
  AdminUpdateRewardVideoInput,
  AdminUpdateVideoRewardSettingsInput,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

const VIDEO_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái video' },
  { value: 'PUBLISHED', label: 'Đã xuất bản' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PAUSED', label: 'Tạm dừng' },
  { value: 'UNPUBLISHED', label: 'Đã gỡ xuất bản' },
  { value: 'ARCHIVED', label: 'Đã lưu trữ' },
];

/**
 * Maps a reward video status to a `Badge` variant.
 *
 * @param status - Video lifecycle status.
 * @returns `Badge` variant.
 */
const resolveVideoBadgeVariant = (status: AdminRewardVideoStatus) => {
  if (status === 'PUBLISHED') {
    return 'success';
  }
  if (status === 'PAUSED' || status === 'DRAFT') {
    return 'warning';
  }
  if (status === 'ARCHIVED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Checks whether an unknown thunk payload is a `CloudinaryUploadRewardVideoResponseDto`.
 *
 * @param payload - Unknown action payload.
 * @returns `true` when payload contains Cloudinary upload fields.
 */
const isUploadedVideoPayload = (
  payload: unknown,
): payload is CloudinaryUploadRewardVideoResponseDto =>
  typeof payload === 'object' &&
  payload !== null &&
  'videoUrl' in payload &&
  'thumbnailUrl' in payload &&
  'cloudinaryPublicId' in payload;

/**
 * Checks whether an unknown thunk payload is a `CloudinaryUploadRewardThumbnailResponseDto`.
 *
 * @param payload - Unknown action payload.
 * @returns `true` when payload contains uploaded thumbnail fields.
 */
const isUploadedThumbnailPayload = (
  payload: unknown,
): payload is CloudinaryUploadRewardThumbnailResponseDto =>
  typeof payload === 'object' &&
  payload !== null &&
  'thumbnailUrl' in payload &&
  !('videoUrl' in payload);

/**
 * Renders the Admin Reward Videos & Global Video Settings screen (`/admin/reward-videos`).
 *
 * @returns Admin Reward Videos view.
 */
export const AdminRewardVideosView = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const videosState = useAppSelector((state) => state.adminBilling.rewardVideos);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminRewardVideoStatus>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<RewardVideoItemDto | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<RewardVideoItemDto | null>(null);

  useEffect(() => {
    void dispatch(fetchAdminVideoRewardSettings());
  }, [dispatch]);

  useEffect(() => {
    void dispatch(
      fetchAdminRewardVideos({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: trimToUndefined(debouncedSearch),
      }),
    );
  }, [debouncedSearch, dispatch, page, statusFilter]);

  const handleQuickPublishToggle = (video: RewardVideoItemDto) => {
    const nextStatus = video.status === 'PUBLISHED' ? 'UNPUBLISHED' : 'PUBLISHED';
    void dispatch(
      updateAdminRewardVideo({
        videoId: video.videoId,
        expectedVersion: video.version,
        status: nextStatus,
      }),
    );
  };

  const handleUploadFile = async (
    file: File,
  ): Promise<CloudinaryUploadRewardVideoResponseDto | null> => {
    const res = await dispatch(uploadAdminRewardVideo(file));
    if (res.meta.requestStatus === 'fulfilled' && isUploadedVideoPayload(res.payload)) {
      return res.payload;
    }
    return null;
  };

  const handleUploadThumbnail = async (
    file: File,
  ): Promise<CloudinaryUploadRewardThumbnailResponseDto | null> => {
    const res = await dispatch(uploadAdminRewardThumbnail(file));
    if (res.meta.requestStatus === 'fulfilled' && isUploadedThumbnailPayload(res.payload)) {
      return res.payload;
    }
    return null;
  };

  const handleCreateVideo = async (input: AdminCreateRewardVideoInput) => {
    const res = await dispatch(createAdminRewardVideo(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
      toast.success('Đã tạo video nhận xu', { message: input.title });
    }
  };

  const handleUpdateVideo = async (input: AdminUpdateRewardVideoInput) => {
    const res = await dispatch(updateAdminRewardVideo(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
      toast.success('Đã cập nhật video nhận xu');
    }
  };

  const handleUpdateSettings = async (input: AdminUpdateVideoRewardSettingsInput) => {
    const res = await dispatch(updateAdminVideoRewardSettings(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setSettingsOpen(false);
      toast.success('Đã lưu cấu hình xem video nhận xu');
    }
  };

  const { settings } = videosState;
  const isLoading = videosState.status === 'loading';

  const columns: AdminTableColumn<RewardVideoItemDto>[] = [
    {
      key: 'video',
      header: 'Video nhận xu',
      className: 'min-w-60',
      render: (video) => (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setPreviewVideo(video);
            }}
            className="relative flex h-14 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-gm-outline bg-gm-ink text-white"
            aria-label="Xem thử"
          >
            {video.thumbnailUrl ? (
              <>
                <Image
                  src={video.thumbnailUrl}
                  alt={video.title}
                  fill
                  sizes="40px"
                  className="object-cover"
                  unoptimized
                />
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-black/55">
                  <AppIcon name="play" size={13} />
                </span>
              </>
            ) : (
              <AppIcon name="play" size={16} />
            )}
          </button>
          <div className="min-w-0">
            <p className="font-semibold text-gm-ink">{video.title}</p>
            <p className="font-mono text-xs text-gm-ink-muted">
              #{video.videoId} · {video.aspectRatio} · #{video.displayOrder}
            </p>
            <p className="text-xs text-gm-ink-muted">{formatDateTimeVi(video.updatedAt)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Thời lượng (giây)',
      className: 'whitespace-nowrap',
      render: (video) => (
        <span className="font-mono text-xs font-semibold text-gm-ink">
          100% ({video.durationSeconds}s)
        </span>
      ),
    },
    {
      key: 'coin',
      header: 'Xu thưởng',
      className: 'whitespace-nowrap',
      render: (video) => <CoinBadge amount={video.rewardCoin ?? 0} size="sm" />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (video) => (
        <Badge variant={resolveVideoBadgeVariant(video.status)}>
          {labels.formatVideoStatus(video.status)}
        </Badge>
      ),
    },
    {
      key: 'version',
      header: 'Phiên bản',
      className: 'whitespace-nowrap',
      render: (video) => (
        <span className="font-mono text-xs font-semibold text-gm-ink-muted">v{video.version}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (video) => (
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <IconButton
            icon="play"
            variant="neutral"
            label="Xem thử"
            onClick={() => {
              setPreviewVideo(video);
            }}
          />
          {video.status !== 'ARCHIVED' && (
            <IconButton
              icon={video.status === 'PUBLISHED' ? 'eye-off' : 'globe'}
              variant={video.status === 'PUBLISHED' ? 'warning' : 'success'}
              label={video.status === 'PUBLISHED' ? 'Gỡ xuất bản' : 'Xuất bản'}
              onClick={() => {
                handleQuickPublishToggle(video);
              }}
            />
          )}
          <IconButton
            icon="edit"
            variant="primary"
            label="Chỉnh sửa"
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              dispatch(clearUploadedRewardVideo());
              setEditingVideo(video);
              setFormOpen(true);
            }}
          />
          <IconButton
            icon="trash"
            variant="danger"
            label="Xóa"
            onClick={() => {
              dispatch(
                requestAdminDeleteConfirm({
                  kind: 'REWARD_VIDEO',
                  videoId: video.videoId,
                  title: video.title,
                  durationSeconds: video.durationSeconds,
                  status: video.status,
                }),
              );
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <AdminBillingShell
      title="Quản lý video nhận xu & cấu hình xem"
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="settings" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setSettingsOpen(true);
            }}
          >
            Cấu hình xem video
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              dispatch(clearUploadedRewardVideo());
              setEditingVideo(null);
              setFormOpen(true);
            }}
          >
            Đăng tải video mới
          </Button>
        </>
      }
    >
      {settings && (
        <AdminStatGrid columns={3}>
          <AdminStatCard
            label="Tính năng xem video nhận xu"
            value={settings.enabled ? 'Đang bật' : 'Đang tắt'}
          />
          <AdminStatCard
            label="Lượt nhận xu miễn phí / ngày"
            value={`${settings.maxViewsPerDay} lượt`}
          />
          <AdminStatCard
            label="Giới hạn mỗi video"
            value="1 lần / ngày"
            hint="1 lần / 1 tài khoản / 1 ngày"
          />
        </AdminStatGrid>
      )}

      {videosState.error && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={videosState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(
              fetchAdminRewardVideos({
                page,
                limit: 20,
                status: statusFilter === 'ALL' ? undefined : statusFilter,
                search: trimToUndefined(search),
              }),
            );
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar>
            <AdminSearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Tìm theo tiêu đề hoặc mã video..."
            />
            <Select
              label="Trạng thái"
              value={statusFilter}
              options={VIDEO_STATUS_OPTIONS}
              onChange={(value) => {
                setPage(1);
                if (
                  value === 'DRAFT' ||
                  value === 'PUBLISHED' ||
                  value === 'PAUSED' ||
                  value === 'UNPUBLISHED' ||
                  value === 'ARCHIVED'
                ) {
                  setStatusFilter(value);
                } else {
                  setStatusFilter('ALL');
                }
              }}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={videosState.meta.page}
            hasNext={videosState.meta.hasNext}
            total={videosState.meta.total}
            totalPages={videosState.meta.totalPages}
            pageSize={videosState.meta.limit}
            itemCount={videosState.items.length}
            isLoading={isLoading}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={videosState.items}
          getRowKey={(video) => video.videoId}
          isLoading={isLoading}
          emptyTitle="Chưa có video nhận xu"
          emptyDescription="Đăng tải các video dọc ngắn để người dùng xem hết 100% thời lượng nhận xu thưởng."
          emptyActionLabel="Đăng tải video mới"
          onEmptyAction={() => {
            dispatch(clearUploadedRewardVideo());
            setEditingVideo(null);
            setFormOpen(true);
          }}
        />
      </AdminDataCard>

      {formOpen && (
        <AdminRewardVideoFormModal
          key={editingVideo ? `rv-${editingVideo.videoId}-${editingVideo.version}` : 'rv-new'}
          isOpen={formOpen}
          editingVideo={editingVideo}
          uploadStatus={videosState.uploadStatus}
          uploadError={videosState.uploadError}
          uploadErrorCode={videosState.uploadErrorCode}
          thumbnailUploadStatus={videosState.thumbnailUploadStatus}
          thumbnailUploadError={videosState.thumbnailUploadError}
          thumbnailUploadErrorCode={videosState.thumbnailUploadErrorCode}
          isSubmitting={videosState.mutationStatus === 'loading'}
          mutationError={videosState.mutationError}
          onClose={() => {
            setFormOpen(false);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onUploadFile={handleUploadFile}
          onUploadThumbnailFile={handleUploadThumbnail}
          onSubmitCreate={(input) => {
            void handleCreateVideo(input);
          }}
          onSubmitUpdate={(input) => {
            void handleUpdateVideo(input);
          }}
        />
      )}

      {settingsOpen && (
        <AdminVideoRewardSettingsModal
          key={`vrs-${settings?.version ?? 0}`}
          isOpen={settingsOpen}
          settings={settings}
          isSubmitting={videosState.settingsMutationStatus === 'loading'}
          error={videosState.settingsError}
          onClose={() => {
            setSettingsOpen(false);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onSubmit={(input) => {
            void handleUpdateSettings(input);
          }}
        />
      )}

      <AdminVideoPreviewModal
        video={previewVideo}
        onClose={() => {
          setPreviewVideo(null);
        }}
      />
    </AdminBillingShell>
  );
};
