/**
 * AuthSceneBackground — nền minh hoạ lễ hội của màn xác thực (Figma: `1. Auth Flow`).
 *
 * Vẽ từ sau ra trước để tạo chiều sâu parallax: mặt trời → mây → bóng bay tầng nền → phố hộp quà
 * → dây đèn lồng → 4 bóng bay chính → đồi cát → bóng bay tầng trước → hoa giấy và sao lấp lánh.
 * Chuyển động dùng class CSS trong `global.css`, tham số truyền qua biến `--gm-*`.
 */

import type { CSSProperties } from 'react';

/** Tên biến CSS `--gm-*` điều khiển chuyển động trong `global.css` */
const CSS_VAR: Record<'duration' | 'delay' | 'riseX' | 'swayX' | 'driftX', string> = {
  duration: '--gm-duration',
  delay: '--gm-delay',
  riseX: '--gm-rise-x',
  swayX: '--gm-sway-x',
  driftX: '--gm-drift-x',
};

const INK = '#23272D';
const OUTLINE = '#CDBFA8';

type RisingBalloonSpec = {
  x: number;
  color: string;
  rx: number;
  ry: number;
  duration: number;
  delay: number;
  sway: number;
  opacity?: number;
};

/** Bóng bay tầng nền (sau phố hộp quà); 2 quả vùng giữa mờ hơn để không rối form */
const BACK_BALLOONS: RisingBalloonSpec[] = [
  { x: 55, color: '#EF6B5B', rx: 18, ry: 23, duration: 15, delay: -2, sway: 16 },
  { x: 155, color: '#F9D6CC', rx: 22, ry: 28, duration: 18, delay: -11, sway: -18 },
  { x: 250, color: '#F2B544', rx: 16, ry: 20, duration: 13, delay: -6, sway: 20 },
  { x: 360, color: '#FDF3D8', rx: 20, ry: 25, duration: 20, delay: -15, sway: -16 },
  { x: 445, color: '#F7B9B2', rx: 15, ry: 19, duration: 16, delay: -4, sway: 14 },
  { x: 640, color: '#FDE8E1', rx: 18, ry: 23, duration: 22, delay: -9, sway: -22, opacity: 0.45 },
  { x: 830, color: '#FDF3D8', rx: 17, ry: 22, duration: 21, delay: -17, sway: 18, opacity: 0.45 },
  { x: 1015, color: '#F9D6CC', rx: 21, ry: 26, duration: 17, delay: -5, sway: -20 },
  { x: 1155, color: '#F2B544', rx: 24, ry: 30, duration: 14, delay: -12, sway: 18 },
  { x: 1285, color: '#FDE8E1', rx: 19, ry: 24, duration: 19, delay: -1, sway: -16 },
];

/** Bóng bay tầng trước ở hai bên lề, vẽ sau phố và đồi để tạo parallax */
const FRONT_BALLOONS: RisingBalloonSpec[] = [
  { x: 65, color: '#F2B544', rx: 23, ry: 29, duration: 12.5, delay: -3.5, sway: 22 },
  { x: 240, color: '#FDE8E1', rx: 18, ry: 23, duration: 16.5, delay: -10, sway: -18 },
  { x: 1185, color: '#EF6B5B', rx: 21, ry: 27, duration: 13.5, delay: -7.5, sway: 16 },
  { x: 1340, color: '#F7B9B2', rx: 25, ry: 31, duration: 17.5, delay: -14.5, sway: -20 },
];

/** 4 bóng bay chính của Figma bồng bềnh tại chỗ */
const FLOAT_BALLOONS = [
  { x: 86, y: 272, color: '#F9D6CC', stringLength: 150, drift: 12, duration: 5.1, delay: 0 },
  { x: 486, y: 362, color: '#FDF3D8', stringLength: 110, drift: -10, duration: 5.9, delay: -1.8 },
  { x: 1316, y: 252, color: '#F2B544', stringLength: 170, drift: -12, duration: 4.8, delay: -0.9 },
  { x: 1396, y: 322, color: '#EF6B5B', stringLength: 140, drift: 10, duration: 5.5, delay: -2.7 },
];

const CLOUDS = [
  { x: 150, y: 150, scale: 1, duration: 28, delay: 0, opacity: 0.95 },
  { x: 1150, y: 70, scale: 1.28, duration: 32, delay: -9, opacity: 0.95 },
  { x: 1250, y: 330, scale: 0.72, duration: 24, delay: -4, opacity: 0.95 },
  { x: 740, y: 74, scale: 0.65, duration: 30, delay: -14, opacity: 0.7 },
];

type BuildingSpec = { x: number; width: number; height: number; body: string; ribbon: string };

/** Phố hộp quà: 4 toà bên trái, 4 toà bên phải, chừa khoảng giữa cho form */
const BUILDINGS: BuildingSpec[] = [
  { x: -10, width: 130, height: 300, body: '#F9D6CC', ribbon: '#F2B544' },
  { x: 110, width: 110, height: 210, body: '#FDF3D8', ribbon: '#EF6B5B' },
  { x: 215, width: 140, height: 360, body: '#FDE8E1', ribbon: '#F2B544' },
  { x: 345, width: 100, height: 190, body: '#F7B9B2', ribbon: '#FDF3D8' },
  { x: 1000, width: 105, height: 200, body: '#F7B9B2', ribbon: '#FDF3D8' },
  { x: 1095, width: 140, height: 340, body: '#FDE8E1', ribbon: '#EF6B5B' },
  { x: 1225, width: 110, height: 240, body: '#FDF3D8', ribbon: '#F2B544' },
  { x: 1325, width: 130, height: 310, body: '#F9D6CC', ribbon: '#F2B544' },
];

const LANTERNS = [
  { x: 70, y: 112, color: '#EF6B5B', duration: 3.8, delay: 0 },
  { x: 190, y: 138, color: '#F2B544', duration: 4.4, delay: -1.2 },
  { x: 320, y: 146, color: '#F7B9B2', duration: 4.1, delay: -2.1 },
  { x: 450, y: 132, color: '#EF6B5B', duration: 4.6, delay: -0.6 },
  { x: 990, y: 132, color: '#F2B544', duration: 3.9, delay: -1.7 },
  { x: 1120, y: 146, color: '#EF6B5B', duration: 4.5, delay: -0.3 },
  { x: 1250, y: 138, color: '#F7B9B2', duration: 4, delay: -2.4 },
  { x: 1370, y: 112, color: '#F2B544', duration: 4.3, delay: -1 },
];

const CONFETTI = [
  { x: 560, y: 120, w: 10, h: 4, color: '#EF6B5B', duration: 4.5, delay: 0 },
  { x: 640, y: 70, w: 8, h: 8, color: '#F2B544', duration: 5.2, delay: -1.5 },
  { x: 790, y: 96, w: 10, h: 4, color: '#F7B9B2', duration: 4.8, delay: -2.5 },
  { x: 900, y: 60, w: 6, h: 6, color: '#EF6B5B', duration: 5.5, delay: -3.4 },
  { x: 500, y: 420, w: 9, h: 4, color: '#F2B544', duration: 4.6, delay: -0.8 },
  { x: 960, y: 470, w: 9, h: 4, color: '#F7B9B2', duration: 5, delay: -2 },
  { x: 600, y: 250, w: 7, h: 7, color: '#F2B544', duration: 5.3, delay: -4.1 },
  { x: 870, y: 300, w: 10, h: 4, color: '#EF6B5B', duration: 4.7, delay: -1.1 },
  { x: 700, y: 180, w: 8, h: 4, color: '#F9D6CC', duration: 5.1, delay: -2.9 },
  { x: 1060, y: 420, w: 6, h: 6, color: '#EF6B5B', duration: 4.9, delay: -3.7 },
];

const STARS = [
  { x: 520, y: 220, size: 9, color: '#F2B544', duration: 2.8, delay: 0 },
  { x: 950, y: 190, size: 11, color: '#F2B544', duration: 3.2, delay: -1.1 },
  { x: 260, y: 470, size: 8, color: '#EF6B5B', duration: 3, delay: -0.5 },
  { x: 1190, y: 480, size: 9, color: '#EF6B5B', duration: 3.4, delay: -1.8 },
  { x: 720, y: 40, size: 7, color: '#F2B544', duration: 2.9, delay: -2.2 },
];

/**
 * Biến thời lượng và độ trễ chung cho các class chuyển động `gm-auth-*`.
 *
 * @param duration - Thời lượng một chu kỳ (giây).
 * @param delay - Độ trễ (giây), âm để chuyển động đã chạy sẵn khi mở trang.
 * @returns Style chứa `--gm-duration` và `--gm-delay`.
 */
const timing = (duration: number, delay: number): CSSProperties => ({
  [CSS_VAR.duration]: `${duration}s`,
  [CSS_VAR.delay]: `${delay}s`,
});

/**
 * Bóng bay vẽ quanh gốc toạ độ: dây cong, thân oval viền và vệt sáng.
 *
 * @param props - Màu, bán kính và chiều dài dây.
 * @returns Nhóm hình bóng bay.
 */
const BalloonShape = (props: { color: string; rx: number; ry: number; stringLength: number }) => {
  const knotY = props.ry + 4;
  const tipY = knotY + props.stringLength;
  return (
    <g>
      <path
        d={`M0 ${knotY} Q ${props.rx * 0.6} ${knotY + props.stringLength / 2} 0 ${tipY}`}
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
      <path d={`M-4 ${props.ry - 1} L4 ${props.ry - 1} L0 ${knotY + 1} Z`} fill={props.color} />
      <ellipse rx={props.rx} ry={props.ry} fill={props.color} stroke={OUTLINE} strokeWidth="1.6" />
      <ellipse
        cx={-props.rx * 0.35}
        cy={-props.ry * 0.38}
        rx={props.rx * 0.22}
        ry={props.ry * 0.28}
        fill="#fff"
        opacity="0.55"
      />
    </g>
  );
};

/**
 * Bóng bay bay từ dưới đáy lên quá mép trên, lắc nhẹ sang hai bên.
 *
 * @param props - Thông số bóng bay bay lên.
 * @returns Bóng bay có hiệu ứng bay lên.
 */
const RisingBalloonItem = (props: RisingBalloonSpec) => (
  <g opacity={props.opacity ?? 1}>
    <g
      className="gm-auth-balloon-rise"
      style={{
        ...timing(props.duration, props.delay),
        [CSS_VAR.riseX]: `${props.x}px`,
        [CSS_VAR.swayX]: `${props.sway}px`,
      }}
    >
      <BalloonShape color={props.color} rx={props.rx} ry={props.ry} stringLength={props.ry * 2.4} />
    </g>
  </g>
);

/**
 * Toà nhà hình hộp quà: thân, nắp, dải ruy băng, nơ 2 cánh và cửa sổ trắng.
 *
 * @param props - Vị trí, kích thước và màu.
 * @returns Nhóm hình toà nhà.
 */
const GiftBuilding = (props: BuildingSpec) => {
  const top = 860 - props.height;
  const centerX = props.x + props.width / 2;
  const rows = Math.floor((props.height - 80) / 46);
  const windows = Array.from({ length: rows }, (_, row) => top + 56 + row * 46);

  return (
    <g>
      <rect
        x={props.x}
        y={top}
        width={props.width}
        height={props.height}
        rx="10"
        fill={props.body}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect
        x={centerX - 8}
        y={top}
        width="16"
        height={props.height}
        fill={props.ribbon}
        opacity=".85"
      />
      <rect
        x={props.x - 6}
        y={top - 4}
        width={props.width + 12}
        height="26"
        rx="8"
        fill={props.body}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect x={centerX - 8} y={top - 4} width="16" height="26" fill={props.ribbon} />
      {windows.map((y) => (
        <g key={y} fill="#fff" stroke={OUTLINE} strokeWidth="1.5">
          <rect x={props.x + 14} y={y} width="18" height="22" rx="4" />
          <rect x={props.x + props.width - 32} y={y} width="18" height="22" rx="4" />
        </g>
      ))}
      <g transform={`translate(${centerX} ${top - 4})`}>
        <path
          d="M0 0 C -10 -22 -34 -22 -30 -8 C -27 2 -10 3 0 0Z"
          fill={props.ribbon}
          stroke={INK}
          strokeOpacity=".2"
          strokeWidth="2"
        />
        <path
          d="M0 0 C 10 -22 34 -22 30 -8 C 27 2 10 3 0 0Z"
          fill={props.ribbon}
          stroke={INK}
          strokeOpacity=".2"
          strokeWidth="2"
        />
        <circle cy="-2" r="6" fill={props.ribbon} stroke={INK} strokeOpacity=".2" strokeWidth="2" />
      </g>
    </g>
  );
};

/**
 * Cụm mây trôi chậm qua lại.
 *
 * @param props - Thông số một cụm mây.
 * @returns Nhóm hình mây.
 */
const Cloud = (props: (typeof CLOUDS)[number]) => (
  <g className="gm-auth-cloud-drift" style={timing(props.duration, props.delay)}>
    <g
      transform={`translate(${props.x} ${props.y}) scale(${props.scale})`}
      fill="#fff"
      opacity={props.opacity}
    >
      <ellipse cx="0" cy="0" rx="46" ry="20" />
      <ellipse cx="34" cy="-10" rx="32" ry="22" />
      <ellipse cx="66" cy="2" rx="34" ry="16" />
    </g>
  </g>
);

/**
 * Đèn lồng treo trên dây, đung đưa quanh điểm treo.
 *
 * @param props - Thông số một đèn lồng.
 * @returns Nhóm hình đèn lồng.
 */
const Lantern = (props: (typeof LANTERNS)[number]) => (
  <g className="gm-auth-lantern-sway" style={timing(props.duration, props.delay)}>
    <line
      x1={props.x}
      y1={props.y - 14}
      x2={props.x}
      y2={props.y}
      stroke={INK}
      strokeOpacity=".3"
      strokeWidth="1.5"
    />
    <rect x={props.x - 7} y={props.y} width="14" height="5" rx="2" fill="#F2B544" />
    <ellipse
      cx={props.x}
      cy={props.y + 22}
      rx="15"
      ry="18"
      fill={props.color}
      stroke={INK}
      strokeOpacity=".2"
      strokeWidth="2"
    />
    <rect x={props.x - 7} y={props.y + 39} width="14" height="5" rx="2" fill="#F2B544" />
  </g>
);

/**
 * Ngôi sao 4 cánh lấp lánh.
 *
 * @param props - Thông số một ngôi sao.
 * @returns Hình ngôi sao.
 */
const Star = (props: (typeof STARS)[number]) => {
  const { x, y, size } = props;
  return (
    <path
      className="gm-auth-star-twinkle"
      style={timing(props.duration, props.delay)}
      d={`M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size}Z`}
      fill={props.color}
    />
  );
};

/**
 * Nền lễ hội toàn màn hình của khu vực xác thực.
 *
 * @returns SVG trang trí, không nhận thao tác chuột.
 */
export const AuthSceneBackground = () => (
  <svg
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 z-0 size-full select-none"
    viewBox="0 0 1440 900"
    preserveAspectRatio="xMidYMax slice"
  >
    <rect width="1440" height="900" fill="#FCF9F2" />
    <circle cx={1130} cy={190} r={70} fill="#FDF3D8" opacity={0.9} />

    {CLOUDS.map((cloud) => (
      <Cloud key={`${cloud.x}-${cloud.y}`} {...cloud} />
    ))}

    {BACK_BALLOONS.map((balloon) => (
      <RisingBalloonItem key={`back-${balloon.x}`} {...balloon} />
    ))}

    {BUILDINGS.map((building) => (
      <GiftBuilding key={building.x} {...building} />
    ))}

    {/* Hai dây đèn cong hai bên, chừa khoảng giữa */}
    <path
      d="M-10 92 Q 250 170 520 110"
      fill="none"
      stroke={INK}
      strokeOpacity=".3"
      strokeWidth="2"
    />
    <path
      d="M920 110 Q 1190 170 1450 92"
      fill="none"
      stroke={INK}
      strokeOpacity=".3"
      strokeWidth="2"
    />
    {LANTERNS.map((lantern) => (
      <Lantern key={lantern.x} {...lantern} />
    ))}

    {FLOAT_BALLOONS.map((balloon) => (
      <g
        key={balloon.x}
        className="gm-auth-balloon-float"
        style={{
          ...timing(balloon.duration, balloon.delay),
          [CSS_VAR.driftX]: `${balloon.drift}px`,
        }}
      >
        <g transform={`translate(${balloon.x} ${balloon.y})`}>
          <BalloonShape color={balloon.color} rx={26} ry={32} stringLength={balloon.stringLength} />
        </g>
      </g>
    ))}

    {/* Hai đồi cát ở đáy màn hình */}
    <ellipse cx={350} cy={960} rx={650} ry={180} fill="#EFE5D2" />
    <ellipse cx={1300} cy={960} rx={700} ry={160} fill="#F5EDDF" />

    {FRONT_BALLOONS.map((balloon) => (
      <RisingBalloonItem key={`front-${balloon.x}`} {...balloon} />
    ))}

    {CONFETTI.map((piece) => (
      <rect
        key={`${piece.x}-${piece.y}`}
        className="gm-auth-confetti-float"
        style={timing(piece.duration, piece.delay)}
        x={piece.x}
        y={piece.y}
        width={piece.w}
        height={piece.h}
        rx="2"
        fill={piece.color}
        opacity=".7"
      />
    ))}

    {STARS.map((star) => (
      <Star key={`${star.x}-${star.y}`} {...star} />
    ))}
  </svg>
);
