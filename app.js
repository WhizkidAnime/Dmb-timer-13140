// Настройки дат и запуск приложения (загружается последним).
$('setBtn').onclick=()=>{$('inS').value=S.start;$('inE').value=S.end;$('datesErr').textContent='';
  $('resetAll').classList.remove('armed');$('resetAll').textContent='Сбросить всё: даты и события';openSheet($('dlgDates'));};
$('datesSave').onclick=()=>{
  const s=$('inS').value,e=$('inE').value;
  if(!s||!e||P(e)<=P(s)){$('datesErr').textContent='Дата дембеля должна быть позже даты начала службы';return;}
  S.start=s;S.end=e;save();closeSheet($('dlgDates'));setup();swapHero();capPlay(0,lastPct,1400);toast('Даты сохранены');
};
$('resetAll').onclick=()=>{const b=$('resetAll');
  if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Нажми ещё раз: всё будет удалено';return;}
  S=clone(DEF);save();applyTheme();closeSheet($('dlgDates'));setup();showTab('timer',false);swapHero();toast('Всё сброшено');};


// Если окно просмотра не сообщает свою высоту, задаём её по экрану устройства
function fitHeight(){
  if(window.innerHeight<400){app.style.height=Math.max((screen.height||700)-160,500)+'px';}
  else app.style.height='';
  movePill();fitBig();
}
addEventListener('resize',fitHeight);
fitHeight();

applyTheme();
if(!TABS.includes(S.tab))S.tab='timer';
showTab(S.tab,false);
setup();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{movePill();fitBig();});
runIntro();
let tickInterval;
function syncTicker(){
  clearInterval(tickInterval);
  if(!document.hidden)tickInterval=setInterval(tick,1000);
}
syncTicker();
// Пересчёт после возврата в приложение (iOS замораживает таймеры в фоне)
document.addEventListener('visibilitychange',()=>{
  syncTicker();
  if(!document.hidden){tick();fitHeight();}
});

initUpdates();
