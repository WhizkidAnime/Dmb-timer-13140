/* ---------- Карточка прогресса (PNG, локально, без сервера) ---------- */
const SHARE_W=1080,SHARE_H=1350;
const shareSystemTheme=matchMedia('(prefers-color-scheme: dark)');
let shareSnapshot=null,shareTheme=null,shareURL='',shareFile=null,shareName='',shareGeneration=0,sharing=false,shareFallback=false;
// Ручная тема важнее системной. В режиме «авто» используем текущую тему устройства.
function currentShareTheme(){return S.theme==='dark'||(S.theme!=='light'&&shareSystemTheme.matches)?'dark':'light';}

function hms(ms){return p2(Math.floor(ms/36e5))+':'+mmss(ms);}
// Карточка всегда показывает точный остаток в днях и часах, как на главном экране.
function getShareSnapshot(now){
  const {total,done,left}=serviceTime(now);
  if(!Number.isFinite(total)||total<=0)throw new Error('Некорректные даты службы');
  const before=now<start,finished=left<=0;
  const activeLeft=before?Math.max(start-now,0):Math.max(left,0);
  const daysWhole=Math.floor(activeLeft/DAY);
  const rest=activeLeft-daysWhole*DAY;
  const pct=clamp(done/total*100,0,100);
  return {
    daysWhole,
    clock:finished?'00:00:00':hms(rest),
    served:Math.floor(done/DAY),
    remaining:Math.ceil(Math.max(left,0)/DAY),
    pct,
    pctLabel:pct.toFixed(6).replace('.',',')+' %',
    date:fd(now),start:fd(start),end:fd(end),key:K(now),
    headline:before?'ДО НАЧАЛА СЛУЖБЫ':finished?'СЛУЖБА ОКОНЧЕНА':'ДО ДЕМБЕЛЯ',
    caption:before?'дней до начала службы':finished?'Ты дома':'дней до дома'
  };
}
function shareRoundRect(ctx,x,y,w,h,r){
  const q=Math.min(r,w/2,h/2);
  ctx.beginPath();ctx.moveTo(x+q,y);ctx.lineTo(x+w-q,y);ctx.quadraticCurveTo(x+w,y,x+w,y+q);
  ctx.lineTo(x+w,y+h-q);ctx.quadraticCurveTo(x+w,y+h,x+w-q,y+h);
  ctx.lineTo(x+q,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-q);
  ctx.lineTo(x,y+q);ctx.quadraticCurveTo(x,y,x+q,y);ctx.closePath();
}
function drawShareCard(data,theme){
  const canvas=document.createElement('canvas');canvas.width=SHARE_W;canvas.height=SHARE_H;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas недоступен');
  const dark=theme==='dark';
  const c=dark?{bg:'#000000',fg:'#ffffff',muted:'#8c8c8c',line:'#262626',track:'#0a0c0e',rim:'#4b4e53',water:['#f6fcff','#e2f3fb','#b4d0e2','#f2faff']}:
    {bg:'#ffffff',fg:'#000000',muted:'#707070',line:'#e4e4e4',track:'#e8e9ea',rim:'#c4c6c9',water:['#2d3136','#1b1e22','#0b0c0e','#2a2d31']};
  const css=getComputedStyle(root),display=css.getPropertyValue('--display').trim()||'system-ui,sans-serif',text=css.getPropertyValue('--text').trim()||'system-ui,sans-serif';
  function label(value,x,y,size,color,weight=500,align='left',maxWidth=888,family=text){
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.font=weight+' '+size+'px '+family;
    const width=ctx.measureText(value).width;
    if(width>maxWidth)ctx.font=weight+' '+(size*maxWidth/width)+'px '+family;
    ctx.fillText(value,x,y);
  }
  function rule(y){ctx.strokeStyle=c.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(96,y);ctx.lineTo(984,y);ctx.stroke();}
  ctx.fillStyle=c.bg;ctx.fillRect(0,0,SHARE_W,SHARE_H);
  shareRoundRect(ctx,46,46,988,1258,50);ctx.strokeStyle=c.line;ctx.lineWidth=2;ctx.stroke();
  label('ДМБ',96,127,44,c.fg,700,'left',300,display);
  label(data.date,984,127,30,c.muted,500,'right',520);rule(186);
  label(data.headline,540,274,31,c.muted,600,'center');
  label(nf.format(data.daysWhole),540,470,236,c.fg,700,'center',850,display);
  label(data.caption,540,620,49,c.fg,500,'center',860);
  label('и '+data.clock,540,700,72,c.muted,600,'center',700,display);
  label('Пройдено',96,808,32,c.muted);
  label(data.pctLabel,984,808,49,c.fg,700,'right',620,display);
  const x=96,y=858,w=888,h=57;
  shareRoundRect(ctx,x,y,w,h,h/2);ctx.fillStyle=c.track;ctx.fill();
  ctx.save();shareRoundRect(ctx,x+3,y+3,w-6,h-6,(h-6)/2);ctx.clip();
  const fill=(w-6)*data.pct/100;
  if(fill>0){
    const g=ctx.createLinearGradient(x,y,x+fill,y+h);c.water.forEach((v,i)=>g.addColorStop(i/(c.water.length-1),v));ctx.fillStyle=g;ctx.fillRect(x+3,y+3,fill,h-6);
    if(data.pct<100){ctx.strokeStyle=dark?'rgba(255,255,255,.82)':'rgba(255,255,255,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+3+fill,y+3);ctx.lineTo(x+3+fill,y+h-3);ctx.stroke();}
    const sheen=ctx.createLinearGradient(0,y,0,y+h);sheen.addColorStop(0,'rgba(255,255,255,.26)');sheen.addColorStop(.52,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(0,0,0,.10)');ctx.fillStyle=sheen;ctx.fillRect(x+3,y+3,fill,h-6);
  }
  ctx.restore();shareRoundRect(ctx,x,y,w,h,h/2);ctx.strokeStyle=c.rim;ctx.lineWidth=2;ctx.stroke();
  label('Прошло',96,982,30,c.muted);label('Осталось',984,982,30,c.muted,500,'right');
  label(dn(data.served),96,1036,42,c.fg,600,'left',412);label(dn(data.remaining),984,1036,42,c.fg,600,'right',412);
  rule(1118);
  label('Начало службы',96,1186,28,c.muted);label('Дембель',984,1186,28,c.muted,500,'right');
  label(data.start,96,1243,34,c.fg,600,'left',420);label(data.end,984,1243,34,c.fg,600,'right',420);
  return canvas;
}
function shareCanSend(){
  if(!shareFile||typeof navigator.share!=='function')return false;
  try{return typeof navigator.canShare!=='function'||navigator.canShare({files:[shareFile]});}catch(e){return false;}
}
function shareButtons(){
  $('shareSend').disabled=!shareURL||sharing;
}
function clearShareImage(){
  $('sharePreview').hidden=true;$('sharePreview').removeAttribute('src');
  if(shareURL)URL.revokeObjectURL(shareURL);
  shareURL='';shareFile=null;shareName='';shareButtons();
}
function renderShare(theme=currentShareTheme()){
  if(!shareSnapshot||sharing)return;
  shareTheme=theme;const generation=++shareGeneration;
  clearShareImage();
  $('sharePlaceholder').hidden=false;setText('sharePlaceholder','Создаю изображение…');
  function failed(){if(generation!==shareGeneration)return;setText('sharePlaceholder','Не удалось создать изображение. Открой окно заново.');}
  try{
    const canvas=drawShareCard(shareSnapshot,theme);
    canvas.toBlob(blob=>{
      canvas.width=0;canvas.height=0;
      if(generation!==shareGeneration||!$('dlgShare').open)return;
      if(!blob){failed();return;}
      try{
        shareName='dmb-'+shareSnapshot.key+'.png';
        if(typeof File==='function')shareFile=new File([blob],shareName,{type:'image/png'});
        shareURL=URL.createObjectURL(blob);
        $('sharePreview').src=shareURL;$('sharePreview').hidden=false;$('sharePlaceholder').hidden=true;
        shareButtons();
      }catch(e){clearShareImage();$('sharePlaceholder').hidden=false;failed();}
    },'image/png');
  }catch(e){failed();}
}
function downloadShare(){
  if(!shareURL||sharing)return;
  const a=document.createElement('a');a.href=shareURL;a.download=shareName;
  $('dlgShare').appendChild(a);a.click();a.remove();
}
function syncShareTheme(){
  if($('dlgShare').open&&!$('dlgShare').classList.contains('closing')&&shareSnapshot&&!sharing&&shareTheme!==currentShareTheme())renderShare();
}
async function sendShare(){
  if(!shareURL||sharing)return;
  // Если системная тема изменилась в открытом окне, не отправляем устаревшее оформление.
  if(shareTheme!==currentShareTheme()){renderShare();return;}
  if(shareFallback||!shareCanSend()){downloadShare();return;}
  sharing=true;shareButtons();
  const generation=shareGeneration;
  // PNG уже готов, вызов системного меню происходит прямо из нажатия кнопки.
  try{await navigator.share({files:[shareFile]});}
  catch(err){if(generation===shareGeneration&&(!err||err.name!=='AbortError')){
    shareFallback=true;
    alert('Не удалось открыть меню отправки. Нажми «Поделиться» ещё раз, чтобы скачать PNG.');
  }}
  finally{sharing=false;shareButtons();syncShareTheme();}
}
$('shareBtn').onclick=()=>{
  if(sharing||$('dlgShare').open||document.querySelector('dialog[open]'))return;
  try{shareSnapshot=getShareSnapshot(new Date());}catch(e){toast('Проверь даты службы');return;}
  shareFallback=false;openSheet($('dlgShare'));renderShare();
};
$('shareSend').onclick=sendShare;
if(shareSystemTheme.addEventListener)shareSystemTheme.addEventListener('change',syncShareTheme);
else if(shareSystemTheme.addListener)shareSystemTheme.addListener(syncShareTheme);
$('dlgShare').addEventListener('close',()=>{shareGeneration++;shareSnapshot=null;shareTheme=null;shareFallback=false;clearShareImage();});

