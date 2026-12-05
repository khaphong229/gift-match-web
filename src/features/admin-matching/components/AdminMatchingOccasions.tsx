'use client';

import { CalendarIcon, UsersIcon } from '@/components/icons';
import type { AdminMatchingStats } from '../types';

const OCCASION_LABEL_MAP: Record<string, string> = {
  'sinh-nhat': 'Sinh nhật',
  '20-10': 'Ngày Phụ nữ VN (20/10)',
  '20-11': 'Ngày Nhà giáo VN (20/11)',
  tet: 'Tết Nguyên Đán',
  'ky-niem': 'Kỷ niệm ngày yêu/cưới',
  valentine: 'Valentine (14/2)',
  'giang-sinh': 'Giáng sinh (Noel)',
  'khong-xac-dinh': 'Dịp ngẫu nhiên / Khác',
  other: 'Khác',
};

const OCCASION_BAR_COLORS = [
  'bg-[#EF6B5B]',
  'bg-[#D95D4C]',
  'bg-[#EF6B5B]/80',
  'bg-[#D95D4C]/80',
  'bg-[#EF6B5B]/65',
  'bg-[#7D828A]',
];

const RELATIONSHIP_DISTRIBUTION = [
  {
    label: 'Người yêu / Vợ chồng',
    percent: 42,
    barColor: 'bg-[#EF6B5B]',
  },
  { label: 'Bạn bè & Tri kỷ', percent: 28, barColor: 'bg-[#D95D4C]' },
  {
    label: 'Bố mẹ & Người thân',
    percent: 18,
    barColor: 'bg-[#EF6B5B]/75',
  },
  { label: 'Đồng nghiệp & Sếp', percent: 12, barColor: 'bg-[#7D828A]' },
];

type AdminMatchingOccasionsProps = {
  stats: AdminMatchingStats | null;
};

export const AdminMatchingOccasions = ({ stats }: AdminMatchingOccasionsProps) => {
  const total = stats?.totalSessions && stats.totalSessions > 0 ? stats.totalSessions : 1;
  const occasions = stats?.occasionBreakdown ?? [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Phân bố theo Dịp tặng */}
      <div className="rounded-2xl border border-[#ECE6DA] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDE8E1] text-[#D95D4C] shadow-xs">
              <CalendarIcon size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#23272D]">Phân bố theo Dịp tặng quà</h3>
              <p className="text-xs font-medium text-[#7D828A]">
                Tần suất người dùng tìm kiếm theo từng sự kiện trong năm
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#FCF9F2] px-2.5 py-1 text-[11px] font-bold text-[#7D828A]">
            {occasions.length} Dịp
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {occasions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs font-medium text-[#7D828A]">Chưa có dữ liệu thống kê dịp</p>
            </div>
          ) : (
            occasions.map((occ, idx) => {
              const label = OCCASION_LABEL_MAP[occ.occasionSlug] ?? occ.occasionSlug;
              const percent = Math.min(100, Math.round((occ.count / total) * 100));
              const barColor = OCCASION_BAR_COLORS[idx % OCCASION_BAR_COLORS.length];
              const rankNumber = idx < 3 ? `#${idx + 1}` : null;

              return (
                <div key={occ.occasionSlug} className="group space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-[#23272D]">
                      {rankNumber && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FDE8E1] px-1 text-[10px] font-extrabold text-[#D95D4C] tabular-nums">
                          {rankNumber}
                        </span>
                      )}
                      <span>{label}</span>
                    </span>
                    <span className="rounded-md bg-[#FCF9F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#23272D] tabular-nums transition-colors group-hover:bg-[#FDE8E1] group-hover:text-[#D95D4C]">
                      {occ.count} lượt · {percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6] p-0.5 shadow-inner">
                    <div
                      className={`h-full rounded-full ${barColor} shadow-xs transition-all duration-700`}
                      style={{ width: `${Math.max(5, percent)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Phân bố theo Mối quan hệ */}
      <div className="rounded-2xl border border-[#ECE6DA] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF3D8] text-[#7A5300] shadow-xs">
              <UsersIcon size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#23272D]">
                Phân bổ theo Đối tượng nhận
              </h3>
              <p className="text-xs font-medium text-[#7D828A]">
                Tỷ lệ phân khúc người nhận quà trong cộng đồng GiftMatch
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#FCF9F2] px-2.5 py-1 text-[11px] font-bold text-[#7D828A]">
            Top 4 Nhóm
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {RELATIONSHIP_DISTRIBUTION.map((item) => (
            <div key={item.label} className="group space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-bold text-[#23272D]">
                  <span>{item.label}</span>
                </span>
                <span className="rounded-md bg-[#FCF9F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#23272D] transition-colors group-hover:bg-[#FDE8E1] group-hover:text-[#D95D4C]">
                  {item.percent}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6] p-0.5 shadow-inner">
                <div
                  className={`h-full rounded-full ${item.barColor} shadow-xs transition-all duration-700`}
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
