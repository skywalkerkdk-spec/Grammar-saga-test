// Run from the game root: node tests/be-meadow.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const noop=()=>{},node=()=>({classList:{add:noop},append:noop,setAttribute:noop,querySelector:node,parentElement:{classList:{add:noop}}});
const G={dg:{id:'g1'},scr:'battle',ei:0},SV={mode:'story',sbArc:{tense:'meadow'},cry:0};
const run=()=>[...Array.from({length:8},()=>({mon:'slime'})),...Array.from({length:3},()=>({boss:true}))];
const ctx={SV,G,window:{},node,button:node,hubPanel:node,returnToTests:noop,
 NBUST:{tank:'hero',healer:'healer',dealer:'dealer'},GRMAP:{g1:{boss:{mon:'treant'}}},
 lhero:noop,saveNow:noop,saveRun:noop,syncBgm:noop,closeDialogue:noop,closeDialogueIfOpen:noop,render:noop,
 isRpgM:()=>SV.mode==='rpg',tnStep:()=>SV.sbArc.tense,
 show(title,lines,done){ctx.lines=lines;ctx.done=done}};
vm.runInNewContext(read('story/maps/fields.js'),ctx);
vm.runInNewContext(part('const meadowId=', 'function originalResidentIdentity')+
 part('function activeMeadow','function npcArt')+part('function sbLine','function sbPlay')+
 part('function firstMeadow','function decorateTown'),ctx);
ctx.window.openChapterField=(body,m,hero,targets,opts)=>{
 ctx.targets=Object.fromEntries(targets.map(t=>[t.id,t.action]));
 const queue=[opts.position],visited=new Set();
 for(const [x,y] of queue){
   if(visited.has(x+','+y)||m.tiles[y]?.[x]!=='.')continue;
   visited.add(x+','+y);queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
 }
 for(const t of targets)assert(visited.has(m.points[t.id].join(',')),t.id);
};
G.run=run();
for(const mode of ['rpg','free']){
 SV.mode=mode;SV.sbArc.tense='';assert(!ctx.meadowBeforeRender());assert.equal(G.run.length,11);
}
SV.mode='story';SV.sbArc.tense='meadow';G.owFight={};assert(!ctx.meadowBeforeRender());G.owFight=null;
assert(ctx.meadowBeforeRender());assert.equal(G.run.length,4);ctx.done();
const choose=word=>ctx.lines[0].responses.find(([w])=>w===word)[1]();
ctx.targets.guardian();assert.equal(G.scr,'c2meadow');
ctx.targets.chest();assert.equal(SV.cry,2);assert(!ctx.targets.chest);
ctx.targets.rabbit();choose('is');ctx.done();assert(!SV.sbArc.meadow.rabbit);
choose('am');ctx.done();assert(ctx.targets.guard);
ctx.targets.guard();ctx.done();assert.equal(G.scr,'battle');assert(!ctx.meadowBeforeRender());
G.ei++;assert(ctx.meadowBeforeRender());assert(ctx.targets.cart);
G.run=JSON.parse(JSON.stringify(G.run));G.c2Meadow=null;G.scr='battle';
assert(ctx.meadowBeforeRender());assert(ctx.targets.cart);assert(!ctx.targets.chest);
ctx.targets.cart();choose('am');ctx.done();assert(!SV.sbArc.meadow.labels);
choose('are');ctx.done();ctx.targets.guardian();assert.equal(ctx.lines[0].speaker,'비이');ctx.done();
for(;G.ei<4;G.ei++){assert(G.run[G.ei].boss);assert(!ctx.meadowBeforeRender())}
ctx.meadowAftermath();assert.match(ctx.lines.at(-1).ko,/텐스필드.*애쉬/);
console.log('PASS meadow paths, retry, one chest, run save, guard, three boss phases and return');
