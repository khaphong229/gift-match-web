'use client';

import { useEffect, useState } from 'react';
import { Button, toast } from '@/components/ui';
import { useAppDispatch } from '@/stores/hooks';
import { matchingApi } from '../services/matchingApi';
import type { BackendMatchingSession } from '../services/matchingPayloadMapper';
import { mapBackendRecommendationToGiftProduct } from '../services/matchingPayloadMapper';
import { hydrateSessionResults } from '../slices/matchingSlice';

export const MatchingSessionHistoryPanel = ({ onClose }: { onClose: () => void }) => {
  const dispatch = useAppDispatch();
  const [sessions, setSessions] = useState<BackendMatchingSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadSessions = async () => {
      try {
        const res = await matchingApi.listSessions(1, 5);
        if (active) {
          setSessions(res.items);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void loadSessions();
    return () => {
      active = false;
    };
  }, []);

  const handleViewSession = async (sessionId: string) => {
    const detail = await matchingApi.getSession(sessionId);
    if (!detail) {
      toast.error('Không tìm thấy thông tin phiên gợi ý');
      return;
    }
    const products = (detail.recommendations ?? []).map((rec, idx) =>
      mapBackendRecommendationToGiftProduct(rec, idx),
    );
    dispatch(
      hydrateSessionResults({
        sessionId: detail.id,
        products,
        budgetMin: detail.budgetMin,
        budgetMax: detail.budgetMax,
      }),
    );
    toast.success('Đã mở lại kết quả phiên gợi ý');
    onClose();
  };

  const handleDeleteSession = async (sessionId: string) => {
    const ok = await matchingApi.deleteSession(sessionId);
    if (!ok) {
      toast.error('Không thể xóa phiên gợi ý');
      return;
    }
    setSessions((prev) => prev.filter((item) => item.id !== sessionId));
    toast.success('Đã xóa phiên gợi ý');
  };

  return (
    <div className="rounded-gm-tile border border-gm-outline bg-gm-surface p-4 shadow-gm-card-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gm-ink">Lịch sử phiên gợi ý gần đây</h2>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Đóng
        </Button>
      </div>

      {isLoading && <p className="text-xs text-gm-ink-muted">Đang tải danh sách phiên...</p>}

      {!isLoading && sessions.length === 0 && (
        <p className="text-xs text-gm-ink-muted">Chưa có phiên gợi ý nào được lưu.</p>
      )}

      {!isLoading && sessions.length > 0 && (
        <div className="space-y-2">
          {sessions.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gm-outline bg-gm-canvas px-3 py-2 text-xs"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-bold text-gm-ink">
                  {item.relationship} • {item.occasionSlug || 'Gợi ý quà'}
                </span>
                <span className="text-gm-ink-muted tabular-nums">
                  Ngân sách: {item.budgetMin.toLocaleString('vi-VN')}đ –{' '}
                  {item.budgetMax.toLocaleString('vi-VN')}đ ({item.status})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await handleViewSession(item.id);
                  }}
                >
                  Xem
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await handleDeleteSession(item.id);
                  }}
                >
                  Xóa
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
