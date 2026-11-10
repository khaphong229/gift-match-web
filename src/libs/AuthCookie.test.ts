/**
 * Bộ kiểm thử đơn vị cho module AuthCookie.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAuthCookie, removeAuthCookie, setAuthCookie } from './AuthCookie';

describe('AuthCookie utility', () => {
  let cookieJar = '';

  beforeEach(() => {
    cookieJar = '';
    vi.stubGlobal('document', {
      get cookie() {
        return cookieJar;
      },
      set cookie(val: string) {
        cookieJar = val.includes('expires=Thu, 01 Jan 1970') ? '' : (val.split(';')[0] ?? '');
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets and retrieves auth cookie correctly', () => {
    setAuthCookie('jwt-token-12345');
    const token = getAuthCookie();

    expect(token).toBe('jwt-token-12345');
  });

  it('removes auth cookie when removeAuthCookie is invoked', () => {
    setAuthCookie('jwt-token-12345');
    expect(getAuthCookie()).toBe('jwt-token-12345');

    removeAuthCookie();
    expect(getAuthCookie()).toBeNull();
  });

  it('returns null if auth cookie does not exist', () => {
    expect(getAuthCookie()).toBeNull();
  });
});
