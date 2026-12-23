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
ctx.chapterEvent=()=>({id:'md'});
ctx.GRMAP.md={boss:{mon:'stonelion'}};
for(const choice of [0,1]){
 const id='md';
 let map=ctx.modalMap(false);
 const enemies=()=>[...Array.from({length:4},()=>({mon:'imp'})),...Array.from({length:3},(_,i)=>({boss:true,mon:'boss'+i,mname:'boss'+i}))];
 const enter=()=>Object.assign(G,{dg:{id},ei:0,run:enemies(),c2Meadow:null,scr:'battle'});
 enter();SV.sbArc={tense:'arrived',journey:{choice,phase:'intro'}};
 assert(!ctx.meadowBeforeRender());SV.sbArc.journey.phase='out';
 assert(ctx.meadowBeforeRender());ctx.done();
 let q=SV.sbArc.modalBell;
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
 walk('start');go('ledge');ctx.done();assert(!q.inner&&!q.proof);
 go(choice?'eastBridge':'camp');answer(0);assert(!q.proof);answer(choice?1:2);assert(q.proof);
 enter();assert(ctx.meadowBeforeRender());go('ledge');ctx.done();assert.equal(G.scr,'battle');
 G.ei++;assert(ctx.meadowBeforeRender());assert(q.guard);go('ledge');ctx.done();assert(q.inner);
 map=ctx.modalMap(true);enter();assert(ctx.meadowBeforeRender());
 go('boss');assert(ctx.lines[0].meadowArt==='stonelion');ctx.done();
 assert.equal(G.scr,'battle');assert(G.run[G.ei].boss);
 ctx.modalAftermath();assert(ctx.lines.at(-1).ko.includes('모달베일'));
 console.log('PASS modal',choice);
}
