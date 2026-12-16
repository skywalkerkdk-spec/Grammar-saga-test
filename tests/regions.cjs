// Run from the game root with node tests/regions.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8'),source=read('story/chapter2.js');
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const episodes=new Map(JSON.parse(read('story/STORY_DATA.json')).episodes.map(e=>[e.id,e]));
const hideoutDungeons=new Map(JSON.parse(read('story/CHAPTER2_FINAL_EXPANSION.json')).lairs.map(lair=>[lair.id,{lair}]));
const ctx={window:{},episodes,hideoutDungeons,document:{querySelector:()=>null},G:{},saveNow(){},
 NBUST:JSON.parse(read('index.html').match(/const NBUST=(.*);/)[1]),
 closeDialogueIfOpen(){},twOpen(){},openTownField(){},show(title,lines,done){ctx.lines=lines;ctx.done=done}};
for(const file of ['fields','world','npc-atlas'])vm.runInNewContext(read('story/maps/'+file+'.js'),ctx);
vm.runInNewContext(part('function progress()', 'function rememberEpisode')+part('function registeredCount()', '\n  }')+'\n}'+part('function worldProgress()', 'function worldPanel')+part('const sbScenes','function syntaxburyField'),ctx);
const {window:{chapterFields:{world,villages},sbCampaign:campaign}}=ctx;
const book=campaign.regionBook;
assert.equal(book.length,26);
const blocked=new Set(Object.values(world.points).map(p=>p.join(',')));
const seen=new Set(),q=[world.spawn];
for(const [x,y] of q){
 for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
  const k=i+','+j;if(seen.has(k)||blocked.has(k)||world.tiles[j]?.[i]!=='.')continue;
  seen.add(k);q.push([i,j]);
 }
}
for(const e of book){
 for(const key of [e.gate,e.town+'_t']){
  const [a,b]=world.points[key];assert(q.some(([x,y])=>Math.max(Math.abs(x-a),Math.abs(y-b))<=1),key);
 }
 assert(fs.existsSync(villages[e.town].image));
 assert.equal(e.choices.length,2);
 for(const row of [...e.opening,...e.answers,...e.trail,...e.ending]){
  const l=ctx.regionLine(e,row);assert(l.en&&l.ko);
  assert(l.portrait&&!l.portrait.includes('undefined'),row);
  if(!l.partyMember)assert(fs.existsSync(l.portrait),l.portrait);
  for(const p of [...l.phrases.en,...l.phrases.ko])for(const t of p.parts)
    assert(['S','V','O','M','N','C','OC','IO','DO'].includes(t.role),row);
  assert.equal(l.en,row.split(' / ')[0].split(' ').slice(1).join(' ').replace(/\b[A-Z]+:/g,''),row);
 }
}
const reset=()=>{ctx.SV={mode:'story',cleared:['d6','g1','g2','tn'],sbArc:{stage:6,farewell:true,letterDelivered:true,tense:'done'}}};
for(let k=0;k<2;k++){
 reset();ctx.enterRegion('md');
 for(const e of book){
  if(ctx.journey().phase==='travel')ctx.enterRegion(e.town);
  assert.equal(ctx.chapterEvent(),e);assert.equal(ctx.journey().phase,'intro');
  ctx.sbWin(e.id);assert.equal(ctx.journey().phase,'intro');
  ctx.regionScene(()=>{});const opts=ctx.lines.find(l=>l.responses).responses;
  opts[1-k][1]();opts[k][1]();assert.equal(ctx.lines.length,e.opening.length+1+e.trail.length);
  ctx.done();assert.equal(ctx.regionTarget(),e.gate);assert(campaign.allows(e.id));
  if(e.id!==e.gate)assert(ctx.worldFlag(e.id+'_briefing_complete'),e.id);
  ctx.G.owFight=true;ctx.sbWin(e.id);ctx.G.owFight=false;ctx.sbWin('d6');assert.equal(ctx.journey().phase,'out');
  if(!ctx.SV.cleared.includes(e.id))ctx.SV.cleared.push(e.id);
  ctx.sbWin(e.id);ctx.sbWin(e.id);ctx.SV=JSON.parse(JSON.stringify(ctx.SV));
  assert(campaign.returning(e.id));assert.equal(ctx.regionTarget(),e.town+'_t');
  ctx.regionScene(()=>{});const finish=ctx.done;finish();finish();
  if(episodes.has(e.id))assert(ctx.episodeState(e.id).registered);
 }
 assert.equal(ctx.registeredCount(),18);assert(!ctx.chapterEvent());
 for(const [id] of hideoutDungeons)assert(ctx.worldFlag(id+'_cleared'));
}
if(campaign.regionStart)book.forEach((e,index)=>{reset();campaign.regionStart(index);assert.equal(ctx.chapterEvent(),e);});
console.log('PASS all 26 regional quests × both branches, map paths, role tags, portraits, returns, saves, 18 pages, 5 lairs');
