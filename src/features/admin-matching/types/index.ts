/**
 * Kiểu dữ liệu cho Feature Quản lý Gợi ý & AI Matching (SVC-3 Admin).
 */

export type AdminMatchingStats = {
  totalSessions: number;
  completedSessions: number;
  failedCompensatedSessions: number;
  pendingSessions: number;
  successRatePercentage: number;
  occasionBreakdown: {
    occasionSlug: string;
    count: number;
  }[];
  relationshipBreakdown: {
    relationship: string;
    count: number;
  }[];
  averageBudget: {
    avgBudgetMin: number;
    avgBudgetMax: number;
  };
};

type AdminRecommendationItem = {
  id: number;
  sessionId?: string;
  productId: number;
  productName: string;
  price: number;
  originalPrice?: number;
  thumbnailUrl?: string | null;
  affiliateUrl?: string | null;
  matchScore: number;
  tierMatched: number;
  scoreBreakdown?: Record<string, number>;
  matchReasons?: string[];
  meaningStatement?: string;
  rankOrder?: number;
};

export type AdminMatchingSession = {
  id: string;
  userId?: number | null;
  recipientId?: number | null;
  occasionSlug?: string | null;
  relationship?: string | null;
  meaningSlugs?: string[];
  budgetMin: number;
  budgetMax: number;
  status: 'COMPLETED' | 'PENDING' | 'FAILED_COMPENSATED';
  createdAt: string;
  updatedAt?: string;
  recommendations: AdminRecommendationItem[];
};

export type MatchingRuleConfig = {
  id: number;
  ruleCode: string;
  ruleName: string;
  tierLevel: number;
  scoreDelta: number;
  maxCap: number | null;
  isActive: boolean;
  updatedAt: string;
};

export type AdminSessionsFilter = {
  page?: number;
  limit?: number;
  status?: string;
  occasionSlug?: string;
  search?: string;
};
