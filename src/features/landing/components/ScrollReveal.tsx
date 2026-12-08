/**
 * Wrapper chuyển động cuộn 2 chiều cho Landing Page:
 * cuộn xuống sẽ hiện ra dần với độ trễ nối tiếp, cuộn ngược lên sẽ thu gọn và mờ dần.
 */

'use client';

import { useEffect, useRef, useState } from 'react';

export type ScrollRevealVariant = 'up' | 'left' | 'right' | 'scale';

/**
 * Bọc khối nội dung để tự động hiện dần khi cuộn xuống và thu lại dần khi cuộn ngược lên.
 *
 * @param props - Nội dung con, hướng trượt, độ trễ nối tiếp (ms) và class bổ sung.
 * @returns Thẻ div có trạng thái `data-visible` điều khiển transition GPU mượt mà.
 */
export const ScrollReveal = (props: {
  children: React.ReactNode;
  variant?: ScrollRevealVariant;
  delayMs?: number;
  className?: string;
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target = containerRef.current;
    const observer = target
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                setIsVisible(true);
              } else if (entry.boundingClientRect.top > 0) {
                setIsVisible(false);
              } else {
                setIsVisible(true);
              }
            }
          },
          {
            rootMargin: '0px 0px -10% 0px',
            threshold: [0, 0.08],
          },
        )
      : undefined;

    if (observer && target) {
      observer.observe(target);
    }

    return () => {
      observer?.disconnect();
    };
  }, []);

  const transitionDelay = isVisible && props.delayMs ? `${props.delayMs}ms` : '0ms';

  return (
    <div
      ref={containerRef}
      data-variant={props.variant ?? 'up'}
      data-visible={isVisible ? 'true' : 'false'}
      style={{ transitionDelay }}
      className={`gm-scroll-reveal ${props.className ?? ''}`}
    >
      {props.children}
    </div>
  );
};
