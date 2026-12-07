// Общие утилиты, ссылки на DOM и состояние таймера.
const DAY=864e5;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

// Все элементы с ID существуют в исходной разметке; динамические строки ID не имеют.
const dom=new Map([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
const $=id=>dom.get(id)||document.getElementById(id);
const root=document.documentElement,app=document.querySelector('.app');
const tabButtons=[...$('tabs').querySelectorAll('button')];
const unitButtons=[...$('seg').querySelectorAll('button')];
const chipButtons=[...$('chips').querySelectorAll('.chip')];
const themeMeta=[...document.querySelectorAll('meta[name="theme-color"]')];
function setText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
function makeEl(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}
const P=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const K=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dayDiff=(a,b)=>Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/DAY);
const pl=(n,a,b,c)=>{n=Math.abs(Math.trunc(n))%100;const r=n%10;if(n>10&&n<20)return c;if(r>1&&r<5)return b;if(r===1)return a;return c;};
const nf=new Intl.NumberFormat('ru-RU');
const dn=n=>nf.format(n)+' '+pl(n,'день','дня','дней');
const isOne=n=>{n=Math.abs(Math.trunc(n))%100;return n%10===1&&n!==11;};
const ostalos=n=>isOne(n)?'Остался':'Осталось';
const proshlo=n=>isOne(n)?'Прошёл':'Прошло';
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const fd=d=>d.getDate()+' '+MG[d.getMonth()]+' '+d.getFullYear();
const p2=n=>String(n).padStart(2,'0');
const mmss=ms=>p2(Math.floor(ms%36e5/6e4))+':'+p2(Math.floor(ms%6e4/1e3));
const rel=diff=>diff===0?'сегодня':diff<0?dn(-diff)+' назад':'через '+dn(diff);

let start,end,totalDays,totalMs,lastDayKey='',showPast=false,intro=!reduced,MSL=[];

