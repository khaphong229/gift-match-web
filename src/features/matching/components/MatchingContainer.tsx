/**
 * Component MatchingContainer: Điều phối luồng trải nghiệm gợi ý quà tặng.
 *
 * Chuyển đổi liền mạch giữa 4 màn hình theo trạng thái:
 * 1. MatchingWizard (GiGi hỏi)
 * 2. MatchingWaiting (GiGi đang chọn quà)
 * 3. MatchingResults (Kết quả gợi ý quà)
 * 4. MatchingNoResults (Khi bộ lọc không có món nào khớp)
 */

'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { setActiveStep } from '../slices/matchingSlice';
import { MatchingNoResults } from './MatchingNoResults';
import { MatchingResults } from './MatchingResults';
import { MatchingWaiting } from './MatchingWaiting';
import { MatchingWizard } from './MatchingWizard';

export const MatchingContainer = () => {
  const dispatch = useAppDispatch();
  const activeStep = useAppSelector((state) => state.matching.activeStep);
  const searchParams = useSearchParams();
  const recipientId = searchParams.get('recipientId');
  const occasion = searchParams.get('occasion');
  const hasRecommendationContext = Boolean(recipientId) || Boolean(occasion);

  useEffect(() => {
    if (hasRecommendationContext) {
      dispatch(setActiveStep('wizard'));
    }
  }, [dispatch, hasRecommendationContext]);

  if (hasRecommendationContext) {
    return <MatchingWizard />;
  }

  switch (activeStep) {
    case 'wizard': {
      return <MatchingWizard />;
    }
    case 'waiting': {
      return <MatchingWaiting />;
    }
    case 'results': {
      return <MatchingResults />;
    }
    case 'no-results': {
      return <MatchingNoResults />;
    }
    default: {
      return <MatchingWizard />;
    }
  }
};
