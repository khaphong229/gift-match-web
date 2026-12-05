/**
 * Bộ kiểm thử đơn vị cho tiện ích xác thực Google OAuth 2.0 (googleAuth).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Env } from '@/libs/Env';
import { loadGoogleGsiScript, requestGoogleAuthCode } from './googleAuth';

type MockCodeClientConfig = {
  client_id: string;
  scope: string;
  ux_mode?: 'popup' | 'redirect';
  callback: (res: { code?: string; error?: string }) => void;
  error_callback?: (err: { type: string; message?: string }) => void;
};

type MockCodeClient = {
  requestCode: () => void;
};

describe('googleAuth utility', () => {
  const originalEnvClientId = Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    // @ts-expect-error test cleanup
    Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = originalEnvClientId;
    globalThis.google = undefined;
    const script = document.querySelector('#google-gsi-client-script');
    script?.remove();
  });

  it('throws error when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured', async () => {
    // @ts-expect-error test setup
    Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = '';

    await expect(requestGoogleAuthCode()).rejects.toThrow(
      'Đăng nhập Google chưa được cấu hình Client ID trên hệ thống.',
    );
  });

  it('resolves authorization code when Google popup succeeds', async () => {
    // @ts-expect-error test setup
    Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

    const requestCodeMock = vi.fn<() => void>();
    const initCodeClientMock = vi
      .fn<(config: MockCodeClientConfig) => MockCodeClient>()
      .mockImplementation((config: MockCodeClientConfig) => {
        setTimeout(() => {
          config.callback({ code: '4/0AcvDMr-sample-auth-code' });
        }, 0);
        return { requestCode: requestCodeMock };
      });

    globalThis.google = {
      accounts: {
        oauth2: {
          initCodeClient: initCodeClientMock,
        },
      },
    };

    const code = await requestGoogleAuthCode();

    expect(code).toBe('4/0AcvDMr-sample-auth-code');
    expect(requestCodeMock).toHaveBeenCalledOnce();
    expect(initCodeClientMock).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: 'test-google-client-id.apps.googleusercontent.com',
        scope: 'openid email profile',
        ux_mode: 'popup',
      }),
    );
  });

  it('rejects with friendly message when user cancels popup', async () => {
    // @ts-expect-error test setup
    Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

    const initCodeClientMock = vi
      .fn<(config: MockCodeClientConfig) => MockCodeClient>()
      .mockImplementation((config: MockCodeClientConfig) => {
        setTimeout(() => {
          config.callback({ error: 'access_denied' });
        }, 0);
        return { requestCode: vi.fn<() => void>() };
      });

    globalThis.google = {
      accounts: {
        oauth2: {
          initCodeClient: initCodeClientMock,
        },
      },
    };

    await expect(requestGoogleAuthCode()).rejects.toThrow('Bạn đã hủy yêu cầu đăng nhập Google.');
  });

  it('rejects when popup is closed prematurely', async () => {
    // @ts-expect-error test setup
    Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

    const initCodeClientMock = vi
      .fn<(config: MockCodeClientConfig) => MockCodeClient>()
      .mockImplementation((config: MockCodeClientConfig) => {
        setTimeout(() => {
          config.error_callback?.({ type: 'popup_closed' });
        }, 0);
        return { requestCode: vi.fn<() => void>() };
      });

    globalThis.google = {
      accounts: {
        oauth2: {
          initCodeClient: initCodeClientMock,
        },
      },
    };

    await expect(requestGoogleAuthCode()).rejects.toThrow('Cửa sổ đăng nhập Google đã bị đóng.');
  });

  it('loads google gsi script dynamically when not present', async () => {
    const appendSpy = vi.spyOn(document.head, 'append').mockImplementation((...nodes) => {
      for (const node of nodes) {
        if (node instanceof HTMLScriptElement) {
          setTimeout(() => {
            globalThis.google = {
              accounts: {
                oauth2: {
                  initCodeClient: vi.fn<(config: MockCodeClientConfig) => MockCodeClient>(),
                },
              },
            };
            node.dispatchEvent(new Event('load'));
          }, 0);
        }
      }
    });

    await loadGoogleGsiScript();
    expect(appendSpy).toHaveBeenCalledWith(expect.any(HTMLScriptElement));
  });
});
