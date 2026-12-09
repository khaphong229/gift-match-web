import { describe, expect, it } from 'vitest';
import { validateImageFile } from './filesApi';

const buildFile = (name: string, sizeBytes: number) =>
  new File([new Uint8Array(sizeBytes)], name, { type: 'image/png' });

describe(validateImageFile, () => {
  it('accepts a small png image', () => {
    expect(validateImageFile(buildFile('avatar.PNG', 1024))).toBeNull();
  });

  it('rejects unsupported file types', () => {
    expect(validateImageFile(buildFile('avatar.svg', 1024))).toBe(
      'Chỉ hỗ trợ ảnh JPG, PNG, GIF hoặc WEBP',
    );
  });

  it('rejects images larger than 5MB', () => {
    expect(validateImageFile(buildFile('avatar.jpg', 5 * 1024 * 1024 + 1))).toBe('Ảnh tối đa 5MB');
  });
});
