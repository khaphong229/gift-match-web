/**
 * Component MatchingContainer: Điều phối luồng trải nghiệm gợi ý quà tặng.
 *
 * Chuyển đổi liền mạch giữa 4 màn hình theo trạng thái:
 * 1. MatchingWizard (GiGi hỏi)
 * 2. MatchingWaiting (GiGi đang chọn quà)
 * 3. MatchingResults (Kết quả gợi ý quà)
 * 4. MatchingNoResults (Khi bộ lọc không có món nào khớp)
 *
 * Khi điều hướng kèm `?recipientId=<id>` từ danh sách người nhận, đưa về `wizard`
 * để `MatchingWizard` nạp sẵn hồ sơ và hỏi dịp tặng + ngân sách trước khi phân tích.
 */

'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { resetFilter, setActiveStep } from '../slices/matchingSlice';
import { MatchingNoResults } from './MatchingNoResults';
import { MatchingResults } from './MatchingResults';
import { MatchingWaiting } from './MatchingWaiting';
import { MatchingWizard } from './MatchingWizard';

export const MatchingContainer = () => {
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const recipientIdParam = searchParams.get('recipientId');
  const activeStep = useAppSelector((state) => state.matching.activeStep);
  const lastRecipientIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!recipientIdParam) {
      lastRecipientIdRef.current = null;
      return;
    }

    if (lastRecipientIdRef.current === recipientIdParam) {
      return;
    }
    lastRecipientIdRef.current = recipientIdParam;

    dispatch(resetFilter());
    dispatch(setActiveStep('wizard'));
  }, [dispatch, recipientIdParam]);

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
