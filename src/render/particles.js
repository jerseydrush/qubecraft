'use strict';
/* Particles */
const particles=[],pGeo=new THREE.BoxGeometry(.15,.15,.15);
const qcParticleQueue=[],qcParticlePool=[];
const QC_NETHER_MOTES={
 'Nether Wastes':[['#a44b39','#d66e48'],.25,.75],
 'Soul Sand Valley':[['#7a839e','#a3a9c5'],-.09,.86],
 'Basalt Deltas':[['#8f8797','#b6aeb9'],-.29,.58],
 'Warped Forest':[['#519d9c','#78c7b9'],.08,.77],
 'Crimson Forest':[['#b84a5a','#d46975'],.15,.72]
};
let qcNetherMoteTimer=0;
function qcNetherMotes(dt){
 if(qcDimName!=='nether'||!playing||reducedMotion.matches)return;
 qcNetherMoteTimer-=dt;if(qcNetherMoteTimer>0)return;
 const [colors,rise,interval]=QC_NETHER_MOTES[qcDimensionBiome(Math.floor(P.x),Math.floor(P.z))]||QC_NETHER_MOTES['Nether Wastes'];
 const low=qcVisualScale<.8;
 qcNetherMoteTimer=interval*(.85+Math.random()*.45)*(low?1.8:1);
 for(let i=0;i<(low?4:7);i++){
  const a=Math.random()*2*Math.PI,r=2.4+Math.random()*6.5;
  const x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,y=P.y-.45+Math.random()*5.1;
  const bx=Math.floor(x),by=Math.floor(y),bz=Math.floor(z);
  if(!inside(bx,by,bz)||get(bx,by,bz)!==0)continue;
  qcParticleEffect(6,x,y,z,colors[Math.random()*colors.length|0],.19+Math.random()*.22,rise);break;
 }
}
function spawnParticles(x,y,z,col,n=8){qcQueueParticle(x,y,z,col,n,0)}
function qcParticleEffect(kind,x,y,z,color,scale=1,surface=0){qcQueueParticle(x,y,z,color,1,kind,scale,surface)}
function qcQueueParticle(x,y,z,col,n,kind,scale,surface){
 const cap=qcVisualScale<.8?28:48;
 if(qcParticleQueue.length>=cap)return;
 const job=qcParticlePool.pop()||[];
 job[0]=x;job[1]=y;job[2]=z;job[3]=col;job[4]=Math.max(1,Math.round(n*qcVisualScale));job[5]=kind;job[6]=scale;job[7]=surface;
 qcParticleQueue.push(job);
}
let qcMusicNoteTexture;
function qcMakeMusicParticle(x,y,z,col){
 if(!qcMusicNoteTexture){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
  const ctx=canvas.getContext('2d');
  ['...........','......##...','......###..','......#.##.','......#....','......#....','...####....','..#####....','..####.....','...##......'].forEach((row,dy)=>{
   for(let dx=0;dx<row.length;dx++)if(row[dx]==='#'){
    ctx.fillStyle='#525366';ctx.fillRect(dx+1,dy+1,1,1);
    ctx.fillStyle='#fff';ctx.fillRect(dx,dy,1,1);
   }
  });
  qcMusicNoteTexture=new THREE.CanvasTexture(canvas);qcMusicNoteTexture.magFilter=qcMusicNoteTexture.minFilter=THREE.NearestFilter;
  qcMusicNoteTexture.generateMipmaps=false;
 }
 const material=new THREE.SpriteMaterial({map:qcMusicNoteTexture,color:col,transparent:true,depthWrite:false,toneMapped:false});
 material.userData.remaining=1;
 const m=new THREE.Sprite(material);m.position.set(x,y,z);m.scale.setScalar(.37);scene.add(m);
 particles.push({m,vx:(Math.random()-.5)*.32,vy:.65,vz:(Math.random()-.5)*.32,life:1.2,qcMusicNote:true});
}
function qcFlushParticleQueue(){
 const budget=qcVisualScale<.8?40:72,cap=qcVisualScale<.8?160:280;
 let left=Math.min(budget,cap-particles.length),done=0;
 for(;done<qcParticleQueue.length&&left>0;done++){
  const job=qcParticleQueue[done],n=Math.min(job[4],left);
  if(job[5]===5){qcMakeMusicParticle(job[0],job[1],job[2],job[3]);left--;if(qcParticlePool.length<48)qcParticlePool.push(job);continue}
  qcMakeParticles(job[0],job[1],job[2],job[3],n);
  if(job[5]){
   const p=particles.at(-1);p.m.position.set(job[0],job[1],job[2]);
   if(job[5]===1){p.qcLamp=true;p.life=.38+Math.random()*.12;p.vx=(Math.random()-.5)*.12;p.vz=(Math.random()-.5)*.12;p.vy=.26;p.m.scale.setScalar(job[6]);}
   else if(job[5]===2){p.vx=p.vz=0;p.vy=-1;}
   else if(job[5]===4){p.qcCampfireSmoke=true;p.life=1.5+Math.random()*.4;p.vx=(Math.random()-.5)*.16;p.vz=(Math.random()-.5)*.16;p.vy=.66;p.m.scale.setScalar(job[6]);}
   else if(job[5]===3){p.m.scale.setScalar(.35);p.vx=p.vz=0;p.vy=.96;p.life=1.05;p.qcBubble=true;p.surface=job[7];}
   else if(job[5]===6){
    p.qcMote=true;p.life=p.duration=3.2+Math.random()*2;p.vx=(Math.random()-.5)*.48;p.vz=(Math.random()-.5)*.48;p.vy=job[7];
    p.m.scale.setScalar(job[6]);p.m.material.transparent=true;p.m.material.depthWrite=false;p.m.material.opacity=0;
   }
  }
  left-=n;
  if(qcParticlePool.length<48)qcParticlePool.push(job);
 }
 if(done)qcParticleQueue.splice(0,done);
 if(left<=0&&qcParticleQueue.length>18)qcParticleQueue.splice(0,qcParticleQueue.length-18);
}
function qcMakeParticles(x,y,z,col,n){
 const mat=new THREE.MeshBasicMaterial({color:col});mat.userData.remaining=n;
 for(let i=0;i<n;i++){
  const m=new THREE.Mesh(pGeo,mat);
  m.position.set(x+.2+Math.random()*.6,y+.2+Math.random()*.6,z+.2+Math.random()*.6);
  scene.add(m);particles.push({m,vx:(Math.random()-.5)*3.5,vy:1.5+Math.random()*2.5,vz:(Math.random()-.5)*3.5,life:.45});
 }
}
function qcRemoveParticle(p){
 p.m.removeFromParent();
 if(--p.m.material.userData.remaining===0)p.m.material.dispose();
}
function qcClearWorldParticles(){
 for(const p of particles)qcRemoveParticle(p);
 particles.length=0;qcNetherMoteTimer=0;
 for(const job of qcParticleQueue)if(qcParticlePool.length<48)qcParticlePool.push(job);
 qcParticleQueue.length=0;
}
function updateParticles(dt){
 qcFlushParticleQueue();
 for(let i=particles.length-1;i>=0;i--){
  const p=particles[i];p.life-=dt;
  if(p.life<=0){qcRemoveParticle(p);particles.splice(i,1);continue}
  if(p.qcMote){
   const k=p.m.position;k.x+=p.vx*dt;k.y+=p.vy*dt;k.z+=p.vz*dt;
   p.m.material.opacity=.68*Math.min(1,(p.duration-p.life)*2,p.life*1.4);
   if(get(Math.floor(k.x),Math.floor(k.y),Math.floor(k.z)))p.life=0;
   continue;
  }
  if(p.qcMusicNote){p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.material.opacity=Math.min(1,p.life*3.6);continue}
  if(p.qcLamp){p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.scale.multiplyScalar(Math.exp(-1.6*dt));continue}
  if(p.qcCampfireSmoke){p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.scale.setScalar(Math.min(1.65,p.life*1.85));continue;}
  if(p.qcLavaDrip){
   p.vy-=11*dt;p.m.position.y+=p.vy*dt;
   if(p.m.position.y<=p.basin)p.life=0;
   continue;
  }
  if(p.qcBubble){
   p.m.position.y+=p.vy*dt;p.m.scale.setScalar(.15+.34*(p.life/1.05));
   if(p.m.position.y+.025>=p.surface)p.life=0;
   continue;
  }
  p.vy-=12*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.scale.setScalar(p.life/.45);
 }
}
