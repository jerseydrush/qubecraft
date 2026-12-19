'use strict';
const QC_VILLAGE_TRADE_RANGE=5;
let qcVillageTradePanel=null;
const qcVillageTradeTarget=id=>mobs.find(m=>m.kind==='villager'&&m.qcVillageId===id&&!m.dead&&m.hp>0);
const qcVillageTradeNear=m=>!!m&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<=QC_VILLAGE_TRADE_RANGE;
const qcVillageTradeName=id=>tr().items[id]||I18N.en.items[id]||'#'+id;
const qcVillageTradeRole=role=>({
 brewer:qc13Text('Brewer','\u0417\u0435\u043b\u044c\u0435\u0432\u0430\u0440','\u0417\u0456\u043b\u043b\u0454\u0432\u0430\u0440','Alquimista'),
 mason:qc13Text('Mason','Каменщик','Муляр','Cantero'),
 farmer:qc13Text('Farmer','Фермер','Фермер','Granjero'),
 smith:qc13Text('Smith','Кузнец','Коваль','Herrero'),
 librarian:qc13Text('Librarian','Библиотекарь','Бібліотекар','Bibliotecario'),
 cartographer:qc13Text('Cartographer','Картограф','Картограф','Cartógrafo'),
 unemployed:qc13Text('Unemployed Villager','Безработный житель','Безробітний селянин','Aldeano desempleado'),
 nitwit:qc13Text('Nitwit','Бездельник','Нероба','Aldeano simplón')
})[role]||'';
function qcVillageTradeText(key){
 const labels={
  close:['Close trade','Закрыть обмен','Закрити обмін','Cerrar intercambio'],
  balance:['Your emeralds: ','Ваши изумруды: ','Ваші смарагди: ','Tus esmeraldas: '],
  available:['In stock: ','В наличии: ','У наявності: ','Disponibles: '],
  sold:['Sold out','Товар закончился','Товар закінчився','Agotado'],
  cost:['Missing items for this trade','Не хватает предметов для обмена','Бракує предметів для обміну','Faltan objetos para el intercambio'],
  full:['Inventory full','Инвентарь заполнен','Інвентар заповнено','Inventario lleno'],
  busy:['Waiting for the host…','Ожидание хоста…','Очікування хоста…','Esperando al anfitrión…'],
  closed:['Trade is no longer available','Обмен больше недоступен','Обмін більше недоступний','El intercambio ya no está disponible'],
  range:['Move closer to the villager','Подойдите ближе к жителю','Підійдіть ближче до жителя','Acércate al aldeano'],
  blocked:['Cannot trade in this mode','В этом режиме обмен недоступен','У цьому режимі обмін недоступний','No se puede comerciar en este modo'],
  success:['Trade completed','Обмен завершён','Обмін завершено','Intercambio completado'],
  empty:['This villager has no offers.','У этого жителя нет предложений.','У цього селянина немає пропозицій.','Este aldeano no ofrece intercambios.'],
  cured:['Cured villager discount','Скидка за лечение жителя','Знижка за лікування селянина','Descuento por curar al aldeano'],
  invalid:['Trade not available','Обмен недоступен','Обмін недоступний','Intercambio no disponible']
 };
 return qc13Text(...(Object.hasOwn(labels,key)?labels[key]:labels.invalid));
}
function qcVillageTradeInventory(){
 return {stacks:qcStackList,limit:qcStackLimit,usedSlots:qcInventoryUsed(),maxSlots:QC_INVENTORY_CAP};
}
function qcVillageTradeExecute(m,index){
 if(qc15Guest()||gameMode==='spectator'||P.hp<=0)return {ok:false,reason:'blocked'};
 if(!m||qcVillageTradeTarget(m.qcVillageId)!==m)return {ok:false,reason:'closed'};
 if(!qcVillageTradeNear(m))return {ok:false,reason:'range'};
 const offer=QCVillageTrade.offers(m.qcProfession)[index];
 if(!offer||!validItem(offer[0])||!validItem(offer[2])||qcCreativeOnly(offer[2]))return {ok:false,reason:'invalid'};
 const plan=QCVillageTrade.inspect(m.qcProfession,m.qcTradeStocks,index,qcVillageTradeInventory(),m.qcCured);
 if(!plan.ok)return plan;
 // No yield, async work or late affordability check between these writes.
 // The plan counts slots released by the payment, so stock/credits cannot be lost to a full inventory.
 for(const [slot,count] of plan.take)qcTakeInvStack(plan.input,slot,count);
 qcGearPut(plan.output,plan.yieldCount);
 P.inv[plan.output]=(P.inv[plan.output]||0)+plan.yieldCount;
 qcSyncHotStacks();m.qcTradeStocks=plan.stock;dirty=true;
 if(!qc15Remote()){renderBar();save()}
 return {ok:true};
}
function qcVillageTradeFeedback(result){
 const view=qcVillageTradePanel;
 if(!view||!result)return;
 clearTimeout(view.timer);view.timer=0;view.pending=false;
 view.status.textContent=qcVillageTradeText(result.ok===true?'success':result.reason);
 if(result.ok===true){haptic();qcVillagerTradeSound()}
 qcVillageTradeRefresh();
}
function qcVillageTradeRefresh(){
 const view=qcVillageTradePanel;if(!view)return;
 if(view.world!==data||!worldLoaded||P.hp<=0){qcCloseVillageTrade(false);return}
 const m=qcVillageTradeTarget(view.id);
 if(!m||m.qcProfession!==view.role||!qcVillageTradeNear(m)){
  view.status.textContent=qcVillageTradeText(m&&m.qcProfession===view.role?'range':'closed');
  for(const row of view.rows)row.button.disabled=true;
  return;
 }
 const snapshot=qcVillageTradeInventory(),stock=QCVillageTrade.normalizeStocks(view.role,m.qcTradeStocks),coins=P.inv[QC_EMERALD]||0;
 view.balance.textContent=qcVillageTradeText('balance')+coins+(m.qcCured===true&&view.rows.length?' · '+qcVillageTradeText('cured'):'');
 for(const [index,row] of view.rows.entries()){
  row.cost.textContent=QCVillageTrade.price(row.offer,m.qcCured)+' × '+qcVillageTradeName(row.offer[0]);
  const plan=QCVillageTrade.inspect(view.role,stock,index,snapshot,m.qcCured);
  const label=stock[index]?qcVillageTradeText('available')+stock[index]:qcVillageTradeText('sold');
  row.button.disabled=view.pending||!plan.ok;
  row.detail.textContent=!plan.ok&&plan.reason!=='sold'?label+' · '+qcVillageTradeText(plan.reason):label;
 }
}
function qcCloseVillageTrade(resume=true){
 const view=qcVillageTradePanel;if(!view)return false;
 clearTimeout(view.timer);qcVillageTradePanel=null;
 window.removeEventListener('keydown',view.onKey,true);view.cover.remove();
 if(resume&&view.world===data&&worldLoaded&&P.hp>0){resetControls();playing=true;lock()}
 return true;
}
function qcOpenVillageTrade(picked){
 if(qcVillageTradePanel||!playing||!worldLoaded||gameMode==='spectator'||P.hp<=0)return false;
 const m=picked&&qcVillageTradeTarget(picked.qcVillageId);
 if(!qcVillageTradeNear(m)||!QCVillageTrade.roles.includes(m.qcProfession))return false;
 const element=(tag,className)=>{const el=document.createElement(tag);if(className)el.className=className;return el};
 const cover=element('div');cover.id='qc-village-trade';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');
 cover.setAttribute('aria-labelledby','qc-village-title');
 const pane=element('section','qc-village-pane'),header=element('header','qc-village-header'),title=element('h2');
 title.id='qc-village-title';title.textContent=qcVillageTradeRole(m.qcProfession);
 const done=element('button');done.type='button';done.textContent='×';done.setAttribute('aria-label',qcVillageTradeText('close'));
 done.onclick=()=>qcCloseVillageTrade();
 const balance=element('p','qc-village-balance'),list=element('div','qc-village-offers'),status=element('p','qc-village-status');
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const view={cover,status,balance,role:m.qcProfession,id:m.qcVillageId,world:data,pending:false,timer:0,rows:[]};
 for(const [index,offer] of QCVillageTrade.offers(view.role).entries()){
  const [,,output,count]=offer;
  const button=element('button');button.type='button';button.dataset.trade=String(index);
  const cost=element('span'),arrow=element('span'),reward=element('span'),detail=element('small');

  arrow.textContent='→';arrow.setAttribute('aria-hidden','true');
  reward.textContent=count+' × '+qcVillageTradeName(output);
  button.append(cost,arrow,reward,detail);list.append(button);view.rows.push({button,detail,cost,offer});
  button.onclick=()=>{
   const target=qcVillageTradeTarget(view.id);
   if(!target||!qcVillageTradeNear(target)){qcVillageTradeRefresh();return}
   if(qc15Guest()){
    if(view.pending)return;
    if(!qc15Room?.ready){qcVillageTradeFeedback({ok:false,reason:'closed'});return}
    view.pending=true;view.status.textContent=qcVillageTradeText('busy');
    view.timer=setTimeout(()=>qcVillageTradeFeedback({ok:false,reason:'closed'}),4500);
    qc15Action('village-trade',{id:view.id,trade:index});qcVillageTradeRefresh();
   }else qcVillageTradeFeedback(qcVillageTradeExecute(target,index));
  };
 }
 if(!view.rows.length)list.textContent=qcVillageTradeText('empty');
 header.append(title,done);pane.append(header,balance,list,status);cover.append(pane);
 view.onKey=event=>{
  // Phone rotation and disabled offer buttons can move focus outside the panel.
  event.stopImmediatePropagation();
  if(event.key==='Escape'){event.preventDefault();qcCloseVillageTrade();return}
  if(event.key==='Tab'){
   const active=[done,...view.rows.map(r=>r.button).filter(button=>!button.disabled)];
   const index=active.indexOf(document.activeElement),next=index+(event.shiftKey?-1:1);
   if(next<0||next>=active.length||index<0){event.preventDefault();active[event.shiftKey?active.length-1:0].focus()}
  }
 };
 cover.onclick=event=>{if(event.target===cover)qcCloseVillageTrade()};
 document.body.append(cover);qcVillageTradePanel=view;
 window.addEventListener('keydown',view.onKey,true);
 resetControls();playing=false;qc14ReleaseMouse();
 qcVillageTradeRefresh();done.focus({preventScroll:true});return true;
}
