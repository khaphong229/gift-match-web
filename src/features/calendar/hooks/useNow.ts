'use client';

import { useEffect, useState } from 'react';

/**
 * Trả về thời điểm hiện tại và tự cập nhật theo chu kỳ để UI phụ thuộc giờ hiện tại luôn realtime.
 * @param intervalMs - Chu kỳ cập nhật (ms)
 * @returns Thời điểm hiện tại
 */
export const useNow = (intervalMs = 30_000) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    // Cập nhật ngay khi người dùng quay lại tab sau thời gian dài máy ngủ / ẩn tab
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return now;
};
