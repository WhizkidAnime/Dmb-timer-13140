/* ---------- Переключатель единиц ---------- */
function movePill(){
  const b=unitButtons.find(x=>x.dataset.u===S.unit),pill=$('pill');
  unitButtons.forEach(x=>{const pressed=String(x===b);if(x.getAttribute('aria-pressed')!==pressed)x.setAttribute('aria-pressed',pressed);});
  const width=b.offsetWidth;
  if(!width)return;
  const w=width+'px',transform='translateX('+b.offsetLeft+'px)';
  if(pill.style.width!==w)pill.style.width=w;
  if(pill.style.transform!==transform)pill.style.transform=transform;
}

function monthsBetween(a,b){
  const at=m=>new Date(a.getFullYear(),a.getMonth()+m,a.getDate(),a.getHours(),a.getMinutes(),a.getSeconds());
  // Начинаем с разницы календарных месяцев. Даты 29–31 могут перейти
  // в следующий месяц, поэтому сверяем границу с исходным днём и временем.
  let m=Math.max(0,(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth());
  while(m>0&&at(m)>b)m--;
  while(at(m+1)<=b)m++;
  const s=at(m),n=at(m+1);
  return{whole:m,frac:m+(b-s)/(n-s),days:Math.floor((b-s)/DAY)};
}

/* ---------- Основное ---------- */
function setup(){
  start=P(S.start);end=P(S.end);totalDays=dayDiff(start,end)+1;totalMs=end-start;
  $('sd').textContent=fd(start);$('ed').textContent=fd(end);
  MSL=milestones();celebrationPlan=buildCelebrations(start,end);lastDayKey='';
  renderChips();tick(true);movePill();
}

// Единый расчёт длительности для основного числа и прогресса.
function serviceTime(now){
  const total=totalMs,done=Math.min(Math.max(now-start,0),total);
  return{total,done,left:total-done};
}
// Главный экран и PNG считают полные дни одинаково. Выбранная единица
// остаётся в настройках, даже когда вместо нуля дней показываем часы.
let lastRemaining;
function remainingSummary(left){
  const hours=left>0&&left<DAY;
  const n=Math.floor(left/(hours?36e5:DAY));
  if(lastRemaining&&lastRemaining.n===n&&lastRemaining.hours===hours)return lastRemaining;
  let value=dn(n);
  if(hours)value=n?n+' '+pl(n,'час','часа','часов'):'меньше часа';
  lastRemaining={n,hours,value,label:ostalos(n)+' '+value};
  return lastRemaining;
}
function heroValues(now,{total,done,left}=serviceTime(now),mode=S.mode){
  const v=mode==='left'?left:done,tail=mode==='left'?' до дома':' службы позади';
  if(now<start){const n=Math.ceil((start-now)/DAY);return{txt:nf.format(n),cap:pl(n,'день','дня','дней')+' до начала службы',clock:'',num:n};}
  if(left<=0&&mode==='left')return{txt:'0',cap:'Служба окончена. Ты дома',clock:'',num:0};
  const finalHours=mode==='left'&&v<DAY&&S.unit==='days';
  if(S.unit==='hours'||finalHours){
    if(mode==='left'&&v<36e5)return{txt:'0:'+mmss(Math.max(1000,v)),cap:'до дома',clock:''};
    const n=Math.floor(v/36e5);
    return{txt:nf.format(n),cap:pl(n,'час','часа','часов')+tail,clock:'и '+mmss(v)};
  }
  if(S.unit==='days'){const n=Math.floor(v/DAY),r=v-n*DAY;
    return{txt:nf.format(n),num:n,cap:pl(n,'день','дня','дней')+tail,clock:'и '+p2(Math.floor(r/36e5))+':'+mmss(r)};}
  if(S.unit==='weeks'){const n=v/(7*DAY),w=Math.floor(n),d=Math.floor((v-w*7*DAY)/DAY);
    return{txt:n.toFixed(1).replace('.',','),cap:'недели'+tail,clock:w+' нед. '+d+' дн.'};}
  if(S.unit==='months'){const r=mode==='left'?monthsBetween(now,end):monthsBetween(start,now>end?end:now);
    return{txt:r.frac.toFixed(1).replace('.',','),cap:'месяца'+tail,clock:r.whole+' мес. '+r.days+' дн.'};}
  return{txt:(v/total*100).toFixed(1).replace('.',',')+'%',cap:mode==='left'?'службы осталось':'службы позади',clock:''};
}
// Проверяем реальную ширину надписи (включая %, пробелы и загруженный шрифт).
// Расчёт только по числу символов недостаточно точен на разных iPhone.
function fitBig(){
  const b=$('big');if(!b.textContent||!b.parentElement.clientWidth)return;
  b.style.fontSize=''; // сначала пробуем исходный размер из CSS
  const r=document.createRange();r.selectNodeContents(b);
  const textWidth=r.getBoundingClientRect().width;
  const available=b.parentElement.clientWidth-2;
  if(textWidth>available){
    const base=parseFloat(getComputedStyle(b).fontSize);
    b.style.fontSize=(base*available/textWidth).toFixed(2)+'px';
  }
}
function setBig(txt){
  const b=$('big');if(b.textContent===txt)return;
  b.textContent=txt;b.style.setProperty('--len',Math.max(txt.length,2));fitBig();
}

let servedDays;
function tick(force=false){
  const now=new Date(),timing=serviceTime(now),{total,done,left}=timing,pct=done/total*100;
  // Не обновляем скрытый таймер каждую секунду. Даты и ближайшее событие
  // продолжают отслеживаться; при открытии вкладки выполняется свежий tick().
  if(force||(!document.hidden&&!$('p-timer').hidden)){
    const h=heroValues(now,timing);
    if(!intro)setBig(h.txt);
    setText('cap',h.cap);setText('clock',h.clock);
    setText('pct',pct.toFixed(6).replace('.',',')+' %');
    capUpdate(pct);
    const served=Math.floor(done/DAY);
    if(served!==servedDays){
      servedDays=served;setText('served',proshlo(served)+' '+dn(served));
    }
    setText('leftd',remainingSummary(left).label);
  }else{lastPct=pct;}
  const k=K(now);
  if(k!==lastDayKey){
    lastDayKey=k;
    refreshTimeline(now);
    renderNext(now);
  }
  checkCelebration(k);
}

function runIntro(){
  const h=heroValues(new Date());
  if(!intro||h.num===undefined||S.tab!=='timer'){intro=false;tick();return;}
  const target=h.num,t0=performance.now(),dur=1100;
  (function f(t){if(!intro)return;const p=Math.min((t-t0)/dur,1),e=1-Math.pow(1-p,4);
    setBig(nf.format(Math.round(target*e)));
    if(p<1)requestAnimationFrame(f);else{intro=false;tick();}})(t0);
}

unitButtons.forEach(b=>b.onclick=()=>{if(S.unit===b.dataset.u)return;if(!preference({unit:b.dataset.u}))return;movePill();intro=false;tick();swapHero();});
$('big').onclick=()=>{finishHint('mode');if(!preference({mode:S.mode==='left'?'done':'left'}))return;intro=false;tick();swapHero();};
