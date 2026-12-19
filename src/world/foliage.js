/* Pixel painters for plants: no browser or game global reads. */
'use strict';
(function(scope){
function paintPlantTile(cx,tile,paint){
 cx.clearRect(tile*16,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const color=paint(x,y);if(!color)continue;cx.fillStyle=color;cx.fillRect(tile*16+x,y,1,1);
 }
}
function grassBlade(x,y,blades,green){
 for(const [foot,tip,start,wide] of blades){
  if(y<start||y>15)continue;
  const t=(y-start)/Math.max(1,15-start),a=tip+(foot-tip)*t;
  if(Math.abs(x-a)<(.60+t*wide))return green[(x+3*y)%7<2?0:x<a?1:2];
 }
 return '';
}

scope.QCFoliage=Object.freeze({paintPlantTile,grassBlade});
})(globalThis);
