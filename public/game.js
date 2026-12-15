import {initProfile, validName} from './profile.js';
import {track, gameReady, jobEvent, watchApply, playInput, recordShipment} from './analytics.js';
import {openOffice} from './office.js';
import {free,stops,desks,docks,loadingDock} from './grounds.js';
import {T,scene,camera,avatar,setVest,parked,label,render,exitSign,shuttleSign,dockSigns,syncTruck} from './scene.js';
const el=id=>document.getElementById(id),canvas=el('world'),names=['반갑습니다','도와주세요','상차 완료','수고했어요'];
const me=avatar(),others=new Map();scene.add(me.g);me.g.position.set(0,0,4);
let session,room=Number(new URLSearchParams(location.search).get('room'))||1,angle=.29,pitch=.66,zoom=17,emote,action,active='',moving=false,route=[],lastMsg,noticeTimer,busy=false;
let own={lift:0,cargo:0},center=new T.Vector3(0,0,2),stamp=performance.now();
function tagPlayer(m,name){
 if(m.display===name)return;
 if(m.tag){m.g.remove(m.tag);m.tag.material.map.dispose();m.tag.material.dispose();m.tag=null}
 m.display=name;
 if(!name)return;
 m.tag=label(name,'#fff',m===me?'#176889':'#283e4d',Math.min(3.2,Math.max(1.6,name.length*.25+.35)));
 m.g.add(m.tag);m.tag.position.y=2.55;
}
function msg(s){el('message').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el('message').textContent='',3300)}
const ring=new T.Mesh(new T.RingGeometry(.24,.34,32),new T.MeshBasicMaterial({color:0xffca45,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);ring.visible=false;
function walk(x,z,userInput=true){if(!free(x,z))return;cancelActivity();const sx=Math.round(me.g.position.x),sz=Math.round(me.g.position.z),ex=Math.round(x),ez=Math.round(z);
if(!free(ex,ez))return;const queue=[[sx,sz]],prev=new Map([[sx+','+sz,null]]);for(let i=0;i<queue.length;i++){const [a,b]=queue[i];if(a===ex&&b===ez)break;
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const u=a+dx,v=b+dz,key=u+','+v;if(!prev.has(key)&&free(u,v)&&free(u,b)&&free(a,v)){prev.set(key,[a,b]);queue.push([u,v])}}}
if(!prev.has(ex+','+ez))return;let cur=[ex,ez],steps=[];while(cur&&prev.get(cur.join(','))){steps.unshift(cur);cur=prev.get(cur.join(','))}if(ex!==x||ez!==z){if(steps.length&&Math.hypot(x-steps.at(-1)[0],z-steps.at(-1)[1])<.51)steps.pop();steps.push([x,z])}if(userInput&&steps.length)playInput();route=steps;ring.position.set(x,.065,z);ring.visible=true}
const touches=new Map(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);let dragged=false,start,dist=0;
const pinch=()=>{const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===1){start=[e.clientX,e.clientY];dragged=false}else{dragged=true;dist=pinch()}};
canvas.onpointermove=e=>{const p=touches.get(e.pointerId);if(!p)return;touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const n=pinch();zoom=T.MathUtils.clamp(zoom*dist/Math.max(1,n),6,36);dist=n;return}
if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)dragged=true;if(dragged){angle-=(e.clientX-p[0])*.008;pitch=T.MathUtils.clamp(pitch+(e.clientY-p[1])*.005,.27,1.29)}};
canvas.onpointerup=e=>{touches.delete(e.pointerId);if(dragged)return;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);const dockHit=ray.intersectObjects(dockSigns,false)[0];if(dockHit){const dock=docks[dockSigns.indexOf(dockHit.object)];walk(dock.x,dock.z);return}if(ray.intersectObjects([exitSign,shuttleSign],false).length){walk(stops.shuttle[1],stops.shuttle[2]);return}const p=new T.Vector3();if(ray.ray.intersectPlane(plane,p))walk(p.x,p.z)};
canvas.onpointercancel=e=>{touches.delete(e.pointerId);dragged=true};canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),6,36)};
function state(model,p,t){setVest(model,p.vest,p.outfit);model.lift.visible=!!p.lift;model.person.position.y=p.lift?.59:0;model.pack.visible=!!p.cargo;model.pack.position.set(0,p.lift?.33:.61,p.lift?1.45:.53);model.pack.scale.setScalar(p.cargo===2?1.85:1);
const speaking=p.spoken&&t-p.spoken<2900;if(speaking&&model.spoken!==p.spoken){clearBubble(model);model.bubble=label(names[p.emote],'#173547','#fff3cd',2.2);model.g.add(model.bubble);model.bubble.position.y=3.1;model.spoken=p.spoken}if(!speaking)clearBubble(model);
model.arms[1].rotation.z=speaking?1.9:0;model.arms[0].rotation.x=p.cargo?-.9:0}
function clearBubble(m){if(m.bubble){m.g.remove(m.bubble);m.bubble.material.map.dispose();m.bubble.material.dispose();m.bubble=null}}
const post=async b=>fetch('/api/world',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
let offset=0,chosenVest,activity=null,activityStart=0;
const storage={get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
const nick=initProfile(storage,panel,msg,n=>tagPlayer(me,'나 · '+n));
window.addEventListener('pagehide',e=>{
 if(!e.persisted&&session&&crew.some(p=>p.id===session.id&&Object.hasOwn(p,'nickname')))fetch('/api/world',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({token:session.token,leave:true})}).catch(()=>{});
});
const profile=storage.get('world.shipping.profile')||crypto.randomUUID();
storage.set('world.shipping.profile',profile);
let savedOutfit=Number(storage.get('world.outfit')??-1);
if(!Number.isInteger(savedOutfit)||savedOutfit<0||savedOutfit>7){savedOutfit=Math.random()<.5?0:1;storage.set('world.outfit',String(savedOutfit))}
chosenVest=storage.get('world.vest')||'blue';own.outfit=savedOutfit;own.vest=chosenVest;
let pendingOutfit=savedOutfit,chosenDuty,crew=[];
let offered=!!storage.get('world.shipping.offered');
el('sideApply').hidden=!offered;
const watchSidebar=()=>watchApply(el('sideApply'));
watchSidebar();
el('panel').addEventListener('close',watchSidebar);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){watchSidebar();watchApply(el('content').querySelector('[data-apply]'))}});
function cancelActivity(){if(activity==='rest')me.g.position.set(21,0,7);activity=null}
function startActivity(key){
 route=[];activity=key;activityStart=performance.now();
 if(key==='rest'){track('facility_interaction',{work_action:'rest_seat'});me.g.position.set(22.58,0,7);me.g.rotation.y=-Math.PI/2;}
 else if(key==='drink')me.g.rotation.y=Math.PI/2;
 else if(key==='scan'||key==='pack')me.g.rotation.y=-Math.PI/2;
}
const activities={
 drink:['음료 마시기','음료를 마시는 중…','음료를 마셨어요.',1800],
 scan:['상품 바코드 스캔','바코드를 읽는 중…','스캔 완료 · 포장대에서 상품을 포장할 수 있어요.',1500],
 pack:['상품 포장하기','상자에 테이프를 붙이는 중…','상품 포장을 마쳤어요.',2000],
 rest:['휴게실에 앉기','일어나기','',Infinity]
};
function animateBody(m,p,distance,pose,now){
 m.phase=(m.phase+distance*4.6)%(Math.PI*2);
 const swing=distance>.001&&!p.lift?Math.sin(m.phase):0,seated=pose==='rest'||p.lift;
 m.person.position.y=p.lift?.59:pose==='rest'?.31:0;
 m.legs.forEach(({hip,knee},i)=>{const gait=i?-swing:swing;hip.rotation.x=seated?-1.43:-gait*.52;knee.rotation.x=seated?1.45:Math.max(0,gait)*.62;});
 const working=pose==='scan'||pose==='pack';
 m.arms.forEach((a,i)=>{a.rotation.x=pose==='drink'&&i===1?-2.25:working?-1.1+Math.sin(now*.012+i)*.25:p.cargo?-.9:(i?-1:1)*swing*.45;});
 m.cup.visible=pose==='drink';m.tool.visible=working;
}

let bays=[{},{}];
function recruitment(reason){
 if(offered||storage.get('world.shipping.offered')){offered=true;el('sideApply').hidden=false;return}
 offered=true;storage.set('world.shipping.offered','1');el('sideApply').hidden=false;
 if(el('panel').open)el('panel').close();
 panel('첫 작업 완료!', '<p>'+reason+'을 완료했어요. 실제 쿠팡 물류센터 알바에도 지원할 수 있어요.</p><a data-apply="first_task_modal" class="apply" target="_blank" rel="noopener" href="https://cls-coujob.coupang.com/?lptag=H_gametest">실제 쿠팡 알바 지원하고 급여받기</a>');
 watchApply(el('content').querySelector('a'));
 el('dismiss').textContent='게임 계속하기';
 el('content').querySelector('a').onclick=()=>el('panel').close();
}
function wardrobe(){
 track('facility_interaction',{work_action:'wardrobe_enter'});
 route=[];
 const code=own.outfit??savedOutfit;
 panel('옷장','<form id="outfitForm"><fieldset><legend>캐릭터</legend>'+['남성','여성'].map((v,i)=>'<label><input type="radio" name="character" value="'+i+'" '+((code&1)===i?'checked':'')+'>'+v+'</label>').join('')+'</fieldset><fieldset><legend>작업 조끼</legend>'+[['blue','파랑','#185595'],['orange','주황','#ff792b'],['purple','보라','#884abc'],['burgundy','버건디','#842d47']].map(([v,n,c])=>'<label><input type="radio" name="vest" value="'+v+'" '+(v===(own.vest||chosenVest)?'checked':'')+'><i class="swatch" style="background:'+c+'"></i>'+n+'</label>').join('')+'</fieldset><fieldset><legend>방한·작업 장비</legend>'+[[2,'목장갑'],[4,'털귀마개']].map(([v,n])=>'<label><input type="checkbox" name="gear" value="'+v+'" '+(code&v?'checked':'')+'>'+n+'</label>').join('')+'</fieldset><button>착용하기</button></form>');
 el('outfitForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);pendingOutfit=f.getAll('gear').reduce((c,v)=>c|Number(v),Number(f.get('character')));chosenVest=f.get('vest');action='dress';el('panel').close()};

}
function missionStep(){return own.cargo?['DOCK 01로 이동',docks[0].x,docks[0].z]:['입고 구역으로 이동',-5,2]}
el('mission').onclick=()=>{const [,x,z]=missionStep();walk(x,z)};
el('map').onclick=()=>{
 panel('구역 안내',Object.entries(stops).map(([key,[name]])=>'<button class="dest" data-stop="'+key+'">'+name+'</button>').join(''));
 for(const btn of el('content').querySelectorAll('.dest'))btn.onclick=()=>{el('panel').close();jobEvent('job_select',btn.dataset.stop);const [,x,z]=stops[btn.dataset.stop];walk(x,z)};
};
async function sync(){if(busy)return;busy=true;try{
if(!session){const r=await post({join:true,nickname:nick.name,room,profile,outfit:savedOutfit,vest:storage.get('world.vest')||'blue'});if(!r.ok)throw Error();session=await r.json();room=session.room;el('channel').textContent='센터 '+String(room).padStart(2,'0')+' ▾';}
const requested=action,expression=emote,origin=me.g.position.clone(),targetDock=loadingDock(origin.x,origin.z);action=undefined;emote=undefined;
const r=await post({token:session.token,nickname:nick.name,x:me.g.position.x,z:me.g.position.z,yaw:me.g.rotation.y,action:requested,vest:chosenVest,outfit:pendingOutfit,duty:chosenDuty,emote:expression});if(r.status===401){session=null;return}if(!r.ok)throw Error();const b=await r.json();offset=b.now-Date.now();
const local=b.peers.find(p=>p.id===session.id);if(!local)throw Error();crew=b.peers;gameReady();
nick.sync(Object.hasOwn(local,'nickname'));
const counts=new Map();
for(const p of crew){
 p.base=p===local?nick.name:validName(p.nickname)?p.nickname:'작업자';
 const key=p.base.toLowerCase();
 counts.set(key,(counts.get(key)||0)+1);
}
for(const p of crew){
 p.display=p.base+((counts.get(p.base.toLowerCase())>1||p.base==='작업자')?' #'+p.id:'');
}
tagPlayer(me,'나 · '+local.display);
if(requested==='load'&&!own.cargo&&local.cargo)jobEvent('job_complete','load');
if(requested==='lift'&&!own.lift&&local.lift)jobEvent('job_complete','lift');
if(requested==='assign'&&local.duty===chosenDuty)jobEvent('job_complete','staff');
if(requested==='dispatch'&&targetDock>=0&&bays[targetDock]?.boxes===12&&b.bays?.some(v=>v.bay===targetDock&&v.returns_at>b.now))jobEvent('job_complete','dispatch');
if(requested==='dress'){nick.dress(own,local);savedOutfit=local.outfit;storage.set('world.outfit',String(local.outfit));storage.set('world.vest',local.vest);msg('옷장 설정을 저장했어요.')}
if(requested==='assign')msg('담당 업무 · '+local.duty);if(requested==='lift'&&local.lift===own.lift)msg('다른 작업자가 지게차를 사용 중입니다');if(requested==='drop'&&own.cargo&&!local.cargo&&targetDock>=0){
 jobEvent('job_complete','drop');const quantity=own.cargo===2?4:1;recordShipment(quantity);origin.y=.82;
 msg(docks[targetDock].name+' 트럭에 '+quantity+'박스를 실었어요.');
}if(!own.washed&&local.washed){jobEvent('job_complete','wash');msg('박스 세척을 마쳤어요.');}
bays=docks.map((_,i)=>b.bays?.find(v=>v.bay===i)||{boxes:0,returns_at:0});
bays.forEach((bay,i)=>{
 const added=requested==='drop'&&own.cargo&&!local.cargo&&targetDock===i;
 syncTruck(i,bay.boxes,bay.returns_at,b.now,added?origin:null,added?(own.cargo===2?4:1):0);
});
own=local;el('progress').textContent='내 출고 '+b.shipped+'박스';
if(b.shipped>=1&&!offered)recruitment('박스 출고 작업');
el('total').textContent=b.total;el('compactTotal').textContent=b.total;el('online').textContent='● '+b.peers.length+'명 접속';parked.visible=!b.peers.some(p=>p.lift);
for(const p of b.peers){if(p.id===session.id)continue;let m=others.get(p.id);if(!m){m=avatar();m.g.position.set(p.x,0,p.z);scene.add(m.g);others.set(p.id,m)}tagPlayer(m,p.display);m.p=p}
for(const [id,m] of others)if(!b.peers.some(p=>p.id===id)){scene.remove(m.g);clearBubble(m);tagPlayer(m,null);others.delete(id)}
}catch{el('online').textContent='재연결 중'}finally{busy=false;setTimeout(sync,document.hidden?3000:650)}}
document.querySelectorAll('[data-e]').forEach(btn=>btn.onclick=()=>{emote=+btn.dataset.e;msg(names[emote])});
el('action').onclick=()=>{if(active)playInput();if(activity==='rest'){cancelActivity();me.g.position.set(21,0,7);return}
if(activity)return;
if(!(active==='lift'&&own.lift))jobEvent('job_start',active);
if(active in desks){route=[];openOffice(active,{panel,el,room,bays:()=>bays,peers:()=>crew,self:session?.id,storage,jobEvent,assign:d=>{chosenDuty=d;action='assign'}})}
else if(active==='wardrobe')wardrobe();

else if(activities[active])startActivity(active);
else if(active==='shuttle'){track('facility_interaction',{work_action:'shuttle_board'});
 panel('실제로 근무해보기','<p>오늘 센터 체험은 어떠셨나요? 쿠팡 알바 지원 페이지에서 실제 근무 정보를 확인해 보세요.</p><a data-apply="shuttle_modal" class="apply" target="_blank" rel="noopener">실제 쿠팡 알바 지원하기</a>');
 const apply=el('content').querySelector('[data-apply]');apply.href=el('sideApply').href;watchApply(apply);el('dismiss').textContent='센터 입구로 돌아가기';route=[];el('panel').addEventListener('close',()=>walk(0,12,false),{once:true});}
else {if(active==='drop'||active==='dispatch')route=[];action=active}};function panel(title,body){el('dismiss').textContent='닫기';el('title').textContent=title;el('content').innerHTML=body;el('panel').showModal()}
el('channel').onclick=()=>{panel('물류센터 선택',[1,2,3,4,room].filter((v,i,a)=>a.indexOf(v)===i).map(v=>'<button data-room="'+v+'">센터 '+v+'</button>').join(''));el('content').querySelectorAll('button').forEach(b=>b.onclick=()=>location.assign('?room='+b.dataset.room))};
el('help').onclick=()=>panel('작업 안내','<p>박스 출고, 상품 스캔, 상품 포장 중 첫 작업을 마치면 지원 안내가 한 번 열립니다. 트럭에 12박스를 실으면 배송을 시작할 수 있어요. 세척은 빈손으로 체험하는 별도 업무입니다. 구역 안내에서 스캔대, 포장대, 휴게실, 자판기와 귀가 셔틀로 이동할 수 있어요.</p><p>입고 구역에서 박스를 들고 DOCK 01 또는 DOCK 02 표지판을 눌러 이동한 뒤 트럭에 실어 주세요. 노란 지게차에 탑승하면 한 번에 네 박스를 나를 수 있어요.</p><p>바닥을 클릭하거나 탭해 이동하고, 화면을 드래그해 둘러보세요. 같은 센터의 작업자와 아래 네 가지 표현으로 대화할 수 있어요.</p><p>비공식 물류센터 체험</p>');
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.075,(now-stamp)/1000);stamp=now;moving=!!route.length;const before=me.g.position.clone();
let remaining=dt*(own.lift?5:3.6);
while(route.length&&remaining>0){
 const [x,z]=route[0],p=me.g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
 if(d>.0001)me.g.rotation.y=Math.atan2(dx,dz);
 if(d>remaining){p.x+=dx*remaining/d;p.z+=dz*remaining/d;break}
 p.set(x,0,z);remaining-=d;route.shift();
}
ring.visible=moving;state(me,own,Date.now()+offset);if(activity&&now-activityStart>=activities[activity][3]){
 if(activity==='drink')track('facility_interaction',{work_action:'drink_finished'});
 if(activity==='scan'||activity==='pack')jobEvent('job_complete',activity);
 if(activity==='scan'||activity==='pack')recruitment(activity==='scan'?'상품 스캔 작업':'상품 포장 작업');
 msg(activities[activity][2]);cancelActivity();
}
animateBody(me,own,before.distanceTo(me.g.position),activity,now);
for(const m of others.values()){const p=m.p,old=m.g.position.clone();m.g.position.lerp(new T.Vector3(p.x,0,p.z),1-Math.exp(-dt*5));m.g.rotation.y=p.yaw;state(m,p,Date.now()+offset);animateBody(m,p,old.distanceTo(m.g.position),null,now)}
const p=me.g.position,near=(x,z)=>Math.hypot(p.x-x,p.z-z)<2.85;let caption='';
el('mission').textContent=missionStep()[0];active='';
const officeDesk=Object.entries(desks).find(([,d])=>Math.hypot(p.x-d[1],p.z-d[2])<1.95);
if(officeDesk&&!own.lift){active=officeDesk[0];caption=officeDesk[1][0]+' 업무 보기'}
else if(activity){active=activity;caption=activities[activity][1];}
else if(!own.lift&&near(-5,7)){active='wardrobe';caption='옷장 열기'}
else if(!own.cargo&&!own.lift&&near(1,-4)){active='wash';caption=own.washed?'세척 완료':own.wash_started?'박스 세척 중…':'박스 세척하기'}
else if(loadingDock(p.x,p.z)>=0){
 const i=loadingDock(p.x,p.z),bay=bays[i],name=docks[i].name,left=Math.ceil(((bay.returns_at||0)-Date.now()-offset)/1000),count=bay.boxes||0;
 if(left>0){caption=name+' 배송 중 · '+left+'초 후 복귀'}
 else if(count===12){active='dispatch';caption=name+' 배송하기 · 만차'}
 else if(own.cargo){const qty=own.cargo===2?4:1;
 if(count+qty<=12){active='drop';caption=name+'에 '+qty+'박스 싣기 · '+count+'/12'}
 else caption='남은 자리 '+(12-count)+'박스 · 다른 도크 이용';
 }else caption=name+' 적재 '+count+'/12';
}
else if(!own.cargo&&near(-5,2)){active='load';caption=own.lift?'팔레트 싣기 · 4박스':'박스 들기'}
else if(!own.cargo&&(own.lift||near(5,2))){active='lift';caption=own.lift?'지게차 반납하기':'지게차 탑승하기'}
else if(!own.cargo){for(const key of [...Object.keys(activities),'shuttle']){
 const [,x,z]=stops[key];if(near(x,z)){active=key;caption=key==='shuttle'?'귀가 셔틀 탑승':activities[key][0];break;}
}}
el('action').disabled=!active||!!activity&&activity!=='rest'||active==='wash'&&!!(own.washed||own.wash_started);
el('action').hidden=!caption;el('action').textContent=caption;
center.lerp(new T.Vector3(p.x,.8,p.z-1.4),1-Math.exp(-dt*3));const radius=zoom*(innerWidth<innerHeight?1.15:1);
camera.position.set(center.x+Math.sin(angle)*Math.cos(pitch)*radius,center.y+Math.sin(pitch)*radius,center.z+Math.cos(angle)*Math.cos(pitch)*radius);camera.lookAt(center);render()}
el('statusToggle').onclick=()=>{const open=el('statusToggle').getAttribute('aria-expanded')!=='true';el('statusToggle').setAttribute('aria-expanded',String(open));};
requestAnimationFrame(frame);sync();

// Include office interactions without counting recruitment clicks or modal dismissal.
function officeInput(event) {
  if (active in desks && event.target.closest('button,input,select') && !event.target.closest('[data-apply]')) playInput();
}
el('content').addEventListener('click', officeInput, true);
el('content').addEventListener('input', officeInput, true);

