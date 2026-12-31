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
function animIn(el,from,dur,delay=0){if(reduced||!el.animate)return;
  for(const a of el.getAnimations())a.cancel();
  el.animate([Object.assign({opacity:0},from),{opacity:1,transform:'translate3d(0,0,0)'}],{duration:dur||380,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'});}
function swapHero(delay=0){
  animIn($('big'),{transform:'translate3d(0,14px,0)'},285,delay);
  for(const id of ['cap','clock'])animIn($(id),{transform:'translate3d(0,8px,0)'},300);
}

/* ---------- Вкладки ---------- */
const TABS=['timer','events'];
function showTab(t,animate,initial=false){
  interruptSwipe();
  const prev=S.tab, i=TABS.indexOf(t), dir=Math.sign(i-TABS.indexOf(prev));
  if(t!==prev&&!preference({tab:t}))return;
  if(t==='events'&&hints.length)pauseHint();
  TABS.forEach(x=>{$('p-'+x).hidden=x!==t;});
  tabButtons.forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  $('ind').style.transform='translateX('+(i*100)+'%)';
  if(initial||t==='timer')tick(initial);
  if(t==='timer'){
    requestAnimationFrame(()=>{movePill();fitBig();capLayout();});
  }
  if(t==='events'&&timelinePending)renderTL(false);
  if(animate&&dir)animIn($('p-'+t),{transform:'translate3d('+(dir*28)+'px,0,0)'},340);
}
tabButtons.forEach(b=>b.onclick=()=>{if(b.dataset.t!==S.tab)showTab(b.dataset.t,true);});

// Карточка отпускается и при переходе от касания к прокрутке.
const main=$('main');
let press=null;
function releaseCard(){
  if(press)press.card.classList.remove('pressing');
  press=null;
}
main.addEventListener('pointerdown',e=>{
  if(reduced||!e.isPrimary||e.button!==0)return;
  const card=e.target.closest('.nextcard,.pin-row,.tl .row');
  if(!card)return;
  releaseCard();
  press={card,x:e.clientX,y:e.clientY};
  card.classList.add('pressing');
});
document.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)releaseCard();
},{passive:true});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,releaseCard,true);

// Показываем соседнюю вкладку только после определения направления жеста.
// До отпускания пальца выбор вкладки и сохранённая настройка не меняются.
let swipe=null,settling=null;
const panelAt=i=>$('p-'+TABS[i]);
const slide=x=>'translate3d('+x+'%,0,0)';
function resetPanels(){
  swipe=null;
  if(settling){
    for(const animation of settling)animation.cancel();
    settling=null;
  }
  TABS.forEach((name,i)=>{
    const panel=panelAt(i);
    panel.style.transform='';panel.hidden=name!==S.tab;panel.inert=false;
  });
  const ind=$('ind');
  ind.style.transition='';ind.style.transform='translateX('+(TABS.indexOf(S.tab)*100)+'%)';
}
function interruptSwipe(){
  releaseCard();
  if(swipe||settling)resetPanels();
}
main.addEventListener('touchstart',e=>{
  if(settling||swipe)resetPanels();
  if(e.touches.length!==1||e.target.closest('textarea,input,.chips,.seg,.snowy'))return;
  const {clientX:x,clientY:y}=e.touches[0];
  swipe={x,y,from:TABS.indexOf(S.tab),active:false};
},{passive:true});
main.addEventListener('touchmove',e=>{
  if(!swipe)return;
  if(e.touches.length!==1||!e.cancelable){interruptSwipe();return;}
  const s=swipe,dx=e.touches[0].clientX-s.x,dy=e.touches[0].clientY-s.y;
  if(!s.active){
    if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
    const dest=s.from-Math.sign(dx);
    if(Math.abs(dx)<Math.abs(dy)*1.5||!TABS[dest]){swipe=null;return;}
    s.active=true;s.width=main.clientWidth||1;
    releaseCard();
    if(!reduced){
      for(const a of panelAt(s.from).getAnimations())a.cancel();
      const other=panelAt(dest);
      other.inert=true;other.hidden=false;
      if(dest===1&&timelinePending)renderTL(false);
      if(dest===0){tick();movePill();fitBig();capLayout();}
      if(!swipe)return;
      $('ind').style.transition='none';
    }
  }
  e.preventDefault();
  if(reduced)return;
  s.position=clamp(s.from-dx/s.width,0,1);
  TABS.forEach((_,i)=>panelAt(i).style.transform=slide((i-s.position)*100));
  $('ind').style.transform='translateX('+(s.position*100)+'%)';
},{passive:false});
function finishSwipe(e){
  if(!swipe)return;
  const s=swipe;
  swipe=null;
  const touch=e.changedTouches[0];
  const dx=touch.clientX-s.x,dy=touch.clientY-s.y;
  const dest=s.from-Math.sign(dx);
  const commit=TABS[dest]&&Math.abs(dx)>=60&&(s.active||Math.abs(dx)>=Math.abs(dy)*1.5);
  if(s.active&&e.cancelable)e.preventDefault();
  if(!s.active&&!commit)return;
  const animate=s.active&&!reduced&&main.animate;
  if(s.active&&!reduced)resetPanels();
  if(commit){
    showTab(TABS[dest],!animate);
    if(S.tab===TABS[dest])finishHint('swipe');
  }
  if(!animate)return;
  const target=TABS.indexOf(S.tab);
  const duration=150+Math.abs(target-s.position)*160;
  const animations=TABS.map((_,i)=>{
    const panel=panelAt(i);
    panel.hidden=false;panel.inert=i!==target;
    return panel.animate([{transform:slide((i-s.position)*100)},{transform:slide((i-target)*100)}],
      {duration,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
  });
  settling=animations;
  animations[0].onfinish=()=>{if(settling===animations)resetPanels();};
}
main.addEventListener('touchend',finishSwipe,{passive:false});
main.addEventListener('touchcancel',interruptSwipe);
addEventListener('resize',interruptSwipe);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptSwipe();});

/* ---------- Листы ---------- */
function lockBg(on){
  if(on)interruptSwipe();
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
  let drag=null, tapTimer;
  function endTap(){
    clearTimeout(tapTimer);
    bar.classList.remove('tap-lift');
  }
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

// Захват на панели оставляет клавиатурные клики кнопкам.
// Во время жеста меняется только предпросмотр.
{
  const bar=$('tabs'), lens=$('ind');
  let drag=null, tapTimer;
  function endTap(){
    clearTimeout(tapTimer);
    bar.classList.remove('tap-lift');
  }
  function preview(x){
    const pos=Math.max(0,Math.min(1,(x-drag.left)/drag.width-.5));
    drag.index=Math.round(pos);
    lens.style.transform='translateX('+(100*pos)+'%)';
    tabButtons.forEach((b,i)=>b.classList.toggle('preview',i===drag.index));
  }
  bar.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0||!e.target.closest('button'))return;
    interruptSwipe();
    const rect=tabButtons[0].getBoundingClientRect();
    endTap();
    bar.setPointerCapture(e.pointerId);
    drag={started:performance.now(),id:e.pointerId,left:rect.left,width:rect.width,x:e.clientX};
    bar.classList.add('dragging');
    preview(rect.left+(Number(e.clientX>=rect.right)+.5)*rect.width);
  });
  bar.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved&&Math.abs(e.clientX-drag.x)<5)return;
    drag.moved=true;
    lens.style.transition='none';
    preview(e.clientX);
  });
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    const dest=TABS[drag.index];
    // Быстрый тап может завершиться до первого кадра перехода.
    const remaining=240-(performance.now()-drag.started);
    if(e.type==='pointerup'&&!drag.moved&&dest!==S.tab&&!reduced&&remaining>0){
      bar.classList.add('tap-lift');
      tapTimer=setTimeout(endTap,remaining);
    }
    drag=null;
    bar.classList.remove('dragging');
    tabButtons.forEach(b=>b.classList.remove('preview'));
    lens.style.transition='';
    if(e.type==='pointerup'&&dest!==S.tab)showTab(dest,true);
    lens.style.transform='translateX('+(100*TABS.indexOf(S.tab))+'%)';
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(name,finish);
}
