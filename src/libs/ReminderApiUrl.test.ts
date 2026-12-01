import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveReminderApiUrl } from './ReminderApiUrl';

describe(resolveReminderApiUrl, () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('prefers NEXT_PUBLIC_REMINDER_API_URL when configured', () => {
    vi.stubEnv('NEXT_PUBLIC_REMINDER_API_URL', 'https://reminder.example.com/');
    vi.stubEnv('NEXT_PUBLIC_API_GATEWAY_URL', 'https://gateway.example.com/api/v1');

    expect(resolveReminderApiUrl()).toBe('https://reminder.example.com');
  });

  it('falls back to NEXT_PUBLIC_API_GATEWAY_URL origin without /api/v1 suffix', () => {
    vi.stubEnv('NEXT_PUBLIC_REMINDER_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_GATEWAY_URL', 'https://gateway.giftmatch.io.vn/api/v1');

    expect(resolveReminderApiUrl()).toBe('https://gateway.giftmatch.io.vn');
  });

  it('falls back to local reminder port when no env URL is set', () => {
    vi.stubEnv('NEXT_PUBLIC_REMINDER_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_GATEWAY_URL', '');

    expect(resolveReminderApiUrl()).toBe('http://localhost:3004');
  });
});
