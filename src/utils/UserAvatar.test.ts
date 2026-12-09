import { describe, expect, it } from 'vitest';
import { resolveAvatarUrl } from './UserAvatar';

describe(resolveAvatarUrl, () => {
  it('prefers avatarUrl over photo.path', () => {
    expect(
      resolveAvatarUrl({
        avatarUrl: 'https://lh3.googleusercontent.com/a',
        photo: { path: 'https://cdn.example.com/a.png' },
      }),
    ).toBe('https://lh3.googleusercontent.com/a');
  });

  it('falls back to photo.path when avatarUrl is missing', () => {
    expect(
      resolveAvatarUrl({ avatarUrl: null, photo: { path: 'https://cdn.example.com/a.png' } }),
    ).toBe('https://cdn.example.com/a.png');
  });

  it('returns null for blank values and missing users', () => {
    expect(resolveAvatarUrl({ photo: { path: '  ' }, avatarUrl: '' })).toBeNull();
    expect(resolveAvatarUrl(null)).toBeNull();
  });
});
