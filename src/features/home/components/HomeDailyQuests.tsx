/**
 * Component HomeDailyQuests: Mục nhiệm vụ điểm danh tích xu và vòng quay may mắn.
 *
 * Khớp thiết kế mục nhiệm vụ trong V1-Home.html.
 */

'use client';

import Link from 'next/link';
import { ArrowRightIcon, FeatureIcon } from '@/components/icons';
import { Button } from '@/components/ui';

export const HomeDailyQuests = (props: { className?: string }) => (
  <section className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${props.className ?? ''}`}>
    {/* 1. Điểm danh nhận xu */}
    <div className="flex flex-col justify-between gap-5 rounded-[28px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#E2F1EE]">
          <FeatureIcon name="streak" size={32} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-black text-[#1C1F26]">Điểm danh mỗi ngày</h3>
            <span className="rounded-full bg-[#FBF0D9] px-2 py-0.5 text-[10px] font-black text-[#B07612]">
              +50 Xu
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-[#5B6170]">
            Bạn đã điểm danh liên tục 3 ngày. Giữ chuỗi 7 ngày để nhận rương quà VIP 500 xu!
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#E2DED6] pt-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B]">
          <span>Đã nhận hôm nay</span>
          <span>✓</span>
        </div>
        <Link
          href="/vi-xu"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#5B6170] hover:text-[#1C1F26]"
        >
          <span>Ví xu của bạn</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>
    </div>

    {/* 2. Vòng quay may mắn */}
    <div className="flex flex-col justify-between gap-5 rounded-[28px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#ECEEFB]">
          <FeatureIcon name="lucky-spin" size={32} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-black text-[#1C1F26]">Vòng quay may mắn</h3>
            <span className="rounded-full bg-[#E8F4EC] px-2 py-0.5 text-[10px] font-black text-[#0E7C6B]">
              1 lượt miễn phí
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-[#5B6170]">
            Quay ngay hôm nay để nhận voucher Shopee Mall lên tới 200.000 đ hoặc xu thưởng.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#E2DED6] pt-4">
        <Link href="/vi-xu?modal=lucky-spin" className="w-full">
          <Button variant="accent" size="sm" fullWidth>
            Quay ngay bây giờ
          </Button>
        </Link>
      </div>
    </div>
  </section>
);
