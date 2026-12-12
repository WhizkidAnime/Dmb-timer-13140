// Учитываем способ ввода и при возврате фокуса из открытого диалога.
document.addEventListener('pointerdown',()=>root.classList.add('pointer-input'),true);
document.addEventListener('keydown',()=>root.classList.remove('pointer-input'),true);

/* ---------- Ручной ввод дат ---------- */
// На экране ДД.ММ.ГГГГ, в состоянии и резервной копии по-прежнему ГГГГ-ММ-ДД.
const dateText=iso=>iso.split('-').reverse().join('.');
function readDate(field){
  const match=/^(\d{2})\.?(\d{2})\.?(\d{4})$/.exec(field.value.trim());
  if(!match)return '';
  const iso=match[3]+'-'+match[2]+'-'+match[1];
  return validDate(iso)?iso:'';
}
function formatDateInput(e){
  if(e.isComposing)return;
  const field=e.target,raw=field.value;
  // Поддерживаем и вставку полной даты из резервной копии.
  if(/^\d{4}-\d{2}-\d{2}$/.test(raw)){
    field.value=dateText(raw);
    return;
  }
  const pos=field.selectionStart??raw.length;
  const before=raw.slice(0,pos).replace(/\D/g,'').length;
  const digits=raw.replace(/\D/g,'').slice(0,8);
  const text=[digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('.');
  if(text===raw)return;
  // Привязываем курсор к цифрам при правке дня или месяца внутри даты.
  let caret=before+(before>2?1:0)+(before>4?1:0);
  if(text[caret]==='.'&&(raw[pos-1]==='.'||e.inputType==='deleteContentForward'))caret++;
  field.value=text;
  field.setSelectionRange(caret,caret);
}
for(const id of ['inS','inE','evD']){
  const field=$(id);
  field.addEventListener('input',formatDateInput);
  field.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing)return;
    e.preventDefault();
    if(id==='inS')$('inE').focus();
    else $(id==='inE'?'datesSave':'evAdd').click();
  });
}

/* ---------- Анимации ---------- */
function animIn(el,from,dur){if(reduced||!el.animate)return;
  el.animate([Object.assign({opacity:0},from),{opacity:1,transform:'translate3d(0,0,0)'}],{duration:dur||380,easing:'cubic-bezier(.2,.8,.2,1)'});}
function swapHero(){animIn($('big'),{transform:'translate3d(0,14px,0)'});animIn($('cap'),{transform:'translate3d(0,8px,0)'});animIn($('clock'),{transform:'translate3d(0,8px,0)'});}

/* ---------- Вкладки ---------- */
const TABS=['timer','events'];
function showTab(t,animate){
  const prev=S.tab, i=TABS.indexOf(t), dir=Math.sign(i-TABS.indexOf(prev));
  if(t!==prev&&!preference({tab:t}))return;
  if(t==='events'&&hints.length)pauseHint();
  TABS.forEach(x=>{$('p-'+x).hidden=x!==t;});
  tabButtons.forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  $('ind').style.transform='translateX('+(i*100)+'%)';
  if(t==='timer'){
    if(start&&end)tick(); // сразу актуализируем таймер после скрытой вкладки
    requestAnimationFrame(()=>{movePill();fitBig();capLayout();});
  }
  if(t==='events'&&timelinePending)renderTL(false);
  if(animate&&dir)animIn($('p-'+t),{transform:'translate3d('+(dir*28)+'px,0,0)'},340);
}
tabButtons.forEach(b=>b.onclick=()=>{if(b.dataset.t!==S.tab)showTab(b.dataset.t,true);});

// Свайп между вкладками
let tx=0,ty=0,tOk=false;
$('main').addEventListener('touchstart',e=>{
  const el=e.target;tOk=!el.closest('textarea,input,.chips,.seg');
  tx=e.touches[0].clientX;ty=e.touches[0].clientY;},{passive:true});
$('main').addEventListener('touchend',e=>{
  if(!tOk)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;
  const i=TABS.indexOf(S.tab)+(dx<0?1:-1);if(i>=0&&i<TABS.length){finishHint('swipe');showTab(TABS[i],true);}},{passive:true});

/* ---------- Листы ---------- */
function lockBg(on){
  root.classList.toggle('locked',on);
  if(on)app.setAttribute('inert','');else app.removeAttribute('inert');
}
function openSheet(d){
  pauseHint();d.classList.remove('closing');lockBg(true);d.showModal();
  d.scrollTop=0;d.querySelector('h3').focus({preventScroll:true});
}
function canDismiss(d){
  return d.open&&!d.classList.contains('closing')&&(d!==$('dlgDates')||!!S.start);
}
function closeSheet(d){
  if(!canDismiss(d))return;
  if(reduced){d.close();return;}
  d.classList.add('closing');
}
function bindSheetDrag(d){
  const grip=d.querySelector('.grab');
  let drag=null;
  function move(y){
    d.style.setProperty('--sheet-y',y+'px');
    d.style.setProperty('--sheet-dim',String(1-Math.max(0,y)/drag.height));
  }
  grip.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0||!canDismiss(d))return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    // Подхватываем лист в текущей точке, даже во время возврата или открытия.
    const rect=d.getBoundingClientRect(),transform=getComputedStyle(d).transform;
    const y=transform==='none'?0:new DOMMatrixReadOnly(transform).m42;
    const space=rect.top-y-parseFloat(getComputedStyle(root).paddingTop)-12;
    const up=Math.max(0,Math.min(96,space));
    // Обратное преобразование сопротивления — без скачка при повторном захвате.
    const origin=y<0&&up>-y?y*up/(up+y):y;
    drag={id:e.pointerId,start:e.clientY,origin,height:rect.height,up};
    d.classList.add('handled','dragging');
    move(y);
  });
  function follow(e){
    const y=drag.origin+(e.clientY-drag.start);
    // Вверх — с сопротивлением у безопасной границы, вниз — точно за пальцем.
    const offset=y<0?drag.up*y/(drag.up-y):Math.min(y,drag.height);
    move(offset);
    return offset;
  }
  grip.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId)follow(e);
  });
  function finish(e){
    if(!drag||(e&&drag.id!==e.pointerId))return;
    const {id,height,start}=drag;
    const y=e?.type==='pointerup'?follow(e):0;
    drag=null;
    if(grip.hasPointerCapture(id))grip.releasePointerCapture(id);
    d.classList.remove('dragging');
    if(e&&y>=height*.6&&e.clientY-start>12&&canDismiss(d)){
      d.style.setProperty('--exit-time',Math.max(90,260*(1-y/height))+'ms');
      closeSheet(d);
    }else{
      d.style.removeProperty('--sheet-y');
      d.style.removeProperty('--sheet-dim');
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(name,finish);
  addEventListener('resize',()=>finish());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
  d.addEventListener('close',()=>{
    finish();d.classList.remove('handled');
    for(const key of ['--sheet-y','--sheet-dim','--exit-time'])d.style.removeProperty(key);
  });
}
document.querySelectorAll('dialog.sheet').forEach(d=>{
  bindSheetDrag(d);
  d.addEventListener('animationend',e=>{
    if(e.target!==d||!d.classList.contains('closing')||!['sheetDown','popOut'].includes(e.animationName))return;
    d.classList.remove('closing');d.close();
  });
  d.addEventListener('cancel',e=>{e.preventDefault();closeSheet(d);});
  d.addEventListener('close',()=>lockBg(!!document.querySelector('dialog[open]')));
  function outside(point){
    const r=d.getBoundingClientRect();
    return point.clientX<r.left||point.clientX>r.right||point.clientY<r.top||point.clientY>r.bottom;
  }
  d.addEventListener('touchmove',e=>{
    if(e.target===d&&outside(e.touches[0]))e.preventDefault();
  },{passive:false});
  d.addEventListener('click',e=>{if(e.target===d&&outside(e))closeSheet(d);});
  d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeSheet(d));
});

/* ---------- Тема ---------- */
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
const iosStandalone=()=>navigator.standalone===true||(
  matchMedia('(display-mode: standalone)').matches&&
  (/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1)));
function syncThemeColor(){
  const dark=S.theme==='dark'||(!S.theme&&systemTheme.matches);
  const standalone=iosStandalone();
  root.classList.toggle('ios-standalone',standalone);
  root.classList.toggle('ios-light',standalone&&!dark);
  themeMeta.forEach(m=>{
    if(!m.dataset.orig)m.dataset.orig=m.getAttribute('media')||'';
    if(S.theme){m.removeAttribute('media');m.content=S.theme==='dark'?'#000000':'#ffffff';}
    else{m.setAttribute('media',m.dataset.orig);m.content=m.dataset.orig.includes('dark')?'#000000':'#ffffff';}});
}
function applyTheme(){if(S.theme)root.dataset.theme=S.theme;else delete root.dataset.theme;
  syncThemeColor();
  $('themeBtn').textContent=S.theme==='dark'?'Тёмная':S.theme==='light'?'Светлая':'Тема: авто';}
if(systemTheme.addEventListener)systemTheme.addEventListener('change',syncThemeColor);
else if(systemTheme.addListener)systemTheme.addListener(syncThemeColor);

$('themeBtn').onclick=()=>{if(preference({theme:S.theme===null?'light':S.theme==='light'?'dark':null}))applyTheme();};

let tt;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2400);}


// Подсказки появляются только в сеансе первой настройки и не перекрывают диалоги.
let hints=[],hintTimer;
function startHints(){
  hints=[['mode','Нажми на число, чтобы переключить «Осталось» и «Прошло».'],
    ['swipe','Проведи по экрану в сторону, чтобы сменить вкладку.']];
  hintTimer=setTimeout(nextHint,2000);
}
function pauseHint(){
  $('hint').hidden=true;
  clearTimeout(hintTimer);
  if(hints.length)hintTimer=setTimeout(nextHint,1500);
}
function stopHints(){hints=[];pauseHint();}
function finishHint(id){
  const current=hints[0]?.[0]===id;
  hints=hints.filter(([key])=>key!==id);
  if(current)pauseHint();
}
function nextHint(){
  if(!hints.length)return;
  if(document.hidden||document.querySelector('dialog[open]')){pauseHint();return;}
  if(S.tab!=='timer')hints=hints.filter(([key])=>key==='swipe');
  if(!hints.length)return;
  const [id,text]=hints[0];
  setText('hintText',text);$('hint').hidden=false;
  hintTimer=setTimeout(()=>finishHint(id),5200);
}
$('hintClose').onclick=stopHints;
