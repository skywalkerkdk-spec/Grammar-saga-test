const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('story/chapter2.js','utf8');
const noop=()=>{},entered=[],buttons=new Map();
let map,targets,line,finish,walk;
const select={dispatchEvent(){walk=this.value}};
const node=()=>({style:{},classList:{add:noop},append:noop,replaceChildren:noop,querySelector:k=>k.startsWith('select')?select:{}});
const ctx={window:{openChapterField(_,m,h,t){map=m;targets=t}},node,button(label,fn){buttons.set(label,fn);return node()},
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
for(const [stage,pending] of [[2,false],[3,true],[4,false],[5,false]]){
 ctx.SV.sbArc={stage,pending};vendor.action();assert(!line.responses);finish();
}
assert.deepEqual(entered,['d4']);console.log('PASS stall position, guild, walk target, refusal, entry, quest gates');
