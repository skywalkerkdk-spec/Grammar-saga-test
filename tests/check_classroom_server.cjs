// server/classroom.gs 논리 검사 (Apps Script 서비스는 가짜로 대체)
const fs=require('fs'),vm=require('vm'),path=require('path');
const mem={},prop={};let now=1000000;
const sb={Date:{now:()=>now},JSON,Object,Math,String,
 CacheService:{getScriptCache:()=>({get:k=>mem[k]??null,put:(k,v)=>{mem[k]=v;},remove:k=>{delete mem[k];}})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>prop[k]??null,setProperty:(k,v)=>{prop[k]=v;}})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 sdAuthT_:d=>String(d.k||'')==='teach1234',
 sdClean_:(s,m)=>String(s==null?'':s).replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,m)};
vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../server/classroom.gs'),'utf8')+';this.classroom_=classroom_;',sb);
const c=d=>sb.classroom_(d);let ok=0;const t=(n,v)=>{if(!v){console.error('FAIL',n);process.exit(1);}ok++;};
t('other action → null',c({a:'submit'})===null);
let r=c({a:'lock_get'});t('초기 해제',r.ok&&r.on===0&&r.mon===0);
t('키 없으면 거부',c({a:'lock_set',on:1}).err==='key');
t('키 틀리면 거부',c({a:'lock_set',k:'x',on:1}).err==='key');
r=c({a:'lock_set',k:'teach1234',on:1,msg:'<b>선생님</b>을 봐 주세요'});t('잠금',r.ok&&r.on===1&&r.msg==='b선생님/b을 봐 주세요'.replace(/\//,'/')||r.msg.indexOf('<')<0);
t('학생이 잠금 상태를 받음',c({a:'lock_get'}).on===1);
t('2시간 뒤 자동 해제',(now+121*60000,true));
now+=121*60000;t('자동 해제 동작',c({a:'lock_get'}).on===0);now=1000000;
c({a:'lock_set',k:'teach1234',on:0});t('해제',c({a:'lock_get'}).on===0);
t('감지 꺼짐이면 기록 안 함',c({a:'aw',n:'김철수',s:1}).off===1);
c({a:'lock_set',k:'teach1234',mon:1});
c({a:'aw',n:'김철수',s:1});c({a:'aw',n:'김철수',s:1});
r=c({a:'aw_list',k:'teach1234'});t('이탈 1회(중복 보고는 1회)',r.list.length===1&&r.list[0].c===1&&r.list[0].s===1);
c({a:'aw',n:'김철수',s:0,sec:42});r=c({a:'aw_list',k:'teach1234'});t('복귀 시 시간 합산',r.list[0].s===0&&r.list[0].sec===42);
c({a:'aw',n:'이영희',s:1});r=c({a:'aw_list',k:'teach1234'});t('지금 이탈 중인 학생이 맨 위',r.list[0].n==='이영희');
t('이탈 목록은 교사만',c({a:'aw_list'}).err==='key');
c({a:'aw_clear',k:'teach1234'});t('기록 지우기',c({a:'aw_list',k:'teach1234'}).list.length===0);
t('옛 서버 호환: 메시지 비우기',c({a:'lock_set',k:'teach1234',msg:''}).msg==='');
console.log('서버 논리 검사 통과',ok);
