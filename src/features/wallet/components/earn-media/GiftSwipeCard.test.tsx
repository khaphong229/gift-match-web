import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { SwipeCatalogProduct } from '@/features/wallet/types/earnMedia.types';
import { GiftMatchMascotReward } from './GiftMatchMascotReward';
import { GiftSwipeCard } from './GiftSwipeCard';

const sampleGift: SwipeCatalogProduct = {
  productId: 101,
  title: 'Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo Thượng Hạng',
  price: 650_000,
  originalPrice: 820_000,
  discountPercent: 25,
  matchScore: 9.4,
  merchantName: 'Shopee Mall',
  meaningQuote: 'Món quà sức khỏe ấm áp trao gửi người trân quý.',
};

describe('Gift swipe TikTok components', () => {
  describe(GiftSwipeCard, () => {
    it('renders single-screen gift title, pricing, discount, and deal badges', async () => {
      const onToggleWishlist = vi.fn<(productId: number) => void>();

      await render(
        <div className="h-[640px] w-[360px]">
          <GiftSwipeCard
            product={sampleGift}
            slideIndex={0}
            isTracking
            isRewarded={false}
            isWishlisted={false}
            onToggleWishlist={onToggleWishlist}
          />
        </div>,
      );

      await expect.element(page.getByText(sampleGift.title)).toBeVisible();
      await expect.element(page.getByText('Flash sale')).toBeVisible();
      await expect.element(page.getByText('Đang tính giờ')).toBeVisible();
      await expect.element(page.getByText('-25%')).toBeVisible();
    });

    it('toggles wishlist when pressing the floating heart button', async () => {
      const onToggleWishlist = vi.fn<(productId: number) => void>();

      await render(
        <div className="h-[640px] w-[360px]">
          <GiftSwipeCard
            product={sampleGift}
            slideIndex={1}
            isTracking={false}
            isRewarded
            isWishlisted={false}
            onToggleWishlist={onToggleWishlist}
          />
        </div>,
      );

      await page.getByRole('button', { name: 'Lưu vào wishlist' }).click();

      expect(onToggleWishlist).toHaveBeenCalledExactlyOnceWith(101);
      await expect.element(page.getByText('Đã nhận xu')).toBeVisible();
    });

    it('invokes detail handler when pressing the view detail button without toggling wishlist', async () => {
      const onToggleWishlist = vi.fn<(productId: number) => void>();
      const onOpenDetail = vi.fn<(productId: number) => void>();

      await render(
        <div className="h-[640px] w-[360px]">
          <GiftSwipeCard
            product={sampleGift}
            slideIndex={0}
            isTracking
            isRewarded={false}
            isWishlisted={false}
            onToggleWishlist={onToggleWishlist}
            onOpenDetail={onOpenDetail}
          />
        </div>,
      );

      await page.getByRole('button', { name: `Xem chi tiết ${sampleGift.title}` }).click();

      expect(onOpenDetail).toHaveBeenCalledExactlyOnceWith(101);
      expect(onToggleWishlist).not.toHaveBeenCalled();
    });
  });

  describe(GiftMatchMascotReward, () => {
    it('invokes mascot claim handler only when pressed directly by the user', async () => {
      const onPressMascot = vi.fn<() => void>();

      await render(
        <div className="relative h-40 w-80 bg-black">
          <GiftMatchMascotReward
            ringProgress={1}
            isAnimatingProgress={false}
            coinReward={10}
            eligibleToClaim
            isRewarded={false}
            isClaiming={false}
            celebrationKey={null}
            celebrationCoins={null}
            transientHint={null}
            onPressMascot={onPressMascot}
          />
        </div>,
      );

      expect(onPressMascot).not.toHaveBeenCalled();

      await page.getByText('+10 xu · Chạm nhận').click();

      expect(onPressMascot).toHaveBeenCalledOnce();
    });
  });
});
