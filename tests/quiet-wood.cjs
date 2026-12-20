// Run from the game root: node tests/quiet-wood.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const noop=()=>{},node=()=>({classList:{add:noop},append:noop,setAttribute:noop,querySelector:node,parentElement:{classList:{add:noop}}});
const G={dg:{id:'g1'},scr:'battle',ei:0},SV={mode:'story',sbArc:{tense:'meadow'},cry:0};
const run=()=>[...Array.from({length:8},()=>({mon:'slime'})),...Array.from({length:2},()=>({boss:true,mon:'treant'}))];
const ctx={SV,G,window:{},node,button:node,hubPanel:node,returnToTests:noop,
 NBUST:{tank:'hero',healer:'healer',dealer:'dealer'},GRMAP:{g1:{boss:{mon:'treant'}}},
 lhero:noop,saveNow:noop,saveRun:noop,syncBgm:noop,closeDialogue:noop,closeDialogueIfOpen:noop,render:noop,
 isRpgM:()=>SV.mode==='rpg',tnStep:()=>SV.sbArc.tense,
 show(title,lines,done){ctx.lines=lines;ctx.done=done}};
vm.runInNewContext(read('story/maps/fields.js'),ctx);
vm.runInNewContext(part('const meadowId=', 'function originalResidentIdentity')+
 part('function activeMeadow','function npcArt')+part('function sbLine','function sbPlay')+
 part('function firstMeadow','function decorateTown'),ctx);
const frames=[];
let select,world,time=0;
function el(tag){
 const obj={items:[],style:{},classList:{add:noop,toggle:noop},parentElement:{classList:{add:noop}},
  isConnected:true,append:noop,setAttribute:noop,addEventListener:noop,querySelectorAll:()=>[],
  replaceChildren(...items){this.items=items},add(item){this.items.push(item)},
  querySelector(s){if(s.startsWith('select'))return select;if(s==='.c2-field-world')return world;return el()},
  dispatchEvent(e){this.onchange(e)}};
 if(tag==='select')select=obj;
 if(tag==='div'&&!world)world=obj;
 return obj;
}
Object.assign(ctx,{Event:class{},Option:class{constructor(text,value){Object.assign(this,{text,value})}},
 document:{createElement:el},hubPanel:()=>{world=null;return el()},devFree:()=>false,
 requestAnimationFrame:f=>frames.push(f),sp:()=>'',fill:noop,button:el,node:el});
vm.runInNewContext(read('story/maps/field.js'),ctx);
const map=ctx.woodMap({}),open=ctx.woodMap({cut:true});
assert(fs.existsSync(map.image));assert.equal(map.tiles.length,103);
assert(!map.links.vines.includes('upper'));assert(open.links.vines.includes('upper'));
assert.equal(map.tiles[50][74],'#');assert.equal(open.tiles[50][74],'.');
const keys=Object.keys(map.points);
for(const m of [map,open]){
 const blocked=new Set(Object.values(m.points).map(p=>p.join(',')));
 const queue=[m.spawn],seen=new Set();
 for(const [x,y] of queue){
   const id=x+','+y;if(seen.has(id)||blocked.has(id)||m.tiles[y]?.[x]!=='.')continue;
   seen.add(id);queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
 }
 for(const [id,[x,y]] of Object.entries(m.points))
   assert([...seen].some(s=>{const [u,v]=s.split(',').map(Number);return Math.max(Math.abs(x-u),Math.abs(y-v))<=1}),id);
}
function start(){
 G.dg.id='d1';G.ei=0;G.run=run();G.c2Meadow=null;G.scr='battle';
 SV.sbArc={stage:0,pending:true};assert(!ctx.meadowBeforeRender());
 SV.sbArc.pending=false;G.owFight={};assert(!ctx.meadowBeforeRender());G.owFight=null;
 assert(ctx.meadowBeforeRender());ctx.done();return SV.sbArc.wood;
}
function walk(...ids){
 for(const id of ids){
   assert(select.items.some(o=>o.value===id),SV.sbArc.wood.at+' -> '+id);
   select.value=id;select.onchange({});let n=0;
   while(frames.length){assert(n++<300);frames.shift()(time+=100)}
   assert.equal(SV.sbArc.wood.at,id);
 }
}
function answer(w){ctx.lines[0].responses.find(([word])=>word===w)[1]();ctx.done()}
let q=start();
walk('start','west','stump','cross','red','fork','block');ctx.done();assert(q.block);
walk('fork','red','deer','yard','hut');answer('flies');assert(!q.hut);answer('fly');assert(q.hut);
walk('yard','post','twig','pine','high','peak','glade','willow');answer('Birds sing.');ctx.done();assert.equal(G.scr,'battle');
G.ei++;assert(ctx.meadowBeforeRender());assert(q.guard);assert.equal(q.at,'willow');
walk('willow');ctx.done();assert(q.inner);
walk('oak','fork','moss','cross','roots','bend','spur','creek','yard','willow');ctx.done();assert.equal(G.scr,'battle');assert(G.run[G.ei].boss);
ctx.woodAftermath();assert.match(ctx.lines.at(-1).ko,/신택스베리/);
q=start();walk('start','mid','rock','vines');assert(!q.cut);
walk('rock','mid','start','east','low','far','bank','saw');answer('flows');assert(q.saw);
walk('bank','far','gem','chest');ctx.done();assert.equal(SV.cry,2);
walk('gem','chest');assert.equal(SV.cry,2);
walk('gem','far','low','east','start','mid','rock','vines');ctx.done();assert(q.cut);
walk('upper','pass','glade','willow');answer('Birds sing.');ctx.done();assert.equal(G.scr,'battle');
console.log('PASS Quiet Wood',keys.length,'sites, dead end, both routes, shortcut, chest, guard and guardian');
