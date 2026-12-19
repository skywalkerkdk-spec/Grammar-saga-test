// Run from the game root: node tests/tense-trails.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const noop=()=>{},node=()=>({classList:{add:noop},append:noop,setAttribute:noop,querySelector:node,parentElement:{classList:{add:noop}}});
const G={dg:{id:'g1'},scr:'battle',ei:0},SV={mode:'story',sbArc:{tense:'meadow'},cry:0};
const run=()=>[...Array.from({length:8},()=>({mon:'slime'})),...Array.from({length:3},()=>({boss:true}))];
const ctx={SV,G,window:{},node,button:node,hubPanel:node,returnToTests:noop,
 NBUST:{paladin:'paladin',shaman:'shaman',tank:'hero',healer:'healer',dealer:'dealer'},GRMAP:{g2:{boss:{mon:"golemboss"}},g1:{boss:{mon:'treant'}}},
 lhero:noop,saveNow:noop,saveRun:noop,syncBgm:noop,closeDialogue:noop,closeDialogueIfOpen:noop,render:noop,
 isRpgM:()=>SV.mode==='rpg',tnStep:()=>SV.sbArc.tense,
 show(title,lines,done){ctx.lines=lines;ctx.done=done}};
vm.runInNewContext(read('story/maps/fields.js'),ctx);
vm.runInNewContext(read('story/maps/world.js'),ctx);
vm.runInNewContext(part('const meadowId=', 'function originalResidentIdentity')+
 part('function activeMeadow','function npcArt')+part('function sbLine','function sbPlay')+
 part('function firstMeadow','function decorateTown'),ctx);
ctx.window.openChapterField=(body,m,hero,targets,opts)=>{
  assert(fs.existsSync(m.image));
  const blocked=new Set(targets.map(t=>m.points[t.id].join(',')));
  const queue=[opts.position],visited=new Set(),walk=[];
  for(const [x,y] of queue){
    const key=x+','+y;
    if(visited.has(key)||blocked.has(key)||m.tiles[y]?.[x]!=='.')continue;
    visited.add(key);walk.push([x,y]);queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  ctx.targets={};
  for(const t of targets){
    const [a,b]=m.points[t.id],near=walk.find(([x,y])=>Math.max(Math.abs(x-a),Math.abs(y-b))<=1);
    assert(near,t.id+' unreachable from '+opts.position);
    ctx.targets[t.id]=()=>{opts.onStep([...near,0]);t.action()};
  }
};
function checkLines(){
  for(const l of ctx.lines){
    assert(l.portrait||l.meadowArt,l.speaker);
    for(const lang of ['en','ko'])for(const p of l.phrases[lang])assert(p.parts.every(c=>c.role),p.text);
  }
}
function answer(key,correct){
  ctx.targets[key]();checkLines();
  ctx.lines[0].responses.find(([w])=>w!==correct)[1]();checkLines();ctx.done();
  ctx.lines[0].responses.find(([w])=>w===correct)[1]();checkLines();ctx.done();
}
for(const [id,phase] of [['g2','cave'],['tn','plain']]){
  assert(ctx.window.chapterFields.world.points[id]);
  Object.assign(G,{dg:{id},ei:0,scr:'battle',run:run(),c2Meadow:null});
  SV.sbArc={tense:'done'};assert(!ctx.meadowBeforeRender());
  SV.sbArc.tense=phase;SV.mode='rpg';assert(!ctx.meadowBeforeRender());SV.mode='story';
  G.owFight={};assert(!ctx.meadowBeforeRender());G.owFight=null;
  assert(ctx.meadowBeforeRender());assert.equal(G.run.length,4);checkLines();ctx.done();
  const q=SV.sbArc[phase];
  if(id==='g2'){
    answer('owl','Does');answer('sign','not');
    ctx.targets.lower();checkLines();assert(!q.upper);ctx.targets.upper();checkLines();ctx.done();
  }else{
    assert.equal(ctx.trailMap(id,q).tiles[23][21],'#');answer('bridge','crossed');
    assert.equal(ctx.trailMap(id,q).tiles[23][21],'.');
  }
  ctx.targets.chest();assert(!ctx.targets.chest);assert(!ctx.targets.boss);
  ctx.targets.guard();ctx.done();assert.equal(G.scr,'battle');assert(!ctx.meadowBeforeRender());
  G.ei++;assert(ctx.meadowBeforeRender());assert(q.guard);
  G.run=JSON.parse(JSON.stringify(G.run));G.c2Meadow=null;G.scr='battle';
  assert(ctx.meadowBeforeRender());assert(!ctx.targets.guard&&!ctx.targets.chest);
  G.ei=0;G.scr='battle';G.run=run();G.c2Meadow=null;
  assert(ctx.meadowBeforeRender());assert.equal(G.run.length,3);assert(!ctx.targets.guard);
  if(id==='g2')answer('driver','Did');
  else{answer('seed','will grow');answer('dial','is running')}
  ctx.targets.boss();checkLines();ctx.done();assert.equal(G.scr,'battle');
  for(;G.ei<3;G.ei++){assert(G.run[G.ei].boss);assert(!ctx.meadowBeforeRender())}
  ctx.trailAftermath(id);checkLines();assert.match(ctx.lines.at(-1).ko,/텐스필드/);
}
assert.equal(SV.cry,4);
console.log('PASS two trails, blocked pins, role tags, wrong fork, retries, bridge, chest, save, re-entry, bosses and return');
