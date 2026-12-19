const TABLE = Object.freeze({
 low: Object.freeze({ dpr: 1.1, chunkBudget: 2.25, effectsScale: .65 }),
 medium: Object.freeze({ dpr: 1.35, chunkBudget: 3, effectsScale: .85 }),
 high: Object.freeze({ dpr: 1.5, chunkBudget: 3.6, effectsScale: 1 }),
});
const NAMES = ['low', 'medium', 'high'];
export function deviceTier({deviceMemory, hardwareConcurrency, devicePixelRatio = 1}, touch = false) {
 const memory = Number(deviceMemory) || (touch ? 4 : 8);
 const cores = Number(hardwareConcurrency) || (touch ? 4 : 8);
 if (memory <= 2 || cores <= 3 || touch && devicePixelRatio > 2.5 && memory <= 4) return 'low';
 return touch || memory <= 4 || cores <= 5 ? 'medium' : 'high';
}
export function createQualityProfile(device, {touch=false, reducedMotion=false, apply=()=>{}}={}) {
 const ceiling=NAMES.indexOf(deviceTier(device,touch));
 let index=ceiling,average=16.7,timestamp=null,lastChange=null,pressure=0,recovery=0,reduced=reducedMotion,key='';
 function update() {
  const name=NAMES[index],dpr=Math.min(Number(device.devicePixelRatio)||1,TABLE[name].dpr);
  const style=reduced||index===0;
  const next=[name,dpr,style].join('/');
  if(next===key)return;
  key=next;apply({...TABLE[name],name,dpr,simplify:style});
 }
 function step(now, active=true) {
  if(!active || !Number.isFinite(now)){timestamp=null;pressure=0;recovery=0;return}
  const elapsed=timestamp===null?0:now-timestamp;timestamp=now;
  if(lastChange===null)lastChange=now;
  if(elapsed<4||elapsed>200){pressure=0;recovery=0;return}
  average+=(Math.min(65,elapsed)-average)*.055;
  pressure=average>25?pressure+elapsed:0;
  recovery=average<17.4?recovery+elapsed:0;
  if(index>0&&pressure>1400&&now-lastChange>2100){index--;pressure=0;recovery=0;lastChange=now;update()}
  else if(index<ceiling&&recovery>12500&&now-lastChange>15000){index++;pressure=0;recovery=0;lastChange=now;update()}
 }
 update();
 return {step,refresh:update,reducedMotion:enabled=>{reduced=!!enabled;update()},get name(){return NAMES[index]}};
}
