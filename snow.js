// Зимний фон и снежная кромка капсулы. Состояние снега живёт только на экране.
(()=>{
  const bar=$('capsule'), panel=$('p-timer');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const sky=makeEl('canvas','snow-sky'), bank=makeEl('canvas','snow-bank');
  const air=sky.getContext('2d'), snow=bank.getContext('2d');
  if(!air||!snow)return;
  for(const canvas of [sky,bank])canvas.setAttribute('aria-hidden','true');

  const flakes=[], spray=[], depth=new Float32Array(121).fill(.38);
  const base=54, random=Math.random;
  let width,height,w,left,top,frame=0,lastSky=0,lastBank=0,midnight,active=false;
  let drag=null, swept=false;

  function size(ctx,x,y){
    const scale=Math.min(devicePixelRatio,2);
    ctx.canvas.width=Math.round(x*scale);
    ctx.canvas.height=Math.round(y*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  function layout(){
    if(!active)return;
    const rect=bar.getBoundingClientRect();
    // Переход между вкладками временно сдвигает всю панель.
    left=rect.left-panel.getBoundingClientRect().left+main.getBoundingClientRect().left;
    top=rect.top;
    if(w!==rect.width){
      w=rect.width;
      size(snow,w,96);
    }
    if(width===sky.clientWidth&&height===sky.clientHeight)return;
    width=sky.clientWidth;
    height=sky.clientHeight;
    size(air,width,height);
    flakes.length=0;
    const count=Math.min(175,Math.ceil(width*height/3900));
    for(let i=0;i<count;i++){
      const z=random();
      flakes.push({x:random()*width,y:random()*height,r:.55+1.55*z*z,
        speed:18+42*z,phase:random()*Math.PI*2});
    }
  }
  function dot(ctx,x,y,r,alpha){
    ctx.globalAlpha=alpha;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function deposit(x){
    const index=Math.round((x-14)/(w-28)*(depth.length-1));
    for(let i=Math.max(0,index-5);i<=Math.min(depth.length-1,index+5);i++){
      depth[i]=Math.min(1,depth[i]+.12*(1+Math.cos((i-index)*Math.PI/6)));
    }
  }
  function drawBank(dt,dark){
    snow.clearRect(0,0,w,96);
    snow.globalAlpha=1;
    const ice=snow.createLinearGradient(0,base-12,0,base);
    ice.addColorStop(0,dark?'#fff':'#ebf8ff');
    ice.addColorStop(1,dark?'#c3ddef':'#93bddb');
    snow.fillStyle=ice;
    snow.strokeStyle=dark?'#f7fdff':'#8cb7d4';
    snow.lineWidth=.85;
    snow.beginPath();
    snow.moveTo(14,base);
    for(let i=0;i<depth.length;i++){
      const t=i/(depth.length-1), x=14+t*(w-28);
      // Плавные гребни, сходящие на нет у закруглений и кнопки отправки.
      const crest=8+2.6*Math.sin(19*t)+1.4*Math.cos(38*t)+.55*Math.cos(101*t);
      const taper=Math.min(1,t*18,(1-t)*9);
      depth[i]=Math.min(1,depth[i]+dt*.0195);
      snow.lineTo(x,base-crest*taper*depth[i]);
    }
    snow.closePath();
    snow.fill();
    snow.stroke();
    snow.fillStyle=dark?'#effaff':'#72a2c6';
    for(let i=spray.length-1;i>=0;i--){
      const p=spray[i];
      p.x+=p.vx*dt;
      p.y+=p.vy*dt;
      p.vy+=480*dt;
      p.life-=dt;
      if(p.life<=0)spray.splice(i,1);
      else dot(snow,p.x,p.y,p.r,Math.min(1,p.life*4));
    }
  }
  function drawSky(now,dt,dark){
    air.clearRect(0,0,width,height);
    air.fillStyle=dark?'#def2ff':'#709dc0';
    for(const f of flakes){
      f.x+=dt*(5+12*Math.sin(now*.0012+f.phase));
      if(f.x>width+3)f.x=-3;
      if(f.x<-3)f.x=width+3;
      const prev=f.y;
      f.y+=f.speed*dt;
      const x=f.x-left;
      if(prev<top&&f.y>=top&&x>14&&x<w-14){
        deposit(x);
        f.y=-3;
        f.x=random()*width;
      }else if(f.y>height+3)f.y=-3;
      dot(air,f.x,f.y,f.r,(dark ? .11 : .08)+f.r*(dark ? .26 : .18));
    }
  }

  function animate(now){
    frame=requestAnimationFrame(animate);
    // Фон обновляется примерно 30 раз в секунду. При жесте и разлёте
    // снега рисуем маленький холст шкалы на каждом кадре браузера.
    const updateSky=now-lastSky>=32;
    if(!updateSky&&!drag&&!spray.length)return;
    const dark=S.theme==='dark'||(!S.theme&&systemTheme.matches);
    if(updateSky){
      drawSky(now,Math.min(.08,(now-lastSky)/1000),dark);
      lastSky=now;
    }
    drawBank(Math.min(.08,Math.max(0,now-lastBank)/1000),dark);
    lastBank=now;
  }

  function brush(from,to){
    const lo=Math.min(from,to),hi=Math.max(from,to);
    for(let i=0;i<depth.length;i++){
      const x=14+i*(w-28)/(depth.length-1);
      const distance=Math.max(0,lo-x,x-hi);
      if(distance>=27)continue;
      const amount=(1+Math.cos(Math.PI*distance/27))/2;
      if(spray.length<110&&random()<depth[i]*amount){
        spray.push({x,y:base-4,vx:Math.sign(to-from)*45+random()*100-50,
          vy:-55-random()*130,r:1+random()*1.7,life:.32+random()*.23});
      }
      depth[i]*=1-amount;
    }
  }
  bar.addEventListener('pointerdown',e=>{
    if(!active||!e.isPrimary||e.button!==0)return;
    swept=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!swept&&Math.abs(dx)<Math.max(6,Math.abs(dy)))return;
    swept=true;
    brush(drag.x-left,e.clientX-left);
    drag.x=e.clientX;
  });
  bar.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId)drag=null;
  });
  // Сохранить штатную волну по тапу и по нажатию с клавиатуры.
  bar.addEventListener('click',e=>{
    if(swept&&e.detail)e.stopImmediatePropagation();
    swept=false;
  },true);

  const resize=new ResizeObserver(layout);
  function sync(){
    clearTimeout(midnight);
    const now=new Date(),month=now.getMonth();
    const visible=!document.hidden&&!app.hidden&&!panel.hidden;
    if(visible)midnight=setTimeout(sync,new Date(now.getFullYear(),month,now.getDate()+1)-now);
    const enabled=visible&&!motion.matches&&(month===11||month<2);
    if(active===enabled)return;
    active=enabled;
    bar.classList.toggle('snowy',active);
    if(active){
      app.before(sky);
      bar.append(bank);
      for(const el of [sky,bar,$('homeEvents'),panel])resize.observe(el);
      panel.addEventListener('scroll',layout,{passive:true});
      layout();
      lastSky=lastBank=performance.now();
      frame=requestAnimationFrame(animate);
    }else{
      cancelAnimationFrame(frame);
      resize.disconnect();
      panel.removeEventListener('scroll',layout);
      sky.remove();
      bank.remove();
      drag=null;
      swept=false;
      spray.length=0;
    }
  }
  const visibility=new MutationObserver(sync);
  for(const el of [app,panel])visibility.observe(el,{attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',sync);
  addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  sync();
})();
