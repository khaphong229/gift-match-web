/**
 * Component HomeBentoGrid: Lưới Bento Grid phím tắt tiện ích nhanh.
 *
 * Khớp thiết kế Bento 5 khối đặc trưng trong V1-Home.html.
 */

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, CalendarIcon, CoinIcon, SparkleIcon, UsersIcon } from '@/components/icons';

export const HomeBentoGrid = (props: { className?: string }) => (
  <div
    className={`grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
      props.className ?? ''
    }`}
  >
    {/* Khối 1: Tặng quà thông minh (Khối lớn nổi bật màu vàng) */}
    <Link
      href="/nguoi-nhan"
      className="group relative flex flex-col justify-between overflow-hidden rounded-[30px] border border-[#DAD6CE] bg-[#F2B544] p-6 text-[#1C1F26] shadow-sm transition-all hover:-translate-y-1 hover:shadow-md md:col-span-2"
    >
      <div className="flex items-start justify-between">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xs transition-transform group-hover:scale-105">
          <Image
            src="/assets/giftmatch/feature/png/gift.png"
            alt="Tặng quà thông minh"
            width={40}
            height={40}
          />
        </div>
        <span className="rounded-full bg-[#1C1F26] px-3 py-1 text-xs font-black text-white">
          Nổi bật nhất
        </span>
      </div>

      <div className="mt-8 flex flex-col gap-2">
        <h2 className="text-2xl font-black tracking-tight text-[#1C1F26] sm:text-[26px]">
          Tặng quà thông minh cùng GiGi
        </h2>
        <p className="max-w-md text-sm font-semibold text-[#1C1F26]/80">
          Chỉ 3 bước chọn người nhận, dịp tặng và ngân sách. AI sẽ tự động phân tích tính cách để
          gợi ý chuẩn xác 98%.
        </p>
      </div>

      <div className="mt-5 inline-flex items-center gap-2 text-sm font-black text-[#1C1F26] group-hover:underline">
        <span>Bắt đầu gợi ý quà</span>
        <ArrowRightIcon size={16} />
      </div>
    </Link>

    {/* Khối 2: Lịch sự kiện & Nhắc nhở (Xanh mint) */}
    <Link
      href="/lich"
      className="group relative flex flex-col justify-between rounded-[30px] border border-[#DAD6CE] bg-[#E2F1EE] p-6 text-[#0E7C6B] shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0E7C6B] shadow-xs">
          <CalendarIcon size={24} strokeWidth={2.4} />
        </div>
        <span className="rounded-full bg-[#0E7C6B] px-2.5 py-0.5 text-[11px] font-black text-white">
          3 dịp sắp tới
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-black text-[#1C1F26]">Lịch sự kiện</h3>
        <p className="text-xs font-medium text-[#5B6170]">
          Tự động đếm ngược ngày sinh nhật, kỷ niệm và ngày lễ truyền thống.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] group-hover:underline">
        <span>Xem lịch nhắc</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>

    {/* Khối 3: Ví Gift Coin (Vàng nhạt) */}
    <Link
      href="/vi-xu"
      className="group relative flex flex-col justify-between rounded-[30px] border border-[#DAD6CE] bg-[#FBF0D9] p-6 text-[#1C1F26] shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#F2B544] shadow-xs">
          <CoinIcon size={24} />
        </div>
        <span className="rounded-full bg-[#F2B544] px-2.5 py-0.5 text-[11px] font-black text-[#1C1F26]">
          1.250 Xu
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-black text-[#1C1F26]">Ví Gift Coin</h3>
        <p className="text-xs font-medium text-[#5B6170]">
          Điểm danh mỗi ngày nhận quà, tích xu đổi voucher giảm giá hấp dẫn.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#B07612] group-hover:underline">
        <span>Nhận xu hôm nay</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>

    {/* Khối 4: Khám phá Vận mệnh & Bói quà (Tím pastel) */}
    <div className="group relative flex flex-col justify-between rounded-[30px] border border-[#DAD6CE] bg-[#ECEEFB] p-6 text-[#1C1F26] shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#4F5BD5] shadow-xs">
          <SparkleIcon size={24} />
        </div>
        <span className="rounded-full bg-[#4F5BD5] px-2.5 py-0.5 text-[11px] font-black text-white">
          12 Cung
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-black text-[#1C1F26]">Bói quà & Vận mệnh</h3>
        <p className="text-xs font-medium text-[#5B6170]">
          Khám phá quà tặng hợp mệnh theo Chiêm tinh, Thần số học và Tarot.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#4F5BD5]">
        <span>Gợi ý theo mệnh</span>
        <ArrowRightIcon size={14} />
      </div>
    </div>

    {/* Khối 5: Quản lý người nhận (Trắng thanh lịch) */}
    <Link
      href="/nguoi-nhan"
      className="group relative flex flex-col justify-between rounded-[30px] border border-[#DAD6CE] bg-white p-6 text-[#1C1F26] shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F5F0] text-[#1C1F26] shadow-xs">
          <UsersIcon size={24} />
        </div>
        <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-black text-[#5B6170]">
          CRM Hồ sơ
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-black text-[#1C1F26]">Hồ sơ người nhận</h3>
        <p className="text-xs font-medium text-[#5B6170]">
          Ghi nhớ chi tiết kiêng kỵ, thói quen, ngân sách và lịch sử đã tặng.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] group-hover:underline">
        <span>Quản lý danh sách</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>
  </div>
);
