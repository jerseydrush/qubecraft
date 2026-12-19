'use strict';
const $=id=>document.getElementById(id);
const tg=window.Telegram?.WebApp;
const qcInTelegram=Boolean(tg?.initData||tg?.platform&&tg.platform!=='unknown');
$('open-web')?.classList.toggle('hide',!qcInTelegram);
const safe=fn=>{try{return fn()}catch{}};
const haptic=()=>safe(()=>tg?.HapticFeedback?.impactOccurred?.('light'));
const load=key=>safe(()=>JSON.parse(localStorage.getItem(key)));
const store=(key,value)=>safe(()=>{localStorage.setItem(key,JSON.stringify(value));return true});
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
$('touch')?.classList.toggle('hide',!touch);
function qcSetTelegramInsets(){
 if(!qcInTelegram)return;
 const style=document.documentElement.style;
 for(const side of ['top','bottom','left','right']){
  const screen=Number(tg?.safeAreaInset?.[side]),content=Number(tg?.contentSafeAreaInset?.[side]);
  // Old clients still use Telegram-provided CSS properties or the browser env().
  if(!Number.isFinite(screen)||screen<0){style.removeProperty('--qc-tg-'+side);continue}
  style.setProperty('--qc-tg-'+side,(Math.min(250,screen)+Math.max(0,Math.min(250,content||0)))+'px');
 }
}
if(qcInTelegram){
 safe(()=>tg.ready?.());safe(()=>tg.expand?.());safe(()=>tg.disableVerticalSwipes?.());
 safe(()=>tg.setHeaderColor?.('#121822'));safe(()=>tg.setBackgroundColor?.('#121822'));
 safe(()=>{if(tg.colorScheme==='dark'&&tg.themeParams?.button_color)document.documentElement.style.setProperty('--acc',tg.themeParams.button_color)});
 qcSetTelegramInsets();
 for(const name of ['safeAreaChanged','contentSafeAreaChanged','viewportChanged','fullscreenChanged','activated'])safe(()=>tg.onEvent?.(name,qcSetTelegramInsets));
}
const jsErrors=[];
addEventListener('error',event=>{if(event.message){jsErrors.push(event.message);if(jsErrors.length>32)jsErrors.shift()}});
