/* ---------- Жидкая капсула ---------- */
const CAP_H=36,CAP_PAD=2.8,CAP_AMP=4.7;
const CAP_T=CAP_PAD,CAP_B=CAP_H-CAP_PAD,CAP_POINTS=[];
// Высота капсулы неизменна: вертикальные координаты и коэффициенты волны постоянны.
for(let y=CAP_T;y<=CAP_B+0.01;y+=1.1){
  CAP_POINTS.push({y:y.toFixed(2),a:y/3.6,b:y/1.6,n:(y-(CAP_T+CAP_B)/2)/((CAP_B-CAP_T)/2)});
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let capW=0,capShown=0,capFrame=0,capIntro=false,lastPct=0;
// После округления координат соседние кадры часто имеют одинаковую геометрию.
let flatX=null,flatEdge=false;
function capSet(id,o){const e=$(id);for(const k in o)e.setAttribute(k,o[k]);}
function capDraw(p,amp,phase){
  capShown=clamp(p,0,100);
  if(!capW)return;
  if(capShown<0.001){
    if(flatX!==''){
      flatX='';$('capWater').setAttribute('d','');$('capEdge').setAttribute('d','');
    }
    return;
  }
  const L=CAP_PAD,R=capW-CAP_PAD,front=L+(R-L)*capShown/100,pts=[];
  if(amp===0){
    const x=front.toFixed(2),edge=capShown<99.9;
    if(x===flatX&&edge===flatEdge)return;
    flatX=x;flatEdge=edge;
    for(const point of CAP_POINTS)pts.push(x+' '+point.y);
  }else{
    flatX=null;
    const phase2=phase*1.4;
    for(const point of CAP_POINTS){
      const rip=Math.sin(point.a+phase)+0.28*Math.sin(point.b+phase2);
      pts.push((front+amp*(rip+point.n*0.3)).toFixed(2)+' '+point.y);
    }
  }
  const path=pts.join(' L ');
  $('capEdge').setAttribute('d',capShown>=99.9?'':'M '+path);
  $('capWater').setAttribute('d','M '+L+' '+CAP_T+' L '+path+' L '+L+' '+CAP_B+' Z');
}
function capPlay(from,to,dur){
  cancelAnimationFrame(capFrame);capFrame=0;
  if(!capW)return;
  if(reduced){capDraw(to,0,0);return;}
  const t0=performance.now();
  (function f(now){
    const t=clamp((now-t0)/dur,0,1),e=1-Math.pow(1-t,3);
    if(t<1){
      capDraw(from+(to-from)*e,CAP_AMP*(1-t)*(1-t)*Math.sin(t*Math.PI),t*19);
      capFrame=requestAnimationFrame(f);
    }else{capDraw(to,0,0);capFrame=0;}
  })(t0);
}
function capLayout(){
  const w=Math.round($('capsule').clientWidth);
  if(!w)return;                       // вкладка «Таймер» скрыта
  if(w!==capW){
    capW=w;const H=CAP_H,ih=H-2*CAP_PAD,iw=w-2*CAP_PAD;
    $('capSvg').setAttribute('viewBox','0 0 '+w+' '+H);
    capSet('capClipRect',{x:CAP_PAD,y:CAP_PAD,width:iw,height:ih,rx:ih/2});
    capSet('capEmpty',{x:CAP_PAD,y:CAP_PAD,width:iw,height:ih});
    capSet('capRim1',{x:1,y:1,width:w-2,height:H-2,rx:(H-2)/2});
    if(!capFrame)capDraw(capShown,0,0);
  }
  if(!capIntro){capIntro=true;capPlay(0,lastPct,1500);}   // первое появление на экране
}
function capUpdate(p){
  lastPct=p;
  if(!capIntro||capFrame)return;
  if((p===100&&capShown!==100)||Math.abs(p-capShown)>0.0002)capDraw(p,0,0);
}
$('capsule').onclick=()=>capPlay(0,lastPct,1600);
if(window.ResizeObserver)new ResizeObserver(capLayout).observe($('capsule'));
else addEventListener('resize',capLayout);

