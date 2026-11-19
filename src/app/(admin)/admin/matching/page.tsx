'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshIcon, SparkleIcon } from '@/components/icons';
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
        adminMatchingApi.getSessions({ page, limit: 15 }),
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
    }
  };

  const handleUpdateRule = async (
    id: number,
    scoreDelta: number,
    isActive: boolean,
  ): Promise<boolean> => {
    const ok = await adminMatchingApi.updateRule(id, { scoreDelta, isActive });
    if (ok) {
      setRules((prev) =>
        prev.map((r) => (r.id === id ? { ...r, scoreDelta, isActive } : r)),
      );
    }
    return ok;
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 pb-16">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E7E3DA] bg-gradient-to-r from-white via-[#FAF8F5] to-[#F4F2EB] p-6 sm:p-8 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F1EE] px-3 py-1 text-xs font-extrabold text-[#0E7C6B] shadow-2xs">
                <SparkleIcon size={14} />
                SVC-3: Matching Service (:3003)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live PostgreSQL
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-purple-50/80 px-2.5 py-1 text-[11px] font-bold text-purple-700">
                MMR Diversity Ready
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-[#1C1F26] sm:text-3xl">
              Quản trị Gợi ý Quà & Thuật toán AI Matching
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm font-medium text-[#6F7582]">
              Theo dõi hiệu năng các phiên gợi ý quà, phân tích xu hướng dịp tặng và tinh chỉnh trọng số chấm điểm thuật toán thời gian thực
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-[#DAD6CE] bg-white px-5 py-2.5 text-xs font-extrabold text-[#1C1F26] shadow-xs hover:bg-[#FAF8F5] hover:border-[#0E7C6B] disabled:opacity-50 transition-all duration-200 active:scale-95"
          >
            <RefreshIcon size={14} className={isRefreshing ? 'animate-spin text-[#0E7C6B]' : ''} />
            <span>{isRefreshing ? 'Đang đồng bộ...' : 'Làm mới dữ liệu'}</span>
          </button>
        </div>
      </div>

      {/* 1. KPI Cards */}
      <AdminMatchingKpis stats={stats} isLoading={isLoading} />

      {/* 2. Charts / Breakdown Cards */}
      <AdminMatchingOccasions stats={stats} />

      {/* 3. Table of Matching Sessions */}
      <AdminMatchingSessionsTable
        sessions={sessions}
        total={totalSessions}
        currentPage={currentPage}
        onPageChange={(newPage) => void loadData(newPage)}
        onDeleteSession={handleDeleteSession}
        onRefresh={handleRefresh}
        isLoading={isLoading}
      />

      {/* 4. Algorithm Rules Tuning */}
      <AdminMatchingRules
        rules={rules}
        onUpdateRule={handleUpdateRule}
        isLoading={isLoading}
      />
    </div>
  );
}
