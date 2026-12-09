'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminPageHeader } from '@/components/admin';
import { RefreshIcon } from '@/components/icons';
import { Button, toast } from '@/components/ui';
import {
  AdminMatchingKpis,
  AdminMatchingOccasions,
  AdminMatchingRules,
  AdminMatchingSessionsTable,
} from '@/features/admin-matching/components';
import { adminMatchingApi } from '@/features/admin-matching/services/adminMatchingApi';
import type {
  AdminMatchingSession,
  AdminMatchingStats,
  MatchingRuleConfig,
} from '@/features/admin-matching/types';

export default function AdminMatchingPage() {
  const [stats, setStats] = useState<AdminMatchingStats | null>(null);
  const [sessions, setSessions] = useState<AdminMatchingSession[]>([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [rules, setRules] = useState<MatchingRuleConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = useCallback(async (page = 1) => {
    try {
      const [statsData, sessionsData, rulesData] = await Promise.all([
        adminMatchingApi.getStats(),
        adminMatchingApi.getSessions({ page, limit: 10 }),
        adminMatchingApi.getRules(),
      ]);

      setStats(statsData);
      setSessions(sessionsData.items);
      setTotalSessions(sessionsData.total);
      setRules(rulesData);
      setCurrentPage(page);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(1);
  }, [loadData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadData(currentPage);
  };

  const handleDeleteSession = async (sessionId: string) => {
    const ok = await adminMatchingApi.deleteSession(sessionId);
    if (ok) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setTotalSessions((prev) => Math.max(0, prev - 1));
      toast.success('Đã xóa phiên gợi ý');
    } else {
      toast.error('Không thể xóa phiên gợi ý');
    }
  };

  const handleUpdateRule = async (
    id: number,
    scoreDelta: number,
    isActive: boolean,
    maxCap: number | null,
  ): Promise<boolean> => {
    const ok = await adminMatchingApi.updateRule(id, { scoreDelta, isActive, maxCap });
    if (ok) {
      setRules((prev) =>
        prev.map((r) => (r.id === id ? { ...r, scoreDelta, isActive, maxCap } : r)),
      );
      toast.success('Đã cập nhật trọng số chấm điểm');
    } else {
      toast.error('Cập nhật trọng số thất bại');
    }
    return ok;
  };

  return (
    <div className="flex w-full flex-col gap-6 pb-16">
      <AdminPageHeader
        title="Gợi ý & AI Matching"
        description="Giám sát phiên gợi ý quà tặng, thống kê xu hướng dịp tặng và điều chỉnh trọng số rule-based scoring."
        actions={
          <Button
            variant="secondary"
            size="sm"
            isLoading={isRefreshing}
            loadingText="Đang đồng bộ..."
            leftIcon={<RefreshIcon size={15} />}
            onClick={handleRefresh}
          >
            Làm mới dữ liệu
          </Button>
        }
      />

      {/* 1. KPI Cards */}
      <AdminMatchingKpis stats={stats} isLoading={isLoading} />

      {/* 2. Breakdown Cards */}
      <AdminMatchingOccasions stats={stats} />

      {/* 3. Table of Matching Sessions */}
      <AdminMatchingSessionsTable
        sessions={sessions}
        total={totalSessions}
        currentPage={currentPage}
        onPageChange={async (newPage) => {
          await loadData(newPage);
        }}
        onDeleteSession={handleDeleteSession}
        onRefresh={handleRefresh}
        isLoading={isLoading}
      />

      {/* 4. Algorithm Rules Tuning */}
      <AdminMatchingRules rules={rules} onUpdateRule={handleUpdateRule} isLoading={isLoading} />
    </div>
  );
}
