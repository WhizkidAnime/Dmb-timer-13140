// Состояние, localStorage и резервные копии.
const KEY='dmb:v1';
const DEF={start:'2026-04-24',end:'2027-04-23',events:[],unit:'days',mode:'left',theme:null,filter:'all',tab:'timer'};
const clone=o=>JSON.parse(JSON.stringify(o));
function load(){try{const r=localStorage.getItem(KEY);if(r)return Object.assign(clone(DEF),JSON.parse(r));}catch(e){}return clone(DEF);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
let S=load();

/* ---------- Резервная копия ---------- */
$('exportBtn').onclick=async()=>{
  const data=JSON.stringify({app:'dmb',version:1,saved:new Date().toISOString(),state:S},null,2);
  const name='dmb-backup-'+K(new Date())+'.json';
  try{
    const file=new File([data],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Копия ДМБ'});toast('Копия сохранена');return;}
  }catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
  toast('Копия сохранена');
};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const j=JSON.parse(await f.text()),st=j&&j.state;
    if(!st||!/^\d{4}-\d{2}-\d{2}$/.test(st.start)||!/^\d{4}-\d{2}-\d{2}$/.test(st.end))throw 0;
    S=Object.assign(clone(DEF),st);save();applyTheme();closeSheet($('dlgDates'));setup();showTab(S.tab,false);toast('Данные восстановлены');
  }catch(err){$('datesErr').textContent='Файл не похож на копию ДМБ-таймера';}
};

