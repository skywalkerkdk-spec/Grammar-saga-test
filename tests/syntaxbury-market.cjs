const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('story/chapter2.js','utf8');
const noop=()=>{},entered=[],buttons=new Map();
let opts,map,targets,line,finish,walk;
const select={dispatchEvent(){walk=this.value}};
const node=()=>({style:{},classList:{add:noop},append:noop,replaceChildren:noop,querySelector:k=>k.startsWith('select')?select:{}});
const ctx={document:{},NBUST:{},window:{openChapterField(_,m,h,t,o){opts=o;map=m;targets=t}},node,button(label,fn){buttons.set(label,fn);return node()},
 hubPanel:()=>Object.assign(node(),{parentElement:node()}),episodes:new Map(),chapterWorld:null,syncBgm:noop,fullscreenField:noop,sbDirector:()=>null,isRpgM:noop,lhero:noop,
 returnToTests:noop,saveNow:noop,closeDialogueIfOpen:noop,render:noop,sfx:noop,atlasFor:()=>null,CustomEvent:class{},
 show(t,lines,done){line=lines[0];finish=done},wmEnter:id=>entered.push(id),G:{},SV:{mode:'story',sbArc:{stage:3,pending:false}}};
for(const file of ['sb-field','world'])vm.runInNewContext(fs.readFileSync('story/maps/'+file+'.js','utf8'),ctx);
vm.runInNewContext(src.slice(src.indexOf('const sbScenes'),src.indexOf('  window.c2Dev=')),ctx);
const town=ctx.window.chapterSyntaxbury.open,world=ctx.window.chapterOverworld.open;
const target=id=>targets.find(t=>t.id===id);
town();assert(!target('sb_vendor'));target('guild').action();assert.equal(ctx.G.scr,'dsel');
buttons.get('동쪽 카라반으로 걸어가기')();assert.equal(walk,'cv');assert.deepEqual(entered,[]);
const {cv,d4}=map.points;assert(cv[0]>d4[0]);
function reachable(start,end){
 const q=[start],seen=new Set(Object.values(map.points).map(p=>p.join(',')));
 for(const [x,y] of q){
  if(Math.max(Math.abs(x-end[0]),Math.abs(y-end[1]))<=1)return true;
  for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
   if(map.tiles[j]?.[i]!=='.'||seen.has(i+','+j))continue;
   seen.add(i+','+j);q.push([i,j]);
  }
 }
 return false;
}
assert(reachable(d4,cv)&&reachable(cv,d4));
function caravan(){
 buttons.clear();world();target('cv').action();
 assert(buttons.has('🐾 펫 · 아이템 보기')&&buttons.has('🧪 물약 사기'));
 return [...buttons.keys()].find(k=>k.includes('상점가'));
}
function trade(choice){
 buttons.get(caravan())();line.responses[choice][1]();finish();
}
trade(1);assert.deepEqual(entered,[]);trade(0);assert.deepEqual(entered,['d4']);assert.equal(ctx.G.owHome,null);
const win=ctx.window.sbCampaign.win;
win('d4');assert(ctx.SV.sbArc.pending);ctx.SV.sbWalkBack=cv.slice();world();
assert.deepEqual(opts.position,cv);buttons.get('🏘️ 신택스베리로 걸어가기')();assert.equal(walk,'d4');
target('d4').action();buttons.get('마을에 들어가기')();assert(!ctx.SV.sbWalkBack);finish();
assert.match(ctx.window.sbCampaign.goal(),/공방/);
for(const [stage,pending] of [[2,false],[3,true]]){ctx.SV.sbArc={stage,pending};assert(!caravan())}
ctx.SV.cleared=['d1','d2','d3','d4'];
for(const stage of [4,5,6]){
 ctx.SV.sbArc={stage,pending:false,promise:'ride'};
 const before=JSON.stringify(ctx.SV.sbArc);
 assert.match(caravan(),/재도전/);
 const n=entered.length;trade(0);assert.equal(entered.length,n+1);
 win('d4');town();if(stage<6)finish();assert.equal(JSON.stringify(ctx.SV.sbArc),before);
}
delete ctx.SV.sbArc;ctx.SV.cleared.push('d5','d6');assert.match(caravan(),/재도전/);
console.log('PASS caravan routes, story gates, shopping, refusal, field return, workshop scene and replay');
