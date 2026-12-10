// 서비스 워커: 앱 설치(오프라인 화면) + 푸시 알림
const CACHE = 'eapproval-v5';
const SHELL = ['./', './index.html', './styles.css', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/badge-96.png'];

importScripts('./config.js');
const RAW_CFG = self.APP_CONFIG || {};
// 설정의 APP_URL 과 다른 주소에서 돌면 원래 협의체의 Firebase 에 연결하지 않습니다. (app.js 와 같은 규칙)
const CFG = (RAW_CFG.APP_URL && !self.registration.scope.startsWith(RAW_CFG.APP_URL)) ? {} : RAW_CFG;

if (CFG.FIREBASE && CFG.FIREBASE.apiKey) {
  importScripts('https://www.gstatic.com/firebasejs/12.10.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/12.10.0/firebase-messaging-compat.js');
  firebase.initializeApp(CFG.FIREBASE);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage(payload => {
    const d = payload.data || {};
    return self.registration.showNotification(d.title || '전자결재', {
      body: d.body || '',
      icon: './icons/icon-192.png',
      badge: './icons/badge-96.png',
      tag: d.docId || 'eapproval',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { docId: d.docId || '', link: d.link || '' },
    });
  });
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const { docId } = event.notification.data || {};
  const target = new URL('./' + (docId ? '#/doc/' + encodeURIComponent(docId) : ''), self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) {
        await w.focus();
        if (docId) w.postMessage({ type: 'open-doc', docId });
        return;
      }
    }
    await clients.openWindow(target);
  })());
});

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 같은 주소의 파일만: 인터넷 먼저, 안 되면 저장본
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
