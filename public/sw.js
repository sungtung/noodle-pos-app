self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});

self.addEventListener('push', (event) => {
  let data = {
    title: '🍜 แจ้งเตือนใหม่ NoodlePOS',
    body: 'มีออเดอร์ใหม่หรือการชำระเงินเข้ามา',
    url: '/pos',
    badgeCount: undefined,
  };
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch {
    // ignore
  }

  const updateBadge = async () => {
    try {
      if (self.navigator && typeof self.navigator.setAppBadge === 'function') {
        if (typeof data.badgeCount === 'number') {
          if (data.badgeCount > 0) {
            await self.navigator.setAppBadge(data.badgeCount);
          } else if (typeof self.navigator.clearAppBadge === 'function') {
            await self.navigator.clearAppBadge();
          }
        } else {
          await self.navigator.setAppBadge();
        }
      }
    } catch {
      // ignore
    }
  };

  event.waitUntil(
    Promise.all([
      updateBadge(),
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        vibrate: [300, 100, 300, 100, 300],
        renotify: true,
        requireInteraction: true,
        tag: 'noodle-pos-order',
        data: { url: data.url || '/pos' },
      }),
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/pos';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
