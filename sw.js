/* ห้องเรียนครูปลื้ม — Service Worker
   หน้าเว็บ: ดึงจากเน็ตก่อนเสมอ (ได้เวอร์ชันล่าสุด) ถ้าออฟไลน์ใช้สำเนาล่าสุดแทน
   ข้อมูลจาก Supabase ไม่เก็บแคช (ต้องสดเสมอ) */
const CACHE = 'crp-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;   // Supabase / CDN ผ่านตรง
  e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
});

// ---------- แจ้งเตือนเด้ง (งานใหม่ / ใกล้ครบกำหนด) ----------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'ห้องเรียนครูปลื้ม', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', lang: 'th',
    tag: d.tag || 'crp', renotify: true, data: { url: d.url || './#student' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './#student', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.startsWith(self.registration.scope) && !w.url.includes('/party/')) { w.focus(); return w.navigate ? w.navigate(url).catch(() => {}) : null; }
    return self.clients.openWindow(url);
  }));
});
