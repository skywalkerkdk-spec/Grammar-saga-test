const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('story/chapter2.js','utf8');
const window={};
for(const file of ['fields','npc-atlas','sb-field'])vm.runInNewContext(fs.readFileSync('story/maps/'+file+'.js','utf8'),{window});

const atlasFor=k=>window.NPC_ATLAS[k];
function node(tag,value,kind){
 const set=new Set();
 return {kind,children:[],style:{},isConnected:true,classList:{add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k)},
   setAttribute(){},append(el){this.children.push(el)},replaceChildren(){this.children=[]},querySelector(){return null}};
}
for(const still of [false,true])for(let stage=0;stage<8;stage++){
 const map=stage===7?window.chapterFields.villages.tn:window.chapterFields.sb;
 let id=0,time=0;
 const queue=new Map();
 const ctx={window,atlasFor,node,performance:{now:()=>time},requestAnimationFrame:f=>{queue.set(++id,f);return id},cancelAnimationFrame:i=>queue.delete(i)};
 window.matchMedia=()=>({matches:still});
 vm.runInNewContext(source.slice(source.indexOf('function sbDirector'),source.indexOf('  function sbState'))+';this.lines=sbScenes',ctx);
 const body=node(),world=node();
 const view=world.parentElement={clientWidth:390,clientHeight:820,scrollLeft:900,scrollTop:700};
 body.querySelector=()=>world;
 world.querySelector=()=>({style:{left:'1400px'}});
 const d=ctx.sbDirector(body,map,stage);
 const [decor,scene]=world.children;
 const tick=()=>{
   time+=80;
   for(const [k,f] of [...queue]){queue.delete(k);f(time)}
   for(const el of scene.children){
     const x=Math.round(parseFloat(el.style.left)/map.displaySize-.5),y=Math.round(parseFloat(el.style.top)/map.displaySize-.72);
     assert.equal(map.tiles[y][x],'.',stage+' at '+x+','+y);
     if(el.kind.includes('guest'))assert(!el.style.backgroundPosition.includes('NaN'));
   }
 };
 d.cue(0);tick();d.cue(1);d.end();assert.equal(queue.size,0);
 for(let i=0;i<(stage===7?10:ctx.lines[stage][1].length);i++){
   d.cue(i);for(let t=0;t<15;t++)tick();
   assert(scene.children.length>0);assert.equal(queue.size,0);
   assert.notEqual(view.scrollLeft,900);
 }
 if(stage===7)assert.equal(decor.children.length,4);
 if(stage===5)assert.equal(decor.children.filter(n=>n.kind.includes('light')).length,12);
 d.end();assert.equal(view.scrollLeft,900);assert.equal(view.scrollTop,700);
 assert.equal(scene.children.length,0);assert(!body.classList.contains('sb-playing'));
 assert.equal(decor.children.length,0);assert(!world.classList.contains('sb-dusk'));
}
console.log('PASS 8 scenes × 2 motion settings: paths, camera, cancellation, cleanup, lights');
const NBUST=JSON.parse(fs.readFileSync('index.html','utf8').match(/const NBUST=(.*);/)[1]);
function checkFaces(script){
  for(const line of script){
    const {en,ko}=line.phrases;
    assert(en.length>=2 && en.length<=5);
    assert.equal(en.map(p=>p.text).join(' '),line.en);
    assert.equal(ko.map(p=>p.text).join(' '),line.ko);
    assert.equal(ko.map(p=>p.key).sort().join(),en.map(p=>p.key).join());
    assert.equal(!!line.partyMember,line.portrait.startsWith('data:'));
    assert(line.portrait&&!line.portrait.includes('undefined'),line.speaker);
    if(!line.portrait.startsWith('data:image/'))assert(fs.existsSync(line.portrait),line.portrait);
  }
}
for(const route of [0,1,2,3])for(const branch of [0,1]){
  let script,complete;
  const ctx={NBUST,SV:{mode:'story',cleared:[]},G:{},saveNow(){},show(title,lines,done){script=lines;complete=done}};
  vm.runInNewContext(source.slice(source.indexOf('const sbScenes'),source.indexOf('window.sbCampaign=')),ctx);
  ctx.sbPlay(()=>{});
  const question=script.find(l=>l.responses?.length===4);
  assert.equal(question.responses[0][0],'다음');
  for(const r of [1,0,route])question.responses[r][1]();
  assert.equal(script.filter(l=>l.en.includes('Where could')).length,1);
  const decision=script.find(l=>l.responses?.length===2);
  const pos=script.indexOf(decision);
  assert(script.slice(0,pos).some(l=>l.ko.includes('고요한 숲')));
  decision.responses[branch][1]();
  assert.equal(script[pos+1].speakerId,'Subject');
  checkFaces(script);
  assert(!ctx.SV.sbArc.promise);
  complete();
  for(let i=1;i<=6;i++){
    ctx.sbWin('d'+i);
    ctx.SV=JSON.parse(JSON.stringify(ctx.SV));
    ctx.sbPlay(()=>{});
    checkFaces(script);
    if(i===1&&branch===1)assert(script[1].ko.includes('등불'));
    if(i===6){
      assert(script.some(line=>line.portrait==='art/fragment.webp'));
      assert(script.some(line=>line.ko.includes('텐스필드')));
      assert(script.at(-1).ko.includes(branch?'등불':'자리'));
    }
    if(i===5)assert(script[1].ko.includes(branch?'등불':'약속'));
    complete();
  }
}
console.log('PASS choice continuity through six returns');
