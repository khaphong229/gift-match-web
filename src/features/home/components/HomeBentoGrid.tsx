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
    {/* Khối 1: Tặng quà thông minh (Nền trắng viền Soft Sand, badge Butter Yellow) */}
    <Link
      href="/goi-y-qua"
      className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md md:col-span-2"
    >
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDE8E1] transition-transform group-hover:scale-105">
          <Image
            src="/assets/giftmatch/feature/png/gift.png"
            alt="Tặng quà thông minh"
            width={34}
            height={34}
          />
        </div>
        <span className="rounded-full bg-[#FDF3D8] px-3 py-1 text-xs font-bold text-[#7A5300]">
          Nổi bật nhất
        </span>
      </div>

      <div className="mt-8 flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-[26px]">
          Tặng quà thông minh cùng GiGi
        </h2>
        <p className="max-w-md text-sm font-medium text-[#7D828A]">
          Chỉ 3 bước chọn người nhận, dịp tặng và ngân sách. Hệ thống gợi ý nhanh những món phù hợp
          nhất.
        </p>
      </div>

      <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-sm font-medium text-white transition-colors group-hover:bg-[#D95D4C]">
        <span>Bắt đầu gợi ý quà</span>
        <ArrowRightIcon size={16} />
      </div>
    </Link>

    {/* Khối 2: Lịch sự kiện & Nhắc nhở */}
    <Link
      href="/lich"
      className="group relative flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDE8E1] text-[#D95D4C]">
          <CalendarIcon size={24} strokeWidth={2.2} />
        </div>
        <span className="rounded-full bg-[#FDE8E1] px-2.5 py-1 text-[11px] font-bold text-[#D95D4C]">
          3 dịp sắp tới
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-[#23272D]">Lịch sự kiện</h3>
        <p className="text-xs font-medium text-[#7D828A]">
          Tự động đếm ngược ngày sinh nhật, kỷ niệm và ngày lễ truyền thống.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#D95D4C] group-hover:underline">
        <span>Xem lịch nhắc</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>

    {/* Khối 3: Ví Gift Coin */}
    <Link
      href="/vi-xu"
      className="group relative flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF3D8] text-[#7A5300]">
          <CoinIcon size={24} />
        </div>
        <span className="rounded-full bg-[#FDF3D8] px-2.5 py-1 text-[11px] font-bold text-[#7A5300]">
          1.250 Xu
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-[#23272D]">Ví Gift Coin</h3>
        <p className="text-xs font-medium text-[#7D828A]">
          Điểm danh mỗi ngày nhận quà, tích xu đổi voucher giảm giá hấp dẫn.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#D95D4C] group-hover:underline">
        <span>Nhận xu hôm nay</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>

    {/* Khối 4: Khám phá Vận mệnh & Bói quà */}
    <div className="group relative flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDE8E1] text-[#D95D4C]">
          <SparkleIcon size={24} />
        </div>
        <span className="rounded-full bg-[#FCF9F2] px-2.5 py-1 text-[11px] font-bold text-[#7D828A]">
          12 Cung
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-[#23272D]">Bói quà & Vận mệnh</h3>
        <p className="text-xs font-medium text-[#7D828A]">
          Khám phá quà tặng hợp mệnh theo Chiêm tinh, Thần số học và Tarot.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#D95D4C]">
        <span>Gợi ý theo mệnh</span>
        <ArrowRightIcon size={14} />
      </div>
    </div>

    {/* Khối 5: Quản lý người nhận */}
    <Link
      href="/nguoi-nhan"
      className="group relative flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCF9F2] text-[#23272D]">
          <UsersIcon size={24} />
        </div>
        <span className="rounded-full bg-[#FCF9F2] px-2.5 py-1 text-[11px] font-bold text-[#7D828A]">
          CRM Hồ sơ
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-[#23272D]">Hồ sơ người nhận</h3>
        <p className="text-xs font-medium text-[#7D828A]">
          Ghi nhớ chi tiết kiêng kỵ, thói quen, ngân sách và lịch sử đã tặng.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#D95D4C] group-hover:underline">
        <span>Quản lý danh sách</span>
        <ArrowRightIcon size={14} />
      </div>
    </Link>
  </div>
);
