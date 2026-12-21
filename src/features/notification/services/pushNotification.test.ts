import { afterEach, describe, expect, it, vi } from 'vitest';
import { subscribeToPushNotifications } from './pushNotification';

const createResponse = (data: unknown): Response =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  ({
    ok: true,
    json: async () => await Promise.resolve(data),
  }) as Response;

describe('browser-local push registration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reuses the current device subscription without asking for permission again', async () => {
    const requestPermission = vi.fn<() => Promise<NotificationPermission>>();
    const unsubscribe = vi.fn<() => Promise<boolean>>();
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const subscription = {
      toJSON: () => ({
        endpoint: 'https://push.example/device',
        keys: { p256dh: 'public-key', auth: 'auth-key' },
      }),
      unsubscribe,
    } as unknown as PushSubscription;
    const registration = {
      pushManager: {
        getSubscription: vi
          .fn<() => Promise<PushSubscription | null>>()
          .mockResolvedValue(subscription),
        subscribe: vi.fn<(options: PushSubscriptionOptionsInit) => Promise<PushSubscription>>(),
      },
      showNotification: vi.fn<(title: string, options?: NotificationOptions) => Promise<void>>(),
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createResponse({ publicKey: 'public-vapid-key' }))
      .mockResolvedValueOnce(createResponse({}));

    vi.stubGlobal('window', {
      PushManager: {},
      Notification: { permission: 'granted', requestPermission },
      atob: globalThis.atob,
    });
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn<(key: string) => string | null>((key) =>
        key === 'token' ? 'test-access-token' : null,
      ),
    });
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn<() => string | null>(() => null),
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: vi
          .fn<
            (scriptURL: string, options?: RegistrationOptions) => Promise<ServiceWorkerRegistration>
          >()
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion
          .mockResolvedValue(registration as unknown as ServiceWorkerRegistration),
      },
      userAgent: 'test browser',
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await subscribeToPushNotifications(42, 'user@example.com');

    expect(result.success).toBeTruthy();
    expect(requestPermission).not.toHaveBeenCalled();
    expect(registration.pushManager.subscribe).not.toHaveBeenCalled();
    expect(unsubscribe).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining('/push/subscribe?userId=42'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer test-access-token' }),
      }),
    );
  });
});
