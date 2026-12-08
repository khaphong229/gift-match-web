'use client';

/**
 * AuthWavingGigi — GiGi tự bước đi qua lại giữa hai khoảng trống hai bên màn xác thực,
 * dừng lại quay mặt về phía người dùng, vẫy tay và hiện lời chào luân phiên.
 *
 * Vị trí cập nhật bằng `requestAnimationFrame` qua `ref` (`translate3d`), không render lại mỗi khung hình;
 * React chỉ render khi đổi trạng thái chuyển động, hướng mặt hoặc lời chào.
 * Bật `prefers-reduced-motion` thì GiGi đứng yên chào ở vị trí ban đầu.
 */

import { useEffect, useRef, useState } from 'react';
import { GigiMascot } from '@/components/icons';

const INITIAL_X = 48;
const INITIAL_PAUSE_MS = 2600;
/** Tốc độ bước khớp nhịp chân 0.48s để chân không bị trượt */
const CRUISE_SPEED_PX_PER_SEC = 92;
const MIN_X = 36;
const GIGI_SIZE = 116;

type MotionState = 'walk' | 'wave';
type Facing = 1 | -1;

type WalkerState = {
  x: number;
  targetX: number;
  mode: MotionState;
  pauseRemainingMs: number;
  walkStartTs: number;
  lastTs: number;
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Biên di chuyển ngang của GiGi theo chiều rộng khung nhìn.
 *
 * @param viewportWidth - Chiều rộng khung nhìn.
 * @returns Toạ độ x nhỏ nhất và lớn nhất.
 */
const getBounds = (viewportWidth: number) => ({
  minX: MIN_X,
  maxX: Math.max(120, viewportWidth - 190),
});

/**
 * Chọn điểm dừng tiếp theo: thường băng sang khoảng trống bên kia, đôi khi dạo ngắn cùng bên.
 *
 * @param currentX - Vị trí hiện tại.
 * @param viewportWidth - Chiều rộng khung nhìn.
 * @returns Toạ độ x điểm dừng.
 */
const pickNextTargetX = (currentX: number, viewportWidth: number) => {
  const { minX, maxX } = getBounds(viewportWidth);
  const midX = (minX + maxX) / 2;
  const isOnLeft = currentX < midX;
  const crossOver = Math.random() < 0.85;
  const goRight = crossOver ? isOnLeft : !isOnLeft;
  if (goRight) {
    return randomBetween(Math.max(midX + 60, maxX - 150), maxX);
  }
  return randomBetween(minX, Math.min(midX - 60, minX + 160));
};

/**
 * Tốc độ bước hiện tại: khởi động mượt 450ms, hãm đà êm trong 70px cuối.
 *
 * @param options - Thời gian đã đi và quãng đường còn lại.
 * @param options.walkElapsedMs - Thời gian kể từ lúc bắt đầu bước (ms).
 * @param options.distanceRemaining - Quãng đường còn lại tới điểm dừng (px).
 * @returns Tốc độ (px/giây).
 */
const computeStepVelocity = (options: { walkElapsedMs: number; distanceRemaining: number }) => {
  const accelFactor = Math.min(1, 0.25 + (options.walkElapsedMs / 450) * 0.75);
  const decelFactor =
    options.distanceRemaining < 70 ? Math.max(0.22, options.distanceRemaining / 70) : 1;
  return CRUISE_SPEED_PX_PER_SEC * Math.min(accelFactor, decelFactor);
};

/**
 * Độ nâng để GiGi bám theo đường cong đồi cát.
 *
 * @param x - Vị trí ngang của GiGi.
 * @param viewportWidth - Chiều rộng khung nhìn.
 * @returns Độ lệch dọc (px, âm là nâng lên).
 */
const computeHillYOffset = (x: number, viewportWidth: number) => {
  const { minX, maxX } = getBounds(viewportWidth);
  const progress = clamp((x - minX) / (maxX - minX), 0, 1);
  return -Math.sin(progress * Math.PI) * 6;
};

/**
 * Điều khiển GiGi tự bước đi và dừng vẫy tay bằng `requestAnimationFrame`.
 *
 * @returns Ref của lớp di chuyển, trạng thái chuyển động, hướng mặt và chỉ số lời chào.
 */
const useAutonomousGigi = () => {
  const moverRef = useRef<HTMLDivElement>(null);
  const [motionState, setMotionState] = useState<MotionState>('wave');
  const [facing, setFacing] = useState<Facing>(1);
  const [greetingIndex, setGreetingIndex] = useState(0);

  useEffect(() => {
    const mover = moverRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const walker: WalkerState = {
      x: INITIAL_X,
      targetX: INITIAL_X,
      mode: 'wave',
      pauseRemainingMs: INITIAL_PAUSE_MS,
      walkStartTs: 0,
      lastTs: performance.now(),
    };
    let frameId = 0;

    const applyPosition = () => {
      if (mover) {
        const yOffset = computeHillYOffset(walker.x, window.innerWidth);
        mover.style.transform = `translate3d(${walker.x}px, ${yOffset}px, 0)`;
      }
    };

    const startWalking = (now: number) => {
      const nextTarget = pickNextTargetX(walker.x, window.innerWidth);
      walker.targetX = nextTarget;
      walker.mode = 'walk';
      walker.walkStartTs = now;
      setFacing(nextTarget >= walker.x ? 1 : -1);
      setMotionState('walk');
    };

    const startWaving = () => {
      walker.x = walker.targetX;
      walker.mode = 'wave';
      walker.pauseRemainingMs = 2600 + Math.random() * 1800;
      setFacing(1);
      setMotionState('wave');
      setGreetingIndex((index) => index + 1);
    };

    const stepWalk = (now: number, dtMs: number) => {
      const distanceRemaining = Math.abs(walker.targetX - walker.x);
      if (distanceRemaining <= 2) {
        startWaving();
        return;
      }
      const speed = computeStepVelocity({
        walkElapsedMs: now - walker.walkStartTs,
        distanceRemaining,
      });
      const step = Math.min(distanceRemaining, (speed * dtMs) / 1000);
      walker.x += Math.sign(walker.targetX - walker.x) * step;
    };

    const tick = (now: number) => {
      const dtMs = Math.min(48, Math.max(0, now - walker.lastTs));
      walker.lastTs = now;
      if (walker.mode === 'wave') {
        walker.pauseRemainingMs -= dtMs;
        if (walker.pauseRemainingMs <= 0) {
          startWalking(now);
        }
      } else {
        stepWalk(now, dtMs);
      }
      applyPosition();
      frameId = requestAnimationFrame(tick);
    };

    const handleResize = () => {
      const { minX, maxX } = getBounds(window.innerWidth);
      walker.x = clamp(walker.x, minX, maxX);
      walker.targetX = clamp(walker.targetX, minX, maxX);
      applyPosition();
    };

    applyPosition();
    if (mover && !prefersReducedMotion) {
      frameId = requestAnimationFrame(tick);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return { moverRef, motionState, facing, greetingIndex };
};

/**
 * GiGi đi lại và vẫy tay chào ở đáy màn xác thực (chỉ hiện từ `md` trở lên).
 *
 * @param props - Lời chào đầu tiên (mặc định "Xin chào!").
 * @returns Lớp GiGi trang trí, không nhận thao tác chuột.
 */
export const AuthWavingGigi = (props: { greeting?: string }) => {
  const { moverRef, motionState, facing, greetingIndex } = useAutonomousGigi();
  const greetings = [
    props.greeting ?? 'Xin chào!',
    'Chào bạn nhé!',
    'Chúc bạn một ngày vui!',
    'Tìm quà cùng GiGi!',
  ];
  const isWaving = motionState === 'wave';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-10 hidden select-none md:block"
    >
      <div ref={moverRef} className="absolute bottom-0 left-0 will-change-transform">
        {/* Bong bóng lời chào nằm ngoài lớp lật nên chữ không bị ngược */}
        <div
          className={`absolute -top-9 left-1/2 -translate-x-1/2 transition-all duration-300 ${
            isWaving ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1 scale-90 opacity-0'
          }`}
        >
          <span className="gm-gigi-bubble-float block rounded-2xl rounded-bl-sm border border-gm-outline bg-gm-surface px-3 py-1 text-xs font-semibold whitespace-nowrap text-gm-ink shadow-gm-card-sm">
            {greetings[greetingIndex % greetings.length]}
          </span>
        </div>
        <div
          className="transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${facing})` }}
        >
          <GigiMascot variant="default" motionState={motionState} size={GIGI_SIZE} alt="" />
        </div>
      </div>
    </div>
  );
};
