'use client';

import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { resolveTikTokSwipeIndex } from '@/features/wallet/types/earnMedia.types';

const WHEEL_COOLDOWN_MS = 450;
const WHEEL_MIN_DELTA_PX = 24;
const TAP_MAX_MOVE_PX = 8;

type DragGestureState = {
  pointerId: number;
  startX: number;
  startY: number;
  lastY: number;
  lastTimeMs: number;
  velocityYPxPerMs: number;
};

/**
 * Manages vertical pointer drag-swipe, mouse-wheel, and `ArrowUp`/`ArrowDown` keyboard navigation
 * for 9:16 vertical feed modals (`GiftSwipeModal` and `ShortVideoCoinModal`).
 *
 * @param options - Active slide index, item count, slide selection callback, and tap callback.
 * @returns Drag offset/state and pointer/wheel event handlers.
 */
export const useVerticalFeedGestures = (options: {
  activeIndex: number;
  totalItems: number;
  onSelectIndex: (index: number) => void;
  onTap: () => void;
}) => {
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<DragGestureState | null>(null);
  const wheelLockUntilRef = useRef(0);
  const navRef = useRef(options);

  useEffect(() => {
    navRef.current = options;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        navRef.current.onSelectIndex(navRef.current.activeIndex + 1);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        navRef.current.onSelectIndex(navRef.current.activeIndex - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (options.totalItems === 0 || (event.pointerType === 'mouse' && event.button !== 0)) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      lastTimeMs: Date.now(),
      velocityYPxPerMs: 0,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = dragRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const nowMs = Date.now();
    const dt = Math.max(1, nowMs - gesture.lastTimeMs);
    const dyStep = event.clientY - gesture.lastY;
    const rawDeltaY = event.clientY - gesture.startY;
    const isAtEdge =
      (options.activeIndex === 0 && rawDeltaY > 0) ||
      (options.activeIndex === options.totalItems - 1 && rawDeltaY < 0);

    dragRef.current = {
      ...gesture,
      lastY: event.clientY,
      lastTimeMs: nowMs,
      velocityYPxPerMs: dyStep / dt,
    };
    setDragOffsetY(isAtEdge ? rawDeltaY * 0.26 : rawDeltaY);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const gesture = dragRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    dragRef.current = null;
    setIsDragging(false);
    setDragOffsetY(0);

    if (cancelled) {
      return;
    }

    const rawDeltaX = event.clientX - gesture.startX;
    const rawDeltaY = event.clientY - gesture.startY;
    if (Math.abs(rawDeltaX) <= TAP_MAX_MOVE_PX && Math.abs(rawDeltaY) <= TAP_MAX_MOVE_PX) {
      options.onTap();
      return;
    }

    const targetIndex = resolveTikTokSwipeIndex({
      activeIndex: options.activeIndex,
      totalItems: options.totalItems,
      deltaY: rawDeltaY,
      velocityYPxPerMs: gesture.velocityYPxPerMs,
    });
    options.onSelectIndex(targetIndex);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (options.totalItems <= 1 || Math.abs(event.deltaY) < WHEEL_MIN_DELTA_PX) {
      return;
    }

    const nowMs = Date.now();
    if (nowMs < wheelLockUntilRef.current) {
      return;
    }

    wheelLockUntilRef.current = nowMs + WHEEL_COOLDOWN_MS;
    options.onSelectIndex(event.deltaY > 0 ? options.activeIndex + 1 : options.activeIndex - 1);
  };

  return {
    dragOffsetY,
    isDragging,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleWheel,
  };
};
