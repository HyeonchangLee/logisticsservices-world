export const gate = { z: 14, yardZ: 20, halfWidth: 4.5, clearance: .55 };
// Station coordinates are clear approach points for both the map menu and walking.
export const docks=[{x:4.1,z:-5.8,name:'DOCK 01'},{x:7.9,z:-5.8,name:'DOCK 02'}];
export function loadingDock(x,z){
 if(Math.hypot(x-6,z+5)>=2.8)return -1;
 return x<=6?0:1;
}
export const desks={lookup:['상품 조회',-26,18],stock:['재고 조회',-14,18],returns:['CS · 반송',-26,22],staff:['근무자 관리',-14,22]};
export const stops = {
  office:['센터 사무실',-20,18], ...desks,
  dock1: ['DOCK 01 · 상차',docks[0].x,docks[0].z], dock2: ['DOCK 02 · 상차',docks[1].x,docks[1].z],
  scan: ['상품 스캔', -21, -3], pack: ['상품 포장', -21, 4],
  wash: ['박스 세척', 1, -4], drink: ['음료 자판기', 21, 0],
  rest: ['휴게실', 21, 7], locker: ['탈의실', -5, 6.8],
  exit: ['센터 출입구', 0, 16], shuttle: ['귀가 셔틀 승차장', 0, 33]
};
const obstacles = [
  [-29.6,-28.7,13.4,25.6],[-11.3,-10.4,13.4,25.6],[-29.6,-10.4,24.7,25.6],
  ...Object.values(desks).map(([,x,z])=>[x-1.65,x+1.65,z+.7,z+2.5]),
  [2.15,9.85,-12,-7.05],[-30.5,-26,-10,-6],[14,19,-10,-6],[25.5,30,-10,-6],
  [-15.6,-.6,-9.6,-6.4],[-13.8,-4.4,-3.15,-.72],[-14.4,-7.6,5.65,8.2],
  [-6.8,-3.4,7.7,9],[-.4,2.4,-6.2,-4.35],
  [-25,-22,-5,-1],[-25,-22,2,6],[22,24,-1.5,1.5],[22,24,5.4,8.6],
  ...[-16,-8,4,12,20].map(x=>[x-2,x+2,30,41])
];
export function free(x,z){
  if(Math.abs(x)>31||z< -10||z>43)return false;
  const officePass=x>=-28.7&&x<=-11.3&&(z>=14.6||Math.abs(x+20)<=1.6);
  if(!officePass&&z>gate.z-gate.clearance && z<gate.yardZ+gate.clearance && Math.abs(x)>gate.halfWidth-gate.clearance)return false;
  return !obstacles.some(([l,r,t,b])=>x>l&&x<r&&z>t&&z<b);
}
