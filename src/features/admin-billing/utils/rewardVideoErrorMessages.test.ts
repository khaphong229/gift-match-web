import { describe, expect, it } from 'vitest';
import { localizeAdminRewardVideoError } from './rewardVideoErrorMessages';

describe('rewardVideoErrorMessages', () => {
  it('maps INVALID_VIDEO_ASPECT_RATIO to a Vietnamese message', () => {
    const localized = localizeAdminRewardVideoError({
      status: 422,
      errorCode: 'INVALID_VIDEO_ASPECT_RATIO',
      message: 'Landscape video',
    });

    expect(localized).toMatchObject({ status: 422, errorCode: 'INVALID_VIDEO_ASPECT_RATIO' });
    expect(localized.message).toContain('video dọc hoặc vuông');
  });

  it('keeps unknown error messages unchanged', () => {
    expect(
      localizeAdminRewardVideoError({ status: 500, errorCode: 'UNKNOWN_ERROR', message: 'Lỗi' })
        .message,
    ).toBe('Lỗi');
  });
});
