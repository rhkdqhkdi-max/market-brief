// 푸시가 오면 알림을 띄우고 홈 화면 아이콘에 숫자 배지를 단다 (iOS 16.4+ 홈 화면 웹앱)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || '오늘의 시장 브리핑', {
    body: d.body || '대시보드가 갱신됐다.',
    icon: 'icon-192.png',
    tag: 'market-brief',
    data: { url: d.url || './' }
  })];
  if (self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.badge || 1).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return self.clients.openWindow(e.notification.data.url || './');
  }));
});

// 화면(페이지)과 웹앱 스크립트는 항상 서버에서 새로 받는다 — 폰 캐시 때문에 지난 화면이 보이지 않게
self.addEventListener('fetch', e => {
  const r = e.request, p = new URL(r.url).pathname;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate' || /\/(pwa\.js|manifest\.webmanifest)$/.test(p))
    e.respondWith(fetch(r.url, { cache: 'no-store', credentials: 'same-origin' }).catch(() => fetch(r)));
});
