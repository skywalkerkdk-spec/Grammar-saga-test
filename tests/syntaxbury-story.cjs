const fs=require('node:fs'), assert=require('node:assert/strict');
const source=fs.readFileSync('story/chapter2.js','utf8');
const arc=source.slice(source.indexOf('const sbScenes'),source.indexOf('function syntaxburyField'));
const window={}, G={},controller={};let SV={mode:'story',cleared:[]},finish,stored,seen=[];
function saveNow(){stored=JSON.stringify(SV)}
function show(title,lines,done){assert(lines.every(l=>l.en&&l.ko&&l.chunks.length));finish=done;seen.push(title)}
const NBUST=JSON.parse(fs.readFileSync('index.html','utf8').match(/const NBUST=(.*);/)[1]);
new Function('NBUST','window','controller','G','saveNow','show','let SV=controller.save;'+arc+';Object.assign(window,{sbPlay,sbState})')(NBUST,window,{save:SV},G,saveNow,show);
const {allows,win}=window.sbCampaign;
for(let n=1;n<=6;n++){
 const id='d'+n;
 assert(!allows(id));
 window.sbPlay(()=>{});
 assert(!allows(id));
 win(id);assert(!allows(id));
 window.sbPlay(()=>{});finish();finish();
 assert(allows(id));
 if(n<6)assert(!allows('d'+(n+1)));
 win(id);win(id);saveNow();Object.assign(SV,JSON.parse(stored));
 assert.equal(SV.sbArc.stage,n);
 if(n<6)assert(!allows('d'+(n+1)));
}
assert(window.sbState().pending);
window.sbPlay(()=>{});assert(seen.at(-1).includes('편지'));finish();
assert.equal(window.sbState(),null);assert(SV.sbArc.farewell);
const countAfter=seen.length;window.sbPlay(()=>{});assert.equal(seen.length,countAfter);
SV.cleared=['d1','d2','d3','d4','d5','d6'];
SV.sbArc={stage:6,pending:false};assert(window.sbState().pending);
window.sbPlay(()=>{});finish();assert(window.sbCampaign.goal().includes('텐스필드'));
SV.sbArc.letterDelivered=true;assert.match(window.sbCampaign.goal(),/프레스턴/);
delete SV.sbArc;SV.cleared=['d1','d2','d5'];assert.equal(window.sbState().stage,2);assert(!allows('d3'));
SV.mode='rpg';win('d3');assert(allows('d6'));assert.equal(SV.sbArc.stage,2);
console.log('PASS', [...new Set(seen)]);
SV.mode='story';
for(const n of [4,5]){
 SV.sbArc={stage:n-1,pending:false};
 const goal=window.sbCampaign.goal;
 assert(goal().includes(n===4?'상점가':'공방'));
 G.owFight={};win('d'+n);assert(!SV.sbArc.pending);G.owFight=null;
 win('d'+n);assert(SV.sbArc.pending);
 saveNow();Object.assign(SV,JSON.parse(stored));
 window.sbPlay(()=>{});assert(seen.at(-1).includes(n===4?'보랏빛':'분수'));finish();
 assert(goal().includes(n===4?'공방':'성'));
 win('d'+n);window.sbPlay(()=>{});assert(seen.at(-1).includes(n===4?'상점가':'공방'));finish();
 assert.equal(SV.sbArc.stage,n);assert(!SV.sbArc.pending);
 const count=seen.length;window.sbPlay(()=>{});assert.equal(seen.length,count);
}
console.log('PASS d4/d5 field encounters, save, return, replay');

// A pre-fix save may have finished the credits but stopped in the review.
SV.sbArc={stage:5,pending:false};SV.story=['post_d6'];
SV.cleared=['d1','d2','d3','d4','d5'];
window.sbPlay(()=>{});assert.equal(SV.sbArc.stage,6);assert.equal(SV.cleared.at(-1),'d6');
assert.match(seen.at(-1),/편지/);finish();assert(SV.sbArc.farewell);
assert.match(window.sbCampaign.goal(),/텐스필드/);
console.log('PASS interrupted DK return recovery');
G.dev=true;G.devStory=false;
SV.sbArc={stage:2,pending:false};SV.story=[];SV.cleared=['d1','d2'];
win('d6');assert.equal(SV.sbArc.stage,2);
G.devStory=true;G.owFight={};win('d6');assert.equal(SV.sbArc.stage,2);
G.owFight=null;win('d6');assert(SV.sbArc.pending);assert.equal(SV.sbArc.stage,6);
window.sbPlay(()=>{});assert.match(seen.at(-1),/편지/);finish();
assert.match(window.sbCampaign.goal(),/텐스필드/);
win('d6');assert(!SV.sbArc.pending);
console.log('PASS developer story toggle, ending jump and single homecoming');
