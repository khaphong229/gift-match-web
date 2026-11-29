'use client';

import { useState } from 'react';
import { CloseIcon, SearchIcon, SparkleIcon, TrashIcon } from '@/components/icons';
import type { AdminMatchingSession } from '../types';

type AdminMatchingSessionsTableProps = {
  sessions: AdminMatchingSession[];
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onRefresh: () => void;
  isLoading?: boolean;
};

const OCCASION_NAMES: Record<string, string> = {
  'sinh-nhat': 'Sinh nhật',
  '20-10': '20/10 Phụ nữ VN',
  '20-11': '20/11 Nhà giáo VN',
  tet: 'Tết Nguyên Đán',
  'ky-niem': 'Kỷ niệm',
  valentine: 'Valentine 14/2',
};

const RELATIONSHIP_LABELS: Record<string, string> = {
  mother: '👩 Mẹ',
  father: '👨 Bố',
  parent: '👪 Bố mẹ',
  lover: '❤️ Người yêu',
  friend: '🤝 Bạn bè',
  colleague: '💼 Đồng nghiệp',
  boss: '👔 Sếp',
  partner: '🤝 Đối tác',
  child: '👶 Bé yêu',
  teacher: '🎓 Thầy cô',
  other: '🎁 Khác',
};

export const AdminMatchingSessionsTable = ({
  sessions,
  total,
  currentPage,
  onPageChange,
  onDeleteSession,
  isLoading,
}: AdminMatchingSessionsTableProps) => {
  const [selectedSession, setSelectedSession] = useState<AdminMatchingSession | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch =
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.relationship ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.occasionSlug ?? '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (id: string) => {
    setConfirmDeleteId(null);
    setDeletingId(id);
    await onDeleteSession(id);
    setDeletingId(null);
    if (selectedSession?.id === id) {
      setSelectedSession(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[#ECE6DA] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-[#23272D]">
              Lịch sử các Phiên tìm quà gần đây
            </h3>
            <span className="rounded-full bg-[#FDE8E1] px-2.5 py-0.5 text-xs font-bold text-[#EF6B5B]">
              {total} phiên ghi nhận
            </span>
          </div>
          <p className="text-xs font-medium text-[#7D828A]">
            Theo dõi chi tiết các truy vấn người dùng, tiêu chí AI bóc tách và sản phẩm được xếp
            hạng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search box */}
          <div className="relative">
            <input
              type="text"
              placeholder="Tìm theo mã ID, đối tượng, dịp..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
              }}
              className="h-9 w-64 rounded-full border border-[#ECE6DA] bg-white pr-3 pl-9 text-xs font-medium text-[#23272D] placeholder-[#7D828A] transition-colors focus:border-[#EF6B5B] focus:ring-1 focus:ring-[#EF6B5B] focus:outline-hidden"
            />
            <span className="pointer-events-none absolute top-2.5 left-3 text-[#7D828A]">
              <SearchIcon size={14} />
            </span>
          </div>

          {/* Status filter tabs */}
          <div className="flex items-center gap-1 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] p-1 text-xs font-bold">
            {(['ALL', 'COMPLETED', 'FAILED_COMPENSATED'] as const).map((st) => {
              const statusLabels: Record<'ALL' | 'COMPLETED' | 'FAILED_COMPENSATED', string> = {
                ALL: 'Tất cả',
                COMPLETED: 'Hoàn tất',
                FAILED_COMPENSATED: 'Bồi hoàn',
              };
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 transition-all ${
                    statusFilter === st
                      ? 'bg-white text-[#23272D] shadow-xs'
                      : 'text-[#7D828A] hover:text-[#23272D]'
                  }`}
                >
                  {statusLabels[st]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs text-[#23272D]">
          <thead className="border-b border-[#ECE6DA] bg-[#FCF9F2] text-[11px] font-extrabold tracking-wider text-[#7D828A] uppercase">
            <tr>
              <th className="px-4 py-3.5">Mã phiên (ID)</th>
              <th className="px-4 py-3.5">Đối tượng & Dịp</th>
              <th className="px-4 py-3.5">Ngân sách</th>
              <th className="px-4 py-3.5">Top 1 Gợi ý từ AI</th>
              <th className="px-4 py-3.5">Trạng thái</th>
              <th className="px-4 py-3.5">Thời gian</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE6DA]">
            {!isLoading &&
              filteredSessions.length > 0 &&
              filteredSessions.map((session) => {
                const topGift = session.recommendations?.[0];
                const occasion =
                  OCCASION_NAMES[session.occasionSlug ?? ''] ?? session.occasionSlug ?? 'Chung';
                const relLabel =
                  RELATIONSHIP_LABELS[session.relationship ?? ''] ??
                  session.relationship ??
                  'Chưa rõ';
                const isCompleted = session.status === 'COMPLETED';

                return (
                  <tr
                    key={session.id}
                    className="group transition-colors duration-150 hover:bg-[#FCF9F2]"
                  >
                    <td className="px-4 py-3.5">
                      <span className="rounded-md border border-[#ECE6DA] bg-[#FCF9F2] px-2 py-1 font-mono text-[11px] font-bold text-[#EF6B5B] group-hover:border-[#EF6B5B]/40">
                        {session.id.slice(0, 8)}...
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#23272D]">{relLabel}</div>
                      <div className="text-[11px] font-medium text-[#7D828A]">{occasion}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#23272D]">
                        {session.budgetMax.toLocaleString('vi-VN')}đ
                      </div>
                      <div className="text-[10px] text-[#7D828A]">
                        Từ {session.budgetMin.toLocaleString('vi-VN')}đ
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      {topGift ? (
                        <div>
                          <div
                            className="truncate font-semibold text-[#23272D]"
                            title={topGift.productName}
                          >
                            {topGift.productName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                            <span className="font-bold text-[#EF6B5B]">
                              {topGift.price.toLocaleString('vi-VN')}đ
                            </span>
                            <span className="py-0.2 rounded bg-[#FDE8E1] px-1.5 text-[10px] font-extrabold text-[#EF6B5B]">
                              ★ {topGift.matchScore}đ
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#7D828A]">Chưa có kết quả</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isCompleted
                            ? 'border border-[#ECE6DA] bg-[#ECFDF5] text-[#15803D]'
                            : 'border border-[#ECE6DA] bg-[#FDF3D8] text-[#7A5300]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isCompleted ? 'bg-[#15803D]' : 'bg-[#D97706]'
                          }`}
                        />
                        {isCompleted ? 'Hoàn tất' : 'Bồi hoàn'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#7D828A]">
                      {new Date(session.createdAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSession(session);
                          }}
                          className="cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3 py-1 text-[11px] font-bold text-[#23272D] shadow-2xs transition-all hover:border-[#EF6B5B] hover:bg-[#FCF9F2]"
                        >
                          Chi tiết
                        </button>
                        {confirmDeleteId === session.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await handleDelete(session.id);
                            }}
                            disabled={deletingId === session.id}
                            className="cursor-pointer rounded-full bg-[#C83E3B] px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-[#B03230]"
                          >
                            Xác nhận xóa
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(session.id);
                            }}
                            disabled={deletingId === session.id}
                            aria-label={`Xóa phiên ${session.id}`}
                            className="cursor-pointer rounded-full p-1.5 text-[#7D828A] transition-colors hover:bg-[#FEF2F2] hover:text-[#C83E3B]"
                            title="Xóa phiên này"
                          >
                            <TrashIcon size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-5 flex items-center justify-between border-t border-[#ECE6DA] pt-4 text-xs font-semibold text-[#7D828A]">
        <span>Hiển thị trang {currentPage}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => {
              onPageChange(currentPage - 1);
            }}
            className="cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#23272D] shadow-2xs transition-colors hover:bg-[#FCF9F2] disabled:opacity-40"
          >
            Trang trước
          </button>
          <button
            type="button"
            disabled={filteredSessions.length < 15}
            onClick={() => {
              onPageChange(currentPage + 1);
            }}
            className="cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#23272D] shadow-2xs transition-colors hover:bg-[#FCF9F2] disabled:opacity-40"
          >
            Trang sau
          </button>
        </div>
      </div>

      {/* MODAL CHI TIẾT PHIÊN */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="animate-in fade-in zoom-in-95 w-full max-w-2xl overflow-hidden rounded-3xl border border-[#ECE6DA] bg-white p-6 shadow-2xl duration-200">
            <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDE8E1] text-[#EF6B5B]">
                    <SparkleIcon size={16} />
                  </span>
                  <h4 className="text-base font-extrabold text-[#23272D]">
                    Chi tiết Phiên Matching #{selectedSession.id.slice(0, 8)}
                  </h4>
                </div>
                <p className="mt-1 text-xs text-[#7D828A]">
                  {RELATIONSHIP_LABELS[selectedSession.relationship ?? ''] ??
                    selectedSession.relationship}{' '}
                  · Dịp:{' '}
                  {OCCASION_NAMES[selectedSession.occasionSlug ?? ''] ??
                    selectedSession.occasionSlug}{' '}
                  · Ngân sách: {selectedSession.budgetMin.toLocaleString('vi-VN')}đ –{' '}
                  {selectedSession.budgetMax.toLocaleString('vi-VN')}đ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSession(null);
                }}
                className="cursor-pointer rounded-full p-2 text-[#7D828A] transition-colors hover:bg-[#FCF9F2] hover:text-[#23272D]"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <h5 className="text-[11px] font-extrabold tracking-wider text-[#7D828A] uppercase">
                  Top Quà được thuật toán AI chấm điểm (
                  {selectedSession.recommendations?.length ?? 0} món):
                </h5>
                <span className="text-[11px] font-bold text-[#EF6B5B]">Sắp xếp theo MMR Rank</span>
              </div>

              {selectedSession.recommendations && selectedSession.recommendations.length > 0 ? (
                selectedSession.recommendations.map((rec, idx) => (
                  <div
                    key={rec.id || idx}
                    className="flex items-start gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 text-xs transition-all hover:border-[#EF6B5B]/40 hover:shadow-xs"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#EF6B5B] font-mono text-xs font-black text-white shadow-xs">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-[#23272D]">{rec.productName}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-extrabold text-[#EF6B5B]">
                          {rec.price.toLocaleString('vi-VN')}đ
                        </span>
                        <span className="rounded-md bg-[#FDE8E1] px-2 py-0.5 text-[10px] font-bold text-[#EF6B5B]">
                          Điểm phù hợp: {rec.matchScore} / 10
                        </span>
                      </div>
                      {rec.matchReasons && rec.matchReasons.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {rec.matchReasons.map((r, i) => (
                            <span
                              key={i}
                              className="rounded-md border border-[#ECE6DA] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#7D828A]"
                            >
                              ✓ {r}
                            </span>
                          ))}
                        </div>
                      )}
                      {rec.meaningStatement && (
                        <p className="mt-2 rounded-xl bg-[#FCF9F2]/60 p-2 text-[11px] text-[#7D828A] italic">
                          &ldquo;{rec.meaningStatement}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-6 text-center text-xs text-[#7D828A]">
                  Không có sản phẩm nào trong phiên này.
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end border-t border-[#ECE6DA] pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedSession(null);
                }}
                className="cursor-pointer rounded-full bg-[#23272D] px-6 py-2.5 text-xs font-extrabold text-white shadow-xs transition-all hover:bg-black"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
