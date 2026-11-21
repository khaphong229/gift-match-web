/**
 * Đọc thông tin video gốc phía trình duyệt (thời lượng, kích thước khung hình) và suy ra tỉ lệ khung hình
 * theo cùng quy tắc làm tròn với backend (`deriveAspectRatio`): khớp tỉ lệ dọc phổ biến trong sai số 2%,
 * nếu không thì rút gọn theo ƯCLN.
 */

const VERTICAL_COMMON_RATIOS: readonly (readonly [number, number])[] = [
  [9, 16],
  [3, 4],
  [4, 5],
  [2, 3],
  [1, 1],
  [9, 18],
  [9, 20],
];

const METADATA_TIMEOUT_MS = 15_000;

/**
 * Detected metadata of an original video.
 *
 * @public
 */
export type DetectedVideoMetadata = {
  durationSeconds: number;
  width: number;
  height: number;
  aspectRatio: string;
};

/**
 * Computes the greatest common divisor of two non-negative integers.
 *
 * @param a - First integer.
 * @param b - Second integer.
 * @returns Greatest common divisor.
 */
const gcd = (a: number, b: number): number => {
  let x = a;
  let y = b;
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
};

/**
 * Derives the "W:H" aspect ratio label from pixel dimensions, snapping to common vertical ratios within 2%.
 *
 * @param width - Video width in pixels.
 * @param height - Video height in pixels.
 * @returns Aspect ratio label (e.g. `"9:16"`, `"3:4"`, `"1:1"`), `"9:16"` for invalid input.
 */
export const deriveVideoAspectRatio = (width: number, height: number): string => {
  if (!(width > 0 && height > 0)) {
    return '9:16';
  }
  const ratio = width / height;
  for (const [w, h] of VERTICAL_COMMON_RATIOS) {
    if (Math.abs(ratio - w / h) / (w / h) <= 0.02) {
      return `${w}:${h}`;
    }
  }
  const roundedW = Math.round(width);
  const roundedH = Math.round(height);
  const divisor = gcd(roundedW, roundedH);
  const reducedW = roundedW / divisor;
  const reducedH = roundedH / divisor;
  if (reducedW <= 9999 && reducedH <= 9999) {
    return `${reducedW}:${reducedH}`;
  }
  const approxW = Math.max(1, Math.round(ratio * 1000));
  const approxDivisor = gcd(approxW, 1000);
  return `${approxW / approxDivisor}:${1000 / approxDivisor}`;
};

/**
 * Checks whether dimensions describe a landscape video (`width > height`).
 *
 * @param width - Video width in pixels.
 * @param height - Video height in pixels.
 * @returns `true` for landscape videos.
 */
export const isLandscapeVideo = (width: number, height: number): boolean =>
  width > 0 && height > 0 && width > height;

/**
 * Checks whether an aspect ratio label is a valid vertical or square "W:H" (`W <= H`).
 *
 * @param value - Aspect ratio label.
 * @returns `true` when valid and not landscape.
 */
export const isVerticalAspectRatio = (value: string): boolean => {
  const match = /^(\d{1,4}):(\d{1,4})$/u.exec(value.trim());
  if (!match) {
    return false;
  }
  const w = Number(match[1]);
  const h = Number(match[2]);
  return w > 0 && h > 0 && w <= h;
};

/**
 * Builds normalized metadata from raw `<video>` element values.
 *
 * @param duration - Raw `duration` in seconds.
 * @param width - Raw `videoWidth`.
 * @param height - Raw `videoHeight`.
 * @returns Normalized metadata, or `null` when values are unusable.
 */
export const buildDetectedVideoMetadata = (
  duration: number,
  width: number,
  height: number,
): DetectedVideoMetadata | null => {
  if (!Number.isFinite(duration) || duration <= 0 || !(width > 0 && height > 0)) {
    return null;
  }
  return {
    durationSeconds: Math.max(1, Math.round(duration)),
    width,
    height,
    aspectRatio: deriveVideoAspectRatio(width, height),
  };
};

/**
 * Loads video metadata (duration and dimensions) from a URL using a hidden `<video preload="metadata">`.
 *
 * @param src - Video URL (remote or `blob:` object URL).
 * @returns Detected metadata.
 * @throws {Error} When the metadata cannot be read or the timeout elapses.
 */
export const readVideoMetadataFromUrl = async (src: string): Promise<DetectedVideoMetadata> => {
  const { promise, resolve, reject } = Promise.withResolvers<DetectedVideoMetadata>();
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;

  const releaseVideo = () => {
    video.removeAttribute('src');
    video.load();
  };

  const timer = window.setTimeout(() => {
    releaseVideo();
    reject(new Error('VIDEO_METADATA_TIMEOUT'));
  }, METADATA_TIMEOUT_MS);

  video.addEventListener(
    'loadedmetadata',
    () => {
      window.clearTimeout(timer);
      const metadata = buildDetectedVideoMetadata(
        video.duration,
        video.videoWidth,
        video.videoHeight,
      );
      releaseVideo();
      if (metadata) {
        resolve(metadata);
        return;
      }
      reject(new Error('VIDEO_METADATA_UNREADABLE'));
    },
    { once: true },
  );
  video.addEventListener(
    'error',
    () => {
      window.clearTimeout(timer);
      releaseVideo();
      reject(new Error('VIDEO_METADATA_UNREADABLE'));
    },
    { once: true },
  );

  video.src = src;
  return await promise;
};

/**
 * Loads metadata from a local video file through a temporary object URL (revoked afterwards).
 *
 * @param file - Picked video file.
 * @returns Detected metadata.
 * @throws {Error} When the metadata cannot be read.
 */
export const readVideoFileMetadata = async (file: File): Promise<DetectedVideoMetadata> => {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await readVideoMetadataFromUrl(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};
