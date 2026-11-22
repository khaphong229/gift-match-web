import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type {
  AdminCreateRewardVideoInput,
  AdminUpdateRewardVideoInput,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import messages from '@/locales/vi.json';
import { AdminRewardVideoFormModal } from './AdminRewardVideoModals';

const renderFormModal = async (editingVideo: RewardVideoItemDto | null) => {
  const onSubmitCreate = vi.fn<(input: AdminCreateRewardVideoInput) => void>();
  const onSubmitUpdate = vi.fn<(input: AdminUpdateRewardVideoInput) => void>();
  const screen = await render(
    <NextIntlClientProvider locale="vi" messages={messages}>
      <AdminRewardVideoFormModal
        isOpen
        editingVideo={editingVideo}
        uploadStatus="idle"
        uploadError={null}
        uploadErrorCode={null}
        thumbnailUploadStatus="idle"
        thumbnailUploadError={null}
        thumbnailUploadErrorCode={null}
        isSubmitting={false}
        mutationError={null}
        onClose={vi.fn<() => void>()}
        onUploadFile={vi
          .fn<(file: File) => Promise<CloudinaryUploadRewardVideoResponseDto | null>>()
          .mockResolvedValue(null)}
        onUploadThumbnailFile={vi
          .fn<(file: File) => Promise<CloudinaryUploadRewardThumbnailResponseDto | null>>()
          .mockResolvedValue(null)}
        onSubmitCreate={onSubmitCreate}
        onSubmitUpdate={onSubmitUpdate}
      />
    </NextIntlClientProvider>,
  );
  return { screen, onSubmitCreate, onSubmitUpdate };
};

describe('Reward video form modal', () => {
  it('renders read-only auto-detected fields without raw translation keys', async () => {
    const { screen } = await renderFormModal(null);

    await expect.element(page.getByLabelText('Thời lượng (giây) *')).toHaveAttribute('readonly');
    await expect.element(page.getByLabelText('Tỉ lệ khung hình *')).toHaveAttribute('readonly');
    await expect.element(page.getByText('Tải tệp video dọc', { exact: true })).toBeVisible();
    expect(screen.container.ownerDocument.body.textContent).not.toContain('AdminBilling.');
  });

  it('blocks submit until duration and aspect ratio are detected', async () => {
    const { onSubmitCreate } = await renderFormModal(null);

    await page.getByRole('button', { name: messages.AdminBilling.common_save }).click();

    await expect
      .element(page.getByText(messages.AdminBilling.videos_metadata_required))
      .toBeVisible();
    expect(onSubmitCreate).not.toHaveBeenCalled();
  });

  it('shows the stored duration and aspect ratio when editing a video', async () => {
    await renderFormModal({
      videoId: 'rv-1',
      title: 'Video dọc',
      description: null,
      videoUrl: 'https://res.cloudinary.com/demo/video/upload/v1/sample.mp4',
      thumbnailUrl: '',
      cloudinaryPublicId: null,
      durationSeconds: 27,
      rewardCoin: 15,
      aspectRatio: '3:4',
      displayOrder: 0,
      status: 'DRAFT',
      version: 2,
      publishedAt: null,
      createdAt: '2026-11-18T00:00:00.000Z',
      updatedAt: '2026-11-18T00:00:00.000Z',
    });

    await expect.element(page.getByLabelText('Thời lượng (giây) *')).toHaveValue('27');
    await expect.element(page.getByLabelText('Tỉ lệ khung hình *')).toHaveValue('3:4');
  });
});
