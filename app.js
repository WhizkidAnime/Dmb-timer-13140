// Настройка дат и запуск приложения (загружается последним).
let datesSession=0,tickInterval;
function rangeWarning(count){
  return count?'Событий вне срока службы: '+count+'. Они останутся в памяти и резервных копиях. В списке появятся только события в пределах срока.':'';
}
function outsideCount(state){
  return state.events.filter(e=>e.date<state.start||e.date>state.end).length;
}
function showDates(){
  datesSession++;
  const first=!S.start,d=$('dlgDates');
  d.classList.toggle('first-run',first);
  setText('hDates',first?'Настроим таймер':'Даты службы');
  setText('datesSave',first?'Начать отсчёт':'Сохранить');
  setText('importBtn',first?'Восстановить из копии':'Восстановить');
  $('inS').value=dateText(S.start);$('inE').value=dateText(S.end);
  setText('datesErr',loadWarning||rangeWarning(outsideCount(S)));
  setText('backupInfo','');
  $('resetAll').classList.remove('armed');
  setText('resetAll','Сбросить всё: даты и события');
  $('undoImport').hidden=first||!parseState(readLocal(UNDO_KEY));
  exportInfo();
  if(!d.open)openSheet(d);
  else{$('hDates').focus();d.scrollTop=0;}
}
$('setBtn').onclick=showDates;
$('datesSave').onclick=()=>{
  if($('dlgDates').classList.contains('closing'))return;
  const s=readDate($('inS')),e=readDate($('inE'));
  if(!s||!e){
    const name=!s?'дату начала службы':'дату дембеля';
    setText('datesErr','Проверь '+name+'. Формат ДД.ММ.ГГГГ.');
    return;
  }
  if(e<=s){setText('datesErr','Дата дембеля должна быть позже даты начала службы.');return;}
  const first=!S.start,next={...S,start:s,end:e};
  const count=outsideCount(next);
  if(count&&(s!==S.start||e!==S.end)&&!confirm(rangeWarning(count)+'\n\nСохранить новые даты?'))return;
  if(!commit(next,'edit','datesErr'))return;
  activateState();
  if(first)startHints();
  else toast('Даты сохранены');
};
$('resetAll').onclick=()=>{
  const b=$('resetAll');
  if(!b.classList.contains('armed')){
    b.classList.add('armed');b.textContent='Нажми ещё раз: всё будет удалено';return;
  }
  if(!commit({...DEF,events:[]},'reset','datesErr'))return;
  loadWarning='';start=end=null;intro=false;showPast=false;
  clearInterval(tickInterval);cancelAnimationFrame(capFrame);capFrame=0;capIntro=false;
  app.hidden=true;stopHints();applyTheme();showDates();
};

// Если окно просмотра не сообщает свою высоту, задаём её по экрану устройства.
function fitHeight(){
  if(window.innerHeight<400)app.style.height=Math.max((screen.height||700)-160,500)+'px';
  else app.style.height='';
  if(start){movePill();fitBig();}
}
function syncTicker(){
  clearInterval(tickInterval);
  if(start&&!document.hidden)tickInterval=setInterval(tick,1000);
}
function activateState(){
  const initial=!start;
  datesSession++;
  loadWarning='';
  app.hidden=false;applyTheme();
  if($('dlgDates').open)closeSheet($('dlgDates'));
  intro=initial&&!reduced&&S.tab==='timer';showPast=false;
  setup();showTab(S.tab,false,true);
  if(!initial&&S.tab==='timer'){swapHero();capPlay(0,lastPct,1400);}
  syncTicker();
}
addEventListener('resize',fitHeight);
fitHeight();
if(S.start){
  const warning=loadWarning;
  activateState();
  if(warning)toast(warning);
}else{applyTheme();showDates();}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(start){movePill();fitBig();}});
// iOS замораживает таймеры в фоне.
document.addEventListener('visibilitychange',()=>{
  syncTicker();
  if(start&&!document.hidden){tick();fitHeight();}
});
initUpdates();

// Браузер сам проверяет возможность установки и выдаёт одноразовое приглашение.
const installBtn=$('installBtn');
const standaloneMode=matchMedia('(display-mode: standalone)');
let installPrompt=null;
function clearInstallPrompt(){
  installPrompt=null;
  installBtn.hidden=true;
  setText('installInfo','');
}
addEventListener('beforeinstallprompt',event=>{
  if(standaloneMode.matches||navigator.standalone||typeof event.prompt!=='function')return;
  event.preventDefault();
  installPrompt=event;
  setText('installInfo','');
  installBtn.hidden=false;
});
addEventListener('appinstalled',clearInstallPrompt);
standaloneMode.addEventListener?.('change',()=>{
  if(standaloneMode.matches)clearInstallPrompt();
});
installBtn.onclick=async()=>{
  if(!installPrompt)return;
  const invitation=installPrompt;
  clearInstallPrompt();
  try{
    await invitation.prompt();
  }catch{
    setText('installInfo','Попробуй установить приложение через меню браузера.');
  }
};
