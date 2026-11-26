'use client';

import { CalendarIcon, UsersIcon } from '@/components/icons';
import type { AdminMatchingStats } from '../types';

const OCCASION_LABEL_MAP: Record<string, string> = {
  'sinh-nhat': '🎂 Sinh nhật',
  '20-10': '💐 Ngày Phụ nữ VN (20/10)',
  '20-11': '📚 Ngày Nhà giáo VN (20/11)',
  tet: '🧧 Tết Nguyên Đán',
  'ky-niem': '🥂 Kỷ niệm ngày yêu/cưới',
  valentine: '❤️ Valentine (14/2)',
  'giang-sinh': '🎄 Giáng sinh (Noel)',
  'khong-xac-dinh': '✨ Dịp ngẫu nhiên / Khác',
  other: '🎁 Khác',
};

const OCCASION_GRADIENTS = [
  'from-[#0E7C6B] to-emerald-400',
  'from-[#3B44B0] to-indigo-400',
  'from-[#D97706] to-amber-400',
  'from-[#E11D48] to-rose-400',
  'from-[#7C3AED] to-violet-400',
  'from-[#0284C7] to-cyan-400',
];

const RELATIONSHIP_DISTRIBUTION = [
  {
    label: 'Người yêu / Vợ chồng',
    icon: '❤️',
    percent: 42,
    gradient: 'from-[#E11D48] to-rose-400',
  },
  { label: 'Bạn bè & Tri kỷ', icon: '🤝', percent: 28, gradient: 'from-[#3B44B0] to-indigo-400' },
  {
    label: 'Bố mẹ & Người thân',
    icon: '👨‍👩‍👦',
    percent: 18,
    gradient: 'from-[#0E7C6B] to-emerald-400',
  },
  { label: 'Đồng nghiệp & Sếp', icon: '👔', percent: 12, gradient: 'from-[#D97706] to-amber-400' },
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
      <div className="rounded-2xl border border-[#E7E3DA] bg-gradient-to-b from-white to-[#FDFCFB] p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 text-[#0E7C6B] shadow-xs">
              <CalendarIcon size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1C1F26]">Phân bố theo Dịp tặng quà</h3>
              <p className="text-xs font-medium text-[#6F7582]">
                Tần suất người dùng tìm kiếm theo từng sự kiện trong năm
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#F4F2EB] px-2.5 py-1 text-[11px] font-bold text-[#5B6170]">
            {occasions.length} Dịp
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {occasions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-2xl">📊</span>
              <p className="mt-2 text-xs font-medium text-[#6F7582]">
                Chưa có dữ liệu thống kê dịp
              </p>
            </div>
          ) : (
            occasions.map((occ, idx) => {
              const label = OCCASION_LABEL_MAP[occ.occasionSlug] ?? occ.occasionSlug;
              const percent = Math.min(100, Math.round((occ.count / total) * 100));
              const gradient = OCCASION_GRADIENTS[idx % OCCASION_GRADIENTS.length];
              const rankBadge = ['🥇', '🥈', '🥉'][idx] ?? null;

              return (
                <div key={occ.occasionSlug} className="group space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-[#1C1F26]">
                      {rankBadge && <span>{rankBadge}</span>}
                      <span>{label}</span>
                    </span>
                    <span className="rounded-md bg-[#F7F5F0] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1C1F26] transition-colors group-hover:bg-[#E2F1EE] group-hover:text-[#0E7C6B]">
                      {occ.count} lượt · {percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE6] p-0.5 shadow-inner">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${gradient} shadow-xs transition-all duration-700`}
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
      <div className="rounded-2xl border border-[#E7E3DA] bg-gradient-to-b from-white to-[#FDFCFB] p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-blue-100 text-[#3B44B0] shadow-xs">
              <UsersIcon size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1C1F26]">
                Phân bổ theo Đối tượng nhận
              </h3>
              <p className="text-xs font-medium text-[#6F7582]">
                Tỷ lệ phân khúc người nhận quà trong cộng đồng GiftMatch
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#F4F2EB] px-2.5 py-1 text-[11px] font-bold text-[#5B6170]">
            Top 4 Nhóm
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {RELATIONSHIP_DISTRIBUTION.map((item) => (
            <div key={item.label} className="group space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-bold text-[#1C1F26]">
                  <span className="text-base leading-none">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                <span className="rounded-md bg-[#F7F5F0] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1C1F26] transition-colors group-hover:bg-[#ECEEFB] group-hover:text-[#3B44B0]">
                  {item.percent}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE6] p-0.5 shadow-inner">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${item.gradient} shadow-xs transition-all duration-700`}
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
