import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as AxiosClientModule from '@/libs/AxiosClient';
import { adminMatchingApi } from './adminMatchingApi';

const { mockGet, mockPatch, mockDelete } = vi.hoisted(() => ({
  mockGet: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  mockPatch: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  mockDelete: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
}));

vi.mock(import('@/libs/AxiosClient'), async () => {
  const actual = await vi.importActual<typeof AxiosClientModule>('@/libs/AxiosClient');
  return {
    ...actual,
    axiosClient: Object.assign(actual.axiosClient, {
      get: mockGet,
      patch: mockPatch,
      delete: mockDelete,
    }),
  };
});

describe('adminMatchingApi service (SVC-3 Admin)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch matching stats successfully', async () => {
    const mockStats = {
      totalSessions: 100,
      completedSessions: 95,
      failedCompensatedSessions: 5,
      pendingSessions: 0,
      successRatePercentage: 95,
      occasionBreakdown: [{ occasionSlug: 'sinh-nhat', count: 50 }],
      relationshipBreakdown: [
        { relationship: 'MOTHER', count: 60 },
        { relationship: 'LOVER', count: 40 },
      ],
      averageBudget: { avgBudgetMin: 300_000, avgBudgetMax: 800_000 },
    };

    mockGet.mockResolvedValueOnce({
      data: { success: true, data: mockStats },
    });

    const stats = await adminMatchingApi.getStats();
    expect(stats.totalSessions).toBe(100);
    expect(stats.successRatePercentage).toBe(95);
    expect(stats.relationshipBreakdown).toStrictEqual([
      { relationship: 'MOTHER', count: 60 },
      { relationship: 'LOVER', count: 40 },
    ]);
    expect(mockGet).toHaveBeenCalledWith('/admin/matching/stats');
  });

  it('returns empty zeroed stats when stats API fails without fake fallback data', async () => {
    mockGet.mockRejectedValueOnce(new Error('Network error'));

    const stats = await adminMatchingApi.getStats();
    expect(stats).toBeDefined();
    expect(stats.totalSessions).toBe(0);
  });

  it('should fetch sessions with pagination params', async () => {
    const mockSessions = {
      items: [
        {
          id: 'test-session-1',
          budgetMin: 100_000,
          budgetMax: 500_000,
          status: 'COMPLETED' as const,
          createdAt: '2026-11-17T00:00:00.000Z',
          recommendations: [],
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
    };

    mockGet.mockResolvedValueOnce({
      data: { success: true, data: mockSessions },
    });

    const res = await adminMatchingApi.getSessions({ page: 1, limit: 10 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.id).toBe('test-session-1');
  });

  it('should update rule config via PATCH /admin/matching/rules/:id', async () => {
    mockPatch.mockResolvedValueOnce({
      data: { success: true, data: { id: 1, scoreDelta: 2, maxCap: 3.5, isActive: true } },
    });

    const success = await adminMatchingApi.updateRule(1, {
      scoreDelta: 2,
      maxCap: 3.5,
      isActive: true,
    });
    expect(success).toBeTruthy();
    expect(mockPatch).toHaveBeenCalledWith('/admin/matching/rules/1', {
      scoreDelta: 2,
      maxCap: 3.5,
      isActive: true,
    });
  });

  it('should delete a session via DELETE /admin/matching/sessions/:id', async () => {
    mockDelete.mockResolvedValueOnce({
      data: { success: true },
    });

    const success = await adminMatchingApi.deleteSession('sess-123');
    expect(success).toBeTruthy();
    expect(mockDelete).toHaveBeenCalledWith('/admin/matching/sessions/sess-123');
  });
});
