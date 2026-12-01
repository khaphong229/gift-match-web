/**
 * Tiện ích hỗ trợ xác thực Google OAuth 2.0 qua Google Identity Services (GIS).
 */

/* oxlint-disable promise/avoid-new */

import { Env } from '@/libs/Env';

type GoogleCodeResponse = {
  code?: string;
  error?: string;
  error_description?: string;
  error_uri?: string;
};

type GoogleErrorResponse = {
  type: string;
  message?: string;
};

type GoogleCodeClient = {
  requestCode: () => void;
};

type GoogleCodeClientConfig = {
  client_id: string;
  scope: string;
  ux_mode?: 'popup' | 'redirect';
  redirect_uri?: string;
  callback: (response: GoogleCodeResponse) => void;
  error_callback?: (error: GoogleErrorResponse) => void;
};

type GoogleIdentityServices = {
  accounts: {
    oauth2: {
      initCodeClient: (config: GoogleCodeClientConfig) => GoogleCodeClient;
    };
  };
};

declare global {
  var google: GoogleIdentityServices | undefined;
}

const GSI_SCRIPT_ID = 'google-gsi-client-script';
const GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

/**
 * Tải động thư viện Google Identity Services SDK nếu chưa có trong DOM.
 *
 * @returns Promise hoàn thành khi SDK đã sẵn sàng sử dụng.
 */
export const loadGoogleGsiScript = async (): Promise<void> => {
  if (typeof window === 'undefined') {
    return;
  }

  if (globalThis.google?.accounts?.oauth2) {
    return;
  }

  const existingScript = document.querySelector<HTMLScriptElement>(`#${GSI_SCRIPT_ID}`);
  if (existingScript) {
    await new Promise<void>((resolve, reject) => {
      if (globalThis.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existingScript.addEventListener(
        'load',
        () => {
          resolve();
        },
        { once: true },
      );
      existingScript.addEventListener(
        'error',
        () => {
          reject(new Error('Không thể tải thư viện Google Identity Services'));
        },
        { once: true },
      );
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.addEventListener(
      'load',
      () => {
        resolve();
      },
      { once: true },
    );
    script.addEventListener(
      'error',
      () => {
        reject(new Error('Không thể tải thư viện Google Identity Services'));
      },
      { once: true },
    );
    document.head.append(script);
  });
};

/**
 * Mở popup đăng nhập Google OAuth 2.0 và trả về authorization code.
 *
 * @returns Promise chứa mã authorization code từ Google.
 * @throws {Error} Khi thiếu Client ID hoặc người dùng hủy xác thực.
 */
export const requestGoogleAuthCode = async (): Promise<string> => {
  const clientId = Env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId || clientId.trim().length === 0) {
    throw new Error('Đăng nhập Google chưa được cấu hình Client ID trên hệ thống.');
  }

  await loadGoogleGsiScript();

  const googleSdk = globalThis.google;
  if (!googleSdk?.accounts?.oauth2) {
    throw new Error('Google Identity Services SDK chưa sẵn sàng. Vui lòng thử lại.');
  }

  return await new Promise<string>((resolve, reject) => {
    try {
      const client = googleSdk.accounts.oauth2.initCodeClient({
        client_id: clientId.trim(),
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: (response: GoogleCodeResponse) => {
          if (response.code) {
            resolve(response.code);
            return;
          }
          if (response.error) {
            if (response.error === 'access_denied') {
              reject(new Error('Bạn đã hủy yêu cầu đăng nhập Google.'));
              return;
            }
            reject(new Error(response.error_description ?? response.error));
            return;
          }
          reject(new Error('Google không trả về mã ủy quyền.'));
        },
        error_callback: (error: GoogleErrorResponse) => {
          if (error.type === 'popup_closed') {
            reject(new Error('Cửa sổ đăng nhập Google đã bị đóng.'));
            return;
          }
          if (error.type === 'popup_failed_to_open') {
            reject(
              new Error(
                'Trình duyệt đã chặn cửa sổ bật lên (popup). Vui lòng cho phép popup để tiếp tục.',
              ),
            );
            return;
          }
          reject(new Error(error.message ?? 'Đăng nhập Google không thành công.'));
        },
      });

      client.requestCode();
    } catch (initError) {
      reject(
        initError instanceof Error
          ? initError
          : new Error('Không thể khởi tạo Google OAuth Client'),
      );
    }
  });
};
