import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { adminMatchingApi } from './adminMatchingApi';

vi.mock('@/libs/AxiosClient', () => ({
  axiosClient: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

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
      successRatePercentage: 95.0,
      occasionBreakdown: [{ occasionSlug: 'sinh-nhat', count: 50 }],
      averageBudget: { avgBudgetMin: 300000, avgBudgetMax: 800000 },
    };

    vi.mocked(axiosClient.get).mockResolvedValueOnce({
      data: { success: true, data: mockStats },
    });

    const stats = await adminMatchingApi.getStats();
    expect(stats.totalSessions).toBe(100);
    expect(stats.successRatePercentage).toBe(95.0);
    expect(axiosClient.get).toHaveBeenCalledWith('/matching/admin/stats');
  });

  it('should fallback gracefully when stats API fails', async () => {
    vi.mocked(axiosClient.get).mockRejectedValueOnce(new Error('Network error'));

    const stats = await adminMatchingApi.getStats();
    expect(stats).toBeDefined();
    expect(stats.totalSessions).toBeGreaterThan(0);
  });

  it('should fetch sessions with pagination params', async () => {
    const mockSessions = {
      items: [
        {
          id: 'test-session-1',
          budgetMin: 100000,
          budgetMax: 500000,
          status: 'COMPLETED' as const,
          createdAt: '2026-11-17T00:00:00.000Z',
          recommendations: [],
        },
      ],
      total: 1,
      page: 1,
      limit: 15,
    };

    vi.mocked(axiosClient.get).mockResolvedValueOnce({
      data: { success: true, data: mockSessions },
    });

    const res = await adminMatchingApi.getSessions({ page: 1, limit: 15 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.id).toBe('test-session-1');
  });

  it('should update rule config via PATCH /matching/admin/rules/:id', async () => {
    vi.mocked(axiosClient.patch).mockResolvedValueOnce({
      data: { success: true, data: { id: 1, scoreDelta: 2.0, isActive: true } },
    });

    const success = await adminMatchingApi.updateRule(1, { scoreDelta: 2.0, isActive: true });
    expect(success).toBe(true);
    expect(axiosClient.patch).toHaveBeenCalledWith('/matching/admin/rules/1', {
      scoreDelta: 2.0,
      isActive: true,
    });
  });

  it('should delete a session via DELETE /matching/admin/sessions/:id', async () => {
    vi.mocked(axiosClient.delete).mockResolvedValueOnce({
      data: { success: true },
    });

    const success = await adminMatchingApi.deleteSession('sess-123');
    expect(success).toBe(true);
    expect(axiosClient.delete).toHaveBeenCalledWith('/matching/admin/sessions/sess-123');
  });
});
