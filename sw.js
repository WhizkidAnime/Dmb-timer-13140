// Офлайн-кэш ДМБ. Для нового релиза обновляются номер версии и контрольные суммы CORE.
const VERSION = '31';
const CACHE = 'dmb-v' + VERSION;
const CORE = {
  "index.html": "sha256-M1lKM1C0vVlRHeCsDJE3wXiFdyTN2c1fdP2TyzpMzNE=",
  "style.css?v=31": "sha256-uzdQQdXjoxK9Nv1g/qGuvcnRliNi4WwhoDf0mqy6le0=",
  "animations.css?v=31": "sha256-mwQ5A9hfbc7i0R6KaB0vjv3gZCqFWiil5PTjxonxqeI=",
  "core.js?v=31": "sha256-wqTMQnBMZA/x7wg54cdnazxGsSHv/SP848gEqx6UV9M=",
  "storage.js?v=31": "sha256-kC70e81FlcWdN+TkyhBlnWAsYl/5D8267JQg2vfcstY=",
  "ui.js?v=31": "sha256-X9rB8Nli5Q1nmeHhaop06mmQrEgNm4m/O0cssTSBj2I=",
  "timer.js?v=31": "sha256-zHxhLJVdX1t2a+xk6/sPQoa03A5s3tMS+HXzksuek+U=",
  "events.js?v=31": "sha256-b/xCTBx5qIfdlr1L/+sD+qLYyl3rUSTvdmIVcC/oPIY=",
  "celebrations.js?v=31": "sha256-+5vK3koKjSViP5B0Ij1G7TNT/j7dU7Jsyj1vSm0AwO8=",
  "capsule.js?v=31": "sha256-oQ02yTL+IBhDkuZA09BgZsc/FA5IiXXfXCE+BEngm4w=",
  "share.js?v=31": "sha256-njYvJBmhI7pFZERNQ2wa8jux/9JlkZs2zxr6B4CjyFw=",
  "updates.js?v=31": "sha256-lK1g9gJuX6IVZoQUdcgr94J4qJBd6RH1hZlh/CiGBGI=",
  "app.js?v=31": "sha256-2akIblQRoChrxcOJYWmhmlgdXFZKAt62vdODT3wOe6I="
};
const ROOT = new URL('./', self.location.href).href;
const INDEX = new URL('index.html', ROOT).href;
const REQUIRED = new Map(Object.entries(CORE).map(([file,integrity]) => [new URL(file,ROOT).href,integrity]));
const OPTIONAL = ['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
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
    const current = await caches.open(CACHE);
    for (const key of (await caches.keys()).filter(k=>isAppCache(k)&&k!==CACHE)) {
      try {
        const old = await caches.open(key);
        for (const req of await old.keys()) {
          const host = new URL(req.url).hostname;
          if(host!=='fonts.googleapis.com'&&host!=='fonts.gstatic.com')continue;
          if(await current.match(req))continue;
          const res = await old.match(req);
          if(res)await current.put(req,res);
        }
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
  if(own||url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')e.respondWith(resource(req));
});
