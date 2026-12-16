const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{},frames=[];
let body,world,pin,select,clock=0,arrivals=0;
const make=tag=>{
 const el={style:{},dataset:{},classList:{add:noop},append:noop,replaceChildren:noop,add:noop,
  addEventListener:noop,setAttribute(k,v){if(k==='aria-label'&&v==='카라반')pin=this},
  isConnected:true,getBoundingClientRect:()=>({left:0,top:0})};
 if(tag==='select')select=el;
 return el;
};
const map={points:{cv:[30,0]},sites:{cv:{ko:'카라반'}},tiles:['.'.repeat(32)],zones:['f'.repeat(32)],spawn:[0,0],stepMs:10,displaySize:10};
const G={},ctx={G,window:{chapterFields:{world:map}},document:{createElement:make},Option:class{},
 requestAnimationFrame(fn){frames.push(fn);return 1},SV:{mode:'story',sbArc:{stage:3,pending:false}},
 syncBgm:noop,returnToTests:noop,closeDialogueIfOpen:noop,sfx:noop,render:noop,episodes:new Map(),
 node:make,hubPanel(){body=make();body.parentElement=make();return body},
 button(label,fn){if(label.includes('상점가에 들어가기'))arrivals++;return make()},
 wmDg:()=>({need:[]}),genRunG:()=>[{}],pick:a=>a[0],GRMAP:{cv:{pool:'p'}},GQD:{p:[{}]},isRpgM:()=>false,lhero:noop,
 Math:Object.assign(Object.create(Math),{random:()=>0})};
const run=s=>vm.runInNewContext(s,ctx);
const read=p=>fs.readFileSync(p,'utf8');
run(read('story/maps/field.js'));
const src=read('story/chapter2.js');
run(src.slice(src.indexOf('const sbScenes'),src.indexOf('  window.c2Dev=')));
const field=ctx.window.openChapterField;
ctx.window.openChapterField=(container,...rest)=>{
 const create=ctx.document.createElement,els=[];
 ctx.document.createElement=t=>{let el=create(t);els.push(el);return el};
 field(container,...rest);world=els.find(e=>e.className==='c2-field-world');ctx.document.createElement=create;
};
function tick(){assert(frames.length);frames.shift()(clock+=10)}
function start(){
 Object.assign(G,{c2VillagePositions:{},c2OwSteps:2,scr:'dsel'});arrivals=0;
 ctx.window.chapterOverworld.open();tick();
}
function click(x){world.onclick({target:world,clientX:x*10+1,clientY:1})}
function finish(){
 let fights=0;
 while(frames.length||G.owFight){
  if(G.owFight){assert(++fights<8);world.isConnected=false;G.owFight.finish()}
  else tick();
 }
 return [G.c2VillagePositions.world[0],fights,arrivals];
}
start();click(25);assert.deepEqual(finish(),[25,3,0]);
start();pin.onclick();assert.deepEqual(finish(),[29,4,1]);
start();select.value='cv';select.onchange({detail:{guide:true}});assert.deepEqual(finish(),[29,4,1]);
start();G.c2OwSteps=29;pin.onclick();assert.deepEqual(finish(),[29,1,1]);
start();click(20);while(!G.owFight)tick();G.owFight.finish();click(5);assert.deepEqual(finish(),[5,0,0]);
start();click(20);tick();body.onkeydown({key:'ArrowRight',preventDefault:noop});body.onkeyup({key:'ArrowRight'});assert.deepEqual(finish(),[2,1,0]);
start();G.c2OwSteps=1;body.onkeydown({key:'ArrowRight',preventDefault:noop});assert.deepEqual(finish(),[1,1,0]);
console.log('PASS map clicks, repeated encounters, pin and menu arrivals, final-step fight, rerouting and manual movement');
