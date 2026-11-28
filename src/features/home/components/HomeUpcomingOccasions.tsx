/**
 * Component HomeUpcomingOccasions: Danh sách sự kiện sắp tới cần chuẩn bị quà.
 *
 * Khớp thiết kế mục timeline sắp tới trong V1-Home.html.
 */

'use client';

import Link from 'next/link';
import { ArrowRightIcon, SettingsIcon, SparkleIcon } from '@/components/icons';
import {
  fetchNotificationSettings,
  openSettingsModal,
} from '@/features/notification/slices/notificationSlice';
import { useAppDispatch } from '@/stores/hooks';

export const HomeUpcomingOccasions = (props: { className?: string }) => {
  const dispatch = useAppDispatch();

  const handleOpenSettings = () => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  };
  const occasions = [
    {
      id: 'occ-1',
      recipientName: 'Chị Lan',
      relationship: 'Chị gái',
      event: 'Sinh nhật lần thứ 28',
      daysLeft: 3,
      date: '13 Tháng 11',
      budget: '800.000 đ – 1.500.000 đ',
      suggestedGift: 'Set Son YSL Rouge Pur Couture & Hộp Hoa Sáp Vĩnh Cửu',
      urgency: 'high',
    },
    {
      id: 'occ-2',
      recipientName: 'Minh',
      relationship: 'Bạn thân',
      event: 'Kỷ niệm 2 năm tình bạn',
      daysLeft: 15,
      date: '25 Tháng 11',
      budget: '500.000 đ – 1.000.000 đ',
      suggestedGift: 'Bàn Phím Cơ Không Dây RGB & Kê Cổ Tay Gỗ Óc Chó',
      urgency: 'medium',
    },
    {
      id: 'occ-3',
      recipientName: 'Mẹ yêu',
      relationship: 'Mẹ',
      event: 'Ngày Phụ nữ Việt Nam 20/10',
      daysLeft: 22,
      date: '02 Tháng 12',
      budget: '1.000.000 đ – 2.500.000 đ',
      suggestedGift: 'Máy Ngâm Chân Massage Thảo Dược Tự Động & Hộp Trà Đông Trùng',
      urgency: 'normal',
    },
  ];

  return (
    <section className={`flex flex-col gap-4 ${props.className ?? ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-black text-[#1C1F26] sm:text-2xl">Sự kiện sắp tới</h2>
          <span className="rounded-full bg-[#FEECEC] px-3 py-0.5 text-xs font-bold text-[#E5484D]">
            3 dịp cần chú ý
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-[#F7F6F2] px-3 py-1 text-xs font-semibold text-[#1C1F26] shadow-2xs transition hover:border-[#0E7C6B] hover:bg-[#E2F1EE] hover:text-[#0E7C6B]"
            title="Cài đặt thông báo & kênh nhắc nhở"
          >
            <SettingsIcon size={12} />
            <span>Cài đặt nhắc</span>
          </button>
          <Link
            href="/lich"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] hover:underline sm:text-sm"
          >
            <span>Xem tất cả lịch</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {occasions.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-4 rounded-[26px] border border-[#DAD6CE] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-black ${
                    item.urgency === 'high'
                      ? 'bg-[#E5484D] text-white'
                      : 'bg-[#FBF0D9] text-[#1C1F26]'
                  }`}
                >
                  Còn {item.daysLeft} ngày
                </span>
                <span className="text-xs font-semibold text-[#7C8293]">{item.date}</span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-[#1C1F26]">
                    {item.recipientName}
                  </span>
                  <span className="text-xs text-[#7C8293]">({item.relationship})</span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#5B6170]">{item.event}</p>
              </div>

              {/* Gợi ý từ GiGi */}
              <div className="flex items-start gap-2 rounded-2xl bg-[#E2F1EE] p-3 text-xs font-semibold text-[#0E7C6B]">
                <SparkleIcon size={16} className="mt-0.5 shrink-0" />
                <span>GiGi gợi ý: {item.suggestedGift}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E2DED6] pt-3 text-xs font-bold">
              <span className="text-[#7C8293]">Ngân sách:</span>
              <span className="text-[#1C1F26]">{item.budget}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
