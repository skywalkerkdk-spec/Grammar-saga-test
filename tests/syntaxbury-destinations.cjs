const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8'),src=read('story/chapter2.js');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const ctx={window:{},SV:{mode:'story',cleared:['d6'],sbArc:{stage:6,pending:false,farewell:true}},G:{},NBUST:JSON.parse(read('index.html').match(/const NBUST=(.*);/)[1]),document:{querySelector:()=>null},
 saveNow(){},show(title,lines,finish){ctx.lines=lines;ctx.done=finish}};
for(const file of ['fields','world'])vm.runInNewContext(read('story/maps/'+file+'.js'),ctx);
vm.runInNewContext(part('function progress()', 'function rememberEpisode')+part('const sbScenes','function syntaxburyField')+part('const OW_TOWNS','function overworldField')+part('function townDialogue','function activeMeadow'),ctx);
const {mappedTown,goal}=ctx.window.sbCampaign;
const {world,villages}=ctx.window.chapterFields;
const active=Object.keys(world.sites).filter(k=>world.sites[k].kind==='T').map(k=>k.slice(0,-2));
assert(active.includes('tn'));assert(active.every(mappedTown));assert(!mappedTown('g1'));assert.equal(world.sites.g1.kind,'D');
assert.match(goal(),/텐스필드.*윌/);
const tn=JSON.parse(read('story/STORY_DATA.json')).episodes.find(e=>e.id==='tn');
const will=tn.residents.find(r=>r.name_en==='Postman Will');
ctx.tnArrival(()=>{});assert.equal(ctx.lines[0].en,ctx.lines[3].en);assert.equal(ctx.lines[2].proof.motion,'rewind');
const handoff=ctx.lines.at(-1);
assert.equal(ctx.lines.at(-2).speaker,'패스티');
assert.equal(handoff.speaker,'버벨라');assert(handoff.partyMember&&handoff.portrait);
assert.match(handoff.en,/our envelope.*find Postman Will/);
assert.match(handoff.ko,/우체부 윌을 찾아가 보자/);
assert(!ctx.SV.sbArc.tnArrival);ctx.done();assert(ctx.SV.sbArc.tnArrival);
assert.equal(ctx.tnNotes('will',ctx.SV.sbArc).length,1);
ctx.townDialogue(tn,will);
assert(ctx.lines.some(l=>l.speaker===will.name));
for(const l of ctx.lines){assert(l.en&&l.ko);if(!l.partyMember)assert(fs.existsSync(l.portrait))}
assert(!ctx.SV.sbArc.letterDelivered);ctx.done();assert.match(goal(),/프레스턴/);assert(ctx.SV.sbArc.letterDelivered);
for(const [map,id] of [[world,'g1'],[world,'g2'],[villages.tn,'npc0'],[world,'tn_t'],[villages.tn,'npc'+will.index]]){
 assert(fs.existsSync(map.image));
 const [a,b]=map.points[id],q=[map.spawn],blocked=new Set(Object.values(map.points).map(p=>p.join(',')));
 let reached=false;
 for(const [x,y] of q){
  if(Math.max(Math.abs(x-a),Math.abs(y-b))<=1){reached=true;break}
  for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
   const key=i+','+j;if(map.tiles[j]?.[i]!=='.'||blocked.has(key))continue;
   blocked.add(key);q.push([i,j]);
  }
 }
 assert(reached,id);
}
assert(!/bevilleField|toBeville|twOpen\('g1'\)/i.test(src));
console.log('PASS towns, dungeon-only meadow, route to Tensefield and letter delivery to Will');
const {allows,win,tense}=ctx.window.sbCampaign;
const tick=tn.residents.find(r=>r.index===2);
const check=()=>{
 for(const l of ctx.lines){
  assert(l.en&&l.ko&&l.portrait);
  if(!l.partyMember)assert(fs.existsSync(l.portrait));
  assert.deepEqual([...l.phrases.ko.map(p=>p.key)].sort(),[...l.phrases.en.map(p=>p.key)]);
 }
};
for(const branch of [0,1])for(const reason of [0,1,2]){
 ctx.SV.cleared=["d6"];delete ctx.SV.chapter2;
 ctx.SV.sbArc={stage:6,farewell:true,letterDelivered:true};
 assert.equal(tense(),'bakery');assert(!allows('g1'));assert(!allows('md'));
 ctx.townDialogue(tn,tn.residents.find(r=>r.index===0));check();ctx.done();
 assert.equal(tense(),'meadow');assert(allows('g1'));assert(!allows('g2'));
 win('g2');ctx.G.owFight={};win('g1');ctx.G.owFight=null;assert.equal(tense(),'meadow');
 ctx.SV.cleared.push('g1');win('g1');win('g1');assert.equal(tense(),'ribbon');assert(!allows('g2'));
 ctx.SV=JSON.parse(JSON.stringify(ctx.SV));assert(ctx.window.sbCampaign.returning('g1'));
 ctx.tnStory();ctx.lines[4].responses[branch][1]();check();ctx.done();ctx.done();
 assert.equal(tense(),'cave');assert(allows('g2'));assert(!allows('tn'));
 win('g1');win('tn');assert.equal(tense(),'cave');
 assert(ctx.episodeState('g1').registered);assert(!ctx.episodeState('g2').registered);
 ctx.SV.cleared.push('g2');win('g2');assert(ctx.window.sbCampaign.returning('g2'));
 ctx.SV=JSON.parse(JSON.stringify(ctx.SV));ctx.tnStory();check();ctx.done();
 assert.equal(tense(),'tick');assert(!allows('tn'));
 win('tn');assert.equal(tense(),'tick');
 ctx.townDialogue(tn,tick);
 const pick=ctx.lines[4].responses;
 pick[1-branch][1]();pick[branch][1]();
 assert.equal(ctx.lines[6].proof.motion,'rewind');assert(!allows('tn'));
 ctx.lines[8].responses[reason][1]();assert.equal(ctx.lines.length,17);check();
 assert(!allows('tn'));ctx.done();ctx.done();assert(allows('tn'));
 ctx.SV=JSON.parse(JSON.stringify(ctx.SV));assert.equal(tense(),'plain');assert.equal(ctx.SV.sbArc.tnReason,['ink','time','party'][reason]);
 ctx.G.owFight={};win('tn');ctx.G.owFight=null;win('md');assert.equal(tense(),'plain');assert.equal(ctx.SV.sbArc.tnReason,['ink','time','party'][reason]);
 assert(ctx.episodeState('g2').registered);assert(!ctx.episodeState('tn').registered);
 ctx.SV.cleared.push('tn');win('tn');win('tn');assert.equal(tense(),'return');assert.match(goal(),/돌아가/);
 ctx.SV=JSON.parse(JSON.stringify(ctx.SV));ctx.tnStory();check();
 assert(ctx.lines[2].ko.includes(branch?'케이크':'도장'));
 assert(ctx.lines.some(l=>l.en.includes('must not')));
 assert(ctx.lines[6].en.includes(['fork','present','clocks'][reason]));
 assert(ctx.tnNotes('return',ctx.SV.sbArc).at(-1).includes(branch?'baked':'도장'));
 ctx.done();assert.equal(tense(),'done');assert.match(goal(),/모달베일/);
 assert(ctx.episodeState('tn').registered);assert.equal(Object.keys(ctx.SV.chapter2.episodes).length,3);
 win('tn');assert.equal(tense(),'done');assert(allows('tn'));
}
console.log('PASS both clues, no early unlock, field battle, save/reload, birthday, Modalvale, replay');
