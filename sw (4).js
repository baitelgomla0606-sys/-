// OneSignal (نفس إعدادك) - لو السيرفر مش متاح مؤقتاً الـ Service Worker يكمّل شغله عادي
try { importScripts("https://" + "cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}

const CACHE = 'bayt-al-gomla-v4';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png.png', './icon-512.png.png', './icon-maskable-512.png.png'];

self.addEventListener('install', e => {
  // نحفظ كل ملف لوحده: لو ملف ناقص (404) التثبيت ميفشلش
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // أي طلب خارجي (Google Sheets / OneSignal / صور...) من الشبكة مباشرة، ماعدا خطوط جوجل
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com/.test(url.host)) return;

  // الخطوط: الكاش أولاً
  if (/fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
        return res;
      }).catch(() => hit))
    );
    return;
  }

  // ملفات التطبيق: الشبكة أولاً ثم الكاش (عشان التحديثات توصل فوراً)
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
