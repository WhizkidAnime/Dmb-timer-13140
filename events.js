/* ---------- Этапы ---------- */
// Общий календарь для списка событий и поздравлений. Два независимых ряда:
// от начала службы вперёд и от даты дембеля назад, без пересчёта по 30 дням.
// Если в целевом месяце нет исходного числа, берём его последний день.
function calendarMonthAt(date,offset){
  const d=new Date(date.getFullYear(),date.getMonth()+offset,1);
  const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  return new Date(d.getFullYear(),d.getMonth(),Math.min(date.getDate(),last));
}
function monthRemainingText(n){
  return 'До дома '+(isOne(n)?'остался ':'осталось ')+n+' '+pl(n,'месяц','месяца','месяцев')+'.';
}
function monthlyMilestones(first,last){
  const list=[];
  const months=n=>n+' '+pl(n,'месяц','месяца','месяцев');
  for(let n=1;;n++){
    const date=calendarMonthAt(first,n);
    if(date>last)break;
    list.push({key:'month:'+n,t:months(n)+' службы',date,kind:'month',
      desc:'Ровно '+months(n)+' с начала службы.',amount:n,left:false});
  }
  for(let n=1;;n++){
    const date=calendarMonthAt(last,-n);
    if(date<first)break;
    const t=n===1?'Календарный месяц до дома':months(n)+' до дома';
    const desc=n===1?'Последний календарный месяц. Дом уже близко.':n===6?'Полгода до дома. Ещё один важный рубеж.':n===12?'Год до возвращения домой.':'Ещё один месяц позади. Дом становится ближе.';
    list.push({key:'month:left-'+n,t,date,kind:'month',desc,amount:n,left:true});
  }
  // Совпадение определяем по фактической календарной дате, включая 29–31.
  // Основной ключ — отслуженные месяцы; старый ключ «до дома» остаётся псевдонимом.
  const served=new Map(list.filter(m=>!m.left).map(m=>[K(m.date),m]));
  return list.filter(m=>{
    if(!m.left)return true;
    const match=served.get(K(m.date));
    if(!match)return true;
    match.remaining={key:m.key,amount:m.amount};
    match.subtitle=monthRemainingText(m.amount);
    match.desc+=' '+match.subtitle;
    return false;
  });
}
function milestones(){
  const T=dayDiff(start,end),L=monthlyMilestones(start,end);
  const add=(key,t,date,kind,desc,origin)=>{if(date>=start&&date<=end)L.push({key:kind+':'+key,t,date,kind,desc,origin});};
  const fs=n=>addD(start,n),be=n=>addD(end,-n);
  add('served100','Сто дней службы',fs(100),'trad','Первая сотня дней позади. По традиции в этот день меняют бляху на ремне.');
  add('axes77','Малые топорики',fs(77),'trad','77 дней службы позади. В некоторых списках их называют «звенящие топорики». Малые даты обычно считают от начала службы, большие — до её конца.','Скорее всего, от вида числа: семёрки похожи на топорики.');
  add('dolls88','Малые матрёшки',fs(88),'trad','88 дней службы позади. Малые матрёшки считают от начала службы, большие — до дома.','Скорее всего, от вида числа: восьмёрки похожи на матрёшек.');
  add('fence111','Малый заборчик',fs(111),'trad','111 дней службы позади. Большой заборчик будет, когда до дома останется 111 дней.','Скорее всего, от вида числа: три единицы похожи на штакетины забора.');
  add('geese-left','Гуси-лебеди',be(222),'trad','222 дня до дома. Эту дату отмечают дважды: когда до дома 222 дня и когда отслужено 222 дня.','Скорее всего, от вида числа: двойки похожи на силуэты плывущих птиц.');
  add('geese-done','Гуси-лебеди, отслужено',fs(222),'trad','222 дня службы позади. Вторые гуси-лебеди: первые были, когда до дома оставалось 222 дня.','Скорее всего, от вида числа: двойки похожи на силуэты плывущих птиц.');
  add('quarter','Четверть службы',fs(Math.round(T*.25)),'trad','Позади четверть срока.');
  add('left300','300 дней до дома',be(300),'trad','Обратный отсчёт пошёл на сотни.');
  add('socket220','Малая розетка',be(220),'trad','220 дней до дома. У розеток счёт наоборот, чем у заборчиков: малая считается до дома, большая от начала службы. В некоторых списках малую розетку отмечают за 200 дней.','Скорее всего, от напряжения в бытовой розетке: 220 вольт.');
  add('left200','200 дней до дома',be(200),'trad','Осталось двести дней.');
  add('half','Экватор',fs(Math.round(T*.5)),'trad','Половина службы позади.','Как пересечение экватора: середина пути.');
  add('served200','200 дней службы',fs(200),'trad','Двести дней службы позади.');
  add('socket220-done','Большая розетка',fs(220),'trad','220 дней службы позади. Малая розетка была, когда до дома оставалось 220 дней.','Скорее всего, от напряжения в бытовой розетке: 220 вольт.');
  add('three-quarters','Три четверти службы',fs(Math.round(T*.75)),'trad','Осталась последняя четверть.');
  add('fence111-left','Большой заборчик',be(111),'trad','111 дней до дома. Малый заборчик был на 111-й день службы.','Скорее всего, от вида числа: три единицы похожи на штакетины забора.');
  add('dolls88-left','Большие матрёшки',be(88),'trad','88 дней до дома.','Скорее всего, от вида числа: восьмёрки похожи на матрёшек.');
  add('axes77-left','Большие топорики',be(77),'trad','77 дней до дома.','Скорее всего, от вида числа: семёрки похожи на топорики.');
  add('left100','Сто дней до дома',be(100),'trad','Стодневка, одна из главных армейских дат. По традиции дембеля с этого времени отказываются от масла.','Классическая стодневка — «сто дней до приказа»: за 100 дней до приказа министра обороны об увольнении. Здесь она посчитана как 100 дней до даты дембеля, потому что дата приказа приложению неизвестна.');
  add('served300','300 дней службы',fs(300),'trad','Триста дней службы позади.');
  add('left50','Полтинник',be(50),'trad','50 дней до дома. По армейской присказке пора ставить водку в холодильник.','«Полтинник» в разговорной речи — пятьдесят.');
  add('left30','30 дней до дома',be(30),'trad','До дембеля осталось ровно 30 дней.');
  add('pack','Дембельская пачка',be(20),'trad','20 дней до дома. Пачку сигарет подписывают по дням и выкуривают по одной за вечер, чтобы последняя пришлась на день дембеля. Некурящие делают то же с коробкой конфет. Иногда такую пачку дембелю оформляют младшие сослуживцы.','В пачке 20 сигарет, по одной на каждый оставшийся день.');
  add('space','Космос',be(10),'trad','10 дней до дома.','Возможно, отсылка к обратному отсчёту перед стартом ракеты: 10, 9, 8…');
  add('week','Неделя до дома',be(7),'trad','Последняя неделя.');
  const SV='Три последних дня — три сигнала светофора: красный за 3 дня, жёлтый за 2, зелёный за 1. Зелёный значит, что дорога домой открыта.';
  add('red','Светофор: красный',be(3),'trad','3 дня до дома.',SV);
  add('yellow','Светофор: жёлтый',be(2),'trad','2 дня до дома.',SV);
  add('green','Светофор: зелёный',be(1),'trad','Последний день. Завтра домой.',SV);
  for(let y=start.getFullYear()+1;y<=end.getFullYear();y++){const d=new Date(y,0,1);if(d>start&&d<end)add('year-'+y,'Новый год '+y,d,'trad','Новый год в армии.');}
  add('end','Дембель',end,'trad','Служба окончена. Домой.');
  S.events.forEach(e=>{if(e.date>=S.start&&e.date<=S.end)L.push({key:'mine:'+e.id,t:e.title,date:P(e.date),kind:'mine',id:e.id,desc:'Твоё событие.'});});
  for(const m of L)m.time=m.date.getTime();
  return L.sort((a,b)=>a.time-b.time||(a.kind==='month')-(b.kind==='month'));
}

// Для личных событий используем ID, для расчётных — постоянный ключ.
function matchesEventKey(m,key){return m.key===key||m.remaining?.key===key;}
function pinned(m){return (S.pins||[]).some(key=>matchesEventKey(m,key));}
// События упорядочены по местной полуночи. Сегодняшние остаются до смены дня.
function firstUpcoming(today){
  let lo=0,hi=MSL.length;
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2);
    if(MSL[mid].time<today)lo=mid+1;
    else hi=mid;
  }
  return lo;
}
function activePins(now){
  return [...new Set((S.pins||[]).map(key=>MSL.find(m=>matchesEventKey(m,key)))
    .filter(m=>m&&dayDiff(now,m.date)>=0))];
}
function pinIcon(){
  const icon=makeEl('span','pin-icon');
  icon.setAttribute('aria-label','Закреплено');
  icon.setAttribute('role','img');
  return icon;
}
const eventSeconds=(m,now)=>Math.max(0,Math.ceil((m.time-now)/1000));
function eventTiming(m,now){
  const sec=eventSeconds(m,now);
  const days=Math.floor(sec/86400),hours=Math.floor(sec/3600)%24;
  const clock=p2(hours)+':'+mmss(sec*1000);
  return {days,clock};
}
let pinnedRows=[];
function renderNext(now=new Date()){
  const c=$('nextCard'),list=$('pinnedRows'),pins=activePins(now);
  const next=MSL[firstUpcoming(addD(now,0).getTime())];
  pinnedRows=[];
  c.replaceChildren();list.replaceChildren();
  $('homeEvents').hidden=c.hidden=!next;
  list.hidden=true;
  $('p-timer').classList.toggle('has-pins',pins.length>0);
  if(!next)return;
  const heading=makeEl('small',null,'Следующее событие');
  const row=makeEl('div','nrow'),when=makeEl('span','r');
  if(pins.includes(next)){
    heading.appendChild(pinIcon());
    pinnedRows.push({event:next,when});
  }else when.textContent=rel(dayDiff(now,next.date));
  row.append(makeEl('strong',null,next.t),when);
  c.append(heading,row);
  if(next.subtitle)c.appendChild(makeEl('small','month-subtitle',next.subtitle));
  c.onclick=()=>openEvent(next);
  for(const event of pins){
    if(event===next)continue;
    const button=makeEl('button','pin-row'),when=makeEl('span','pin-time');
    button.append(pinIcon(),makeEl('span','pin-name',event.t),when);
    button.onclick=()=>openEvent(event);
    list.appendChild(button);list.hidden=false;
    pinnedRows.push({event,when});
  }
  updatePins(now);
}
function updatePins(now){
  for(const row of pinnedRows){
    const {event,when}=row;
    const sec=eventSeconds(event,now),hours=Math.floor(sec/3600);
    // В длинном отсчёте подпись меняется только раз в час.
    if(hours>=24){
      if(row.hours===hours)continue;
      row.hours=hours;
      setClock(when,Math.floor(hours/24)+' д '+hours%24+' ч');
    }else{
      row.hours=null;
      setClock(when,sec?p2(hours)+':'+mmss(sec*1000):'Сегодня');
    }
  }
}

/* ---------- События ---------- */
function renderChips(){chipButtons.forEach(c=>c.setAttribute('aria-pressed',c.dataset.f===S.filter));}
chipButtons.forEach(c=>c.onclick=()=>{if(S.filter===c.dataset.f)return;if(!preference({filter:c.dataset.f}))return;renderChips();renderTL(true);$('tlScroll').scrollTop=0;});
$('pastBtn').onclick=()=>{showPast=!showPast;renderTL(true);};

// При запуске на вкладке таймера откладываем создание строк до первого показа.
let timelinePending=false;
const timelineTitles=new WeakMap();
function refreshTimeline(now){
  timelinePending=$('p-events').hidden;
  if(!timelinePending)renderTL(false,undefined,now);
}
function renderTL(animate,flashId,now=new Date()){
  timelinePending=false;
  const ol=$('tl'),fragment=document.createDocumentFragment();
  const today=addD(now,0).getTime(),first=firstUpcoming(today);
  const all=S.filter==='all';
  let pastCount=all?first:0,idx=0,nextMarked=false,flashEl=null;
  for(let i=all&&!showPast?first:0;i<MSL.length;i++){
    const m=MSL[i];
    if(!all&&m.kind!==S.filter)continue;
    if(i<first){
      if(!all)pastCount++;
      if(!showPast)continue;
    }
    const diff=Math.round((m.time-today)/DAY);
    const li=document.createElement('li');
    if(diff<0)li.classList.add('past');else if(!nextMarked){li.classList.add('next');nextMarked=true;}
    if(animate&&!reduced&&idx<14){li.classList.add('in');li.style.animationDelay=idx*26+'ms';}
    if(flashId&&m.id===flashId){li.classList.add('flash');flashEl=li;}
    const b=makeEl('button','row');
    const t=makeEl('div','t',m.t),d=makeEl('div','d',fd(m.date));
    const s=makeEl('div','s',diff<0?'позади':rel(diff));
    if(m.subtitle)t.appendChild(makeEl('span','month-subtitle',m.subtitle));
    timelineTitles.set(m,t);
    if(pinned(m)&&diff>=0)t.prepend(pinIcon());
    b.append(t,d,s);b.onclick=()=>openEvent(m);
    li.appendChild(b);fragment.appendChild(li);
    idx++;
  }
  $('pastBtn').hidden=!pastCount;
  setText('pastBtn',showPast?'Скрыть пройденные':'Показать пройденные ('+pastCount+')');
  if(!idx){
    const p=makeEl('li','empty',S.filter==='mine'?'Своих событий пока нет. Добавь присягу, отпуск или день рождения.':'Все события в этом разделе позади.');
    p.style.border='0';fragment.appendChild(p);
  }
  ol.replaceChildren(fragment);
  if(flashEl)flashEl.scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'});
}

let curEv=null;
function refreshEvent(now){
  const m=curEv,diff=dayDiff(now,m.date),tracked=diff>=0&&pinned(m);
  const full=!tracked&&diff>=0&&activePins(now).length>=MAX_PINS;
  $('evPin').hidden=diff<0||full;
  $('pinLimit').hidden=!full;
  $('evProgress').hidden=!tracked;
  $('evCount').classList.toggle('compact',tracked||diff===0);
  setText('evPin',tracked?'Открепить':'Закрепить на главном экране');
  if(tracked)updateEventTimer(now);
  else{
    setText('evCount',diff===0?'Сегодня':nf.format(Math.abs(diff)));
    setText('evCountCap',diff===0?'':diff>0?pl(diff,'день','дня','дней')+(isOne(diff)?' остался':' осталось'):pl(-diff,'день','дня','дней')+' назад');
  }
}
function updateEventTimer(now){
  const {days,clock}=eventTiming(curEv,now),date=curEv.date;
  const pct=now>=date?100:now<=start?0:Math.min(99.99,(now-start)/(date-start)*100);
  setClock($('evCount'),now>=date?'Сегодня':days?nf.format(days):clock);
  setClock($('evCountCap'),now>=date?'':days?pl(days,'день','дня','дней')+' и '+clock+' до события':'до события');
  const percent=pct.toFixed(2),width=Number(percent)+'%';
  if($('evFill').style.width!==width)$('evFill').style.width=width;
  setText('evPercent',percent.replace('.',',')+' %');
}
function openEvent(m){
  setText('delErr','');curEv=m;
  $('hEv').textContent=m.t;
  $('evMeta').textContent=fd(m.date)+', день '+(dayDiff(start,m.date)+1)+' из '+totalDays;
  refreshEvent(new Date());
  $('evDesc').textContent=m.desc||'';
  $('evOrigin').hidden=!m.origin;$('evOriginT').textContent=m.origin||'';
  $('evDel').hidden=!m.id;$('evDel').classList.remove('armed');$('evDel').textContent='Удалить событие';
  openSheet($('dlgEv'));
}
$('evPin').onclick=()=>{
  if(!canDismiss($('dlgEv')))return;
  const now=new Date(),key=curEv.key;
  // Сохраняем исходную метку старых закреплений, даже если два события совпали.
  const keys=activePins(now).map(m=>S.pins.find(k=>matchesEventKey(m,k)));
  const remove=keys.some(k=>matchesEventKey(curEv,k));
  if(dayDiff(now,curEv.date)<0||(!remove&&keys.length>=MAX_PINS)){refreshEvent(now);return;}
  const pins=remove?keys.filter(k=>!matchesEventKey(curEv,k)):[...keys,key];
  if(!commit({...S,pins},'edit','delErr'))return;
  setText('delErr','');
  $('evDel').classList.remove('armed');setText('evDel','Удалить событие');
  refreshEvent(now);renderNext(now);
  const title=timelineTitles.get(curEv);
  if(title?.isConnected){
    if(remove)title.querySelector('.pin-icon')?.remove();
    else title.prepend(pinIcon());
  }
};
$('evDel').onclick=()=>{
  if(!canDismiss($('dlgEv')))return;
  const b=$('evDel');
  if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Нажми ещё раз, чтобы удалить';return;}
  const next={...S,events:S.events.filter(e=>e.id!==curEv.id)};
  if(S.pins)next.pins=S.pins.filter(key=>key!==curEv.key);
  if(!commit(next,'edit','delErr'))return;
  MSL=MSL.filter(m=>m.key!==curEv.key);refreshTimeline(new Date());renderNext();
  closeSheet($('dlgEv'));toast('Событие удалено');};

$('addBtn').onclick=()=>{$('evT').value='';$('evD').value='';$('addErr').textContent='';openSheet($('dlgAdd'));};
$('evAdd').onclick=()=>{
  if(!canDismiss($('dlgAdd')))return;
  const t=$('evT').value.trim(),d=readDate($('evD'));
  if(!t){setText('addErr','Укажи название события.');return;}
  if(!d){setText('addErr','Проверь дату события. Формат ДД.ММ.ГГГГ.');return;}
  const date=P(d);
  if(date<start||date>end){$('addErr').textContent='Дата должна быть в пределах службы: '+fd(start)+' – '+fd(end);return;}
  const stamp=Date.now().toString(36);
  let id=stamp,seq=0;
  while(S.events.some(e=>e.id===id))id=stamp+'-'+(++seq);
  const filter=S.filter==='all'?'all':'mine';
  if(!commit({...S,filter,events:[...S.events,{id,title:t,date:d}]},'edit','addErr'))return;
  MSL=milestones();renderChips();
  if(dayDiff(new Date(),date)<0)showPast=true;
  closeSheet($('dlgAdd'));
  if(S.tab!=='events')showTab('events',true);
  renderTL(false,id);renderNext();
  toast('Событие добавлено');
};

