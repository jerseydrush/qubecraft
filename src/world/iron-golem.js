'use strict';
const QC_IRON_GOLEM_EGG=15450;
const QC_GOLEM_COOLDOWN=180,QC_GOLEM_RADIUS=15;
const qcGolemCooldowns=[];
let qcGolemScan=0;
const QC_GOLEM_ART_ROWS=['torso','mantle','waist','head','nose','shoulder','upper-arm','forearm','fist','thigh','shin','foot','vine-arm'];
let qcGolemAtlas=null;
function qcGolemTexture(){
 if(qcGolemAtlas)return qcGolemAtlas;
 const canvas=document.createElement('canvas'),n=16,cols=6,rows=QC_GOLEM_ART_ROWS.length;
 canvas.width=n*cols;canvas.height=n*rows;
 const c=canvas.getContext('2d'),base=[196,192,171],high='#e5e2ca',edge='#6d6d61',seam='#999287',oxide='#8f7664';
 const highlight=[3,-13,15,-24,7,-9];
 for(const [row,part] of QC_GOLEM_ART_ROWS.entries())for(let face=0;face<cols;face++){
  const dx=face*n,dy=row*n,front=face===4,back=face===5,top=face===2,dark=part==='waist'||part==='foot';
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(dx+x,dy+y,w,h)};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const speck=(x*37+y*19+x*y*17+row*43+face*71)%29;
   const d=highlight[face]-(dark?19:0)+(speck===0?-21:speck<5?-10:speck>25?13:3)-(y===15||x===15?14:0);
   r(x,y,1,1,'rgb('+base.map(v=>v+d).join(',')+')');
  }
  if(face===3)continue;
  r(1,0,13,1,high);r(0,1,1,12,seam);r(14,2,1,12,'#716e63');r(2,15,12,1,edge);
  if(part==='head'){
   r(1,2,14,1,back?seam:'#afab96');
   if(front){
    r(2,5,12,1,'#787468');r(2,6,4,3,'#393530');r(10,6,4,3,'#393530');
    r(3,7,2,1,'#aa4336');r(11,7,2,1,'#aa4336');r(4,7,1,1,'#f18855');r(11,7,1,1,'#f18855');
    r(5,12,6,1,'#77695d');r(5,13,6,1,'#d8c9ae');r(1,11,1,3,oxide);
   }else if(!top){r(2,9,1,4,seam);r(3,12,2,1,'#ada18a')}
  }else if(part==='torso'||part==='mantle'){
   if(!top){r(1,3,14,1,seam);r(2,4,12,1,high)}
   if(front&&part==='torso'){
    r(4,4,1,8,'#a49e8b');r(10,5,1,6,'#b2aa97');r(4,12,7,1,'#aba08e');
    for(const [x,y] of [[2,4],[13,4],[2,12],[13,12]]){r(x,y,1,1,'#766c5b');r(x,y-1,1,1,high)}
    for(const [x,y] of [[2,1],[3,2],[3,3],[4,4],[4,5],[5,6],[5,7],[6,8],[6,9],[7,10],[7,11],[8,12]]){
     r(x,y,1,1,'#556846');if(y%2===0)r(x-1,y,1,1,'#748858');if(y%3===0)r(x+1,y,1,1,'#415840');
    }
    r(3,3,1,1,'#a2a571');r(6,9,1,1,'#96a76b');r(12,13,2,1,oxide);r(13,12,1,1,oxide);
   }else if(back&&part==='torso'){
    r(5,4,6,7,'#a9a38f');r(5,11,6,1,edge);for(let y=5;y<11;y+=2)r(6,y,4,1,seam);
    r(12,7,1,2,oxide);r(13,8,1,3,'#75816b');
   }
  }else if(part==='shoulder'||part==='forearm'||part==='vine-arm'||part==='shin'||part==='fist'||part==='foot'){
   r(2,4,12,1,seam);r(2,5,12,1,'#d2ceb7');
   r(3,12,10,1,'#989183');r(4,13,8,1,'#c6bfaa');
   if(front||back){for(const [x,y] of [[2,6],[13,6],[2,11],[13,11]])r(x,y,1,1,edge)}
   if((front||face===1)&&part==='vine-arm'){
    r(5,0,1,4,'#62774d');r(4,2,1,3,'#566e45');r(6,4,1,1,'#81965a');r(5,5,1,4,'#62754c');r(4,7,1,1,'#8d995f');
   }else if(front){r(2,8,1,3,oxide);r(3,10,1,1,'#a48c71')}
   if(part==='fist'||part==='foot')for(let x=4;x<14;x+=4)r(x,8,1,5,'#a49b8a');
  }else if(part==='upper-arm'||part==='thigh'){
   r(2,2,12,1,seam);if(front){r(3,4,1,9,'#ddd7bf');r(12,5,1,6,seam)}
  }
 }
 qcGolemAtlas=new THREE.CanvasTexture(canvas);qcGolemAtlas.magFilter=qcGolemAtlas.minFilter=THREE.NearestFilter;
 qcGolemAtlas.generateMipmaps=false;qcGolemAtlas.name='Qubecraft Iron Golem · original pixel atlas';
 return qcGolemAtlas;
}
function qcGolemPlate(g,part,size,at){
 const geometry=new THREE.BoxGeometry(...size),row=QC_GOLEM_ART_ROWS.indexOf(part),rows=QC_GOLEM_ART_ROWS.length,uv=geometry.attributes.uv;
 for(let i=0;i<uv.count;i++){
  const u=.035+.93*uv.getX(i),v=.035+.93*uv.getY(i);
  uv.setXY(i,(Math.floor(i/4)+u)/6,1-(row+1-v)/rows);
 }
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:qcGolemTexture()}));
 mesh.position.set(...at);mesh.userData.base=new THREE.Color(0xffffff);mesh.userData.qcGolemPlate=part;
 g.add(mesh);return mesh;
}
function qcGolemModel(){
 const mesh=new THREE.Group(),p=(part,size,at,target=mesh)=>qcGolemPlate(target,part,size,at);
 // Silhouette, foot contact and limb pivots stay within the established physical envelope.
 p('torso',[.96,.79,.52],[0,1.411,0]);p('waist',[.73,.15,.43],[0,.938,0]);
 p('mantle',[.98,.105,.56],[0,1.746,0]);p('mantle',[.45,.083,.41],[0,1.823,-.018]);
 p('head',[.58,.49,.52],[0,2.064,0]);p('head',[.55,.063,.5],[0,2.323,-.006]);
 p('nose',[.17,.165,.105],[0,2.019,.303]);
 const arms=[],legs=[];
 for(const sign of [-1,1]){
  const arm=new THREE.Group(),leg=new THREE.Group();mesh.add(arm,leg);
  arm.position.set(sign*.63,1.75,0);leg.position.set(sign*.218,.89,0);
  p('shoulder',[.32,.205,.402],[0,-.02,0],arm);
  p(sign<0?'vine-arm':'upper-arm',[.282,.405,.345],[0,-.264,-.007],arm);
  p('forearm',[.297,.335,.373],[0,-.604,0],arm);
  p('fist',[.296,.207,.397],[0,-.874,.018],arm);
  p('thigh',[.312,.354,.34],[0,-.198,-.01],leg);
  p('shin',[.324,.298,.357],[0,-.507,0],leg);
  p('foot',[.352,.209,.451],[0,-.785,.036],leg);
  arms.push(arm);legs.push(leg);
 }
 mesh.userData.qcGolemArms=arms;mesh.userData.qcGolemLegs=legs;return mesh;
}
const qcGolemNear=(a,b,r=QC_GOLEM_RADIUS)=>Math.abs(a[1]-b[1])<=8&&Math.hypot(a[0]-b[0],a[2]-b[2])<=r;
function qcGolemHome(value){
 return Array.isArray(value)&&value.length===3&&value.every(Number.isFinite)&&inside(...value.map(Math.floor))?value.slice():null;
}
function qcGolemSpace(x,y,z,ignore=null){
 const r=.69;
 if(x<r||z<r||x>N-r||z>N-r||y<MIN_Y||y+2.4>=H)return false;
 for(let a=Math.floor(x-r);a<=Math.floor(x+r);a++)for(let b=Math.floor(z-r);b<=Math.floor(z+r);b++)
  for(let h=Math.floor(y+.002);h<=Math.floor(y+2.398);h++){
   const block=get(a,h,b);
   if((qcSolid(block)||isLava(block))&&!ignore?.has(idx(a,h,b)))return false;
  }
 return true;
}
function qcGolemSupport(x,y,z){const id=get(Math.floor(x),Math.floor(y-.01),Math.floor(z));return qcSolid(id)&&!isLava(id)&&!FENCE.has(id);}
function qcGolemRestore(save){
 qcGolemScan=0;qcGolemCooldowns.length=0;
 for(const row of Array.isArray(save?.qcGolemCooldowns)?save.qcGolemCooldowns.slice(0,48):[]){
  const home=qcGolemHome(row?.p);
  if(home&&Number.isFinite(row.t)&&row.t>0)qcGolemCooldowns.push({p:home,t:Math.min(QC_GOLEM_COOLDOWN,row.t)});
 }
}
function qcGolemDeath(m){
 if(!m.qcGolemHome)return;
 qcGolemCooldowns.push({p:m.qcGolemHome.slice(),t:QC_GOLEM_COOLDOWN});
 if(qcGolemCooldowns.length>48)qcGolemCooldowns.shift();
 dirty=true;
}
function qcGolemNaturalTick(dt){
 for(let i=qcGolemCooldowns.length-1;i>=0;i--)if((qcGolemCooldowns[i].t-=dt)<=0)qcGolemCooldowns.splice(i,1);
 if(qcMobDim()!=='overworld'||gamerules.doMobSpawning===false)return;
 if((qcGolemScan-=dt)>0)return;
 qcGolemScan=5;
 const villagers=mobs.filter(m=>m.kind==='villager'&&!m.dead&&m.hp>0);
 if(villagers.length<5)return;
 const live=mobs.filter(m=>m.qcType==='iron_golem'&&m.qcGolemHome);
 const centers=(typeof qcVillageSites==='undefined'?[]:qcVillageSites).map(site=>site.center);
 for(const m of villagers)if(!centers.some(home=>qcGolemNear(home,[m.x,m.y,m.z],12)))centers.push([m.x,m.y,m.z]);
 for(const home of centers){
  if(live.some(m=>qcGolemNear(home,m.qcGolemHome,19))||qcGolemCooldowns.some(row=>qcGolemNear(home,row.p,19)))continue;
  if(villagers.filter(m=>qcGolemNear(home,[m.x,m.y,m.z],12)).length<5)continue;
  if(Math.hypot(P.x-home[0],P.z-home[2])>40)continue;
  for(let i=0;i<44;i++){
   const a=i*2.39996,r=3+i%7,x=Math.floor(home[0]+Math.cos(a)*r)+.5,z=Math.floor(home[2]+Math.sin(a)*r)+.5;
   for(const dy of [0,1,-1,2,-2,3,-3]){
    const y=Math.floor(home[1])+dy;
    if(!qcGolemSupport(x,y,z)||!qcGolemSpace(x,y,z)||isWater(get(x|0,y,z|0)))continue;
    if(mobs.some(m=>m.hp>0&&!m.dead&&Math.abs(m.y-y)<1.6&&Math.hypot(m.x-x,m.z-z)<.9))continue;
    const golem=qcAddMob('iron_golem',[x,y,z],{naturalSpawn:true,qcGolemHome:home});
    if(golem){dirty=true;return}
   }
  }
 }
}
function qcGolemCheckBuild(x,y,z){
 const pumpkin=get(x,y,z);
 if(pumpkin!==QC_PUMPKIN&&qcFruitFacings.get(pumpkin)?.base!==QC_CARVED_PUMPKIN)return false;
 if(get(x,y-1,z)!==QC_IRON_BLOCK||get(x,y-2,z)!==QC_IRON_BLOCK)return false;
 for(const [dx,dz] of [[1,0],[0,1]]){
  if(get(x+dx,y-1,z+dz)!==QC_IRON_BLOCK||get(x-dx,y-1,z-dz)!==QC_IRON_BLOCK)continue;
  const cells=[[x,y,z],[x,y-1,z],[x,y-2,z],[x+dx,y-1,z+dz],[x-dx,y-1,z-dz]];
  const pos=[x+.5,y-2,z+.5],clear=new Set(cells.map(p=>idx(...p)));
  if(!qcGolemSpace(...pos,clear))continue;
  const golem=qcAddMob('iron_golem',pos,{hp:QC_TYPES.iron_golem.hp});
  if(!golem)return false;
  for(const cell of cells)setBlock(...cell,0,true);
  spawnParticles(x,y-1.2,z,'#d4d0ba',12);dirty=true;return true;
 }
 return false;
}
function qcGolemProvoke(m,seconds,player){
 m.qcGolemAnger=Math.max(m.qcGolemAnger||0,seconds);
 m.qcGolemAggressor=player??(typeof qc15Shooter==='function'?qc15Shooter():null);
}
function qcGolemPlayer(m){
 if(!(m.qcGolemAnger>0))return null;
 const id=m.qcGolemAggressor,room=typeof qc15Room==='undefined'?null:qc15Room;
 if(!id||id===room?.id)return gameMode==='survival'&&P.hp>0?{x:P.x,y:P.y,z:P.z,player:true}:null;
 if(!room?.host||!qc15Roster.some(row=>row.id===id&&row.ready))return null;
 const account=room.accounts.get(id);
 if(!account||account.hp<=0||qc15AccountMode(account,room)!=='survival')return null;
 const [x,y,z]=account.p;return {x,y,z,player:true,account,id};
}
function qcGolemLine(m,target){
 const dx=target.x-m.x,dz=target.z-m.z,dy=(target.y+.85)-(m.y+1.38),d=Math.hypot(dx,dy,dz),steps=Math.ceil(d/.27);
 for(let i=1;i<steps;i++){const t=i/steps;if(qcSolid(get(Math.floor(m.x+t*dx),Math.floor(m.y+1.38+t*dy),Math.floor(m.z+t*dz))))return false;}
 return true;
}
function qcGolemHostile(target){return target.hp>0&&!target.dead&&target.hostile&&(!QC_TYPES[target.qcType]?.neutral||target.anger>0);}
function qcGolemAttack(m,target){
 const damage=8+Math.floor(Math.random()*5),impact={x:m.x,z:m.z,power:4.4,lift:3.25};
 m.cd=1.3;m.qcGolemSwing=.42;
 if(target.player){
  if(!target.account)damagePlayer(damage,false,impact,null,m);
  else{
   qc15WithPlayer(target.account,()=>damagePlayer(damage,false,impact,null,m));
   qc15SendInventory(target.id,target.account);
  }
 }else{
  target.hp-=qcMitigateDamage(target,damage);qcMarkMobHurt(target,.35);
  const dx=target.x-m.x,dz=target.z-m.z,len=Math.max(.1,Math.hypot(dx,dz));
  target.qcKnockX=dx/len*4.7;target.qcKnockZ=dz/len*4.7;target.vy=Math.max(target.vy||0,2.6);
  if(target.hp<=0)target.dead=.45;
  qcMobAttackSound(m);
 }
 dirty=true;
}
function qcGolemGroundStep(m,x,z){
 if(qcGolemSpace(x,m.y,z)&&(qcGolemSupport(x,m.y,z)||qcGolemSupport(x,m.y-1,z)))return 0;
 if(qcGolemSupport(x,m.y+1,z)&&qcGolemSpace(x,m.y+1,z))return 1;
 return null;
}
function qcGolemIdleWalk(m,dt){
 m.wander=(m.wander||0)-dt;
 if(m.wander>0)return m.qcGolemWalk===true;
 if(m.qcGolemWalk){m.qcGolemWalk=false;m.wander=.55+Math.random()*.65;return false}
 const home=m.qcGolemHome??m.home,dx=home[0]-m.x,dz=home[2]-m.z;
 const heading=Math.hypot(dx,dz)>6.1?Math.atan2(dx,dz):m.yaw+(Math.random()-.5)*2.4;
 const turn=Math.random()<.5?-1:1;
 for(const offset of [0,.68,-.68,1.43,-1.43,2.23,-2.23,Math.PI]){
  const yaw=heading+offset*turn,x=m.x+Math.sin(yaw)*.83,z=m.z+Math.cos(yaw)*.83;
  const step=qcGolemGroundStep(m,x,z);
  if(step===null||isWater(get(Math.floor(x),Math.floor(m.y+step),Math.floor(z))))continue;
  m.yaw=yaw;m.wander=2.3+Math.random()*2.1;m.qcGolemWalk=true;return true;
 }
 m.wander=.55+Math.random()*.55;return false;
}
function qcGolemUpdate(m,dt){
 m.qcGolemAnger=Math.max(0,(m.qcGolemAnger||0)-dt);
 m.qcGolemSwing=Math.max(0,(m.qcGolemSwing||0)-dt);
 const player=qcGolemPlayer(m),distance=t=>Math.hypot(t.x-m.x,t.y-m.y,t.z-m.z);
 let target=player&&distance(player)<17?player:null;
 if(!target){
  if((m.qcGolemTargetScan=(m.qcGolemTargetScan||0)-dt)<=0){
   m.qcGolemTargetScan=.22;let nearest=14;m.qcGolemTarget=null;
   for(const foe of mobs){if(!qcGolemHostile(foe))continue;const d=distance(foe);
    if(d<nearest&&Math.abs(foe.y-m.y)<3&&qcGolemLine(m,foe)){nearest=d;m.qcGolemTarget=foe;}
   }
  }
  if(m.qcGolemTarget&&qcGolemHostile(m.qcGolemTarget)&&distance(m.qcGolemTarget)<16)target=m.qcGolemTarget;
 }
 let walking=!target&&qcGolemIdleWalk(m,dt);
 if(target){
  m.wander=0;m.qcGolemWalk=false;
  m.yaw=Math.atan2(target.x-m.x,target.z-m.z);
  const melee=distance(target)<(target.player?2.05:2.15)&&Math.abs(m.y-target.y)<1.8&&qcGolemLine(m,target);
  walking=!melee;
  if(melee&&m.cd<=0)qcGolemAttack(m,target);
  if(melee&&!target.player&&!target.dead&&distance(target)<1.7&&(m.qcGolemCounter=(m.qcGolemCounter||0)-dt)<=0){
   m.qcGolemCounter=1.2;const amount=QC_TYPES[target.qcType]?.hit??2;
   m.hp-=qcMitigateDamage(m,amount);qcMarkMobHurt(m,.28);if(m.hp<=0)m.dead=.45;
  }
 }
 if(walking){
  const speed=(target?2.0:1.08)*dt*qcMobElixirSpeed(m),dx=Math.sin(m.yaw)*speed,dz=Math.cos(m.yaw)*speed;
  const nx=m.x+dx,nz=m.z+dz,step=qcGolemGroundStep(m,nx,nz);
  if(step!==null&&(target||!isWater(get(Math.floor(nx),Math.floor(m.y+step),Math.floor(nz))))){
   m.x=nx;m.z=nz;if(step){m.y+=step;m.vy=0}
  }else{walking=false;m.qcGolemWalk=false;m.wander=target?0:.12;}
 }
 m.vy=Math.max(-12,m.vy-18*dt);
 const y=m.y+m.vy*dt;
 if(qcGolemSpace(m.x,y,m.z))m.y=y;
 else{if(m.vy<0&&qcGolemSpace(m.x,Math.floor(m.y+.01),m.z))m.y=Math.floor(m.y+.01);m.vy=0;}
 m.phase+=dt*(walking?7:2);
 const swing=walking?Math.sin(m.phase)*.31:0,attack=m.qcGolemSwing>0?Math.sin((m.qcGolemSwing/.42)*Math.PI)*1.38:0;
 const {qcGolemArms:arms,qcGolemLegs:legs}=m.mesh.userData;
 for(let i=0;i<2;i++){arms[i].rotation.x=(i?-swing:swing)-attack;legs[i].rotation.x=i?swing:-swing;}
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}
