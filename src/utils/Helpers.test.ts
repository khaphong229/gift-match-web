import { describe, expect, it } from 'vitest';
import { getBaseUrl } from './Helpers';

describe('Helpers', () => {
  it('returns configured or local base URL', () => {
    expect(getBaseUrl()).toMatch(/^https?:\/\//u);
  });
});
