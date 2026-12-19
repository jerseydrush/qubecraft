/* Leads: host-owned tethers with compact, receive-only rope snapshots. */
const QC_LEAD=13421,QC_LEAD_LIMIT=24,QC_LEAD_SEGMENTS=9;
ITEM_EMOJI[QC_LEAD]='~';
qcNameItem(QC_LEAD,['Lead','\u041f\u043e\u0432\u043e\u0434\u043e\u043a','\u041f\u043e\u0432\u0456\u0434\u0435\u0446\u044c','Correa']);
RECIPES.push({out:QC_LEAD,n:2,req:[[QC_STRING,4],[571,1]]});
const qcLeads=new Map(),qcLeadVisuals=[];
let qcLeadRemoteRows=[];
function qcLeadPaint(c){
 const rows=['................','......oo........','....ooddoo......','...odlglddo.....','...ol...gdo.....','...ol...gdo.....','...odoo.ldo.....','....oddldo......','.....oglo.......','.....odlo.......','....odlo........','...odlo.........','...olodoo.......','....oodddo......','......ooo.......','................'];
 const colors={o:'#55321e',d:'#945c31',g:'#b77940',l:'#e7ae6f'};
 rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(colors[k]){c.fillStyle=colors[k];c.fillRect(x*2,y*2,2,2)}}));
}
function qcLeadTarget(m){
 return !!(m&&!m.dead&&m.hp>0&&!m.hostile&&!QC_TYPES[m.qcType]?.boss&&m.kind!=='bat'&&!m.fish&&!qcMobIsAquatic(m));
}
function qcLeadOwner(){
 return typeof qc15Acting!=='undefined'&&qc15Acting?.netId||'local';
}
function qcLeadOwnerPoint(owner){
 if(owner==='local')return P.hp>0&&gameMode!=='spectator'?[P.x,P.y+1.19,P.z]:null;
 const r=qc15Room,a=r?.host&&r.accounts.get(owner);
 return a?.hp>0&&Array.isArray(a.p)&&qc15Roster.some(row=>row.id===owner&&row.ready)&&qc15AccountMode(a,r)!=='spectator'?
  [a.p[0],a.p[1]+1.19,a.p[2]]:null;
}
function qcLeadAnchor(fence){
 return Array.isArray(fence)&&fence.length===3&&fence.every(Number.isInteger)&&inside(...fence)&&FENCE.has(get(...fence))?
  [fence[0]+.5,fence[1]+.83,fence[2]+.5]:null;
}
function qcLeadEnd(m,boat){
 if(boat)return [m.x+Math.sin(-m.yaw)*(QC_BOAT_HALF_L-.04),m.y+.24,m.z-Math.cos(m.yaw)*(QC_BOAT_HALF_L-.04)];
 const scale=qcMobAgeScale(m),height=QC_TYPES[m.qcType]?.h??(m.kind==='chicken'?.66:1.10);
 return [m.x,m.y+Math.max(.20,height*scale*.65),m.z];
}
function qcLeadRelease(m,drop=true){
 const row=qcLeads.get(m);if(!row)return false;
 qcLeads.delete(m);
 if(drop&&row.paid){
  const p=qcLeadAnchor(row.fence)??qcLeadEnd(m,row.boat);
  spawnDrop(p[0],p[1],p[2],QC_LEAD,0,.72,0,.12);
 }
 dirty=true;return true;
}
function qcLeadUse(id){
 if(id!==QC_LEAD&&id!==0)return false;
 const hit=ray(),owner=qcLeadOwner(),limit=Math.min(4,hit?.dist??4);
 if(hit&&qcLeadAnchor(hit.c)){
  const isThisFence=q=>q.fence?.every((n,i)=>n===hit.c[i]);
  const owned=[...qcLeads].filter(([,q])=>q.owner===owner&&!q.fence);
  if(owned.length){
   for(const [target,q] of owned)if(Math.hypot(target.x-hit.c[0]-.5,target.y-hit.c[1],target.z-hit.c[2]-.5)<=8)q.fence=[...hit.c];
   if(owned.some(([,q])=>isThisFence(q))){dirty=true;sfx('click');haptic();return true}
  }
  if(id===0){
   let removed=false;
   for(const [target,q] of qcLeads)if(isThisFence(q)){qcLeadRelease(target);removed=true}
   if(removed){sfx('click');haptic();return true}
  }
 }
 const mob=aimMob(limit,m=>qcLeadTarget(m)),boat=mob?null:qcAimBoat(limit,hit),target=mob||boat;
 if(!target)return false;
 const old=qcLeads.get(target);
 if(old){
  if((id===QC_LEAD||id===0)&&(old.owner===owner||old.fence)){qcLeadRelease(target);sfx('click');haptic();return true}
  return id===QC_LEAD;
 }
 if(id!==QC_LEAD||qcLeads.size>=QC_LEAD_LIMIT||boat&&boat.seats[0]||mob&&(qcBoatForRider(mob)||qcTransportMobSeat(mob)))return false;
 const paid=gameMode==='survival';
 if(paid){
  if(!P.inv[QC_LEAD]||!qcStackList(QC_LEAD)[qcHeldStack(QC_LEAD)])return false;
  qcTakeInvStack(QC_LEAD,qcHeldStack(QC_LEAD),1);renderBar();
 }
 qcLeads.set(target,{owner,boat:!!boat,paid,fence:null,prior:null});
 dirty=true;sfx('click');haptic();return true;
}
function qcLeadSave(){
 return [...qcLeads].filter(([m,q])=>q.boat?qcBoats.includes(m):mobs.includes(m)&&qcLeadTarget(m)).map(([m,q])=>({
  type:q.boat?m.id:m.qcType||m.kind,at:[m.x,m.y,m.z],...(q.fence?{f:q.fence.slice()}:{}),
  ...(q.owner!=='local'&&!q.fence?{o:q.owner}:{}),...(q.paid?{paid:true}:{}),...(q.air?{air:true}:{})
 }));
}
function qcLeadRestore(s){
 qcLeads.clear();qcLeadRemoteRows=[];
 for(const mesh of qcLeadVisuals)mesh.visible=false;
 for(const q of Array.isArray(s?.qcLeads)?s.qcLeads.slice(0,QC_LEAD_LIMIT):[]){
  if(!q||!Array.isArray(q.at)||q.at.length!==3||!q.at.every(Number.isFinite)||
     q.f&&!qcLeadAnchor(q.f)||q.o!==undefined&&(typeof q.o!=='string'||q.o.length>96))continue;
  const boat=QC_BOAT_TYPES.has(q.type),set=boat?qcBoats:mobs;
  let target=null,best=.36;
  for(const m of set){
   if((boat?m.id:m.qcType||m.kind)!==q.type||qcLeads.has(m)||!boat&&!qcLeadTarget(m))continue;
   const gap=(m.x-q.at[0])**2+(m.y-q.at[1])**2+(m.z-q.at[2])**2;
   if(gap<best){best=gap;target=m}
  }
  if(target)qcLeads.set(target,{owner:q.o||'local',boat,paid:q.paid===true,fence:q.f?.slice()||null,prior:null,air:!boat&&q.air===true});
 }
}
function qcLeadBegin(){
 for(const [m,q] of qcLeads)q.prior=q.fence?[m.x,m.y,m.z]:null;
}
function qcLeadMoveBoat(m,x,z){
 const surf=qcBoatSurface(x,z,m.y,.55,1.09),y=Math.max(m.y,surf?.y??m.y);
 if(!surf||!qcBoatClear(x,y,z,m.yaw,false,m.seats,m)||qcBoatOverlap(x,y,z,m.yaw,m))return false;
 m.x=x;m.y=y;m.z=z;m.floor=surf;qcShadeBoat(m);m.mesh.position.set(x,y,z);dirty=true;return true;
}
const qcLeadMobBusy=m=>!!(m.qcMountRider||qcBoatForRider(m)||qcTransportMobSeat(m));
function qcLeadControlsAir(m){
 const q=qcLeads.get(m);
 return !!(q?.air&&!q.boat&&qcLeadTarget(m)&&!qcLeadMobBusy(m));
}
function qcLeadMobFit(m){
 const t=QC_TYPES[m.qcType],age=qcMobAgeScale(m);
 return [Math.max(.18,(t?.r??.30)*age),Math.max(.36,(m.kind==='horse'?1.93:t?.h??(m.kind==='chicken'?.66:1.08))*age)];
}
function qcLeadMobClear(x,y,z,r,h){
 return y>=MIN_Y+.01&&y<=H+48&&!isLava(get(Math.floor(x),Math.floor(y+.028),Math.floor(z)))&&qcMobPushSpace(x,y+.012,z,r,h-.014);
}
function qcLeadCanFly(q,anchor,dt){
 if(q.fence||q.boat)return false;
 if(q.owner==='local')return gameMode==='creative'&&P.fly;
 // Remote clients send accepted positions, not a flight flag. Infer sustained
 // airborne creative movement; a normal jump or riding a mount isn't flight.
 const r=qc15Room,a=r?.accounts.get(q.owner),[x,hand,z]=anchor,y=hand-1.19;
 const elevated=a&&qc15AccountMode(a,r)==='creative'&&!a.bed&&!qcMountForPlayer(a)&&!qcBoatForRider(a)&&
  qcMobPushSpace(x,y-1.35,z,.25,1.57);
 q.flightFor=elevated?Math.min(.55,(q.flightFor||0)+dt):0;
 return q.flightFor>=.38;
}
function qcLeadMoveMob(m,x,y,z,r,h){
 if(!qcLeadMobClear(x,y,z,r,h))return false;
 m.x=x;m.y=y;m.z=z;return true;
}
function qcLeadClimb(m,x,z,r,h){
 if(m.vy>.3||qcLeadMobClear(m.x,m.y-.085,m.z,r,h))return false;
 for(let d=.102;d<=1.122+1e-6;d+=.102){
  const y=m.y+d;
  if(!qcLeadMobClear(m.x,y,m.z,r,h))break;
  if(qcLeadMobClear(x,y-.105,z,r,h)||!qcLeadMoveMob(m,x,y,z,r,h))continue;
  m.vy=0;m.fallPeak=null;return true;
 }
 return false;
}
function qcLeadSweepMob(m,dx,dy,dz,air){
 const [r,h]=qcLeadMobFit(m),count=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.09));
 const ax=dx/count,ay=dy/count,az=dz/count;
 const sx=m.x,sy=m.y,sz=m.z;let landed=false;
 for(let i=0;i<count;i++){
  if(Math.abs(ay)>1e-5&&!qcLeadMoveMob(m,m.x,m.y+ay,m.z,r,h)&&ay<0)landed=true;
  if(Math.hypot(ax,az)<1e-5)continue;
  const nx=m.x+ax,nz=m.z+az;
  if(qcLeadMoveMob(m,nx,m.y,nz,r,h)||!air&&qcLeadClimb(m,nx,nz,r,h))continue;
  if(Math.abs(ax)>1e-5)qcLeadMoveMob(m,nx,m.y,m.z,r,h);
  if(Math.abs(az)>1e-5)qcLeadMoveMob(m,m.x,m.y,nz,r,h);
 }
 const distance=Math.hypot(m.x-sx,m.z-sz);
 if(distance>.001){
  m.yaw=Math.atan2(m.x-sx,m.z-sz);m.mesh.rotation.y=m.yaw;
  if(m.kind==='horse')m.qcMountStride=(m.qcMountStride||0)+distance*6;
 }
 if(distance>.001||Math.abs(m.y-sy)>.001){m.mesh.position.set(m.x,m.y,m.z);dirty=true}
 return landed||((air&&ay<=0)&&!qcLeadMobClear(m.x,m.y-.055,m.z,r,h));
}
function qcLeadStep(dt){
 for(const [m,q] of qcLeads){
  const anchor=q.fence?qcLeadAnchor(q.fence):qcLeadOwnerPoint(q.owner);
  if(!anchor||(q.boat?!qcBoats.includes(m):!mobs.includes(m)||!qcLeadTarget(m))){qcLeadRelease(m);continue}
  const flying=qcLeadCanFly(q,anchor,dt),end=qcLeadEnd(m,q.boat);
  const distance=Math.hypot(anchor[0]-end[0],anchor[1]-end[1],anchor[2]-end[2]);
  q.farFor=!q.fence&&distance>(q.air||flying?17:13)?(q.farFor||0)+dt:0;
  if(!q.fence&&(distance>24||q.farFor>.64)){qcLeadRelease(m);continue}
  const d=Math.hypot(anchor[0]-m.x,anchor[2]-m.z);
  if(q.fence&&q.prior&&d>3.75&&Math.hypot(anchor[0]-q.prior[0],anchor[2]-q.prior[2])+1e-4<d){
   [m.x,m.y,m.z]=q.prior;m.vx=m.vz=0;m.mesh.position.set(m.x,m.y,m.z);
  }
  const x=anchor[0]-m.x,z=anchor[2]-m.z,len=Math.hypot(x,z);
  if(q.boat){
   const slack=q.fence?2.45:2.05;
   if(m.seats[0]||len<=slack)continue;
   const step=Math.min(len-slack,dt*Math.min(7,2+(len-slack)*1.32)),dx=x*step/len,dz=z*step/len;
   if(!qcLeadMoveBoat(m,m.x+dx,m.z+dz)&&!qcLeadMoveBoat(m,m.x+dx,m.z))qcLeadMoveBoat(m,m.x,m.z+dz);
   continue;
  }
  if(qcLeadMobBusy(m)){q.air=false;continue}
  const desiredY=anchor[1]-2.40;
  if(flying&&(q.air||desiredY>m.y+.26))q.air=true;
  const slack=q.fence?2.45:q.air?1.85:2.15;
  const step=len>slack?Math.min(len-slack,dt*Math.min(q.air?10:7.7,2.7+(len-slack)*1.55)):0;
  let dy=0;
  if(q.air){
   dy=flying?Math.max(-3.9*dt,Math.min(7.6*dt,(desiredY-m.y)*Math.min(1,dt*7))):-2.6*dt;
   // A held mob has no gravity or fall history until its controlled descent lands.
   m.vx=m.vy=m.vz=0;m.fallPeak=null;
  }
  const landed=qcLeadSweepMob(m,step?x*step/len:0,dy,step?z*step/len:0,q.air);
  if(q.air&&landed&&(!flying||desiredY<=m.y+.10))q.air=false;
 }
}
function qcLeadFrame(){
 const rows=[];
 for(const [m,q] of qcLeads){
  const at=q.fence?qcLeadAnchor(q.fence):qcLeadOwnerPoint(q.owner);if(!at)continue;
  rows.push([...at,...qcLeadEnd(m,q.boat)]);
 }
 return rows;
}
function qcLeadReceive(rows){
 qcLeadRemoteRows=Array.isArray(rows)?rows.slice(0,QC_LEAD_LIMIT).filter(row=>Array.isArray(row)&&row.length===6&&row.every(n=>Number.isFinite(n)&&Math.abs(n)<8192)):[];
}
const qcLeadRopeMaterial=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
function qcLeadRope(){
 const g=new THREE.BufferGeometry(),count=(QC_LEAD_SEGMENTS+1)*4,inds=[];
 for(let k=0;k<QC_LEAD_SEGMENTS;k++)for(const a of [k*4,k*4+2])inds.push(a,a+4,a+1,a+1,a+4,a+5);
 g.setIndex(inds);
 for(const key of ['position','color'])g.setAttribute(key,new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
 const mesh=new THREE.Mesh(g,qcLeadRopeMaterial);mesh.frustumCulled=false;scene.add(mesh);qcLeadVisuals.push(mesh);return mesh;
}
function qcLeadRender(hidden,t){
 const rows=hidden?[]:qc15Guest()?qcLeadRemoteRows:qcLeadFrame();
 rows.forEach(([x,y,z,a,b,c],i)=>{
  const mesh=qcLeadVisuals[i]||qcLeadRope(),p=mesh.geometry.attributes.position,colors=mesh.geometry.attributes.color;
  const changed=!(mesh.userData.row||[]).every((k,j)=>Math.abs(k-[x,y,z,a,b,c][j])<.001)||!mesh.userData.row;
  if(changed)mesh.userData.row=[x,y,z,a,b,c];
  const light=!mesh.visible||t>=(mesh.userData.lightAt??0);
  if(light)mesh.userData.lightAt=t+100;
  const dx=a-x,dz=c-z,span=Math.hypot(dx,dz),width=.022;
  const sx=span>.001?-dz/span*width:width,sz=span>.001?dx/span*width:0;
  const sag=Math.min(.46,span*.13);
  if(light||changed)for(let n=0;n<=QC_LEAD_SEGMENTS;n++){
   const k=n/QC_LEAD_SEGMENTS,px=x+(a-x)*k,py=y+(b-y)*k-Math.sin(Math.PI*k)*sag,pz=z+(c-z)*k,j=n*4;
   if(changed){
    p.setXYZ(j,px+sx,py,pz+sz);p.setXYZ(j+1,px-sx,py,pz-sz);
    p.setXYZ(j+2,px,py+width,pz);p.setXYZ(j+3,px,py-width,pz);
   }
   if(light){
    const shade=qcEntityLight(px,py,pz)*(n%2?.81:1);
    for(let v=0;v<4;v++)colors.setXYZ(j+v,.65*shade,.35*shade,.15*shade);
   }
  }
  if(changed)p.needsUpdate=true;if(light)colors.needsUpdate=true;mesh.visible=true;
 });
 for(let i=rows.length;i<qcLeadVisuals.length;i++)qcLeadVisuals[i].visible=false;
}

