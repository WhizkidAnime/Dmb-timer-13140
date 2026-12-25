// Ключ и формат копий v1 сохраняются. Служебные снимки не попадают в экспорт.
const KEY='dmb:v1',PREV_KEY=KEY+':previous',UNDO_KEY=KEY+':before-import',EXPORT_KEY=KEY+':export';
const MAX_PINS=2;
const DEF={start:'',end:'',events:[],unit:'days',mode:'left',theme:null,filter:'all',tab:'timer'};
const choices={unit:['days','weeks','months','hours','pct'],mode:['left','done'],
  theme:[null,'light','dark'],filter:['all','month','trad','mine'],tab:['timer','events']};
function validDate(s){
  return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&K(P(s))===s;
}
function checkedState(raw){
  if(!raw||!validDate(raw.start)||!validDate(raw.end)||raw.start>=raw.end||!Array.isArray(raw.events))return null;
  const state={...DEF,start:raw.start,end:raw.end,events:[]};
  for(const [key,allowed] of Object.entries(choices)){
    if(!(key in raw))continue;
    if(!allowed.includes(raw[key]))return null;
    state[key]=raw[key];
  }
  const ids=new Set();
  for(const e of raw.events){
    if(!e||!validDate(e.date)||typeof e.title!=='string'||!e.title.trim()||e.title.length>60)return null;
    if(typeof e.id!=='string'||!e.id.trim()||ids.has(e.id))return null;
    ids.add(e.id);
    state.events.push({id:e.id,title:e.title,date:e.date});
  }
  // В старых копиях v1 закреплений нет. Метки не заменяют сами события.
  if(Array.isArray(raw.pins)){
    const pins=raw.pins.filter(key=>typeof key==='string'&&
      (key.startsWith('mine:')?ids.has(key.slice(5)):/^(trad:[a-z0-9-]+|month:(?:left-)?\d+)$/.test(key)));
    state.pins=[...new Set(pins)].slice(0,MAX_PINS);
  }
  return state;
}
function readLocal(key){
  try{return localStorage.getItem(key);}catch{return null;}
}
function parseState(text){
  try{return checkedState(JSON.parse(text));}catch{return null;}
}
function writeLocal(key,value){
  try{
    if(value===null)localStorage.removeItem(key);
    else localStorage.setItem(key,value);
    return localStorage.getItem(key)===value;
  }catch{return false;}
}
const storageError='Не удалось сохранить изменения. Проверь свободное место и доступ к хранилищу.';
let loadWarning='';
function load(){
  const raw=readLocal(KEY),current=parseState(raw);
  if(current)return current;
  const previous=parseState(readLocal(PREV_KEY))||parseState(readLocal(UNDO_KEY));
  if(previous){
    loadWarning='Открыта предыдущая копия. Проверь даты и события.';
    return previous;
  }
  if(raw!==null)loadWarning='Не удалось прочитать данные. Восстанови копию или укажи даты заново.';
  return {...DEF,events:[]};
}
let S=load();

// Сначала записываем снимок и новое состояние. При отказе интерфейс остаётся прежним.
function commit(next,action='edit',errorId){
  const before=action!=='preference'&&S.start?JSON.stringify(S):null;
  const changes=[];
  if(action==='reset')changes.push([PREV_KEY,null],[UNDO_KEY,null],[EXPORT_KEY,null]);
  else{
    if(before)changes.push([PREV_KEY,before]);
    if(action==='import')changes.push([UNDO_KEY,before]);
    if(action==='undo')changes.push([UNDO_KEY,null]);
  }
  changes.push([KEY,action==='reset'?null:JSON.stringify(next)]);
  const rollback=[];
  try{
    for(const [key,value] of changes){
      // Не принимаем ошибку чтения за отсутствие исходной записи.
      const old=localStorage.getItem(key);
      if(old===value)continue;
      rollback.push([key,old]);
      if(!writeLocal(key,value))throw new Error(storageError);
    }
  }catch{
    for(const [k,v] of rollback.reverse())writeLocal(k,v);
    if(errorId)setText(errorId,storageError);
    else toast(storageError);
    return false;
  }
  S=next;
  return true;
}
function preference(patch){return commit({...S,...patch},'preference');}

function exportInfo(){
  const last=readLocal(EXPORT_KEY);
  setText('lastExport',last?'Последний экспорт на устройстве: '+last:'');
}
function markExport(){
  const stamp=new Date().toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
  if(writeLocal(EXPORT_KEY,stamp))exportInfo();
  setText('backupInfo','Копия передана для экспорта. Проверь, что файл сохранён.');
}
$('exportBtn').onclick=async()=>{
  const data=JSON.stringify({app:'dmb',version:1,saved:new Date().toISOString(),state:S},null,2);
  const name='dmb-backup-'+K(new Date())+'.json';
  try{
    const file=new File([data],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],title:'Копия ДМБ'});markExport();return;
    }
  }catch(e){if(e&&e.name==='AbortError')return;}
  try{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;
    $('dlgDates').appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    markExport();
  }catch{setText('backupInfo','Не удалось экспортировать копию. Попробуй ещё раз.');}
};
function replaceState(state,action){
  const count=outsideCount(state);
  const message=action==='undo'?'Вернуться к данным до восстановления? Изменения после него будут потеряны.':
    'Восстановить копию?'+(S.start?' Текущие даты и события будут заменены.':'');
  const summary=fd(P(state.start))+' — '+fd(P(state.end))+'. Событий: '+state.events.length+'.';
  if(!confirm([message,summary,rangeWarning(count)].filter(Boolean).join('\n\n')))return;
  if(!commit(state,action,'backupInfo'))return;
  activateState();
  toast(action==='undo'?'Восстановление отменено':'Данные восстановлены');
}
$('undoImport').onclick=()=>{
  const previous=parseState(readLocal(UNDO_KEY));
  if(previous)replaceState(previous,'undo');
  else setText('backupInfo','Предыдущая копия недоступна.');
};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const session=datesSession;
  let state;
  try{
    const j=JSON.parse(await f.text());
    if(j&&j.app==='dmb'&&j.version===1)state=checkedState(j.state);
  }catch{}
  if(session!==datesSession||!$('dlgDates').open||$('dlgDates').classList.contains('closing'))return;
  if(!state){setText('backupInfo','Не удалось прочитать копию ДМБ. Данные не изменены.');return;}
  replaceState(state,'import');
};
