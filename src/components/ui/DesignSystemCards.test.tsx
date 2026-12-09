import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { Card, DateTile, EventCard, OccasionCard, ProductCard, QuestCard, StatCard } from './index';

describe('GiftMatch Design System Cards', () => {
  it('renders Card variants including embedded borderless shell', async () => {
    await render(
      <div>
        <Card variant="default">Thẻ mặc định</Card>
        <Card variant="embedded">Thẻ nhúng</Card>
      </div>,
    );

    await expect.element(page.getByText('Thẻ mặc định')).toBeVisible();
    await expect.element(page.getByText('Thẻ nhúng')).toBeVisible();
  });

  it('renders DateTile in sm and md sizes with default and accent tones', async () => {
    const { container } = await render(
      <div>
        <DateTile day="13" month="TH11" size="sm" />
        <DateTile day="24" month="THÁNG 12" size="md" tone="accent" />
      </div>,
    );

    await expect.element(page.getByText('TH11')).toBeVisible();
    await expect.element(page.getByText('13')).toBeVisible();
    await expect.element(page.getByText('THÁNG 12')).toBeVisible();
    await expect.element(page.getByText('24')).toBeVisible();
    expect(container.querySelector('.bg-gm-primary-soft')).toBeNull();
  });

  it('renders OccasionCard for upcoming and regular occasions', async () => {
    await render(
      <div>
        <OccasionCard
          title="Giáng sinh"
          day="24"
          month="THÁNG 12"
          subtitle="Nến thơm, khăn len & hộp quà ấm áp"
          meta="124 gợi ý quà"
          isUpcoming
          countdownLabel="Còn 19 ngày"
          href="/products?occasion=giang-sinh"
        />
        <OccasionCard
          title="Nhà giáo Việt Nam"
          day="20"
          month="THÁNG 11"
          subtitle="Bút ký, sổ khắc tên & trà tri ân"
          meta="86 gợi ý quà"
          href="/products?occasion=nha-giao-viet-nam"
        />
      </div>,
    );

    await expect.element(page.getByText('Giáng sinh')).toBeVisible();
    await expect.element(page.getByText('Còn 19 ngày')).toBeVisible();
    await expect.element(page.getByText('Khám phá')).toBeVisible();
    await expect.element(page.getByText('Nhà giáo Việt Nam')).toBeVisible();
    await expect.element(page.getByText('86 gợi ý quà')).toBeVisible();
  });

  it('renders EventCard with date tile, urgency badge, and link', async () => {
    await render(
      <EventCard
        day="13"
        month="TH11"
        recipientName="Chị Lan"
        relationship="Chị gái"
        occasionTitle="Sinh nhật lần thứ 28"
        daysLeftLabel="Còn 3 ngày"
        isUrgent
        href="/goi-y-qua"
      />,
    );

    await expect.element(page.getByText('Chị Lan')).toBeVisible();
    await expect.element(page.getByText('Còn 3 ngày')).toBeVisible();
    await expect.element(page.getByRole('link', { name: /Tìm quà/u })).toBeVisible();
  });

  it('renders QuestCard and StatCard with footer and delta metadata', async () => {
    await render(
      <div>
        <QuestCard
          icon={<span>🔥</span>}
          title="Điểm danh mỗi ngày"
          description="Giữ chuỗi 7 ngày nhận rương quà 500 xu"
          rewardLabel="+50 Xu"
          footerLeft={<span>Chuỗi 3/7 ngày</span>}
          footerRight={<span>✓ Đã nhận hôm nay</span>}
        />
        <StatCard label="Tổng gợi ý tuần này" value="1.280" delta="+18%" deltaTone="success" />
      </div>,
    );

    await expect.element(page.getByText('Điểm danh mỗi ngày')).toBeVisible();
    await expect.element(page.getByText('+50 Xu')).toBeVisible();
    await expect.element(page.getByText('1.280')).toBeVisible();
    await expect.element(page.getByText('+18%')).toBeVisible();
  });

  it('renders upgraded ProductCard with discount, score, quote box, and embedded option', async () => {
    const onSelect = vi.fn<(id: string) => void>();

    const { container } = await render(
      <ProductCard
        embedded
        id="p-1"
        title="Dây Chuyền Bạc 925 Mặt Cỏ Bốn Lá"
        price={390_000}
        originalPrice={480_000}
        discountPercent={19}
        matchScore={9.8}
        meaningQuote="Lời chúc may mắn luôn đồng hành cùng em."
        merchantName="Shopee Mall"
        deliveryBadge="4.9 ★"
        onSelect={onSelect}
      />,
    );

    await expect.element(page.getByText('-19%')).toBeVisible();
    await expect.element(page.getByText('9.8')).toBeVisible();
    await expect
      .element(page.getByText('“Lời chúc may mắn luôn đồng hành cùng em.”'))
      .toBeVisible();
    expect(container.querySelector('.text-gm-coin')).not.toBeNull();

    await page.getByRole('button', { name: 'Dây Chuyền Bạc 925 Mặt Cỏ Bốn Lá' }).last().click();
    expect(onSelect).toHaveBeenCalledWith('p-1');
  });
});
