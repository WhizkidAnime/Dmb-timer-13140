/* ---------- Особые даты ---------- */
// Отдельный ключ: не меняем формат состояния и резервной копии ДМБ.
const CELEBRATION_KEY='dmb:celebrations:v1';
let celebrationSeen=new Set();
try{
  const saved=JSON.parse(localStorage.getItem(CELEBRATION_KEY)||'[]');
  if(Array.isArray(saved))celebrationSeen=new Set(saved.filter(x=>typeof x==='string'));
}catch(e){}
const CE_PALETTES=[['#64748b','rgba(100,116,139,.23)'],['#64748b','rgba(100,116,139,.23)'],['#0d9488','rgba(13,148,136,.23)'],['#0284c7','rgba(2,132,199,.23)'],['#6366f1','rgba(99,102,241,.23)'],['#7c3aed','rgba(124,58,237,.23)'],['#2563eb','rgba(37,99,235,.23)'],['#0891b2','rgba(8,145,178,.23)'],['#059669','rgba(5,150,105,.23)'],['#ca8a04','rgba(202,138,4,.23)'],['#ea580c','rgba(234,88,12,.23)'],['#db2777','rgba(219,39,119,.23)'],['#16a34a','rgba(22,163,74,.23)']];
const ceEvent=(kind,title,number,desc,palette,priority,extra={})=>({kind,title,number:String(number),desc,palette,priority,...extra});
function ceMonth(m){
  const n=m.amount;
  const title=m.left?m.t:m.t+' позади';
  // У совпавших месяцев — число отслуженных месяцев и остаток текстом.
  return ceEvent('month',title,n,m.subtitle||m.desc,CE_PALETTES[Math.min(n,12)],
    m.left?80:81,{amount:n,secondary:m.subtitle||''});
}
function ceProgress(n){
  const titles={25:'Четверть службы',50:'Экватор',75:'Три четверти службы',90:'90% службы позади'};
  return ceEvent('progress',titles[n],n+'%',n===50?'Половина пути пройдена.':n===90?'Осталась последняя десятая часть пути.':'Ещё один рубеж пройден.', ['#0d9488','rgba(13,148,136,.25)'],70,{amount:n});
}
function ceRound(n,left){
  const title=left?(n===100?'Стодневка':n===50?'Полтинник':n===20?'Дембельская пачка':n+' дней до дома'):n+' дней службы';
  return ceEvent('round',title,n,dn(n)+(left?' до дома.':' службы позади.'),['#d97706','rgba(217,119,6,.22)'],left&&(n===100||n===50)?90:60);
}
function ceTraffic(n){
  const names={3:'Красный',2:'Жёлтый',1:'Зелёный'};
  const palettes={3:['#ef4444','rgba(239,68,68,.24)'],2:['#eab308','rgba(234,179,8,.24)'],1:['#22c55e','rgba(34,197,94,.24)']};
  return ceEvent('traffic','Светофор: '+names[n],n,n===1?'Последний день. Завтра домой!':dn(n)+' до дома.',palettes[n],110,{amount:n});
}
const ceSpace=()=>ceEvent('space','Космос','10','Начался финальный обратный отсчёт.',['#818cf8','rgba(129,140,248,.26)'],100);
const ceWeek=()=>ceEvent('week','Последняя неделя','7','Семь дней до дома.',['#0891b2','rgba(8,145,178,.24)'],100);
const ceFinal=()=>ceEvent('final','С дембелем!','ДМБ','Служба окончена. Ты дома.',['#16a34a','rgba(22,163,74,.24)'],120);
const ceNewYear=()=>ceEvent('snow','С Новым годом!','01.01','Пусть этот год приблизит возвращение домой.',['#38bdf8','rgba(56,189,248,.23)'],65);
function buildCelebrations(first,last){
  const plan=new Map(),length=dayDiff(first,last);
  if(!Number.isFinite(length)||length<=0)return plan;
  const add=(date,event)=>{
    if(date<first||date>last)return;
    const k=K(date),list=plan.get(k)||[];
    list.push(event);plan.set(k,list);
  };
  for(const m of monthlyMilestones(first,last))add(m.date,ceMonth(m));
  for(const n of [25,50,75,90])add(addD(first,Math.round(length*n/100)),ceProgress(n));
  for(const n of [100,200,300])add(addD(first,n),ceRound(n,false));
  for(const n of [300,200,100,50,20])add(addD(last,-n),ceRound(n,true));
  add(addD(last,-10),ceSpace());add(addD(last,-7),ceWeek());
  for(const n of [3,2,1])add(addD(last,-n),ceTraffic(n));
  add(last,ceFinal());
  for(let y=first.getFullYear()+1;y<=last.getFullYear();y++){
    const d=new Date(y,0,1);if(d>first&&d<last)add(d,ceNewYear());
  }
  for(const list of plan.values())list.sort((a,b)=>b.priority-a.priority);
  return plan;
}
// Объединяем только месяцы и проценты, максимум 2 календарных дня
// между первым и последним событием. Длинные цепочки не склеиваются.
const isRelatedCelebration=e=>e.kind==='month'||e.kind==='progress';
function buildCelebrationGroups(plan){
  const groups=new Map();
  const days=[...plan.keys()].filter(day=>plan.get(day).some(isRelatedCelebration)).sort();
  let group=[];
  for(const day of days){
    if(!group.length||dayDiff(P(group[0]),P(day))>2)group=[];
    group.push(day);groups.set(day,group);
  }
  return groups;
}
let celebrationPlan=new Map(),celebrationGroups=new Map();
const celebrationReadyAt=performance.now()+1500;
function fxEl(cls,parent,vars={},text){
  const el=makeEl('span',cls,text);
  for(const [k,v] of Object.entries(vars))el.style.setProperty(k,v);
  parent.appendChild(el);return el;
}
function drawCelebration(event){
  const d=$('dlgCelebrate'),visual=$('celebrateVisual');
  d.style.setProperty('--fx',event.palette[0]);d.style.setProperty('--fx-glow',event.palette[1]);
  visual.dataset.kind=event.kind;visual.replaceChildren();
  const number=()=>fxEl('fx-number'+(event.number.length>3?' small':''),visual,{},event.number);
  if(event.kind==='traffic'){
    const signal=fxEl('fx-signal',visual);
    ['#ef4444','#eab308','#22c55e'].forEach((c,i)=>fxEl(i===3-event.amount?'active':'',signal,{'--lamp':c}));
    return;
  }
  if(event.kind==='month'){
    const ring=fxEl('fx-calendar',visual);
    for(let i=0;i<12;i++)fxEl(i<event.amount?'lit':'',ring,{'--angle':i*30+'deg','--delay':i*45+'ms'});
  }else if(event.kind==='progress'){
    fxEl('fx-ring',visual,{'--arc':event.amount+'%'});
  }else if(event.kind==='round'){
    fxEl('fx-burst',visual);
    for(let i=0;i<16;i++)fxEl('fx-ray',visual,{'--angle':i*22.5+'deg','--delay':i*22+'ms'});
  }else if(event.kind==='week'){
    const row=fxEl('fx-week',visual);
    for(let i=0;i<7;i++)fxEl('',row,{'--delay':i*100+'ms'});
  }else if(event.kind==='space'||event.kind==='snow'){
    for(let i=0;i<25;i++)fxEl('fx-star',visual,{'--x':((i*37+7)%96)+'%','--y':((i*29+11)%88+4)+'%','--size':(2+i%4)+'px','--delay':i%9*70+'ms'});
  }else if(event.kind==='final'&&!reduced){
    const colors=['#16a34a','#f59e0b','#38bdf8','#ec4899','#8b5cf6'];
    for(let i=0;i<36;i++)fxEl('fx-confetti',visual,{'--x':((i*29+3)%98)+'%','--size':(4+i%4)+'px','--particle':colors[i%colors.length],'--delay':i%12*80+'ms','--drift':((i%7)-3)*11+'px','--spin':(160+i%9*85)+'deg'});
  }
  number();
}
function celebrationDayLabel(date,day){
  const d=P(date),diff=dayDiff(P(day),d);
  if(diff===0)return 'Сегодня';
  if(diff===-1)return 'Вчера';
  if(diff===1)return 'Завтра';
  return d.getDate()+' '+MG[d.getMonth()];
}
function renderCelebration(events,related,day){
  const event=events[0];drawCelebration(event);
  setText('celebrateEyebrow','Особая дата · '+fd(P(day)));
  setText('celebrateTitle',event.title);setText('celebrateDesc',event.desc);
  const extra=$('celebrateExtra');
  const entries=[...events.slice(1).map(e=>({event:e,date:day})),...related]
    .sort((a,b)=>a.date.localeCompare(b.date)||b.event.priority-a.event.priority);
  extra.replaceChildren();
  for(const item of entries){
    const row=makeEl('div','ce-related');
    const when=makeEl('span','ce-when',celebrationDayLabel(item.date,day));
    const label=makeEl('span','ce-label',item.event.title);
    if(item.event.secondary)label.appendChild(makeEl('span','ce-secondary',item.event.secondary));
    row.appendChild(when);row.appendChild(label);extra.appendChild(row);
  }
  extra.hidden=!entries.length;
}
function showCelebration(events,related,day){
  const d=$('dlgCelebrate');if(d.open)return false;
  renderCelebration(events,related,day);
  try{d.showModal();lockBg(true);$('celebrateTitle').focus({preventScroll:true});}
  catch(e){if(d.open)d.close();lockBg(!!document.querySelector('dialog[open]'));return false;}
  return true;
}
function checkCelebration(day){
  const events=celebrationPlan.get(day);
  if(!events||document.hidden||intro||performance.now()<celebrationReadyAt)return;
  const prefix=S.start+'|'+S.end+'|',key=prefix+day;
  if(celebrationSeen.has(key)||document.querySelector('dialog[open]'))return;
  const group=celebrationGroups.get(day)||[];
  // Старый формат хранит реальный день показа. Любой уже показанный
  // день группы блокирует только её повтор, но не независимые особые даты.
  const groupSeen=group.some(date=>celebrationSeen.has(prefix+date));
  const today=groupSeen?events.filter(e=>!isRelatedCelebration(e)):events;
  if(!today.length)return;
  const related=groupSeen?[]:group.filter(date=>date!==day)
    .flatMap(date=>celebrationPlan.get(date).filter(isRelatedCelebration).map(event=>({date,event})));
  if(showCelebration(today,related,day)){
    celebrationSeen.add(key);
    try{localStorage.setItem(CELEBRATION_KEY,JSON.stringify([...celebrationSeen]));}catch(e){}
  }
}
$('celebrateClose').onclick=()=>$('dlgCelebrate').close();
$('dlgCelebrate').addEventListener('close',()=>{
  $('celebrateVisual').replaceChildren();lockBg(!!document.querySelector('dialog[open]'));
});
