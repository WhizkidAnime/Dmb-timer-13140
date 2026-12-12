/* ---------- Этапы ---------- */
function milestones(){
  const T=dayDiff(start,end),L=[];
  const add=(t,date,kind,desc,origin)=>{if(date>=start&&date<=end)L.push({t,date,kind,desc,origin});};
  const fs=n=>addD(start,n),be=n=>addD(end,-n);
  for(let m=1;;m++){const d=new Date(start.getFullYear(),start.getMonth()+m,start.getDate());if(d>=end)break;
    add(m+' '+pl(m,'месяц','месяца','месяцев')+' службы',d,'month','Ровно '+m+' '+pl(m,'месяц','месяца','месяцев')+' с начала службы.');}
  add('Сто дней службы',fs(100),'trad','Первая сотня дней позади. По традиции в этот день меняют бляху на ремне.');
  add('Малые топорики',fs(77),'trad','77 дней службы позади. В некоторых списках их называют «звенящие топорики». Малые даты обычно считают от начала службы, большие — до её конца.','Скорее всего, от вида числа: семёрки похожи на топорики.');
  add('Малые матрёшки',fs(88),'trad','88 дней службы позади. Малые матрёшки считают от начала службы, большие — до дома.','Скорее всего, от вида числа: восьмёрки похожи на матрёшек.');
  add('Малый заборчик',fs(111),'trad','111 дней службы позади. Большой заборчик будет, когда до дома останется 111 дней.','Скорее всего, от вида числа: три единицы похожи на штакетины забора.');
  add('Гуси-лебеди',be(222),'trad','222 дня до дома. Эту дату отмечают дважды: когда до дома 222 дня и когда отслужено 222 дня.','Скорее всего, от вида числа: двойки похожи на силуэты плывущих птиц.');
  add('Гуси-лебеди, отслужено',fs(222),'trad','222 дня службы позади. Вторые гуси-лебеди: первые были, когда до дома оставалось 222 дня.','Скорее всего, от вида числа: двойки похожи на силуэты плывущих птиц.');
  add('Четверть службы',fs(Math.round(T*.25)),'trad','Позади четверть срока.');
  add('300 дней до дома',be(300),'trad','Обратный отсчёт пошёл на сотни.');
  add('Малая розетка',be(220),'trad','220 дней до дома. У розеток счёт наоборот, чем у заборчиков: малая считается до дома, большая от начала службы. В некоторых списках малую розетку отмечают за 200 дней.','Скорее всего, от напряжения в бытовой розетке: 220 вольт.');
  add('200 дней до дома',be(200),'trad','Осталось двести дней.');
  add('Экватор',fs(Math.round(T*.5)),'trad','Половина службы позади.','Как пересечение экватора: середина пути.');
  add('200 дней службы',fs(200),'trad','Двести дней службы позади.');
  add('Большая розетка',fs(220),'trad','220 дней службы позади. Малая розетка была, когда до дома оставалось 220 дней.','Скорее всего, от напряжения в бытовой розетке: 220 вольт.');
  add('Три четверти службы',fs(Math.round(T*.75)),'trad','Осталась последняя четверть.');
  add('Большой заборчик',be(111),'trad','111 дней до дома. Малый заборчик был на 111-й день службы.','Скорее всего, от вида числа: три единицы похожи на штакетины забора.');
  add('Большие матрёшки',be(88),'trad','88 дней до дома.','Скорее всего, от вида числа: восьмёрки похожи на матрёшек.');
  add('Большие топорики',be(77),'trad','77 дней до дома.','Скорее всего, от вида числа: семёрки похожи на топорики.');
  add('Сто дней до дома',be(100),'trad','Стодневка, одна из главных армейских дат. По традиции дембеля с этого времени отказываются от масла.','Классическая стодневка — «сто дней до приказа»: за 100 дней до приказа министра обороны об увольнении. Здесь она посчитана как 100 дней до даты дембеля, потому что дата приказа приложению неизвестна.');
  add('300 дней службы',fs(300),'trad','Триста дней службы позади.');
  add('Полтинник',be(50),'trad','50 дней до дома. По армейской присказке пора ставить водку в холодильник.','«Полтинник» в разговорной речи — пятьдесят.');
  add('30 дней до дома',be(30),'trad','До дембеля осталось ровно 30 дней.');
  add('Дембельская пачка',be(20),'trad','20 дней до дома. Пачку сигарет подписывают по дням и выкуривают по одной за вечер, чтобы последняя пришлась на день дембеля. Некурящие делают то же с коробкой конфет. Иногда такую пачку дембелю оформляют младшие сослуживцы.','В пачке 20 сигарет, по одной на каждый оставшийся день.');
  add('Космос',be(10),'trad','10 дней до дома.','Возможно, отсылка к обратному отсчёту перед стартом ракеты: 10, 9, 8…');
  add('Неделя до дома',be(7),'trad','Последняя неделя.');
  const SV='Три последних дня — три сигнала светофора: красный за 3 дня, жёлтый за 2, зелёный за 1. Зелёный значит, что дорога домой открыта.';
  add('Светофор: красный',be(3),'trad','3 дня до дома.',SV);
  add('Светофор: жёлтый',be(2),'trad','2 дня до дома.',SV);
  add('Светофор: зелёный',be(1),'trad','Последний день. Завтра домой.',SV);
  for(let y=start.getFullYear()+1;y<=end.getFullYear();y++){const d=new Date(y,0,1);if(d>start&&d<end)add('Новый год '+y,d,'trad','Новый год в армии.');}
  add('Дембель',end,'trad','Служба окончена. Домой.');
  S.events.forEach(e=>{if(e.date>=S.start&&e.date<=S.end)L.push({t:e.title,date:P(e.date),kind:'mine',id:e.id,desc:'Твоё событие.'});});
  return L.sort((a,b)=>a.date-b.date||(a.kind==='month')-(b.kind==='month'));
}

function renderNext(now=new Date()){
  const c=$('nextCard');
  let diff,n;
  for(const m of MSL){diff=dayDiff(now,m.date);if(diff>=0){n=m;break;}}
  if(!n){c.hidden=true;return;}
  c.hidden=false;c.innerHTML='';
  const sm=makeEl('small',null,'Следующее событие');
  const row=makeEl('div','nrow');
  row.append(makeEl('strong',null,n.t),makeEl('span','r',rel(diff)));
  c.append(sm,row);c.onclick=()=>openEvent(n);
}

/* ---------- События ---------- */
function renderChips(){chipButtons.forEach(c=>c.setAttribute('aria-pressed',c.dataset.f===S.filter));}
chipButtons.forEach(c=>c.onclick=()=>{if(S.filter===c.dataset.f)return;if(!preference({filter:c.dataset.f}))return;renderChips();renderTL(true);$('tlScroll').scrollTop=0;});
$('pastBtn').onclick=()=>{showPast=!showPast;renderTL(true);};

// При запуске на вкладке таймера откладываем создание строк до первого показа.
let timelinePending=false;
function refreshTimeline(now){
  timelinePending=$('p-events').hidden;
  if(!timelinePending)renderTL(false,undefined,now);
}
function renderTL(animate,flashId,now=new Date()){
  timelinePending=false;
  const ol=$('tl');ol.innerHTML='';
  const shown=[];
  let pastCount=0;
  for(const m of MSL){
    if(S.filter!=='all'&&m.kind!==S.filter)continue;
    const diff=dayDiff(now,m.date);
    if(diff<0)pastCount++;
    if(showPast||diff>=0)shown.push({m,diff});
  }
  $('pastBtn').hidden=!pastCount;
  setText('pastBtn',showPast?'Скрыть пройденные':'Показать пройденные ('+pastCount+')');
  if(!shown.length){const p=makeEl('li','empty',S.filter==='mine'?'Своих событий пока нет. Добавь присягу, отпуск или день рождения.':'Все события в этом разделе позади.');
    p.style.border='0';ol.appendChild(p);return;}
  const fragment=document.createDocumentFragment();
  let nextMarked=false,flashEl=null;
  shown.forEach(({m,diff},idx)=>{
    const li=document.createElement('li');
    if(diff<0)li.classList.add('past');else if(!nextMarked){li.classList.add('next');nextMarked=true;}
    if(animate&&!reduced&&idx<14){li.classList.add('in');li.style.animationDelay=idx*26+'ms';}
    if(flashId&&m.id===flashId){li.classList.add('flash');flashEl=li;}
    const b=makeEl('button','row');
    const t=makeEl('div','t',m.t),d=makeEl('div','d',fd(m.date));
    const s=makeEl('div','s',diff<0?'позади':rel(diff));
    b.append(t,d,s);b.onclick=()=>openEvent(m);
    li.appendChild(b);fragment.appendChild(li);
  });
  ol.appendChild(fragment);
  if(flashEl)flashEl.scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'});
}

let curEv=null;
function openEvent(m){
  setText('delErr','');curEv=m;const diff=dayDiff(new Date(),m.date);
  $('hEv').textContent=m.t;
  $('evMeta').textContent=fd(m.date)+', день '+(dayDiff(start,m.date)+1)+' из '+totalDays;
  $('evCount').textContent=diff===0?'Сегодня':nf.format(Math.abs(diff));
  $('evCountCap').textContent=diff===0?'':diff>0?pl(diff,'день','дня','дней')+(isOne(diff)?' остался':' осталось'):pl(-diff,'день','дня','дней')+' назад';
  $('evDesc').textContent=m.desc||'';
  $('evOrigin').hidden=!m.origin;$('evOriginT').textContent=m.origin||'';
  $('evDel').hidden=!m.id;$('evDel').classList.remove('armed');$('evDel').textContent='Удалить событие';
  openSheet($('dlgEv'));
}
$('evDel').onclick=()=>{const b=$('evDel');
  if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Нажми ещё раз, чтобы удалить';return;}
  if(!commit({...S,events:S.events.filter(e=>e.id!==curEv.id)},'edit','delErr'))return;
  MSL=milestones();renderTL(false);renderNext();
  closeSheet($('dlgEv'));toast('Событие удалено');};

$('addBtn').onclick=()=>{$('evT').value='';$('evD').value='';$('addErr').textContent='';openSheet($('dlgAdd'));};
$('evAdd').onclick=()=>{
  const t=$('evT').value.trim(),d=readDate($('evD'));
  if(!t){setText('addErr','Укажи название события.');return;}
  if(!d){setText('addErr','Проверь дату события. Формат ДД.ММ.ГГГГ.');return;}
  const date=P(d);
  if(date<start||date>end){$('addErr').textContent='Дата должна быть в пределах службы: '+fd(start)+' – '+fd(end);return;}
  const id=Date.now().toString(36);
  const filter=S.filter==='all'?'all':'mine';
  if(!commit({...S,filter,events:[...S.events,{id,title:t,date:d}]},'edit','addErr'))return;
  MSL=milestones();renderChips();
  if(dayDiff(new Date(),date)<0)showPast=true;
  closeSheet($('dlgAdd'));
  if(S.tab!=='events')showTab('events',true);
  renderTL(false,id);renderNext();
  toast('Событие добавлено');
};

