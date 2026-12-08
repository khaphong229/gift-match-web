/**
 * GiftMatch Service Worker for Web Push Notifications
 * Module M06: Hỗ trợ nhận thông báo sự kiện, flash sale và gợi ý quà tặng nền
 */

self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: 'GiftMatch Thông Báo',
      body: event.data.text(),
    };
  }

  const title = payload.title ?? 'GiftMatch - Nhắc nhở ngày đặc biệt';
  const options = {
    body: payload.body ?? 'Bạn có sự kiện sắp diễn ra cần chuẩn bị quà.',
    icon: payload.icon ?? '/favicon.ico',
    badge: '/favicon.ico',
    vibrate: [100, 50, 100],
    data: {
      url: payload.url ?? '/thong-bao',
      notificationId: payload.notificationId,
      dateOfArrival: Date.now(),
    },
    actions: [
      {
        action: 'explore',
        title: 'Xem gợi ý ngay',
      },
      {
        action: 'close',
        title: 'Đóng',
      },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const targetUrl = event.notification.data?.url ?? '/thong-bao';

  const handleNotificationClick = async () => {
    const windowClients = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });

    const targetClient = windowClients.find((client) =>
      Boolean(client.url && client.url.includes(targetUrl) && 'focus' in client),
    );

    if (targetClient) {
      await targetClient.focus();
      return;
    }

    if (clients.openWindow) {
      await clients.openWindow(targetUrl);
    }
  };

  event.waitUntil(handleNotificationClick());
});
