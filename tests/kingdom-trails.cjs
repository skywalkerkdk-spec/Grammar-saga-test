// Run from the game root: node tests/kingdom-trails.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const noop=()=>{},node=()=>({classList:{add:noop},append:noop,setAttribute:noop,querySelector:node,parentElement:{classList:{add:noop}}});
const G={dg:{id:'g1'},scr:'battle',ei:0},SV={mode:'story',sbArc:{tense:'meadow'},cry:0};
const run=()=>[...Array.from({length:8},()=>({mon:'slime'})),...Array.from({length:2},()=>({boss:true,mon:'slimeking'}))];
const ctx={SV,G,window:{},node,button:node,hubPanel:node,returnToTests:noop,
 NBUST:{tank:'hero',healer:'healer',dealer:'dealer',paladin:"paladin",shaman:"shaman",item:"item",trader:"trader"},GRMAP:{g1:{boss:{mon:'slimeking'}}},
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
const stories=vm.runInNewContext('investigations',ctx);
for(const [id,story] of Object.entries(stories)){
 let map=ctx.kingdomMap(id),castle=id==='d6';
 assert(fs.existsSync(map.image));assert(ctx.window.fieldPreviews[map.image].startsWith('data:image/webp'));
 const points=Object.entries(map.points),blocked=new Set(points.map(([,a])=>a.join(',')));
 assert.equal(points.length,blocked.size);
 const queue=[map.spawn],seen=new Set();
 for(const [x,y]of queue){
   const key=x+','+y;if(seen.has(key)||blocked.has(key)||map.tiles[y]?.[x]!=='.')continue;
   seen.add(key);queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
 }
 for(const [k,[x,y]] of points){
   assert([...seen].some(s=>{const [i,j]=s.split(',').map(Number);return Math.max(Math.abs(x-i),Math.abs(y-j))<=1}),id+k);
   assert(map.links[k].length>0);for(const other of map.links[k])assert(map.links[other].includes(k));
 }
 const enemies=()=>[...Array.from({length:4},()=>({mon:'imp'})),...Array.from({length:castle?11:2},(_,i)=>({boss:true,mon:'boss'+i,mname:'boss'+i}))];
 const enter=()=>Object.assign(G,{dg:{id},ei:0,run:enemies(),c2Meadow:null,scr:'battle'});
 enter();SV.cry=0;SV.sbArc={stage:Number(id[1])-1,pending:true};assert(!ctx.meadowBeforeRender());
 SV.sbArc.pending=false;G.owFight={};assert(!ctx.meadowBeforeRender());G.owFight=null;
 assert(ctx.meadowBeforeRender());ctx.done();
 let q=SV.sbArc[map.image.split('/').pop().split('.')[0]];
 function walk(k){
   assert(select.items.some(o=>o.value===k),id+': '+q.at+' -> '+k);
   select.value=k;select.onchange({});let n=0;
   while(frames.length){assert(n++<500);frames.shift()(time+=100)}
   if(k!=='back')assert.equal(q.at,k);
 }
 function go(dest){
   if(q.at===dest)return walk(dest);
   const paths=[[q.at]],seen=new Set();
   for(const path of paths){
     const k=path.at(-1);if(seen.has(k))continue;seen.add(k);
     if(k===dest){path.slice(1).forEach(walk);return}
     for(const next of map.links[k])paths.push([...path,next]);
   }assert.fail(dest);
 }
 function answer(n){ctx.lines[0].responses[n][1]();ctx.done()}
 const tasks=Object.keys(story.tasks);
 const gate=({d3:'rock',d4:'westend',d5:'south',d6:'boss'})[id];
 function transfer(){
   go(gate);ctx.done();assert(q.inner);assert.equal(q.at,'back');
   walk('back');assert(!q.inner);assert.equal(q.at,gate);
   select.value=gate;select.onchange({});while(frames.length)frames.shift()(time+=100);
   assert(q.inner);map=ctx.innerMap(id);assert.equal(q.at,'back');
   enter();assert(ctx.meadowBeforeRender());assert.equal(q.at,'back');
   go('cache');assert.equal(SV.cry,4);ctx.done();
 }
 walk('start');go(gate);if(!castle)ctx.done();assert(!q.inner);assert.equal(G.scr,'c2meadow');
 go('chest');ctx.done();assert.equal(SV.cry,2);walk(map.links.chest[0]);walk('chest');assert.equal(SV.cry,2);
 if(castle){
   go('archive');ctx.done();G.ei++;assert(ctx.meadowBeforeRender());assert(q.guard);
 }else if(id==='d3'||id==='d5'){go(tasks[2]);ctx.done();assert(!q[tasks[2]])}
 if(id==='d4')tasks.reverse();
 for(const k of tasks){
   if(k==='storm')transfer();
   go(k);const n=story.tasks[k][6];
   answer((n+1)%3);assert(!q[k]);answer(n);
   if(castle&&k!=='verdict'){
     assert.equal(G.scr,'battle');assert.equal(G.run[G.ei].c2Hall,k);
     G.ei++;assert(!ctx.meadowBeforeRender());G.ei++;assert(ctx.meadowBeforeRender());
   }
   assert(q[k],k);
   enter();assert(ctx.meadowBeforeRender());
   if(castle)assert(!G.run.some(e=>q[e.c2Hall]));
 }
 if(!castle){go(gate);ctx.done();assert.equal(G.scr,'battle');G.ei++;assert(ctx.meadowBeforeRender());assert(q.guard);transfer()}
 go('boss');ctx.done();assert.equal(G.scr,'battle');assert(G.run[G.ei].boss);
 if(castle){
   assert(ctx.lines.some(l=>l.ko.includes('왕관')));
   assert(ctx.lines.some(l=>l.ko.includes('팔을')));
   assert(ctx.lines.at(-1).ko.includes('가시'));
   assert(G.run.every(e=>e.talk&&e.taunt.includes('가시')));
   assert(G.run[2].kill.includes('컴플리'));
   assert.equal(G.run.length,3);assert.equal(G.run[0].c2Hall,'boss')}
 else{ctx.kingdomAftermath(id);assert.match(ctx.lines.at(-1).ko,/신택스베리/)}
 console.log('PASS',id,points.length,'sites, puzzles, guard, treasure, reload, boss');
}
// Check the return tile and every landmark with all pins occupying their own cells.
for(const id of ['d1','d2','d3','d4','d5','d6']){
 const m=ctx.innerMap(id),keys=Object.keys(m.points),occupied=new Set(Object.values(m.points).map(p=>p.join(',')));
 assert(fs.existsSync(m.image)&&ctx.window.fieldPreviews[m.image]);
 assert.equal(keys.length,occupied.size);
 const route=new Set(['back']),seen=new Set(),queue=[ctx.areaArrival(m,'back')];
 for(const k of route)for(const next of m.links[k])route.add(next);
 for(const [x,y] of queue){
   const k=x+','+y;if(seen.has(k)||occupied.has(k)||m.tiles[y]?.[x]!=='.')continue;
   seen.add(k);queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
 }
 for(const k of keys)assert(route.has(k)&&seen.has(ctx.areaArrival(m,k).slice(0,2).join(',')),id+' '+k);
 const [x]=m.points.boss||m.points.willow||m.points.throne;
 assert(Math.abs(x-77)>35,'boss should be outside the middle corridor');
}
console.log('PASS all six secondary maps and return paths');
