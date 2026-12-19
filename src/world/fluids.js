'use strict';
(function(scope){

// This hot path paints only animated fluid cells, never the static atlas.
// Pack overrides are evaluated once per tile, not once per pixel.
const ANGLES=Array.from({length:16},(_,n)=>n*Math.PI/8);
function paintFluidTiles(context,phase,packTiles){
 const ordinary=!packTiles.has(91),pearlescent=!packTiles.has(128),lava=!packTiles.has(60);
 if(!ordinary&&!pearlescent&&!lava)return;
 const waterPhase=phase*1.15,heatPhase=phase*.76,heatCosPhase=phase*.80;
 for(let x=0;x<16;x++){
  const u=ANGLES[x],wave=Math.sin(u+phase)*.95;
  for(let y=0;y<16;y++){
   const v=ANGLES[y];
   if(ordinary||pearlescent){
    const ripple=Math.sin(v*2+wave+waterPhase)+.46*Math.cos(u*2-v+phase*.61);
    if(ordinary){context.fillStyle=ripple>.66?'#fbfbfb':ripple<-.72?'#dfdfdf':'#eee';context.fillRect(91*16+x,y,1,1)}
    if(pearlescent){context.fillStyle=ripple>.69?'#fff7fe':ripple<-.64?'#dad2eb':'#eee8f5';context.fillRect(128*16+x,y,1,1)}
   }
   if(lava){
    const heat=Math.sin(u+Math.cos(v-heatCosPhase)*1.24+heatPhase)+.58*Math.cos(v*2-u-phase*.92);
    context.fillStyle=heat>.77?'#ffca40':heat>.19?'#ffa72a':heat<-.57?'#c53213':'#f16318';context.fillRect(60*16+x,y,1,1);
   }
  }
 }
}
scope.QCFluids=Object.freeze({paintFluidTiles});

})(globalThis);
