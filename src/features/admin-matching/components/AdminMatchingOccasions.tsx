'use client';

import { CalendarIcon, UsersIcon } from '@/components/icons';
import { Badge, Card } from '@/components/ui';
import type { AdminMatchingStats } from '../types';

const OCCASION_LABEL_MAP: Record<string, string> = {
  'sinh-nhat': 'Sinh nhật',
  '8-3': 'Quốc tế Phụ nữ (8/3)',
  '20-10': 'Ngày Phụ nữ VN (20/10)',
  '20-11': 'Ngày Nhà giáo VN (20/11)',
  tet: 'Tết Nguyên Đán',
  'ky-niem': 'Kỷ niệm ngày yêu/cưới',
  valentine: 'Valentine (14/2)',
  'giang-sinh': 'Giáng sinh (Noel)',
  'tan-gia': 'Tân gia',
  'dam-cuoi': 'Đám cưới',
  'tot-nghiep': 'Tốt nghiệp',
  'thang-chuc': 'Mừng thăng chức',
  'ky-hop-dong': 'Ký hợp đồng',
  'tang-bat-ngo': 'Tặng bất ngờ',
  'xin-loi': 'Xin lỗi & Làm hòa',
  'tham-om': 'Thăm hỏi sức khỏe',
  'trung-thu': 'Tết Trung thu',
  'nghi-huu': 'Nghỉ hưu & Kỷ niệm',
  'ngay-cua-me': 'Ngày của Mẹ',
  'ngay-cua-cha': 'Ngày của Cha',
  'khong-xac-dinh': 'Dịp ngẫu nhiên / Khác',
  khac: 'Khác',
  other: 'Khác',
};

const RELATIONSHIP_LABEL_MAP: Record<string, string> = {
  MOTHER: 'Mẹ',
  FATHER: 'Bố',
  PARENT: 'Bố mẹ',
  LOVER: 'Người yêu / Vợ chồng',
  FRIEND: 'Bạn bè',
  COLLEAGUE: 'Đồng nghiệp',
  BOSS: 'Sếp',
  PARTNER: 'Đối tác',
  CHILD: 'Bé yêu / Trẻ em',
  TEACHER: 'Thầy / Cô giáo',
  OTHER: 'Khác',
};

type AdminMatchingOccasionsProps = {
  stats: AdminMatchingStats | null;
};

const mergeOccasions = (
  items: AdminMatchingStats['occasionBreakdown'],
): AdminMatchingStats['occasionBreakdown'] => {
  const counts = new Map<string, number>();
  for (const item of items) {
    const slug = item.occasionSlug.trim().toLowerCase() || 'other';
    counts.set(slug, (counts.get(slug) ?? 0) + item.count);
  }
  return [...counts.entries()]
    .map(([occasionSlug, count]) => ({ occasionSlug, count }))
    .toSorted((a, b) => b.count - a.count);
};

const mergeRelationships = (
  items: AdminMatchingStats['relationshipBreakdown'],
): AdminMatchingStats['relationshipBreakdown'] => {
  const counts = new Map<string, number>();
  for (const item of items) {
    const relationship = item.relationship.trim().toUpperCase() || 'OTHER';
    counts.set(relationship, (counts.get(relationship) ?? 0) + item.count);
  }
  return [...counts.entries()]
    .map(([relationship, count]) => ({ relationship, count }))
    .toSorted((a, b) => b.count - a.count);
};

export const AdminMatchingOccasions = ({ stats }: AdminMatchingOccasionsProps) => {
  const total = stats?.totalSessions && stats.totalSessions > 0 ? stats.totalSessions : 1;
  const occasions = mergeOccasions(stats?.occasionBreakdown ?? []);
  const relationships = mergeRelationships(stats?.relationshipBreakdown ?? []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Phân bố theo Dịp tặng */}
      <Card padding="md" radius="lg">
        <div className="flex items-center justify-between border-b border-gm-outline pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
              <CalendarIcon size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gm-ink">Phân bố theo Dịp tặng quà</h3>
              <p className="text-xs font-medium text-gm-ink-muted">
                Tần suất người dùng tìm kiếm theo từng sự kiện trong năm
              </p>
            </div>
          </div>
          <Badge variant="neutral">{occasions.length} Dịp</Badge>
        </div>

        <div className="mt-5 space-y-4">
          {occasions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs font-medium text-gm-ink-muted">Chưa có dữ liệu thống kê dịp</p>
            </div>
          ) : (
            occasions.map((occ, idx) => {
              const label = OCCASION_LABEL_MAP[occ.occasionSlug] ?? occ.occasionSlug;
              const percent = Math.min(100, Math.round((occ.count / total) * 100));
              const rankNumber = idx < 3 ? `#${idx + 1}` : null;

              return (
                <div key={occ.occasionSlug} className="group space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-gm-ink">
                      {rankNumber && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gm-primary-soft px-1 text-[11px] font-bold text-gm-primary-ink tabular-nums">
                          {rankNumber}
                        </span>
                      )}
                      <span>{label}</span>
                    </span>
                    <span className="rounded-md bg-gm-canvas px-2 py-0.5 font-mono text-[11px] font-bold text-gm-ink tabular-nums transition-colors group-hover:bg-gm-primary-soft group-hover:text-gm-primary-ink">
                      {occ.count} lượt · {percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gm-surface-muted p-0.5">
                    <div
                      className="h-full rounded-full bg-gm-primary transition-all duration-700"
                      style={{ width: `${Math.max(5, percent)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Phân bố theo Mối quan hệ */}
      <Card padding="md" radius="lg">
        <div className="flex items-center justify-between border-b border-gm-outline pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
              <UsersIcon size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gm-ink">Phân bố theo Đối tượng nhận</h3>
              <p className="text-xs font-medium text-gm-ink-muted">
                Tỷ lệ phân khúc người nhận quà trong cộng đồng GiftMatch
              </p>
            </div>
          </div>
          <Badge variant="neutral">{relationships.length} Nhóm</Badge>
        </div>

        <div className="mt-5 space-y-4">
          {relationships.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs font-medium text-gm-ink-muted">
                Chưa có dữ liệu thống kê đối tượng nhận
              </p>
            </div>
          ) : (
            relationships.map((item, idx) => {
              const key = item.relationship.toUpperCase();
              const label = RELATIONSHIP_LABEL_MAP[key] ?? item.relationship;
              const percent = Math.min(100, Math.round((item.count / total) * 100));
              const rankNumber = idx < 3 ? `#${idx + 1}` : null;

              return (
                <div key={item.relationship} className="group space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-gm-ink">
                      {rankNumber && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gm-primary-soft px-1 text-[11px] font-bold text-gm-primary-ink tabular-nums">
                          {rankNumber}
                        </span>
                      )}
                      <span>{label}</span>
                    </span>
                    <span className="rounded-md bg-gm-canvas px-2 py-0.5 font-mono text-[11px] font-bold text-gm-ink tabular-nums transition-colors group-hover:bg-gm-primary-soft group-hover:text-gm-primary-ink">
                      {item.count} lượt · {percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gm-surface-muted p-0.5">
                    <div
                      className="h-full rounded-full bg-gm-primary transition-all duration-700"
                      style={{ width: `${Math.max(5, percent)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
};
