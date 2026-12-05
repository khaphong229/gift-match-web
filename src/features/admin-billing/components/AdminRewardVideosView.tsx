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
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  IconButton,
  SearchInput,
  Toast,
} from '@/components/ui';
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
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { trimToUndefined } from '../utils/adminFormParsers';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import {
  AdminRewardVideoFormModal,
  AdminVideoPreviewModal,
  AdminVideoRewardSettingsModal,
} from './AdminRewardVideoModals';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_GROUP_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
  ADMIN_FILTER_SELECT_CLASS,
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
  AdminTableScroll,
  AdminTableStateBox,
} from './shared/AdminTableLayout';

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
    }
  };

  const handleUpdateVideo = async (input: AdminUpdateRewardVideoInput) => {
    const res = await dispatch(updateAdminRewardVideo(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
    }
  };

  const handleUpdateSettings = async (input: AdminUpdateVideoRewardSettingsInput) => {
    const res = await dispatch(updateAdminVideoRewardSettings(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setSettingsOpen(false);
    }
  };

  const { settings } = videosState;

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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
            <p className="text-xs font-semibold text-[#7D828A]">Bật tính năng xem video nhận xu</p>
            <div className="mt-1">
              <Badge variant={settings.enabled ? 'success' : 'neutral'}>
                {settings.enabled ? 'Đang bật' : 'Đang tắt'}
              </Badge>
            </div>
          </div>
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
            <p className="text-xs font-semibold text-[#7D828A]">Lượt nhận xu miễn phí / ngày</p>
            <p className="mt-1 text-sm font-extrabold text-[#EF6B5B]">
              {`${settings.maxViewsPerDay} lượt / ngày`}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
            <p className="text-xs font-semibold text-[#7D828A]">Giới hạn mỗi video</p>
            <p className="mt-1 text-sm font-extrabold text-[#EF6B5B]">
              1 lần / 1 tài khoản / 1 ngày
            </p>
          </div>
        </div>
      )}

      <Toast
        isOpen={Boolean(videosState.error)}
        variant="error"
        title="Thao tác không thành công"
        message={videosState.error ?? ''}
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

      <AdminDataCard
        toolbar={
          <div className={ADMIN_FILTER_BAR_CLASS}>
            <div className={ADMIN_FILTER_SEARCH_WRAP_CLASS}>
              <SearchInput
                value={search}
                placeholder="Tìm theo tiêu đề hoặc mã video..."
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  setPage(1);
                  void dispatch(
                    fetchAdminRewardVideos({
                      page: 1,
                      limit: 20,
                      status: statusFilter === 'ALL' ? undefined : statusFilter,
                      search: trimToUndefined(search),
                    }),
                  );
                }}
              />
            </div>

            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <select
                value={statusFilter}
                aria-label="Trạng thái"
                onChange={(e) => {
                  const v = e.target.value;
                  setPage(1);
                  if (
                    v === 'DRAFT' ||
                    v === 'PUBLISHED' ||
                    v === 'PAUSED' ||
                    v === 'UNPUBLISHED' ||
                    v === 'ARCHIVED'
                  ) {
                    setStatusFilter(v);
                  } else {
                    setStatusFilter('ALL');
                  }
                }}
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">Tất cả trạng thái video</option>
                <option value="PUBLISHED">Đã xuất bản</option>
                <option value="DRAFT">Bản nháp</option>
                <option value="PAUSED">Tạm dừng</option>
                <option value="UNPUBLISHED">Đã gỡ xuất bản</option>
                <option value="ARCHIVED">Đã lưu trữ</option>
              </select>
            </div>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={videosState.meta}
            isLoading={videosState.status === 'loading'}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        }
      >
        {videosState.status !== 'loading' && videosState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={92}
              title="Chưa có video nhận xu"
              description="Đăng tải các video dọc ngắn để người dùng xem hết 100% thời lượng nhận xu thưởng."
              actionLabel="Đăng tải video mới"
              onActionClick={() => {
                dispatch(clearUploadedRewardVideo());
                setEditingVideo(null);
                setFormOpen(true);
              }}
            />
          </AdminTableStateBox>
        )}

        {videosState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>Video nhận xu</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Thời lượng (giây)</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Xu thưởng</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Trạng thái</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Phiên bản</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {videosState.items.map((video) => {
                  const effectiveCoin = video.rewardCoin ?? 0;

                  return (
                    <tr key={video.videoId} className="hover:bg-[#FCF9F2]/60">
                      <td className={`${ADMIN_TABLE_TD_CLASS} min-w-60`}>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewVideo(video);
                            }}
                            className="relative flex h-14 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-[#ECE6DA] bg-[#23272D] text-white"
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
                            <p className="font-extrabold text-[#23272D]">{video.title}</p>
                            <p className="font-mono text-[11px] text-[#7D828A]">
                              #{video.videoId} · {video.aspectRatio} · #{video.displayOrder}
                            </p>
                            <p className="text-[11px] text-[#7D828A]">
                              {formatDateTimeVi(video.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td
                        className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-extrabold whitespace-nowrap text-[#23272D]`}
                      >
                        100% ({video.durationSeconds}s)
                      </td>
                      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                        <CoinBadge amount={effectiveCoin} size="sm" />
                      </td>
                      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                        <Badge variant={resolveVideoBadgeVariant(video.status)}>
                          {labels.formatVideoStatus(video.status)}
                        </Badge>
                      </td>
                      <td
                        className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#7D828A]`}
                      >
                        v{video.version}
                      </td>
                      <td
                        aria-label="Thao tác"
                        className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                      >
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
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
