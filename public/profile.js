import {track,playInput,properties} from './analytics.js';

export function validName(s){
  if(typeof s!=='string'||!/^([가-힣a-zA-Z0-9]{2,10})$/.test(s)||!/[가-힣a-zA-Z]/.test(s)||/\d{5}|01[016789]\d{3}/.test(s))return false;
  return !/쿠팡|coupang|관리자|운영자|채용담당|인사팀|공식|admin|staff|manager|^cls|시발|씨발|병신|개새끼|좆|fuck|shit/i.test(s.replace(/\d/g,''));
}

function randomName(previous){
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const name=pick(['출근한','신나는','힘찬','졸린','빠른','행복한','씩씩한'])+
    pick(['포장왕','지게차','고양이','박스','신입','토끼'])+Math.floor(Math.random()*100);
  return name===previous?name+'1':name;
}

export function initProfile(storage,panel,msg,onChange){
  const key='world.nickname', now=Date.now(), el=id=>document.getElementById(id);
  const last=Number(storage.get(key+'.updated_at'));
  let name=storage.get(key);
  const restore=validName(name)&&last<=now&&now-last<90*86400000;
  if(!restore) name=randomName('');
  let type=restore&&storage.get(key+'.type')==='custom'?'custom':'random';
  let changed=restore?Number(storage.get(key+'.changed'))||0:0;
  let avatar=storage.get('world.avatar.changed')==='yes', outfit=storage.get('world.outfit.changed')==='yes';
  let shared=false;
  function update(){
    storage.set(key,name);
    storage.set(key+'.updated_at',String(Date.now()));
    storage.set(key+'.type',type);
    storage.set(key+'.changed',String(changed));
    properties(type,avatar,outfit);
    el('profileName').textContent=name;
    onChange(name);
  }
  update();
  track(restore?'profile_restored':'profile_created',{nickname_type:type});
  el('profileButton').onclick=()=>{
    playInput();
    track('profile_open',{entry_point:'hud'});
    panel('내 프로필','<div id="profileEdit"><small>GUEST · 닉네임</small><div class="pickName"><input aria-label="닉네임" id="nickInput" maxlength="10" autocomplete="off" spellcheck="false"><button id="reroll">랜덤</button></div><p>한글·영문·숫자 2~10자. 실명, 연락처, SNS 계정은 입력하지 마세요.</p><p id="visibility"></p><p id="nickError" role="alert"></p><button id="saveName">저장</button><button id="resetName">닉네임 초기화</button></div>');
    const input=el('nickInput'), error=el('nickError');
    let rolls=0, generated='';
    input.value=name;
    el('visibility').textContent=(shared?'같은 센터의 다른 사람에게 표시됩니다. ':'현재 내 화면에만 표시됩니다. 서버 연결 후 다른 사람에게 보일 수 있습니다. ')+(storage.get(key)===name?'이 브라우저에서 마지막 방문 후 90일간 기억합니다.':'현재 브라우저에서는 저장이 제한됩니다.');
    el('reroll').onclick=()=>{
      generated=randomName(input.value);input.value=generated;
      track('nickname_reroll',{reroll_band:++rolls<4?String(rolls):'4_plus'});
      error.textContent='저장하면 적용됩니다.';
    };
    function save(reset){
      const next=reset?randomName(name):input.value.trim().normalize('NFC');
      if(!validName(next)){error.textContent='사용할 수 없는 이름입니다. 다른 닉네임을 입력해 주세요.';return}
      if(next===name){el('panel').close();return}
      const t=Date.now(), wait=changed+10000-t;
      if(wait>0&&wait<=10000){error.textContent=Math.ceil(wait/1000)+'초 후 다시 변경할 수 있습니다.';return}
      const previous_type=type, change_count_band=changed?'repeat':'first';
      name=next; type=reset||next===generated?'random':'custom';changed=t;update();
      playInput();
      if(reset)track('profile_reset',{reset_type:'nickname'});
      track('nickname_change',{previous_type,nickname_type:type,change_type:reset?'reset':type==='custom'?'manual':'random',change_count_band});
      el('panel').close();msg(storage.get(key)===name?'닉네임을 변경했어요.':'이번 접속에만 적용했어요.');
    }
    el('saveName').onclick=()=>save(false);
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save(false)};
    el('resetName').onclick=()=>{if(confirm('새 랜덤 닉네임으로 바꿀까요? 의상과 출고 기록은 유지됩니다.'))save(true)};
  };
  return {
    get name(){return name},
    sync(enabled){shared=enabled},
    dress(before,after){
      const a=(before.outfit&1)!==(after.outfit&1);
      const o=(before.outfit>>1)!==(after.outfit>>1)||before.vest!==after.vest;
      if(a){avatar=true;storage.set('world.avatar.changed','yes')}
      if(o){outfit=true;storage.set('world.outfit.changed','yes')}
      properties(type,avatar,outfit);
      if(a)track('avatar_change',{avatar_type:after.outfit&1?'female':'male'});
      if(o)track('outfit_change',{vest_color:after.vest});
    }
  };
}
