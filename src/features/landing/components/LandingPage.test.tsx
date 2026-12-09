/**
 * Browser UI test cho toàn bộ trang Landing Page công khai (/).
 */

import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import { makeStore } from '@/stores/store';
import {
  FinalCtaSection,
  GiftCrmTimelineSection,
  HowItWorksShowcaseSection,
  LandingFooter,
  LandingHero,
  LandingPricingSection,
  WhyGiftMatchSection,
} from './index';

describe('LandingPage sections', () => {
  it('renders Hero with animated Ask GiGi, live product card and all updated Figma sections', async () => {
    vi.spyOn(catalogApi, 'listProducts').mockResolvedValue([
      {
        id: 104,
        sku: 'GM-PEN-104',
        name: 'Hộp Quà Bút Ký Doanh Nhân Gỗ Sồi',
        slug: 'hop-qua-but-ky-104',
        description: null,
        price: 480_000,
        originalPrice: 560_000,
        thumbnailUrl: '',
        images: [],
        affiliateUrl: 'https://shopee.vn/but-ky-104',
        merchantSource: 'SHOPEE',
        externalItemId: null,
        customMeaningText: 'Chúc sự nghiệp thăng tiến',
        rating: 4.9,
        reviewCount: 80,
        clickCount: 95,
        status: 'ACTIVE',
        tagSlugs: ['boss'],
        meaningSlugs: ['biet-on'],
        tags: [],
        meanings: [],
      },
    ]);

    await render(
      <Provider store={makeStore()}>
        <div id="landing-root" className="flex flex-col overflow-x-clip bg-gm-canvas font-sans">
          <LandingHero />
          <WhyGiftMatchSection />
          <HowItWorksShowcaseSection />
          <GiftCrmTimelineSection />
          <LandingPricingSection />
          <FinalCtaSection />
          <LandingFooter />
        </div>
      </Provider>,
    );

    window.scrollTo({ top: 0, behavior: 'instant' });

    const root = document.querySelector('#landing-root');
    expect(root ? window.getComputedStyle(root).overflowY : '').toBe('visible');

    const heroSection = document.querySelector('#landing-root > section');
    expect(heroSection ? window.getComputedStyle(heroSection).overflowY : '').toBe('visible');

    await page.getByRole('button', { name: 'Biết ơn' }).click();
    await expect.element(page.getByRole('button', { name: 'Khích lệ' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Tinh tế' })).toBeVisible();
    await page.getByRole('button', { name: 'Khích lệ' }).click();

    await expect
      .element(
        page.getByRole('heading', { level: 1, name: /Tặng gì bây giờ\?.*Hỏi GiGi là có\./u }),
      )
      .toBeVisible();
    await expect
      .element(page.getByLabelText('GiGi – trợ lý tặng quà đang vẫy tay chào'))
      .toBeVisible();
    await expect.element(page.getByText('Hộp Quà Bút Ký Doanh Nhân Gỗ Sồi')).toBeVisible();

    document.querySelector('#tinh-nang')?.scrollIntoView({ behavior: 'instant' });
    await expect
      .element(page.getByText('Một nền tảng trọn vẹn cho mọi dịp tặng quà'))
      .toBeVisible();

    document.querySelector('#quy-trinh')?.scrollIntoView({ behavior: 'instant' });
    await expect
      .element(page.getByText('Hộp Quà Trà Hoa Cúc & Mật Ong Rừng Cao Cấp'))
      .toBeVisible();
    await expect.element(page.getByText('GiGi khuyên chọn')).toBeVisible();

    document.querySelector('#lich-nhac')?.scrollIntoView({ behavior: 'instant' });
    await expect
      .element(page.getByText('Không bao giờ quên ngày quan trọng của người thương'))
      .toBeVisible();
    await expect.element(page.getByText('TH01 ÂL')).toBeVisible();

    document.querySelector('#bang-gia')?.scrollIntoView({ behavior: 'instant' });
    await expect.element(page.getByText('Gói GiftMatch Pro (Tháng)')).toBeVisible();
    await expect.element(page.getByText('49.000đ')).toBeVisible();

    document.querySelector('#bat-dau')?.scrollIntoView({ behavior: 'instant' });
    await expect
      .element(page.getByText('Sẵn sàng tìm món quà khiến người nhận mỉm cười?'))
      .toBeVisible();
    await expect.element(page.getByText('© 2026 GiftMatch')).toBeVisible();
    expect(document.querySelector('footer .gm-scroll-reveal')).toBeNull();

    window.scrollTo({ top: 0, behavior: 'instant' });
    await expect
      .poll(
        () =>
          document.querySelector<HTMLElement>('#bat-dau .gm-scroll-reveal')?.dataset.visible ?? '',
      )
      .toBe('false');
  });
});
