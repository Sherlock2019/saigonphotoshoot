// Alerts for members. The push itself is empty; the text is read from the member's own account.
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'Saigon Photo Shoot', body: 'Open your account / Mở tài khoản của bạn', url: '/account' };
  try { const r = await fetch('/api/me/news'); if (r.ok) n = { ...n, ...await r.json() }; } catch {}
  await self.registration.showNotification(n.title, { body: n.body, icon: '/icon-192.png', data: n.url });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data || '/account')); });
