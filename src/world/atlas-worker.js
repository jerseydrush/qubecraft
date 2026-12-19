'use strict';
import './atlas-base.js';
self.onmessage=({data})=>{
  if(data?.type!=='draw'||data.version!==QCAtlas.version||typeof OffscreenCanvas!=='function')return;
  const canvas=new OffscreenCanvas(QCAtlas.width,QCAtlas.height);
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if(!context){self.postMessage({error:'2D canvas unavailable'});return}
  const palette=QCAtlas.drawBase(context,canvas);
  const pixels=context.getImageData(0,0,canvas.width,canvas.height).data.buffer;
  self.postMessage({version:QCAtlas.version,palette,width:canvas.width,height:canvas.height,pixels},[pixels]);
};
