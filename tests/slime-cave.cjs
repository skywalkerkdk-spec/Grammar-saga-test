// Run from the game root: node tests/slime-cave.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const noop=()=>{},node=()=>({classList:{add:noop},append:noop,setAttribute:noop,querySelector:node,parentElement:{classList:{add:noop}}});
const G={dg:{id:'g1'},scr:'battle',ei:0},SV={mode:'story',sbArc:{tense:'meadow'},cry:0};
const run=()=>[...Array.from({length:8},()=>({mon:'slime'})),...Array.from({length:2},()=>({boss:true,mon:'slimeking'}))];
const ctx={SV,G,window:{},node,button:node,hubPanel:node,returnToTests:noop,
 NBUST:{tank:'hero',healer:'healer',dealer:'dealer',paladin:'paladin'},GRMAP:{g1:{boss:{mon:'slimeking'}}},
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
const cave=ctx.slimeMap();
assert(fs.existsSync(cave.image));
assert(Object.keys(cave.points).length>=60);
const blocked=new Set(Object.values(cave.points).map(p=>p.join(',')));
const q0=[cave.spawn],seen=new Set();
for(const [x,y] of q0){
 const key=x+','+y;if(seen.has(key)||blocked.has(key)||cave.tiles[y]?.[x]!=='.')continue;
 seen.add(key);q0.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
}
for(const [id,[x,y]]of Object.entries(cave.points))assert([...seen].some(k=>{const [u,v]=k.split(',').map(Number);return Math.max(Math.abs(x-u),Math.abs(y-v))<=1}),id);
function testSlime(reverse){
 G.dg.id='d2';G.ei=0;G.run=run();G.c2Meadow=null;G.scr='battle';SV.cry=0;
 SV.sbArc={stage:1,pending:true};assert(!ctx.meadowBeforeRender());
 SV.sbArc.pending=false;G.owFight={};assert(!ctx.meadowBeforeRender());G.owFight=null;
 assert(ctx.meadowBeforeRender());ctx.done();
 let q=SV.sbArc.slimeCave;
 function walk(id){
   assert(select.items.some(o=>o.value===id),q.at+' -> '+id);
   select.value=id;select.onchange({});let n=0;
   while(frames.length){assert(n++<350);frames.shift()(time+=100)}
   assert.equal(q.at,id);
 }
 function route(end){
   const paths=[[q.at]],visited=new Set();
   for(const path of paths){
     const here=path.at(-1);if(visited.has(here))continue;visited.add(here);
     if(here===end){path.slice(1).forEach(walk);return}
     for(const k of (q.inner?ctx.innerMap('d2'):cave).links[here])if(k===end||!['throne','spring','sample','wheel','chest'].includes(k))paths.push([...path,k]);
   }
   assert.fail(end);
 }
 function answer(w){ctx.lines[0].responses.find(([a])=>a===w)[1]();ctx.done()}
 walk('start');route('pot');walk('tail');route('wheel');ctx.done();assert(!q.open);
 route('rune');ctx.done();assert(!q.guard);
 function spring(){route('spring');answer('clearly');assert(!q.spring);answer('clear');assert(q.spring)}
 function sample(){route('sample');answer('sticky');assert(q.sample)}
 if(reverse){sample();spring()}else{spring();sample()}
 route('chest');ctx.done();walk('westHill');walk('chest');assert.equal(SV.cry,2);
 SV.sbArc=JSON.parse(JSON.stringify(SV.sbArc));q=SV.sbArc.slimeCave;
 G.scr='battle';assert(ctx.meadowBeforeRender());assert.equal(q.at,'chest');
 route('wheel');answer('the green stream');assert(!q.open);answer('the waterfall');assert(q.open);
 route('rune');ctx.done();assert.equal(G.scr,'battle');G.ei++;
 assert(ctx.meadowBeforeRender());assert(q.guard);assert.equal(q.at,'rune');
 walk('rune');ctx.done();assert(q.inner);route('throne');ctx.done();assert(G.run[G.ei].boss);assert.equal(G.scr,'battle');
 ctx.slimeAftermath();assert.match(ctx.lines.at(-1).ko,/신택스베리/);
}
testSlime(false);testSlime(true);
console.log('PASS Slime Cave',Object.keys(cave.points).length,'sites, dead end, both clue orders, chest, retry, reload, sluice, guard, king and return');
