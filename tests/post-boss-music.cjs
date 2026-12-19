// Run from game root. Exercise the real scene selector with a simulated audio clock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),src=fs.readFileSync('story/chapter2.js','utf8');
let scene='',resumed=0;
const G={scr:'battle',run:[{boss:true}],ei:0},SV={mode:'story'};
const AU={ctx:{state:'running',resume(){resumed++;return Promise.resolve()}}},played=[];
const ctx={AU,SV,G,document:{querySelector:s=>!!scene&&s.includes(scene)},bgm:(...args)=>played.push(args)};
const sync=html.indexOf('function syncBgm(){');
vm.runInNewContext(html.slice(html.indexOf('const BGM_SCR='),html.indexOf('\n}',sync)+2)+
 '\n'+src.slice(src.indexOf('  const fieldMusic='),src.indexOf('  const originalRender=render;')),ctx);
function check(scr,layer,expected){
 G.scr=scr;scene=layer;ctx.syncBgm();const [name,resume]=played.at(-1);assert.match(name,expected);return resume;
}
const village=check('c2meadow','',/^village$/);
check('battle','',/^boss0?$/);
AU.ctx.state='interrupted';assert.equal(check('clear','',/^village$/),village);assert.equal(resumed,1);
AU.ctx.state='running';assert.equal(check('clear','.c2-fullfield',/^village$/),village);
const world=check('dsel','.c2-world',/^main$/);
assert.notEqual(world,village);G.run=[{}];check('battle','',/^battle[12]?$/);
assert.equal(check('dsel','.c2-world',/^main$/),world);
assert.equal(check('dsel','.c2-fullfield',/^village$/),village);
assert.equal(check('town','',/^village$/),village);
SV.mode='rpg';check('rresult','',/^menu$/);
console.log('PASS boss, clear dialogue, world, encounter, return to town and interrupted audio');
