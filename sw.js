// Офлайн-кэш ДМБ-таймера. При изменении файлов увеличь номер версии.
const CACHE = 'dmb-v12';
const ROOT = new URL('./', self.location.href).href;
const INDEX = new URL('index.html', ROOT).href;
const OPTIONAL = ['manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
const isAppCache = k => /^dmb-v\d+$/.test(k);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Только HTML обязателен: в нём находятся все стили и код приложения.
    const res = await fetch(INDEX, { cache: 'reload' });
    if (!res.ok) throw new Error('Не удалось сохранить страницу ДМБ');
    await cache.put(INDEX, res.clone());
    await cache.put(ROOT, res);
    // Отсутствие иконки или манифеста не должно отключать офлайн-запуск.
    await Promise.all(OPTIONAL.map(async file => {
      try { await cache.add(new Request(new URL(file, ROOT), { cache: 'reload' })); }
      catch (err) { console.warn('ДМБ: не удалось сохранить', file, err); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const current = await caches.open(CACHE);
    const keys = await caches.keys();
    // Переносим уже сохранённые шрифты; HTML и свои ресурсы обновляются отдельно.
    for (const key of keys.filter(k => isAppCache(k) && k !== CACHE)) {
      try {
        const old = await caches.open(key);
        for (const req of await old.keys()) {
          const host = new URL(req.url).hostname;
          if (host !== 'fonts.googleapis.com' && host !== 'fonts.gstatic.com') continue;
          if (await current.match(req)) continue;
          const res = await old.match(req);
          if (res) await current.put(req, res);
        }
        await caches.delete(key);
      } catch (err) { console.warn('ДМБ: очистка старого кэша', err); }
    }
    await self.clients.claim();
  })());
});

async function cachedPage() {
  const cache = await caches.open(CACHE);
  return (await cache.match(INDEX)) || (await cache.match(ROOT));
}

// Запись в кэш не должна ломать сетевой ответ.
async function remember(key, res) {
  try { const cache = await caches.open(CACHE); await cache.put(key, res.clone()); }
  catch (err) { console.warn('ДМБ: ошибка записи в кэш', err); }
}

async function navigation(req) {
  let cached;
  try { cached = await cachedPage(); } catch (err) { console.warn('ДМБ: ошибка чтения кэша', err); }
  // При явном отсутствии сети не ждём сетевого запроса.
  if (cached && self.navigator.onLine === false) return cached;
  // Если сеть недоступна или зависла, отдаём уже сохранённое приложение.
  const controller = new AbortController();
  const timer = cached ? setTimeout(() => controller.abort(), 4000) : null;
  try {
    const res = await fetch(req.url, { cache: 'no-cache', signal: controller.signal });
    if (res.ok) await remember(INDEX, res);
    else if (cached && res.status >= 500) return cached;
    if (cached && controller.signal.aborted) return cached;
    return res;
  } catch (err) {
    if (cached) return cached;
    throw err;
  } finally { if (timer !== null) clearTimeout(timer); }
}

async function resource(req) {
  try {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
  } catch (err) { console.warn('ДМБ: ошибка чтения ресурса', err); }
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') await remember(req, res);
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Проверка обновлений из приложения: всегда в сеть, мимо кэша.
  if (url.searchParams.has('_chk')) return;
  const own = url.origin === self.location.origin;
  if (own && (req.mode === 'navigate' || req.destination === 'document')) {
    e.respondWith(navigation(req));
    return;
  }
  if (own || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(resource(req));
  }
});
