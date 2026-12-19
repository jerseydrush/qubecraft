// Small, world-local caches for fire/fluid ambience, warmed incrementally.
const CELL_SIZE=4;
const keyOf=(x,y,z)=>x+','+y+','+z;
const bucketOf=value=>Math.floor(value/CELL_SIZE);
export class FoleySpatialCache {
 constructor(classify,{time=()=>performance.now(),ttl=4500,limit=256}={}){
  this.classify=classify;
  this.time=time;
  this.ttl=ttl;
  this.limit=limit;
  this.cells=new Map();
  this.active=[];
  this.world=null;
  this.listener='';
 }
 prepare(world,x,y,z){
  if(this.world!==world){this.world=world;this.listener='';this.cells.clear()}
  const centerX=bucketOf(x),centerY=bucketOf(y),centerZ=bucketOf(z),signature=keyOf(centerX,centerY,centerZ);
  if(this.listener===signature)return;
  this.listener=signature;
  const wanted=[];
  // Three four-block buckets each way cover the old radial checks even
  // at a bucket edge, without rebuilding the list for sub-block movement.
  for(let bx=centerX-2;bx<=centerX+2;bx++)for(let by=centerY-2;by<=centerY+2;by++)for(let bz=centerZ-2;bz<=centerZ+2;bz++){
   const dx=bx-centerX,dy=by-centerY,dz=bz-centerZ;
   if(Math.abs(dy)===2&&Math.abs(dx)+Math.abs(dz)>2)continue;
   wanted.push([keyOf(bx,by,bz),bx,by,bz,dx*dx+dy*dy+dz*dz]);
  }
  wanted.sort((a,b)=>a[4]-b[4]);
  const now=this.time(), active=new Set(wanted.map(value=>value[0]));
  this.active=wanted.map(([key,bx,by,bz])=>{
   let cell=this.cells.get(key);
   if(!cell){cell={x:bx*CELL_SIZE,y:by*CELL_SIZE,z:bz*CELL_SIZE,rows:[],expires:0,updated:false,last:now};this.cells.set(key,cell)}
   else cell.last=now;
   return cell;
  });
  if(this.cells.size>this.limit){
   const stale=[...this.cells].filter(([key])=>!active.has(key)).sort((a,b)=>a[1].last-b[1].last);
   for(const [key] of stale){if(this.cells.size<=this.limit)break;this.cells.delete(key)}
  }
 }
 invalidate(x,y,z){
  if(!this.cells.size)return;
  const bx=bucketOf(x),bz=bucketOf(z),by=bucketOf(y),below=bucketOf(y-1);
  const cell=this.cells.get(keyOf(bx,by,bz));
  if(cell){cell.expires=0;cell.updated=false}
  if(below!==by){const neighbor=this.cells.get(keyOf(bx,below,bz));if(neighbor){neighbor.expires=0;neighbor.updated=false}}
 }
 drain(maxCells=2,maxMs=.65){
  if(maxCells<1||maxMs<=0)return;
  let remaining=maxCells;
  const start=this.time();
  // Never scan a volume on the mutation path. An animation frame pays for
  // only a few 4x4x4 buckets; new/invalid buckets precede periodic refresh.
  for(const fresh of [true,false]){
   for(const cell of this.active){
    if((fresh?cell.updated:!cell.updated)||cell.expires>start)continue;
    const {x,y,z,rows}=cell;
    rows.length=0;
    for(let cy=y;cy<y+CELL_SIZE;cy++)for(let cz=z;cz<z+CELL_SIZE;cz++)for(let cx=x;cx<x+CELL_SIZE;cx++){
     const id=this.classify(cx,cy,cz);
     if(id)rows.push(cx,cy,cz,id);
    }
    cell.updated=true;cell.expires=start+this.ttl;
    if(--remaining<=0||this.time()-start>=maxMs)return;
   }
  }
 }
 visit(fn){
  for(const {rows} of this.active){
   for(let i=0;i<rows.length;i+=4)fn(rows[i],rows[i+1],rows[i+2],rows[i+3]);
  }
 }
}
