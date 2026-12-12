/* ---------- Версия приложения и обновления ---------- */
// При выпуске новой версии меняются dmb-version в index.html и CACHE в sw.js.
const APP_VERSION=document.querySelector('meta[name="dmb-version"]').content;
const canUseSW='serviceWorker' in navigator&&window.isSecureContext;
const updateDescription=$('dlgUpd').querySelector('.desc').textContent;
const deferredKey=KEY+':deferred-update';
let lastChk=0,updShown=false,pendingVersion=null,checkingUpdate=false,swPending=false;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function checkUpdate(force){
  if(!APP_VERSION||updShown||checkingUpdate||navigator.onLine===false)return;
  const now=Date.now();
  if(!force&&now-lastChk<10000)return;
  lastChk=now;checkingUpdate=true;
  try{
    const u=new URL('index.html',location.href);u.searchParams.set('_chk',now);
    const r=await fetch(u.href,{cache:'no-store'});
    if(!r.ok)return;
    const doc=new DOMParser().parseFromString(await r.text(),'text/html');
    if(!doc.querySelector('meta[name="apple-mobile-web-app-title"]'))return;
    const version=doc.querySelector('meta[name="dmb-version"]')?.content;
    if(!version||!/^\d+$/.test(version)||Number(version)<=Number(APP_VERSION)||Number(version)<=Number(pendingVersion))return;
    if(updShown)return;
    pendingVersion=version;
    showUpdate();
  }catch(e){}finally{checkingUpdate=false;}
}
function showUpdate(){
  updShown=true;
  if(document.querySelector('dialog[open]')){setTimeout(showUpdate,3000);return;}
  $('dlgUpd').querySelector('.desc').textContent=updateDescription;
  openSheet($('dlgUpd'));
}
$('updBtn').onclick=showUpdate;
$('dlgUpd').addEventListener('close',()=>{
  updShown=false;
  $('updBtn').hidden=false;
  writeLocal(deferredKey,pendingVersion);
});

// Запрашиваем версию именно активного Service Worker, а не только наличие кэша.
function installedVersion(){
  const worker=navigator.serviceWorker.controller;
  if(!worker||worker.state!=='activated')return Promise.resolve(null);
  return new Promise(resolve=>{
    const channel=new MessageChannel();let timer;
    const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
    channel.port1.onmessage=e=>finish(e.data?.version||null);
    timer=setTimeout(()=>finish(null),400);
    try{worker.postMessage({type:'dmb-version'},[channel.port2]);}catch(e){finish(null);}
  });
}
async function waitForVersion(version){
  const until=Date.now()+10000;
  while(Date.now()<until){
    const installed=await installedVersion();
    if(installed&&Number(installed)>=Number(version))return true;
    await delay(200);
  }
  return false;
}
$('updOk').onclick=async()=>{
  const b=$('updOk');b.disabled=true;b.textContent='Обновляю…';
  try{
    const version=pendingVersion;
    if(canUseSW&&Number(await installedVersion())>=Number(version)){location.reload();return;}
    if(navigator.onLine===false){
      $('dlgUpd').querySelector('.desc').textContent='Для загрузки обновления подключись к интернету и попробуй ещё раз.';
      b.disabled=false;b.textContent='Обновить';return;
    }
    if(!canUseSW){location.reload();return;}
    // update() может завершиться раньше установки. Ждём активации полной версии.
    const update=(async()=>{
      const reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
      if(!reg.installing&&!reg.waiting)await reg.update();
    })().catch(err=>console.warn('ДМБ: обновление не подготовлено',err));
    if(await waitForVersion(version)){location.reload();return;}
    await Promise.race([update,delay(50)]);
    // Если браузер не разрешил Service Worker, приложение работает онлайн.
    if(!navigator.serviceWorker.controller&&navigator.onLine!==false){location.reload();return;}
    $('dlgUpd').querySelector('.desc').textContent='Не удалось загрузить все файлы обновления. Текущая версия остаётся рабочей. Попробуй ещё раз.';
  }catch(err){
    $('dlgUpd').querySelector('.desc').textContent='Не удалось применить обновление. Попробуй ещё раз.';
  }
  b.disabled=false;b.textContent='Обновить';
};

async function prepareOffline(){
  if(!canUseSW||swPending||navigator.onLine===false)return;
  swPending=true;
  try{
    const reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
    if(reg.active&&!reg.installing&&!reg.waiting)await reg.update();
  }catch(err){console.warn('ДМБ: не удалось подготовить офлайн-режим',err);}
  finally{swPending=false;}
}
function initUpdates(){
  // Сравниваем с открытой страницей: новый кэш может быть уже активен в фоне.
  const deferred=readLocal(deferredKey);
  if(deferred&&/^\d+$/.test(deferred)&&Number(deferred)>Number(APP_VERSION)){
    pendingVersion=deferred;
    $('updBtn').hidden=false;
  }else if(deferred!==null)writeLocal(deferredKey,null);
  if(document.readyState==='complete')setTimeout(()=>checkUpdate(true),2500);
  else addEventListener('load',()=>setTimeout(()=>checkUpdate(true),2500),{once:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate();});
  addEventListener('pageshow',e=>{if(e.persisted)checkUpdate(true);});
  addEventListener('online',()=>{checkUpdate(true);prepareOffline();});
  setInterval(()=>checkUpdate(),10*60*1000);
  prepareOffline();
}
