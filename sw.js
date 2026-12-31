// Офлайн-кэш ДМБ. Для нового релиза обновляются номер версии и контрольные суммы CORE.
const VERSION = '43';
const CACHE = 'dmb-v' + VERSION;
const CORE = {
  "index.html": "sha256-3cg6jVXj0tKZNQO84bcT3ZXUzZ9DbHm+KlXMw8gspeQ=",
  "fonts.css?v=43": "sha256-dFAsoA4QNC02lUJBOrmG2eNfczidmz+ykI+/yPLVRJA=",
  "style.css?v=43": "sha256-bZPKfbAazi8IkgZ5+GVXhgfG/UoNHahCoqgRKNrwQZk=",
  "animations.css?v=43": "sha256-0rtLqd7SjdlA77etj/X3oI0Pstlor3OWi4bjqTr1z1Y=",
  "core.js?v=43": "sha256-wqTMQnBMZA/x7wg54cdnazxGsSHv/SP848gEqx6UV9M=",
  "storage.js?v=43": "sha256-CxDudT/m1Zzmwl8ztydB7fUd2Y5cPd62itmtm29Rw/U=",
  "ui.js?v=43": "sha256-jfyi5sL4uy1FfPm4Q4XuFWuOdz1TtJbKVa9zxbMqAmk=",
  "timer.js?v=43": "sha256-0WDY5iyUTpHXLctySNJKukCG9dFN/NtSLZMKDZoHqFk=",
  "events.js?v=43": "sha256-Rpelpz/15SJlBi0680DZKs66jFMXcfhlA0QxYNiupio=",
  "celebrations.js?v=43": "sha256-DQho2MGRvoP5jRJCz7WN0gfjjlKp2x0faeZtzJOJqjw=",
  "capsule.js?v=43": "sha256-R5XWnnEROtfTwiqAbjYtI4BC7a1GNWKJ8i2oCaBgDxw=",
  "share.js?v=43": "sha256-njYvJBmhI7pFZERNQ2wa8jux/9JlkZs2zxr6B4CjyFw=",
  "updates.js?v=43": "sha256-lK1g9gJuX6IVZoQUdcgr94J4qJBd6RH1hZlh/CiGBGI=",
  "snow.js?v=43": "sha256-0n7yq2ZT8MUByvfaSs3iLoc2HiwG0HwyJznL175aNzE=",
  "app.js?v=43": "sha256-TTIon3iGPki70DkW8fB6kumHTPRlHNj/LJCP++OX/aQ="
};
const ROOT = new URL('./', self.location.href).href;
const INDEX = new URL('index.html', ROOT).href;
const REQUIRED = new Map(Object.entries(CORE).map(([file,integrity]) => [new URL(file,ROOT).href,integrity]));
const OPTIONAL = ['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
const isAppCache = k => /^dmb-v\d+$/.test(k);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Атомарно сохраняем все обязательные файлы и проверяем их контрольные суммы.
    // Если публикация неполная или есть ошибка сети, старая версия не заменяется.
    await cache.addAll([...REQUIRED].map(([url,integrity]) => new Request(url,{cache:'reload',integrity})));
    const page = await cache.match(INDEX);
    await cache.put(ROOT,page);
    // Иконки и манифест не блокируют запуск при их отсутствии.
    await Promise.all(OPTIONAL.map(async file => {
      try { await cache.add(new Request(new URL(file,ROOT),{cache:'reload'})); }
      catch(err) { console.warn('ДМБ: не удалось сохранить',file,err); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of (await caches.keys()).filter(k=>isAppCache(k)&&k!==CACHE)) {
      try {
        await caches.delete(key);
      } catch(err) { console.warn('ДМБ: очистка старого кэша',err); }
    }
    await self.clients.claim();
  })());
});

// Обновление считается готовым только после активации полного кэша.
self.addEventListener('message', e => {
  if(e.data?.type==='dmb-version'&&e.ports[0])e.ports[0].postMessage({version:VERSION});
});

async function remember(key,res) {
  try { const cache=await caches.open(CACHE);await cache.put(key,res.clone()); }
  catch(err) { console.warn('ДМБ: ошибка записи в кэш',err); }
}
async function navigation(req) {
  // Не смешиваем HTML новой версии с JS/CSS старой версии. Сеть для проверки
  // обновлений используется отдельно через _chk. Активный кэш уже проверен.
  try {
    const cache=await caches.open(CACHE);
    const hit=await cache.match(INDEX)||await cache.match(ROOT);
    if(hit)return hit;
  } catch(err) { console.warn('ДМБ: ошибка чтения кэша',err); }
  // Восстановление при удалении кэша: не сохраняем неподтверждённый HTML.
  return fetch(req.url,{cache:'no-cache'});
}
async function resource(req) {
  try {
    const cache=await caches.open(CACHE);
    const hit=await cache.match(req);
    if(hit)return hit;
  } catch(err) { console.warn('ДМБ: ошибка чтения ресурса',err); }
  const integrity=REQUIRED.get(req.url);
  const res=await fetch(integrity?new Request(req,{cache:'reload',integrity}):req);
  if(res.ok||res.type==='opaque')await remember(req,res);
  return res;
}
self.addEventListener('fetch', e => {
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  // Проверка версии — всегда напрямую из сети.
  if(url.searchParams.has('_chk'))return;
  const own=url.origin===self.location.origin;
  if(own&&(req.mode==='navigate'||req.destination==='document')){
    const plain=new URL(url.href);plain.search='';plain.hash='';
    if(plain.href===ROOT||plain.href===INDEX)e.respondWith(navigation(req));
    return;
  }
  if(own)e.respondWith(resource(req));
});
