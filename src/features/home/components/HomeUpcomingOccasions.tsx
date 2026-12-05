/**
 * Component HomeUpcomingOccasions: Danh sách sự kiện sắp tới cần chuẩn bị quà.
 *
 * Khớp thiết kế mục timeline sắp tới trong V1-Home.html.
 */

'use client';

import Link from 'next/link';
import { ArrowRightIcon, SparkleIcon } from '@/components/icons';

export const HomeUpcomingOccasions = (props: { className?: string }) => {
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
          <h2 className="text-xl font-black text-[#23272D] sm:text-2xl">Sự kiện sắp tới</h2>
          <span className="rounded-full bg-[#FEF2F2] px-3 py-0.5 text-xs font-bold text-[#C83E3B]">
            3 dịp cần chú ý
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/lich"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D95D4C] hover:underline sm:text-sm"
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
            className="flex flex-col justify-between gap-4 rounded-[26px] border border-[#ECE6DA] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-black ${
                    item.urgency === 'high'
                      ? 'bg-[#C83E3B] text-white'
                      : 'bg-[#FDF3D8] text-[#23272D]'
                  }`}
                >
                  Còn {item.daysLeft} ngày
                </span>
                <span className="text-xs font-semibold text-[#7D828A]">{item.date}</span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-[#23272D]">
                    {item.recipientName}
                  </span>
                  <span className="text-xs text-[#7D828A]">({item.relationship})</span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#7D828A]">{item.event}</p>
              </div>

              {/* Gợi ý từ GiGi */}
              <div className="flex items-start gap-2 rounded-2xl bg-[#FDE8E1] p-3 text-xs font-semibold text-[#EF6B5B]">
                <SparkleIcon size={16} className="mt-0.5 shrink-0" />
                <span>GiGi gợi ý: {item.suggestedGift}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#ECE6DA] pt-3 text-xs font-bold">
              <span className="text-[#7D828A]">Ngân sách:</span>
              <span className="text-[#23272D]">{item.budget}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
