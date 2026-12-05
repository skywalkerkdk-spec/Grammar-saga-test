/* 교실 제어: 화면 잠금(학생 화면 전체 검게) + 이탈 감지(탭을 벗어나면 교사 화면에 표시)
   서버: server/classroom.gs (Apps Script에 한 번 추가). 서버가 아직 없으면 조용히 꺼진 채로 둡니다. */
(()=>{
const POLL=5000,AWAY_AFTER=5000;
const S={on:false,msg:'',mon:false,id:0};
let off=false,polling=false,wd=0;
const url=()=>{try{return RANK_URL;}catch(e){return '';}};
const post=async(o,ms)=>{const u=url();if(!u)return null;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms||6000);
 try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),redirect:'follow',signal:ac.signal});return await r.json();}
 catch(e){return null;}finally{clearTimeout(t);}};
const isTeacher=()=>{try{return !!(G&&(G.dev||(G.sdtc&&G.sdtc.key)));}catch(e){return false;}};
const who=()=>{try{return (CLOUD&&CLOUD.n)||'';}catch(e){return '';}};
const esc2=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---- 스타일 ---- */
const st=document.createElement('style');st.textContent=`
dialog#clslock{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border:0;padding:24px;background:#000;color:#9a9a9a;box-sizing:border-box}
dialog#clslock[open]{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:600 22px/1.6 sans-serif;user-select:none;-webkit-user-select:none}
dialog#clslock::backdrop{background:#000}
#clsmon{position:fixed;left:8px;bottom:8px;z-index:9999;font:12px sans-serif;color:#fff;background:rgba(0,0,0,.45);padding:3px 8px;border-radius:10px;pointer-events:none}`;
document.head.appendChild(st);

/* ---- 잠금 오버레이: <dialog> showModal → 다른 창(팝업)보다 항상 위 ---- */
function ov(){let d=document.getElementById('clslock');if(d)return d;
 d=document.createElement('dialog');d.id='clslock';d.setAttribute('role','alert');
 d.innerHTML='<div style="font-size:56px">🔒</div><div id="clslockmsg"></div>';
 ['click','pointerdown','touchstart','keydown','keyup','contextmenu','wheel'].forEach(ev=>d.addEventListener(ev,x=>{x.stopPropagation();x.preventDefault();},true));
 d.addEventListener('cancel',x=>x.preventDefault());
 document.body.appendChild(d);return d;}
const gain=on=>{try{if(window.AU&&AU.master&&AU.ctx)AU.master.gain.setTargetAtTime(on?0:(AU.muted?0:0.55),AU.ctx.currentTime,0.02);}catch(e){}};
function lock(){const d=ov();d.querySelector('#clslockmsg').textContent=S.msg||'선생님을 봐 주세요';
 if(!d.open){try{d.showModal();}catch(e){}}gain(true);
 if(!wd)wd=setInterval(()=>{ // 지워지거나 다른 창이 위로 올라오면 다시 맨 위로
  if(!S.on||isTeacher()){return;}const x=document.getElementById('clslock');
  if(!x||!x.open){lock();return;}
  const top=document.querySelector('dialog[open]:last-of-type');
  if(x.matches(':modal')&&top&&top!==x&&document.querySelectorAll('dialog[open]').length>1){x.close();try{x.showModal();}catch(e){}}},1500);}
function unlock(){const d=document.getElementById('clslock');if(d&&d.open)d.close();gain(false);if(wd){clearInterval(wd);wd=0;}}
function badge(){let b=document.getElementById('clsmon');const show=S.mon&&!S.on&&!isTeacher()&&!!who();
 if(show&&!b){b=document.createElement('div');b.id='clsmon';b.textContent='👁️ 이탈 감지 중';document.body.appendChild(b);}
 else if(!show&&b)b.remove();}
function apply(r){S.on=!!r.on;S.msg=r.msg||'';S.mon=!!r.mon;S.id=r.id||0;
 try{sessionStorage.setItem('sg_cls',S.on?'1':'0');}catch(e){}
 if(S.on&&!isTeacher())lock();else unlock();badge();}

/* ---- 학생: 상태 확인 ---- */
async function poll(){if(off||polling||document.hidden)return;if(isTeacher()){unlock();badge();return;}
 polling=true;try{const r=await post({a:'lock_get',n:who()},6000);
  if(r&&r.ok)apply(r);else if(r&&r.err==='a'){off=true;}}finally{polling=false;}}
try{if(sessionStorage.getItem('sg_cls')==='1'){S.on=true;const go=()=>{if(!isTeacher())lock();};if(document.body)go();else document.addEventListener('DOMContentLoaded',go);}}catch(e){}
setInterval(poll,POLL);setTimeout(poll,1500);
window.addEventListener('online',poll);window.clsPoll=poll;

/* ---- 학생: 이탈 감지 (탭을 5초 이상 벗어났을 때만 보고) ---- */
let awT=0,awSent=false,awT0=0;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){awT0=Date.now();clearTimeout(awT);
  awT=setTimeout(()=>{if(document.hidden&&S.mon&&!S.on&&who()&&!isTeacher()){awSent=true;post({a:'aw',n:who(),s:1},5000);}},AWAY_AFTER);}
 else{clearTimeout(awT);if(awSent){awSent=false;post({a:'aw',n:who(),s:0,sec:Math.round((Date.now()-awT0)/1000)},5000);}poll();}
});

/* ---- 교사: 교사 승인 화면에 '교실 제어' 칸 추가 ---- */
let tT=0;
const fmtSec=s=>s>=60?Math.floor(s/60)+'분 '+(s%60)+'초':s+'초';
const hm=ts=>{const d=new Date(ts);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
function awHtml(list){if(!list||!list.length)return '<div class="hint">아직 이탈 기록이 없어요.</div>';
 return list.map(e=>`<div class="hint">${e.s?'🔴':'⚪'} <b>${esc2(e.n)}</b> — ${e.s?'지금 화면을 벗어남 · ':''}${e.c}회 · 합계 ${fmtSec(e.sec||0)} · 마지막 ${hm(e.ts)}</div>`).join('');}
function panel(){const T=G&&G.sdtc;if(!T||!T.list||G.scr!=='sdtch')return;
 const card=document.querySelector('#app .card');if(!card||document.getElementById('clsbox'))return;
 const box=document.createElement('div');box.className='sditem';box.id='clsbox';
 box.innerHTML=`<div class="speaker">🖥️ 교실 제어</div><div class="hint" id="clsst">상태 확인 중…</div>
 <input class="input" id="clsin" maxlength="40" placeholder="학생 화면에 띄울 문구 (비우면 '선생님을 봐 주세요')">
 <div class="dtools"><button class="btn-s" id="clslk">🔒 전체 화면 잠금</button><button class="btn-s" id="clsul">🔓 잠금 해제</button><button class="btn-s" id="clsmn">👁️ 이탈 감지 켜기</button></div>
 <div id="clsaw"></div><div class="dtools"><button class="btn-s" id="clsrf">🔄 현황 새로고침</button><button class="btn-s" id="clsclr">🧹 이탈 기록 지우기</button></div>
 <div class="hint">※ 내 화면은 잠기지 않아요. 잠금은 2시간 뒤 자동으로 풀려요. 반영까지 최대 약 5초 걸려요.</div>`;
 const sp=card.querySelector('.speaker');if(sp)sp.after(box);else card.prepend(box);
 const q=id=>box.querySelector('#'+id);let cur={on:0,mon:0};
 const paint=r=>{cur=r;q('clsst').innerHTML=`현재: <b>${r.on?'🔒 잠금 중':'🔓 해제'}</b> · 이탈 감지 <b>${r.mon?'켜짐':'꺼짐'}</b>`;q('clsmn').textContent=r.mon?'👁️ 이탈 감지 끄기':'👁️ 이탈 감지 켜기';q('clsaw').innerHTML=r.mon||(r.list&&r.list.length)?awHtml(r.list):'<div class="hint">이탈 감지를 켜면 학생이 탭을 5초 넘게 벗어날 때 여기에 표시돼요.</div>';};
 const call=async(o)=>{const r=await post(Object.assign({k:T.key},o),9000);
  if(r&&r.ok)paint(r);else{q('clsst').textContent=r&&r.err==='a'?'⚠️ 서버에 교실 제어가 아직 추가되지 않았어요. (server/classroom.gs 적용 필요)':r&&r.err==='key'?'⚠️ 교사 키가 달라요.':'⚠️ 서버에 연결하지 못했어요.';}return r;};
 q('clslk').onclick=()=>call({a:'lock_set',on:1,msg:q('clsin').value});
 q('clsul').onclick=()=>call({a:'lock_set',on:0});
 q('clsmn').onclick=()=>call({a:'lock_set',mon:cur.mon?0:1});
 q('clsrf').onclick=()=>call({a:'aw_list'});
 q('clsclr').onclick=()=>{if(confirm('이탈 기록을 모두 지울까요?'))call({a:'aw_clear'});};
 call({a:'aw_list'}).then(r=>{if(r&&r.ok&&r.msg)q('clsin').value=r.msg;});
 clearInterval(tT);tT=setInterval(()=>{if(G.scr!=='sdtch'||!document.getElementById('clsbox')){clearInterval(tT);return;}call({a:'aw_list'});},10000);}
const wrap=()=>{if(typeof sdTch!=='function'||sdTch._cls)return;const o=sdTch;const w=function(){o.apply(this,arguments);try{panel();}catch(e){}};w._cls=1;sdTch=w;};
wrap();
})();
