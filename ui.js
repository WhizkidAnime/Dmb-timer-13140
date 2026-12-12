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
function openSheet(d){pauseHint();d.classList.remove('closing');lockBg(true);d.showModal();d.querySelector('h3').focus({preventScroll:true});}
function closeSheet(d){
  if(d===$('dlgDates')&&!S.start)return;
  if(!d.open||d.classList.contains('closing'))return;
  if(reduced){d.close();return;}
  d.classList.add('closing');
  d.addEventListener('animationend',()=>{d.classList.remove('closing');d.close();},{once:true});
}
document.querySelectorAll('dialog.sheet').forEach(d=>{
  d.addEventListener('cancel',e=>{e.preventDefault();closeSheet(d);});
  d.addEventListener('close',()=>lockBg(!!document.querySelector('dialog[open]')));
  // жест по затемнённому фону не должен прокручивать страницу под окном
  d.addEventListener('touchmove',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect(),t=e.touches[0];
    if(t.clientX<r.left||t.clientX>r.right||t.clientY<r.top||t.clientY>r.bottom)e.preventDefault();
  },{passive:false});
  d.addEventListener('click',e=>{if(e.target===d)closeSheet(d);});
  d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeSheet(d));
});

/* ---------- Тема ---------- */
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
// В светлом установленном PWA iOS верхняя системная полоса остаётся белой.
// Сглаживаем границу только внутри веб-страницы, не меняя цвет статус-бара.
const iosStandalone=()=>navigator.standalone===true||(
  matchMedia('(display-mode: standalone)').matches&&
  (/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1)));
function syncThemeColor(){
  const dark=S.theme==='dark'||(!S.theme&&systemTheme.matches);
  root.classList.toggle('ios-soft-backdrop',iosStandalone()&&!dark);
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
