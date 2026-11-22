import { describe, expect, it } from 'vitest';
import {
  buildDetectedVideoMetadata,
  deriveVideoAspectRatio,
  isLandscapeVideo,
  isVerticalAspectRatio,
} from './videoMetadata';

describe('video metadata helpers', () => {
  describe('aspect ratio derivation', () => {
    it('snaps common vertical ratios within 2%', () => {
      expect(
        [
          [1080, 1920],
          [1080, 1440],
          [1080, 1350],
          [720, 1080],
          [1000, 1000],
          [720, 1440],
          [1080, 2400],
          [1078, 1920],
        ].map(([w = 0, h = 0]) => deriveVideoAspectRatio(w, h)),
      ).toStrictEqual(['9:16', '3:4', '4:5', '2:3', '1:1', '9:18', '9:20', '9:16']);
    });

    it('reduces uncommon ratios by their greatest common divisor', () => {
      expect([deriveVideoAspectRatio(600, 1000), deriveVideoAspectRatio(0, 900)]).toStrictEqual([
        '3:5',
        '9:16',
      ]);
    });
  });

  describe('orientation helpers', () => {
    it('detects landscape dimensions and vertical W:H labels', () => {
      expect([isLandscapeVideo(1920, 1080), isLandscapeVideo(1080, 1080)]).toStrictEqual([
        true,
        false,
      ]);
      expect(['9:16', '1:1', '16:9', '9-16', '0:4'].map(isVerticalAspectRatio)).toStrictEqual([
        true,
        true,
        false,
        false,
        false,
      ]);
    });
  });

  describe('metadata normalization', () => {
    it('rounds duration up to at least one second and derives the ratio', () => {
      expect(buildDetectedVideoMetadata(26.6, 1080, 1440)).toStrictEqual({
        durationSeconds: 27,
        width: 1080,
        height: 1440,
        aspectRatio: '3:4',
      });
      expect(buildDetectedVideoMetadata(0.3, 720, 1280)?.durationSeconds).toBe(1);
    });

    it('returns null for unreadable metadata', () => {
      expect([
        buildDetectedVideoMetadata(Number.NaN, 1080, 1920),
        buildDetectedVideoMetadata(Number.POSITIVE_INFINITY, 1080, 1920),
        buildDetectedVideoMetadata(10, 0, 0),
      ]).toStrictEqual([null, null, null]);
    });
  });
});
