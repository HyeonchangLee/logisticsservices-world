import {countryside} from './landscape.js';
import {gate,docks,desks} from './grounds.js';
import * as T from './vendor/three.module.js';
export {T};
export const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,.1,280);
scene.background=new T.Color(0xb9d4dd);scene.fog=new T.FogExp2(0xb9d4dd,.009);
const terrain=countryside(T,scene);
const canvas=document.querySelector('canvas');let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.outputColorSpace=T.SRGBColorSpace}catch{}
const ctx=renderer?null:canvas.getContext('2d');
scene.add(new T.HemisphereLight(0xfffaf0,0x8ea7ba,2.35));const sun=new T.DirectionalLight(0xffedd4,2.4);sun.position.set(-12,24,7);scene.add(sun);
const cube=new T.BoxGeometry(),materials=new Map(),batch=new Map();
function mat(c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.83}));return materials.get(c)}
function box(x,y,z,w,h,d,c,g=scene){if(g===scene){if(h<1&&(w>8||d>8)){
 const nx=Math.ceil(w/8),nz=Math.ceil(d/8);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(x-w/2+(i+.5)*w/nx,y,z-d/2+(j+.5)*d/nz,w/nx,h,d/nz,c);
 return;
}if(!batch.has(c))batch.set(c,[]);batch.get(c).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));return}
const m=new T.Mesh(cube,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
function sphere(g,x,y,z,w,h,d,c){const m=new T.Mesh(new T.SphereGeometry(1,12,10),mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
export function label(s,fg='#ffffff',bg='#17394a',scale=2.7){const cv=document.createElement('canvas');cv.width=512;cv.height=112;const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(4,4,504,104,28);ctx.fill();ctx.fillStyle=fg;ctx.font='bold 49px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,256,58,476);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.scale.set(scale,scale*112/512,1);return sprite}
function sign(x,y,z,s,c,w){const m=label(s,'#ffffff',c,w);m.position.set(x,y,z);scene.add(m);return m}
const blue=0x225887,yellow=0xeeb63c,steel=0x708b9c,navy=0x18394e;
box(0,-.42,0,64,.7,28,0x879fa9);box(0,-.05,0,64,.1,28,0xb8c5c7);
for(let i=-30;i<=30;i+=3)box(i,.006,0,.018,.009,28,0x97abad);
for(let i=-12;i<=12;i+=3)box(0,.007,i,64,.009,.018,0x97abad);
for(const z of [-.8,5.25])box(0,.025,z,28,.024,.10,yellow);
for(let x=-13;x<14;x+=2)box(x,.026,2.25,1,.02,.065,0xf8f4d8);
for(let i=0;i<8;i++)box(-.7+i*.31,.03,-.5,.16,.02,1.3,0xf8f4df);
// Split the back wall to leave the loading bays open through to the yard.
for(const [left,right] of [[-18,2.2],[9.8,18]]){
 const x=(left+right)/2,w=right-left;box(x,3,-12,w,6,.35,0xc5d4d8);box(x,1,-11.8,w,1.85,.14,blue);
 for(let col=left+.3;col+2.9<right;col+=3.6){box(col,3,-11.65,.2,6,.3,steel);box(col+1.55,4.5,-11.75,2.7,1.3,.1,0x84b5ca);}
}
function parcel(x,y,z,w=.83,g=scene){box(x,y+w*.39,z,w,w*.78,w*.78,0xc88c52,g);box(x,y+w*.785,z,w*.17,.018,w*.79,0xe6bf88,g);box(x+w*.18,y+w*.44,z+w*.396,w*.28,w*.15,.012,0xffe8be,g)}
for(const x of [-13,-8,-3]){for(const dx of [-2,2])for(const dz of [-1,1])box(x+dx,2.25,-8+dz,.14,4.5,.15,blue);
for(const y of [.35,1.95,3.55]){box(x,y,-8,4.25,.16,2.25,yellow);for(let k=0;k<4;k++)for(let j=0;j<2;j++)parcel(x-1.45+k*.96,y+.09,-8.44+j*.89,.76+(k%2)*.13)}}
export const dockSigns=[];
const cargoStacks=[],transfers=[];
for(const [i,dock] of docks.entries()){
 const x=dock.x,trim=i?0x2b8178:blue;
 const truck=new T.Group();scene.add(truck);
 const part=(...args)=>box(...args,truck);
 // A recessed cargo box with folded doors, visible ribbing and a loading lip.
 part(x,.74,-11.1,3.2,.24,6,steel);part(x,.92,-11.1,2.95,.11,5.9,0x9c957d);
 part(x,2.18,-14.08,3.2,2.95,.16,0x677d87);
 part(x,3.58,-12.65,3.25,.16,3.15,0xe8e6d8);
 for(const side of [-1,1]){
  part(x+side*1.54,2.2,-11.1,.15,2.88,6,0xd6ddd9);
  for(let j=0;j<5;j++)part(x+side*1.45,2.2,-13.45+j*1.05,.07,2.5,.08,steel);
  part(x+side*1.63,2.17,-8.73,.12,2.73,1.46,0xf1f0e5);
  part(x+side*1.71,2.17,-8.62,.05,2.5,.07,steel);
  part(x+side*1.29,.58,-8.04,.35,.2,.08,0xcf5547);
  for(const z of [-12.8,-9.2])part(x+side*1.4,.16,z,.42,.72,.79,navy);
 }
 part(x,1.1,-15.5,2.85,2.1,2.45,trim);part(x,1.52,-16.75,2.55,.82,.07,0x365566);
 box(x,.42,-7.68,2.8,.2,.86,steel);
 for(let k=0;k<5;k++)box(x-1.1+k*.55,.54,-7.34,.25,.025,.16,yellow);

 dockSigns.push(sign(x,4.45,-9.9,dock.name,'#274d62',2.8));
 const stacks=[];for(let k=0;k<12;k++){const g=new T.Group();parcel(0,0,0,.74,g);truck.add(g);g.visible=false;stacks.push(g)}
 cargoStacks.push({stacks,truck,returnsAt:0});
}
export function syncTruck(index,boxes,returnsAt,now,origin,quantity=0){
 const rack=cargoStacks[index],x=docks[index].x;
 rack.returnsAt=returnsAt;rack.serverOffset=now-Date.now();rack.boxes=boxes;
 for(let slot=0;slot<rack.stacks.length;slot++){
  const g=rack.stacks[slot],to=new T.Vector3(x+(slot%3-1)*.83,.99+Math.floor(slot/6)*.59,-10.65+Math.floor(slot%6/3)*.83);
  if(origin&&slot>=boxes-quantity&&slot<boxes){
   g.position.copy(origin);transfers.push({g,from:origin.clone(),to,start:performance.now()+(slot-boxes+quantity)*85});
  }else if(!transfers.some(f=>f.g===g))g.position.copy(to);
 }
}
function advanceShipments(){
 for(const rack of cargoStacks){
  const left=rack.returnsAt-Date.now()-(rack.serverOffset||0);
  const dist=left<=0?0:Math.min(1,(8000-left)/1900,left/1900);
  rack.truck.position.z=-18*Math.max(0,dist);rack.truck.visible=left<=1900||left>=6100;
  rack.stacks.forEach((g,i)=>g.visible=left>=6100||i<(rack.boxes||0));
 }
 for(let i=transfers.length-1;i>=0;i--){const f=transfers[i],t=Math.min(1,Math.max(0,(performance.now()-f.start)/620));
 f.g.position.lerpVectors(f.from,f.to,t);f.g.position.y+=Math.sin(t*Math.PI)*.65;if(t===1)transfers.splice(i,1);}
}
for(const x of [-28,16.5,28]){
 box(x,.16,-8.2,3.5,.25,2.75,0xae6242);
 for(let n=0;n<6;n++)for(let h=0;h<2;h++)parcel(x+(n%3-1)*1.03,.3+h*.75,-8.7+Math.floor(n/3)*1.04,.97);
 for(const side of [-1,1])box(x+side*1.96,.027,-8.2,.07,.025,3.65,blue);
 box(x,.03,-6.39,3.98,.028,.07,blue);
}
for(const x of [-30,-19,14,29]){
 box(x,2.5,-11.35,.55,5,.55,0xcbdbd9);box(x,1.28,-11.34,.57,2.56,.58,0xb74e3c);
 box(x,4.97,-11.2,4.45,.22,.4,steel);box(x,4.82,-11.05,2.8,.08,.24,0xfff1c8);
}
sign(-8,5.1,-8,'A · 입고 랙','#24577a',4.1);
for(const x of [-12,-10,-8,-6]){box(x,.42,-1.9,.18,.84,1.5,steel)}
box(-9,1,-1.9,8.2,.25,1.65,blue);for(let i=0;i<35;i++)box(-13+i*.23,1.15,-1.9,.13,.08,1.5,steel);
for(let k=0;k<4;k++)parcel(-12+k*1.7,1.20,-1.9,.85);
for(let k=0;k<3;k++){let x=-13+k*2.1;for(const a of [-.73,.73])for(const b of [-.63,.63])box(x+a,1,6.9+b,.07,2,.07,blue);
box(x,.26,6.9,1.56,.14,1.4,blue);for(let j=0;j<3;j++){box(x,.55+j*.56,6.9,1.4,.50,1.25,[0x427e60,0x28628f,0x4e9274][(k+j)%3]);box(x,1+j*.48,7.55,1.52,.045,.055,steel)}}
for(const [x,z,c] of [[-5,2,0x42a6c0],[5,2,yellow],[6,-5,0x5da581]]){for(const d of [-1,1]){box(x+d*1.35,.04,z,.105,.04,2.8,c);box(x,.04,z+d*1.35,2.8,.04,.105,c)}}
for(let i=0;i<4;i++)parcel(-5.7+i%2*.91,Math.floor(i/2)*.68,1.15,.87);
sign(-5,2.45,1,'입고 · 박스 운반','#206d84',3.7);sign(5,2.9,2,'지게차 탑승','#946521',3.5);
// Locker bank and rinse basin face the walking aisle.
for(const [i,c] of [0x205589,0xff782d,0x8849bd].entries()){
 const x=-6+i*.84;box(x,1.05,8.3,.79,2.1,.64,c);box(x+.23,1,7.96,.07,.23,.045,steel);
 for(let j=0;j<3;j++)box(x,1.73+j*.08,7.96,.38,.027,.025,navy);
}
sign(-5,2.8,8,'옷장 · 작업 장비','#755383',3.4);
box(1,.53,-5.23,2.1,1.06,1.24,0x518191);
box(1,1.1,-5.23,1.94,.09,1.05,0x7fddd8);
for(const x of [0,2])box(x,1.19,-5.23,.14,.25,1.29,steel);
for(const z of [-5.8,-4.66])box(1,1.19,z,2.1,.25,.14,steel);
box(.45,1.5,-5.75,.10,.92,.10,steel);box(.45,1.94,-5.52,.10,.10,.52,steel);
sign(1,2.7,-5,'박스 세척장','#157c83',3.2);
// Side wings, a marked pedestrian exit and the outdoor coach apron.
for(const side of [-1,1]){
 box(side*25,2.25,-12,14,4.5,.35,0xc5d4d8);
 if(side===1)box((32+gate.halfWidth)/2,.82,gate.z,32-gate.halfWidth,.95,.22,0x587681);
 else for(const [l,r] of [[-32,-22.2],[-17.8,-gate.halfWidth]])box((l+r)/2,.82,gate.z,r-l,.95,.22,0x587681);
}
for(const [z,title] of [[-3,'상품 스캔'],[4,'상품 포장']]){
 box(-23.5,.49,z,2.4,.98,3.3,blue);box(-23.5,1,z,2.6,.12,3.4,steel);
 parcel(-23.4,1.08,z+.65,.83);
 if(z<0){box(-23.6,1.55,z-.75,.25,.94,.85,navy);box(-23.45,1.65,z-.75,.04,.45,.62,0x66d8cf);}
 else {box(-23.35,1.17,z-.7,.85,.15,.7,0xe9c183);}
 sign(-23.5,2.65,z,title,'#285975',3.3);
}
box(23,1.28,0,1.65,2.56,1.8,blue);box(22.15,1.52,0,.08,1.35,1.44,navy);
for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(22.08,1.28+j*.49,-.52+i*.34,.12,.34,.19,[0xe9a347,0x61bbb1,0xb1ca73,0xce6b60][i]);
box(22.1,.4,0,.1,.31,.81,navy);sign(23,3.15,0,'음료 자판기','#22665e',3.1);
box(23,.46,7,1.62,.84,3,0x46878d);box(23.74,.99,7,.24,1.05,3,0x386b77);
sign(23,2.6,7,'휴게실','#22665e',2.7);
box(0,-.16,(gate.z+gate.yardZ)/2,gate.halfWidth*2,.32,gate.yardZ-gate.z,0x82969c);box(0,-.175,32,64,.35,24,0x77858e);
box(0,.032,21,4,.05,26,0x67a7bf);
for(let j=13;j<35;j+=3)box(0,.066,j,.13,.02,1.1,0xf9f2d3);
for(const x of [-gate.halfWidth,gate.halfWidth]){box(x,1.65,gate.z,.4,3.3,.44,steel);for(let z=16;z<21;z+=2)box(x,.55,z,.14,1.1,.14,yellow);}
box(0,3.4,gate.z,gate.halfWidth*2+.4,.38,.44,blue);export const exitSign=sign(0,4.05,gate.z,'출구 · 셔틀 승차장','#205579',4.2);
for(const [i,x] of [-16,-8,4,12,20].entries()){
 const c=[0x48518f,0xbc5e55,0x427f9c,0x4d8984,0x405f92][i],z=35.5;
 box(x,1.68,z,3.05,2.55,10,0xe6e9e4);box(x,.95,z,3.13,.74,10.05,c);
 box(x,2.15,z-5.04,2.75,1.25,.09,navy);
 for(const side of [-1,1]){
  for(let j=0;j<6;j++)box(x+side*1.54,2.22,z-3.9+j*1.42,.08,.97,1.25,0x31576d);
  for(const dz of [-3,3])box(x+side*1.51,.52,z+dz,.24,.92,.99,0x233340);
  box(x+side*1.05,1.04,z-5.06,.54,.2,.09,0xffe4a1);
  box(x+side*2.3,.026,z,.11,.04,12,0xf7eabe);
 }
}
export const shuttleSign=sign(0,3.2,33,'귀가 셔틀 · 승차장','#254d69',4);
// Windbreaks beside the farm road, with low farmhouses beyond the fields.
for(const side of [-1,1]){
 for(let i=0;i<12;i++){
  const x=side*(47+i%3*1.4),z=-42+i*8;
  box(x,.23,z,.36,2.4,.36,0x807350);
  sphere(scene,x,2.05+(i%2)*.3,z,1.45,1.85,1.35,[0x719875,0x82a278,0x739778][i%3]);
 }
 for(let j=0;j<3;j++){
  const x=side*(51+j*8),z=side*54+j*1.4;
  box(x,.28,z,4.4,2.5,3,0xe2d8bc);box(x,1.64,z,4.85,.3,3.5,0x657f84);
  box(x+.8,.38,z+1.51,1,.8,.05,0x749bad);
 }
 // Low sill and open structural bays keep the rural view visible from the aisles.
 box(side*31.85,.55,1,.26,1.1,25,0x9fafac);
 for(const z of [-9,-2,5,12]){
  box(side*31.85,2.45,z,.37,4.9,.38,steel);
  box(side*31.85,.58,z,.4,1.16,.41,yellow);
 }
 box(side*31.85,4.85,1,.34,.28,25,steel);
}
// Cutaway office along the dispatch yard. The aisle connects all four desks.
box(-20,-.045,19.5,19,.13,11.1,0xccc7b5);
box(-20,1.6,25.2,19,3.2,.22,0xe3dfcb);
for(const x of [-29.2,-10.8]){
 box(x,.62,19.5,.18,1.24,11.4,0x849b91);
 for(const z of [14.15,19.6,25.15])box(x,1.6,z,.2,3.2,.2,steel);
 box(x,3.18,19.6,.18,.18,11.25,steel);
}
for(const x of [-26,-20,-14]){
 box(x,2.03,25.05,4.2,1.5,.08,0x9fc1ca);box(x,2.03,24.99,.08,1.5,.05,steel);
}
sign(-20,3.35,14,'센터 운영 사무실','#35685c',4.1);
for(const [i,[name,x,z]] of Object.values(desks).entries()){
 const dz=z+1.52;
 box(x,.88,dz,2.85,.14,1.18,0xb89871);
 for(const a of [-1.22,1.22])box(x+a,.44,dz,.15,.88,.95,0x6c7773);
 box(x,1.13,dz,.13,.35,.18,navy);box(x,1.47,dz+.06,1.02,.62,.13,navy);
 box(x,1.48,dz-.019,.88,.46,.035,0x94bdba);box(x,.98,dz-.35,.83,.05,.23,0x59696d);
 for(let k=0;k<3;k++)box(x-.98+k*.12,1.21,dz+.1,.10,.49,.38,[0xab674e,0xd4b373,blue][k]);
 box(x+.9,.99,dz-.23,.48,.08,.37,0xfff2d2);
 box(x+.9,.54,z+.79,.69,.14,.59,0x58696c);box(x+.9,.28,z+.79,.12,.52,.12,steel);
 box(x+.9,.92,z+.56,.65,.7,.12,0x697d79);
 sign(x,2.2,dz,name,'#3d6159',2.55);
}
for(const [c,arr] of batch){const m=new T.InstancedMesh(cube,mat(c),arr.length);arr.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)}
export function forklift(){const g=new T.Group();box(0,.55,-.12,1.22,.65,1.7,yellow,g);box(0,.94,-.67,1.2,.44,.65,yellow,g);box(0,.96,0,.76,.18,.69,navy,g);box(0,1.2,-.28,.74,.55,.13,navy,g);for(const x of [-.52,.52])for(const z of [-.65,.55]){box(x,1.54,z,.078,1.7,.078,navy,g);sphere(g,x*1.14,.36,z,.20,.35,.35,0x273540)}box(0,2.42,0,1.3,.15,1.65,yellow,g);for(const x of [-.42,.42]){box(x,1.08,.87,.12,1.92,.14,steel,g);box(x,.25,1.48,.15,.12,1.24,navy,g)}return g}
export function avatar(){const g=new T.Group(),person=new T.Group();g.add(person);
const legs=[];
for(const x of [-.18,.18]){
 const hip=new T.Group();hip.position.set(x,.67,0);person.add(hip);
 const knee=new T.Group();knee.position.y=-.30;hip.add(knee);
 box(0,-.15,0,.28,.32,.32,0x233b52,hip);box(0,-.14,0,.26,.30,.30,0x233b52,knee);
 box(0,-.27,.055,.32,.19,.46,0x23303d,knee);legs.push({hip,knee});
}
const vest=box(0,.94,0,.74,.68,.48,0x185595,person);box(0,.83,-.248,.7,.075,.025,0xb5d2cf,person);box(0,.84,.248,.7,.07,.025,0xb5d2cf,person);
const arms=[];for(const x of [-.47,.47]){const arm=new T.Group();arm.position.set(x,1.18,0);person.add(arm);box(0,-.17,0,.23,.38,.28,blue,arm);sphere(arm,0,-.41,0,.116,.14,.12,0xe5b28c);arms.push(arm)}
sphere(person,0,1.58,.02,.39,.40,.36,0xf1c39c);sphere(person,0,1.82,-.015,.415,.21,.39,navy);box(0,1.79,.32,.57,.069,.3,blue,person);
for(const x of [-.135,.135])sphere(person,x,1.61,.354,.026,.034,.02,navy);
const lift=forklift();g.add(lift);lift.visible=false;const pack=new T.Group();parcel(0,0,0,.65,pack);g.add(pack);pack.visible=false;
const shadow=new T.Mesh(new T.CircleGeometry(.55,20),new T.MeshBasicMaterial({color:0x426075,transparent:true,opacity:.23,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.05;g.add(shadow);
const cup=box(0,-.49,.06,.18,.26,.18,0x56bbaa,arms[1]);const tool=box(0,-.48,.08,.15,.24,.23,navy,arms[1]);cup.visible=tool.visible=false;
const hair=new T.Group(),muffs=new T.Group(),gloves=[];person.add(hair,muffs);
 sphere(hair,0,1.49,-.29,.35,.27,.19,0x382e2c);sphere(hair,0,1.28,-.44,.17,.24,.16,0x382e2c);
 for(const side of [-1,1]){
  sphere(hair,side*.335,1.49,-.03,.085,.21,.13,0x382e2c);
  sphere(muffs,side*.395,1.61,0,.11,.16,.16,0xe3d9c6);
  box(side*.38,1.77,0,.055,.26,.07,0x584d49);
 }
 // Anchor the padded band to the removable earmuff group.
 box(0,2.02,-.015,.69,.06,.09,0x584d49,muffs);
 for(const arm of arms){const glove=new T.Group();arm.add(glove);
 sphere(glove,0,-.42,.004,.133,.145,.137,0xece6d3);box(0,-.31,0,.21,.075,.22,0x9c6856,glove);gloves.push(glove)}
 hair.visible=muffs.visible=false;gloves.forEach(g=>g.visible=false);
 return {g,person,arms,legs,cup,tool,lift,pack,vest,hair,muffs,gloves,phase:0}}
export const parked=forklift();parked.position.set(5,0,2);scene.add(parked);
export function render(){advanceShipments();const w=innerWidth,h=innerHeight;if(!renderer){camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld();paint(w,h);return}if(renderer.domElement.clientWidth!==w||renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)}
const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2]];
let lastDraw=0;
function paint(w,h){if(performance.now()-lastDraw<32)return;lastDraw=performance.now();if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.fillStyle='#b9d4dd';ctx.fillRect(0,0,w,h);
scene.updateMatrixWorld();const objects=[],v=new T.Vector3();
function project(x,y,z){v.set(x,y,z).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]}
// Draw distant terrain before the floor in the software renderer.
const distant=[];
for(const tri of terrain){const pts=tri.points.map(p=>project(...p));if(pts.some(p=>p[2]<=0||p[2]>=1)||pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>h))continue;
 distant.push({pts,color:tri.color,depth:pts.reduce((n,p)=>n+p[2],0)});}
distant.sort((a,b)=>b.depth-a.depth);for(const {pts,color} of distant){ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));ctx.lineTo(...pts[1].slice(0,2));ctx.lineTo(...pts[2].slice(0,2));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function drawItem(m,matrix){const center=new T.Vector3().setFromMatrixPosition(matrix),scale=new T.Vector3().setFromMatrixScale(matrix),[x,y,depth]=project(center.x,center.y,center.z);if(depth>=1||depth<0||x < -w*2||x>w*3||y < -h*2||y>h*3)return;
const distance=camera.position.distanceTo(center),px=h/(2*Math.tan(camera.fov*Math.PI/360)*distance);
if(m.isSprite){objects.push([3,depth,()=>ctx.drawImage(m.material.map.image,x-scale.x*px/2,y-scale.y*px/2,scale.x*px,scale.y*px)]);return}
const color='#'+m.material.color.getHexString(),kind=m.geometry.type;
if(kind==='SphereGeometry'||kind==='CircleGeometry'||kind==='RingGeometry'){objects.push([kind==='SphereGeometry'?2:1,depth,()=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(1,px*scale.x*(kind==='SphereGeometry'?1:.55)),Math.max(1,px*scale.y*(kind==='SphereGeometry'?1:.21)),0,0,Math.PI*2);ctx.fill()}]);return}
const points=vertices.map(([a,b,c])=>{const v=new T.Vector3(a/2,b/2,c/2).applyMatrix4(matrix);return project(v.x,v.y,v.z)});
const layer=center.y<.06?0:2;faces.forEach((f,i)=>{if(f.some(j=>points[j][2]<0||points[j][2]>=1))return;const [a,b,c]=f.map(j=>points[j]);if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)return;
const dep=f.reduce((sum,j)=>sum+points[j][2],0)/4;
objects.push([layer,layer===0?-center.y:dep,()=>{ctx.beginPath();f.forEach((j,k)=>{const [x,y]=points[j];if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=color;ctx.fill();if(i!==4){ctx.fillStyle=i%2?'#162a3615':'#162a3635';ctx.fill()}}])})}
scene.traverseVisible(m=>{if(m.userData.landscape)return;if(m.isInstancedMesh){const matrix=new T.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);drawItem(m,matrix)}}else if(m.isMesh||m.isSprite)drawItem(m,m.matrixWorld)});
objects.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);for(const [, ,draw] of objects)draw()}

export function setVest(model,color,outfit=0){model.hair.visible=!!(outfit&1);model.gloves.forEach(g=>g.visible=!!(outfit&2));model.muffs.visible=!!(outfit&4);model.vest.material=mat(({orange:0xff792b,purple:0x884abc,burgundy:0x842d47})[color]||0x185595)}
