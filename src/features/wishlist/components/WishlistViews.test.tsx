/**
 * Browser UI tests cho trọn bộ luồng Wishlist (Figma 10:3279, 148:3776, 148:3829).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';
import { wishlistApi } from '../services/wishlistApi';
import { MyWishlistView } from './MyWishlistView';
import { PublicWishlistView } from './PublicWishlistView';

const MOCK_CATALOG_PRODUCT: CatalogProductItem = {
  id: 101,
  sku: 'GM-TEA-101',
  name: 'Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo',
  slug: 'bo-qua-tra-thao-moc',
  description: null,
  price: 650_000,
  originalPrice: 820_000,
  thumbnailUrl: '',
  images: [],
  affiliateUrl: 'https://shopee.vn/giftmatch-tea-101',
  merchantSource: 'SHOPEE',
  externalItemId: null,
  customMeaningText: 'Gửi gắm lời chúc sức khỏe bền lâu và sự thư thái.',
  rating: 4.9,
  reviewCount: 240,
  clickCount: 88,
  status: 'ACTIVE',
  tagSlugs: [],
  meaningSlugs: [],
  tags: [],
  meanings: [],
};

describe('Wishlist flow views', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders enriched wishlist cards, toggles share modal to public bar, and removes items', async () => {
    vi.spyOn(wishlistApi, 'getMine').mockResolvedValue({
      items: [
        {
          id: 1,
          productId: 101,
          productName: 'Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo',
          thumbnailUrl: null,
          affiliateUrl: 'https://shopee.vn/giftmatch-tea-101',
          merchantSource: 'SHOPEE',
          savedPrice: 650_000,
          currentPrice: 650_000,
          priceDrop: 0,
          priceSource: 'LIVE_CATALOG',
          createdAt: '2026-12-08T00:00:00.000Z',
        },
      ],
      share: {
        isActive: false,
        shareToken: null,
        shareUrl: null,
        publicTitle: null,
        viewCount: 0,
      },
    });
    vi.spyOn(catalogApi, 'getProductById').mockResolvedValue(MOCK_CATALOG_PRODUCT);
    const enableSpy = vi.spyOn(wishlistApi, 'enableShare').mockResolvedValue({
      isActive: true,
      shareToken: 'minh-do-8a2f',
      shareUrl: 'https://giftmatch.vn/w/minh-do-8a2f',
      publicTitle: 'Quà sinh nhật tháng 12',
      viewCount: 3,
    });
    const removeSpy = vi.spyOn(wishlistApi, 'removeItem').mockResolvedValue();

    await render(<MyWishlistView />);

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Danh sách ước' }))
      .toBeVisible();
    await expect.element(page.getByText('1 món quà đã lưu')).toBeVisible();
    await expect.element(page.getByText('-21%')).toBeVisible();
    await expect.element(page.getByText('Shopee Mall')).toBeVisible();
    await expect.element(page.getByText('4.9 ★')).toBeVisible();
    await expect
      .element(page.getByText('“Gửi gắm lời chúc sức khỏe bền lâu và sự thư thái.”'))
      .toBeVisible();

    // Thanh trạng thái công khai không hiển thị khi đang ở chế độ riêng tư
    expect(document.querySelector('[aria-label="Trạng thái chia sẻ công khai"]')).toBeNull();

    // Mở Modal Chia sẻ và bật công tắc chia sẻ công khai
    await page.getByRole('button', { name: 'Chia sẻ công khai' }).click();
    await expect.element(page.getByRole('dialog')).toBeVisible();

    await page
      .getByPlaceholder('Ví dụ: Quà sinh nhật tháng 12 của mình')
      .fill('Quà sinh nhật tháng 12');
    await page.getByRole('switch', { name: 'Bật link chia sẻ công khai' }).click();

    expect(enableSpy).toHaveBeenCalledWith('Quà sinh nhật tháng 12');
    await expect
      .element(page.getByRole('link', { name: /Xem trước trang công khai/u }))
      .toBeVisible();

    await page.getByRole('button', { name: 'Đóng' }).last().click();

    // Thanh PublicShareBar hiện ra gọn gàng sau khi bật chia sẻ
    await expect.element(page.getByText('Đang bật link công khai')).toBeVisible();
    await expect.element(page.getByText('· Đã có 3 lượt xem')).toBeVisible();

    // Xóa món bằng nút trái tim có nhãn rõ nghĩa
    await page.getByRole('button', { name: 'Bỏ khỏi danh sách ước' }).click();
    expect(removeSpy).toHaveBeenCalledWith(101);
    await expect.element(page.getByText('Danh sách ước đang trống')).toBeVisible();
  });

  it('renders public shared wishlist with owner card, embedded buy CTA, and no heart button', async () => {
    vi.spyOn(wishlistApi, 'getPublic').mockResolvedValue({
      ownerName: 'Minh Đỗ',
      publicTitle: null,
      items: [
        {
          productId: 101,
          productName: 'Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo',
          thumbnailUrl: null,
          affiliateUrl: 'https://shopee.vn/giftmatch-tea-101',
          merchantSource: 'SHOPEE',
          currentPrice: 650_000,
          priceSource: 'LIVE_CATALOG',
        },
      ],
    });
    vi.spyOn(catalogApi, 'getProductById').mockResolvedValue(MOCK_CATALOG_PRODUCT);

    await render(<PublicWishlistView token="minh-do-8a2f" />);

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Danh sách ước của Minh Đỗ' }))
      .toBeVisible();
    await expect.element(page.getByText('Công khai · Chỉ xem')).toBeVisible();
    await expect.element(page.getByText('-21%')).toBeVisible();
    await expect
      .element(page.getByRole('link', { name: 'Mua tặng trên Shopee Mall →' }))
      .toBeVisible();
    await expect.element(page.getByText('Muốn tạo danh sách ước của riêng bạn?')).toBeVisible();

    // Trang công khai chỉ xem không hiện nút trái tim chỉnh sửa wishlist
    expect(document.querySelector('[aria-label="Bỏ khỏi danh sách ước"]')).toBeNull();
    expect(document.querySelector('[aria-label="Lưu vào danh sách ước"]')).toBeNull();
  });
});
