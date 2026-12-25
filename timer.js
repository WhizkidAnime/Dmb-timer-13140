/* ---------- Переключатель единиц ---------- */
function movePill(){
  const auto=finalPeriod&&S.mode==='left';
  const unit=auto?finalUnit:S.unit;
  const b=unitButtons.find(x=>x.dataset.u===unit),pill=$('pill');
  const label=auto?'Авто':'Дни';
  if(unitButtons[0].textContent!==label)unitButtons[0].textContent=label;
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

/* ---------- Последние дни ---------- */
// События привязаны к местному календарю. Время на табло — к точному остатку.
const finishStages={
  hundred:{title:'Стодневка',water:['#fbbf55','#f59e0b','#c5640b','#f7a728']},
  fifty:{title:'Полтинник',water:['#ffaf7a','#f57844','#d54e24','#fa9560']},
  month:{title:'Последние 30 дней',water:['#69c6d0','#18a49d','#087f80','#38bcb0']},
  space:{title:'Космос',water:['#272760','#4447a6','#7568cb','#282d78']},
  week:{title:'Последняя неделя',water:['#61d6f1','#14b4d2','#087eab','#42c7e4']},
  red:{title:'Светофор · Красный',water:['#ff7770','#fa514e','#d52c3b','#ff655e']},
  yellow:{title:'Светофор · Жёлтый',water:['#ffe776','#ffda32','#ecaf06','#ffdf57']},
  green:{title:'Завтра домой',water:['#69e7a1','#32ca71','#14a354','#51db90']},
  home:{title:'Дембель',water:['#73e7b6','#26c489','#059669','#57dba4']}
};
function finishStage(now){
  if(now<start)return '';
  const days=dayDiff(now,end);
  if(days<0)return '';
  if(days<=3)return ['home','green','yellow','red'][days];
  if(days<=7)return 'week';
  if(days<=10)return 'space';
  if(days<=30)return 'month';
  if(days===50)return 'fifty';
  return days===100?'hundred':'';
}
function renderFinish(now){
  const key=finishStage(now),stage=finishStages[key],panel=$('p-timer');
  if(key)panel.dataset.stage=key;
  else delete panel.dataset.stage;
  for(let i=0;i<4;i++){
    const name='--cw'+(i+1);
    if(stage)panel.style.setProperty(name,stage.water[i]);
    else panel.style.removeProperty(name);
  }
  $('finish').hidden=!stage;
  setText('finishLabel',stage?stage.title:'');
  const mark=$('finishMark');
  mark.replaceChildren();
  if(key==='week'){
    const left=dayDiff(now,end);
    for(let i=0;i<7;i++)mark.appendChild(makeEl('i',i<7-left?'past':''));
  }
}

// «Авто» временно занимает место «Дней». Ручной выбор на этом этапе
// не меняет сохранённые настройки и действует до следующего порога.
let finalPeriod='',finalUnit='days';
function countdownPeriod(now,left){
  if(now<start||left<=0||left>=DAY)return '';
  return left<60000?'seconds':left<3600000?'minutes':'hours';
}
function finalValues(left,period){
  if(period==='seconds'){
    const n=Math.ceil(left/1000);
    return{txt:String(n),cap:pl(n,'секунда','секунды','секунд')+' до дома',clock:''};
  }
  if(period==='minutes'){
    const n=Math.floor(left/60000),sec=Math.floor(left/1000)%60;
    return{txt:String(n),cap:pl(n,'минута','минуты','минут')+' до дома',
      clock:'и '+sec+' '+pl(sec,'секунда','секунды','секунд')};
  }
  const n=Math.floor(left/3600000);
  return{txt:String(n),cap:pl(n,'час','часа','часов')+' до дома',clock:'и '+mmss(left)};
}

/* ---------- Основное ---------- */
function setup(){
  finalPeriod='';finalUnit='days';
  start=P(S.start);end=P(S.end);totalDays=dayDiff(start,end)+1;totalMs=end-start;
  $('sd').textContent=fd(start);$('ed').textContent=fd(end);
  MSL=milestones();celebrationPlan=buildCelebrations(start,end);
  celebrationGroups=buildCelebrationGroups(celebrationPlan);lastDay=0;
  renderChips();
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
  const period=mode==='left'?countdownPeriod(now,left):'';
  const unit=period?(period===finalPeriod?finalUnit:'days'):S.unit;
  if(period&&unit==='days')return finalValues(left,period);
  if(unit==='hours'){
    if(mode==='left'&&v<36e5)return{txt:'0:'+mmss(Math.max(1000,v)),cap:'до дома',clock:''};
    const n=Math.floor(v/36e5);
    return{txt:nf.format(n),cap:pl(n,'час','часа','часов')+tail,clock:'и '+mmss(v)};
  }
  if(unit==='days'){const n=Math.floor(v/DAY),r=v-n*DAY;
    return{txt:nf.format(n),num:n,cap:pl(n,'день','дня','дней')+tail,clock:'и '+p2(Math.floor(r/36e5))+':'+mmss(r)};}
  if(unit==='weeks'){const n=v/(7*DAY),w=Math.floor(n),d=Math.floor((v-w*7*DAY)/DAY);
    return{txt:n.toFixed(1).replace('.',','),cap:'недели'+tail,clock:w+' нед. '+d+' дн.'};}
  if(unit==='months'){const r=mode==='left'?monthsBetween(now,end):monthsBetween(start,now>end?end:now);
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
// Часы сохраняют текст для чтения вслух. Меняются только нужные разряды секунд.
const clockParts=new WeakMap();
function setClock(el,text,secondsOnly=false){
  if(el.textContent===text)return;
  const pattern=secondsOnly?/^(\d{1,2})$/:/:(\d{2})(?!.*:)|^и (\d{1,2}) секунд/;
  const match=!reduced&&el.animate&&pattern.exec(text);
  if(!match){clockParts.delete(el);el.textContent=text;return;}
  const digits=match[1]||match[2],i=match.index+match[0].indexOf(digits);
  const prefix=text.slice(0,i),suffix=text.slice(i+digits.length);
  let parts=clockParts.get(el);
  if(!parts||parts[0].parentNode!==el||parts.length!==digits.length+2){
    const changing=parts&&parts[0].parentNode===el;
    parts=[document.createTextNode(prefix),...Array.from(digits,n=>makeEl('span','digit',changing?'':n)),document.createTextNode(suffix)];
    el.replaceChildren(...parts);clockParts.set(el,parts);
  }
  if(parts[0].data!==prefix)parts[0].data=prefix;
  const tail=parts[parts.length-1];
  if(tail.data!==suffix)tail.data=suffix;
  for(let j=0;j<digits.length;j++){
    const slot=parts[j+1];
    if(slot.textContent===digits[j])continue;
    slot.textContent=digits[j];
    slot.animate([{opacity:.12,transform:'translateY(.32em)'},{opacity:1,transform:'translateY(0)'}],
      {duration:230,easing:'cubic-bezier(.18,.75,.22,1)'});
  }
}
function setBig(txt,secondsOnly=false){
  const b=$('big');if(b.textContent===txt)return;
  const resize=b.textContent.length!==txt.length||(!secondsOnly&&!txt.includes(':'));
  setClock(b,txt,secondsOnly);
  if(resize){b.style.setProperty('--len',Math.max(txt.length,2));fitBig();}
}

let servedDays,lastDay=0;
function tick(force=false){
  const now=new Date(),timing=serviceTime(now),{total,done,left}=timing,pct=done/total*100;
  const period=countdownPeriod(now,left);
  if(period!==finalPeriod){
    finalPeriod=period;finalUnit='days';movePill();
  }
  // Не обновляем скрытый таймер каждую секунду. Даты и ближайшее событие
  // продолжают отслеживаться; при открытии вкладки выполняется свежий tick().
  if(force||(!document.hidden&&!$('p-timer').hidden)){
    const h=heroValues(now,timing);
    const seconds=period==='seconds'&&S.mode==='left'&&finalUnit==='days';
    if(force&&intro){
      if(h.num)runIntro(h);
      else intro=false;
    }
    if(!intro)setBig(h.txt,seconds);
    setText('cap',h.cap);setClock($('clock'),h.clock);
    setText('pct',pct.toFixed(6).replace('.',',')+' %');
    capUpdate(pct);
    const served=Math.floor(done/DAY);
    if(served!==servedDays){
      servedDays=served;setText('served',proshlo(served)+' '+dn(served));
    }
    setText('leftd',remainingSummary(left).label);
  }else{lastPct=pct;}
  const day=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();
  if(day!==lastDay){
    lastDay=day;lastDayKey=K(now);
    renderFinish(now);
    refreshTimeline(now);
    renderNext(now);
    if($('dlgEv').open)refreshEvent(now);
  }else if(!document.hidden){
    if(pinnedRows.length&&!$('p-timer').hidden)updatePins(now);
    if($('dlgEv').open&&!$('evProgress').hidden)updateEventTimer(now);
  }
  // В последнюю минуту не открываем новое окно поверх отсчёта.
  // Уже открытое поздравление остаётся до нажатия «Продолжить».
  if(period!=='seconds')checkCelebration(lastDayKey);
}

function runIntro(h){
  const target=h.num,t0=performance.now(),duration=Math.min(1350,580+target*30);
  // Измеряем конечное число один раз, чтобы при наборе разрядов не прыгал кегль.
  setBig(h.txt);
  function frame(t){
    if(!intro)return;
    const p=clamp((t-t0)/duration,0,1);
    if(p===1){intro=false;tick();fitBig();return;}
    const value=Math.floor(target*(1-Math.pow(1-p,2.7)));
    setText('big',nf.format(value));
    requestAnimationFrame(frame);
  }
  frame(t0);
}

let oldNumber;
function switchCounter(){
  const big=$('big');
  if(oldNumber)oldNumber.remove();
  if(!reduced&&big.animate&&big.textContent){
    // Уходящая копия вне потока, в исходном размере. Новый ответ доступен сразу.
    const copy=makeEl('span','big hero-old',big.textContent);
    copy.setAttribute('aria-hidden','true');
    copy.style.fontSize=getComputedStyle(big).fontSize;
    copy.style.top=big.offsetTop+'px';copy.style.left=big.offsetLeft+'px';
    big.parentElement.appendChild(copy);oldNumber=copy;
    const out=copy.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-.16em)'}],
      {duration:120,easing:'ease-out',fill:'forwards'});
    out.onfinish=()=>{copy.remove();if(oldNumber===copy)oldNumber=null;};
  }
  movePill();intro=false;tick();swapHero(78);
}

unitButtons.forEach(b=>b.onclick=()=>{
  const unit=b.dataset.u;
  if(finalPeriod&&S.mode==='left'){
    if(unit===finalUnit)return;
    finalUnit=unit;
  }else if(unit===S.unit||!preference({unit}))return;
  switchCounter();
});
$('big').onclick=()=>{
  finishHint('mode');
  if(!preference({mode:S.mode==='left'?'done':'left'}))return;
  switchCounter();
};
