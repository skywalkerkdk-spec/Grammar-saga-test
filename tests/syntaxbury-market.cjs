const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('story/chapter2.js','utf8');
const noop=()=>{},entered=[],buttons=new Map();
let map,targets,line,finish,walk;
const select={dispatchEvent(){walk=this.value}};
const node=()=>({style:{},classList:{add:noop},append:noop,replaceChildren:noop,querySelector:k=>k.startsWith('select')?select:{}});
const ctx={NBUST:{},window:{openChapterField(_,m,h,t){map=m;targets=t}},node,button(label,fn){buttons.set(label,fn);return node()},
 hubPanel:node,episodes:new Map(),chapterWorld:null,syncBgm:noop,fullscreenField:noop,sbDirector:()=>null,isRpgM:noop,lhero:noop,
 returnToTests:noop,saveNow:noop,closeDialogueIfOpen:noop,render:noop,sfx:noop,atlasFor:()=>null,CustomEvent:class{},
 show(t,lines,done){line=lines[0];finish=done},wmEnter:id=>entered.push(id),G:{},SV:{mode:'story',sbArc:{stage:3,pending:false}}};
vm.runInNewContext(fs.readFileSync('story/maps/sb-field.js','utf8'),ctx);
vm.runInNewContext(src.slice(src.indexOf('const sbScenes'),src.indexOf('  const OW_TOWNS')),ctx);
ctx.window.chapterSyntaxbury.open();
const vendor=targets.find(t=>t.id==='sb_vendor'),[x,y]=map.points.sb_vendor;
assert(x>map.points.guild[0]&&x<map.points.shop[0]&&y>map.points.shop[1]);
assert.equal(map.tiles[y][x],'.');assert.equal(map.tiles[y+1][x],'.');
assert(vendor.art().style.backgroundImage.includes('ps_o1_walk'));
targets.find(t=>t.id==='guild').action();assert.equal(ctx.G.scr,'dsel');assert.deepEqual(entered,[]);
buttons.get('좌판 상인에게 걸어가기')();assert.equal(walk,vendor.id);assert.deepEqual(entered,[]);
vendor.action();line.responses[1][1]();finish();assert.deepEqual(entered,[]);
vendor.action();line.responses[0][1]();finish();assert.deepEqual(entered,['d4']);
for(const [stage,pending] of [[2,false],[3,true]]){
 ctx.SV.sbArc={stage,pending};vendor.action();assert(!line.responses);finish();
}
assert.deepEqual(entered,['d4']);console.log('PASS stall position, guild, walk target, refusal, entry, quest gates');

ctx.SV.cleared=['d1','d2','d3','d4'];
for(const stage of [4,5,6]){
 ctx.SV.sbArc={stage,pending:false,promise:'ride'};
 const original=JSON.stringify(ctx.SV.sbArc);
 const goal=ctx.window.sbCampaign.goal();
 for(let i=0;i<2;i++){
  buttons.clear();ctx.window.chapterSyntaxbury.open();
  assert(!buttons.has('좌판 상인에게 걸어가기'));
  if(stage===4)assert(buttons.has('연금술사의 공방 · 5형식으로 걷기'));
  const count=entered.length;
  vendor.action();assert.match(line.responses[0][0],/재도전/);
  line.responses[1][1]();finish();assert.equal(entered.length,count);
  vendor.action();line.responses[0][1]();finish();
  assert.equal(entered.length,count+1);assert.equal(entered.at(-1),'d4');
  ctx.window.sbCampaign.win('d4');ctx.window.chapterSyntaxbury.open();
  if(stage<6){assert.equal(ctx.SV.sbArc.revisit,'d4');finish()}
  assert.equal(JSON.stringify(ctx.SV.sbArc),original);assert.equal(ctx.window.sbCampaign.goal(),goal);
 }
}
ctx.SV.sbArc={stage:5,pending:true};vendor.action();line.responses[0][1]();finish();
ctx.window.sbCampaign.win('d4');assert.deepEqual(ctx.SV.sbArc,{stage:5,pending:true});
delete ctx.SV.sbArc;ctx.SV.cleared.push('d5','d6');vendor.action();assert.match(line.responses[0][0],/재도전/);
console.log('PASS repeat battles, workshop goal, pending finale and post-story saves');
