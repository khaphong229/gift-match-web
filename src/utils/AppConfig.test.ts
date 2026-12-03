import { describe, expect, it } from 'vitest';
import { AppConfig } from './AppConfig';

describe('AppConfig configuration', () => {
  it('sets GiftMatch app name and Vietnamese default locale', () => {
    expect(AppConfig.name).toBe('GiftMatch');
    expect(AppConfig.locale).toBe('vi');
  });
});
