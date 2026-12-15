const catalog=[
 ['A-101','생수 2L','A-01'],['A-102','키친타월','A-02'],['B-201','세탁세제','B-01'],['B-202','주방 수세미','B-02']
];
export function openOffice(key,{panel,el,room,bays,peers,self,assign,storage,jobEvent}){
 const content=el('content');
 if(key==='lookup'){
  panel('상품 조회','<label>상품명 또는 SKU <input id="sku" placeholder="예: 생수 또는 A-101"></label><div id="matches"></div>');
  const update=()=>{const q=el('sku').value.trim().toLowerCase();const rows=catalog.filter(row=>row.slice(0,2).some(v=>v.toLowerCase().includes(q)));
   el('matches').innerHTML=rows.map(([sku,item,bin])=>'<p><b>'+item+'</b> · '+sku+'<br>보관 위치 '+bin+'</p>').join('')||'<p>일치하는 상품이 없습니다.</p>';};
  let searched=false;
  el('sku').oninput=()=>{update();if(!searched&&el('sku').value.trim()&&el('matches').querySelector('b')){searched=true;jobEvent('job_complete','lookup')}};update();
 }else if(key==='stock'){
  panel('출고 대기 재고','<div id="stockRows"></div><button id="refreshStock">재고 다시 조회</button>');
  const update=()=>{el('stockRows').innerHTML=bays().map((v,i)=>'<p>DOCK 0'+(i+1)+' · 적재 <b>'+(v.boxes||0)+' / 12박스</b></p>').join('')+'<p>작업자가 운반 중인 수량 · '+peers().reduce((n,p)=>n+(p.cargo===2?4:p.cargo||0),0)+'박스</p>';};let refreshed=false;el('refreshStock').onclick=()=>{update();if(!refreshed){refreshed=true;jobEvent('job_complete','stock')}};update();
 }else if(key==='returns'){
  const storeKey='world.office.return.'+room;
  panel('CS · 반송 처리','<div id="ticket"></div><button id="process"></button>');
  function update(){const n=Number(storage.get(storeKey))||0,step=n%3,item=catalog[Math.floor(n/3)%catalog.length][1];
   el('ticket').innerHTML='<p>모의 접수 #'+(Math.floor(n/3)+1)+' · '+item+'</p><p>'+['포장 파손 문의가 도착했습니다. 반송 접수를 등록하세요.','반송 접수 완료 · 회수 상품의 검수 결과를 등록하세요.','검수 완료 · 반송 처리가 종결되었습니다.'][step]+'</p>';
   el('process').textContent=['반송 접수','검수 완료 처리','다음 문의 열기'][step];el('process').onclick=()=>{storage.set(storeKey,String(n+1));if(step===1)jobEvent('job_complete','returns');update()};}update();
 }else{
  panel('근무자 관리','<div id="roster"></div><label>내 담당 업무 <select id="duty">'+['현장','입고','출고','CS'].map(d=>'<option>'+d+'</option>').join('')+'</select></label><button id="assign">배정 저장</button>');
  el('roster').replaceChildren(...peers().map(p=>{
    const row=document.createElement('p');row.textContent=(p.id===self?'나 · ':'')+p.display+' · '+(p.duty||'현장');return row;
  }));
  el('duty').value=peers().find(p=>p.id===self)?.duty||'현장';el('assign').onclick=()=>{assign(el('duty').value);el('panel').close()};
 }
}

