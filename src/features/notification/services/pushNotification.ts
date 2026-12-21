// Dịch vụ Quản lý Web Push Notification Client-side (M06)

import { readAccessToken, renewAccessTokenOrLogout } from '@/libs/AxiosClient';
import { resolveReminderApiUrl } from '@/libs/ReminderApiUrl';

const REMINDER_API_URL = resolveReminderApiUrl();

// Chuyển đổi VAPID public key base64 URL-safe sang Uint8Array theo chuẩn Web Push spec
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replaceAll('-', '+').replaceAll('_', '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.codePointAt(i) ?? 0;
  }
  return outputArray;
}

// Kiểm tra trình duyệt người dùng có hỗ trợ Service Worker và Push API không
function isPushNotificationSupported(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

// Đăng ký hoặc lấy ServiceWorkerRegistration hiện hành
async function getOrRegisterServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushNotificationSupported()) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    return registration;
  } catch {
    return null;
  }
}

// Trích xuất publicKey từ phản hồi (hỗ trợ cả dạng bọc trong `data`)
function extractPublicKey(json: unknown): string | undefined {
  const rawData: unknown =
    typeof json === 'object' && json !== null && 'data' in json && json.data ? json.data : json;
  if (
    typeof rawData === 'object' &&
    rawData !== null &&
    'publicKey' in rawData &&
    typeof rawData.publicKey === 'string' &&
    rawData.publicKey !== ''
  ) {
    return rawData.publicKey;
  }
  return undefined;
}

// Lấy message từ lỗi bị ném ra, hoặc dùng thông điệp mặc định
function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return fallback;
}

// Lấy VAPID Public Key từ backend reminder-service
async function fetchVapidPublicKey(): Promise<string> {
  const DEFAULT_KEY =
    'BH6CVOmx0bQF4eGzlO0OMjAUGg_Ei1blrpY0m2H9VguiSBwEkz9Bb7PV00ycqkI_N87eTkpNGHlQxiH57GOohs4';
  try {
    const res = await fetch(`${REMINDER_API_URL}/api/v1/notifications/push/public-key`);
    if (!res.ok) {
      return DEFAULT_KEY;
    }
    const json: unknown = await res.json();
    return extractPublicKey(json) ?? DEFAULT_KEY;
  } catch {
    return DEFAULT_KEY;
  }
}

async function resolveSubscriptionState(registration: ServiceWorkerRegistration): Promise<{
  subscription: PushSubscription | null;
  permission: NotificationPermission;
  error?: string;
}> {
  const { permission: browserPermission } = Notification;
  let permission = browserPermission;
  let subscription: PushSubscription | null;

  try {
    subscription = await registration.pushManager.getSubscription();
  } catch (error: unknown) {
    return {
      subscription: null,
      permission,
      error: getErrorMessage(error, 'Không thể kiểm tra đăng ký Web Push hiện tại.'),
    };
  }

  if (subscription && permission !== 'granted') {
    return {
      subscription,
      permission,
      error: 'Quyền thông báo của trình duyệt đã bị tắt. Hãy bật lại trong cài đặt trình duyệt.',
    };
  }

  if (!subscription && permission !== 'granted') {
    permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        subscription: null,
        permission,
        error: 'Người dùng đã từ chối cấp quyền thông báo.',
      };
    }
  }

  return { subscription, permission };
}

/**
 * Checks whether the subscription was created with the current VAPID public key.
 * @param subscription - Existing browser subscription.
 * @param vapidKey - Current VAPID public key (base64 URL-safe).
 * @returns False only when the stored key is known and differs.
 */
function hasMatchingServerKey(subscription: PushSubscription, vapidKey: string) {
  const storedKey = subscription.options?.applicationServerKey;
  if (!storedKey) {
    return true;
  }
  const stored = new Uint8Array(storedKey);
  const current = urlBase64ToUint8Array(vapidKey);
  return stored.length === current.length && stored.every((byte, i) => byte === current[i]);
}

/**
 * Creates a fresh push subscription for the given VAPID key.
 * @param registration - Active service worker registration.
 * @param vapidKey - VAPID public key (base64 URL-safe).
 * @returns The new subscription.
 */
async function createSubscription(registration: ServiceWorkerRegistration, vapidKey: string) {
  return await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidKey),
  });
}

/**
 * Sends the subscription to the reminder service.
 * @param options - Subscription and owner identity.
 * @returns The raw server response.
 * @throws {Error} When the subscription is missing endpoint or keys.
 */
async function syncSubscription(options: {
  subscription: PushSubscription;
  userId: number;
  email?: string;
}) {
  const subJson = options.subscription.toJSON();
  if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
    throw new Error('Dữ liệu subscription không hợp lệ');
  }

  const emailParam = options.email ? `&email=${encodeURIComponent(options.email)}` : '';
  const url = `${REMINDER_API_URL}/api/v1/notifications/push/subscribe?userId=${options.userId}${emailParam}`;
  const body = JSON.stringify({
    endpoint: subJson.endpoint,
    keys: { p256dh: subJson.keys.p256dh, auth: subJson.keys.auth },
    userAgent: navigator.userAgent,
    email: options.email,
  });
  const post = async (token: string | null) =>
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body,
    });

  const token = readAccessToken();
  const res = await post(token);
  if (res.status !== 401 || !token) {
    return res;
  }
  // Access token hết hạn → làm mới rồi gửi lại một lần
  const newToken = await renewAccessTokenOrLogout();
  return newToken ? await post(newToken) : res;
}

// Đăng ký nhận Web Push Notification
export async function subscribeToPushNotifications(
  userId = 1,
  email?: string,
): Promise<{
  success: boolean;
  permission: NotificationPermission | 'unsupported';
  message?: string;
  error?: string;
}> {
  if (!isPushNotificationSupported()) {
    return {
      success: false,
      permission: 'unsupported',
      error: 'Trình duyệt hiện tại không hỗ trợ Web Push Notification.',
    };
  }

  // 1. Get the browser-local subscription before asking for permission.
  const registration = await getOrRegisterServiceWorker();
  if (!registration) {
    return {
      success: false,
      permission: Notification.permission,
      error: 'Không thể đăng ký Service Worker.',
    };
  }

  const subscriptionState = await resolveSubscriptionState(registration);
  if (subscriptionState.error) {
    return {
      success: false,
      permission: subscriptionState.permission,
      error: subscriptionState.error,
    };
  }
  const { permission } = subscriptionState;

  // 3. Lấy VAPID public key
  const vapidKey = await fetchVapidPublicKey();
  if (!vapidKey) {
    return {
      success: false,
      permission,
      error: 'Không tìm thấy VAPID Public Key từ hệ thống.',
    };
  }

  try {
    let { subscription } = subscriptionState;
    let isNewSubscription = false;

    // Subscription tạo bằng VAPID key khác sẽ bị push service từ chối (403) → tạo lại
    if (subscription && !hasMatchingServerKey(subscription, vapidKey)) {
      await subscription.unsubscribe().catch(() => false);
      subscription = null;
    }

    if (!subscription) {
      subscription = await createSubscription(registration, vapidKey);
      isNewSubscription = true;
    }

    let response = await syncSubscription({ subscription, userId, email });

    // Server báo endpoint đã chết (410 Gone) → bỏ subscription cũ, tạo mới và đồng bộ lại
    if (response.status === 410) {
      await subscription.unsubscribe().catch(() => false);
      subscription = await createSubscription(registration, vapidKey);
      isNewSubscription = true;
      response = await syncSubscription({ subscription, userId, email });
    }

    if (!response.ok) {
      throw new Error(`Server trả về mã lỗi ${response.status}`);
    }

    // Hiển thị ngay thông báo xác nhận thành công trên màn hình desktop của người dùng
    if (isNewSubscription) {
      try {
        await registration.showNotification('GiftMatch - Web Push Đã Kích Hoạt!', {
          body: 'Bạn sẽ nhận được nhắc nhở ngày đặc biệt và gợi ý quà tặng đúng giờ hẹn.',
          icon: '/favicon.ico',
          badge: '/favicon.ico',
        });
      } catch {
        // Some browsers do not allow a page to show a confirmation notification.
      }
    }

    return {
      success: true,
      permission: 'granted',
      message: 'Bật thông báo Web Push thành công!',
    };
  } catch (error: unknown) {
    const errMsg = getErrorMessage(error, 'Lỗi khi kích hoạt Push Manager');
    return {
      success: false,
      permission: 'granted',
      error: errMsg,
    };
  }
}
