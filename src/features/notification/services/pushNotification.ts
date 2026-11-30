// Dịch vụ Quản lý Web Push Notification Client-side (M06)

const REMINDER_API_URL =
  [process.env.NEXT_PUBLIC_REMINDER_API_URL, process.env.NEXT_PUBLIC_API_URL].find(
    (url) => url !== undefined && url !== '',
  ) ?? 'http://localhost:3004';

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

  // 1. Yêu cầu cấp quyền
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      success: false,
      permission,
      error: 'Người dùng đã từ chối cấp quyền thông báo.',
    };
  }

  // 2. Đăng ký Service Worker
  const registration = await getOrRegisterServiceWorker();
  if (!registration) {
    return {
      success: false,
      permission,
      error: 'Không thể đăng ký Service Worker.',
    };
  }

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
    const existingSubscription = await registration.pushManager.getSubscription();
    if (existingSubscription) {
      try {
        await existingSubscription.unsubscribe();
      } catch {
        // bỏ qua lỗi nếu subscription cũ đã không còn hợp lệ
      }
    }

    const convertedKey = urlBase64ToUint8Array(vapidKey);
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertedKey,
    });

    const subJson = subscription.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      throw new Error('Dữ liệu subscription không hợp lệ');
    }

    // 4. Đồng bộ về Backend Reminder Service
    const emailParam = email ? `&email=${encodeURIComponent(email)}` : '';
    const response = await fetch(
      `${REMINDER_API_URL}/api/v1/notifications/push/subscribe?userId=${userId}${emailParam}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
          userAgent: navigator.userAgent,
          email,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Server trả về mã lỗi ${response.status}`);
    }

    // Hiển thị ngay thông báo xác nhận thành công trên màn hình desktop của người dùng
    try {
      await registration.showNotification('GiftMatch - Web Push Đã Kích Hoạt!', {
        body: 'Bạn sẽ nhận được nhắc nhở ngày đặc biệt và gợi ý quà tặng đúng giờ hẹn.',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
      });
    } catch {
      // bỏ qua lỗi nếu môi trường không cho phép showNotification trực tiếp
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

// Hủy đăng ký nhận Web Push Notification
export async function unsubscribeFromPushNotifications(): Promise<{
  success: boolean;
  message?: string;
}> {
  if (!isPushNotificationSupported()) {
    return { success: false, message: 'Web Push không được hỗ trợ' };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const { endpoint } = subscription;
      await subscription.unsubscribe();

      // Thông báo server
      await fetch(`${REMINDER_API_URL}/api/v1/notifications/push/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {
        // bỏ qua lỗi nếu server offline
      });
    }

    return {
      success: true,
      message: 'Đã hủy nhận thông báo Web Push thành công.',
    };
  } catch {
    return {
      success: false,
      message: 'Lỗi khi hủy đăng ký thông báo.',
    };
  }
}
