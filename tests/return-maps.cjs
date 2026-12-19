// Run at the game root. No network: all external image requests fail.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{},frames=[],requests=[];
function el(){
  return {style:{},classList:{add:noop},append:noop,setAttribute:noop,add:noop,
    addEventListener:noop,isConnected:true,clientWidth:390,clientHeight:810};
}
const ctx={window:{},document:{createElement:el},Option:class{},
 Image:class{set src(path){requests.push(path);this.onerror?.()}},
 requestAnimationFrame(f){frames.push(f);return frames.length}};
for(const file of ['fields','world','sb-field','field']){
 vm.runInNewContext(fs.readFileSync('story/maps/'+file+'.js','utf8'),ctx);
}
const {chapterFields:maps,openChapterField:open}=ctx.window;
ctx.window.worldPreview='data:image/webp;base64,world-preview';
function checkData(css){
 const data=css.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/);
 assert(data,'missing embedded image');
 const bin=Buffer.from(data[1],'base64');
 assert.equal(bin.toString('ascii',8,12),'WEBP');
 assert.equal(bin.readUInt32LE(4)+8,bin.length);
}
function load(map,position,hero){
 const nodes=[];
 ctx.document.createElement=()=>{const n=el();nodes.push(n);return n};
 open(el(),map,hero,Object.keys(map.points).map(id=>({id,label:id})),{position});
 const world=nodes.find(n=>n.className==='c2-field-world');
 const actor=nodes.find(n=>n.className==='c2-field-hero');
 checkData(actor.style.backgroundImage);
 assert(Number.isFinite(parseFloat(actor.style.left)));
 while(frames.length)frames.shift()(42);
 if(map===maps.world){
   assert(world.style.backgroundImage.includes(ctx.window.worldPreview));
   const x=Math.round(parseFloat(actor.style.left)/map.displaySize-.5);
   const y=Math.round(parseFloat(actor.style.top)/map.displaySize-.72);
   assert.equal(map.tiles[y][x],'.');
   assert(!Object.values(map.points).some(([a,b])=>a===x&&b===y));
   assert(y<position[1], 'spawn above the dungeon label');
   assert(Math.max(Math.abs(position[0]-x),Math.abs(position[1]-y))<=1);
 }else checkData(world.style.backgroundImage);
 world.isConnected=actor.isConnected=false;
}
for(const id of ['g1','g2','tn']){
 for(const hero of ['tank','knight']){
   load(maps.world,maps.world.points[id].slice(),hero);
   load(maps.villages.tn,[98,74,0],hero);
 }
}
for(const map of [maps.sb,...['md','rp','ps','rv','sj','cp'].map(k=>maps.villages[k])])load(map,map.spawn,'tank');
assert(requests.length>=12);
console.log('PASS dungeon returns, world pin separation and embedded sprites/maps with failed image loads');

const hd='story/maps/villages/sb-2x.webp';
const data=fs.readFileSync(hd);
assert.equal(data.subarray(8,16).toString(),'WEBPVP8 ');
assert.equal(data.readUInt16LE(26)&16383,3072);
assert.equal(data.readUInt16LE(28)&16383,2048);
for(const failures of [0,1,2]){
  const nodes=[],timers=[],attempts=[];
  ctx.setTimeout=f=>timers.push(f);
  ctx.document.createElement=()=>{const n=el();nodes.push(n);return n};
  ctx.Image=class{set src(url){
    attempts.push(url);
    if(attempts.length<=failures)this.onerror();
    else{this.naturalWidth=3072;this.onload()}
  }};
  open(el(),maps.sb,null,[]);
  const world=nodes.find(n=>n.className==='c2-field-world');
  assert.deepEqual([world.style.width,world.style.height],['2880px','1920px']);
  if(failures){
    assert(world.style.backgroundImage.includes(maps.sb.image));
    checkData(world.style.backgroundImage);
    timers.shift()();
  }
  assert.equal(timers.length,0);
  assert.deepEqual(attempts,failures?[hd,hd+'?retry=1']:[hd]);
  assert(world.style.backgroundImage.includes([hd,hd+'?retry=1',maps.sb.image][failures]));
  world.isConnected=false;
}
console.log('PASS Syntaxbury HD dimensions, retry, original and embedded fallback');
