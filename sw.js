// Офлайн-кэш ДМБ-таймера. При изменении файлов увеличь номер версии.
const CACHE = 'dmb-v11';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^dmb-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Запись в кэш не должна задерживать или ломать сетевой ответ.
function remember(key, res) {
  const copy = res.clone();
  return caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
}

// Продлеваем жизнь Service Worker до завершения фоновой записи в кэш.
function respondAndCache(e, getResponse) {
  let pendingWrite;
  const response = getResponse((key, res) => { pendingWrite = remember(key, res); });
  e.respondWith(response);
  e.waitUntil(response.then(() => pendingWrite, () => {}));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Проверка обновлений из приложения: всегда в сеть, мимо кэша
  if (url.searchParams.has('_chk')) return;

  // Страница: сначала сеть, без сети — кэш. Ошибки HTTP не затирают офлайн-копию.
  if (req.mode === 'navigate') {
    respondAndCache(e, async put => {
      let res;
      try {
        res = await fetch(req.url, { cache: 'no-cache' });
      } catch (err) {
        return caches.match('./index.html', { cacheName: CACHE });
      }
      if (res.ok) put('./index.html', res);
      return res;
    });
    return;
  }

  // Шрифты Google и свои файлы: сначала актуальный кэш, потом сеть
  if (url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    respondAndCache(e, async put => {
      const hit = await caches.match(req, { cacheName: CACHE });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) put(req, res);
      return res;
    });
  }
});
