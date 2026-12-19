// Check story aliases independently of the residents who own the original artwork.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('story/chapter2.js','utf8'),ctx={window:{},GRMAP:{g2:{boss:{}}}};
vm.runInNewContext(fs.readFileSync('story/maps/npc-atlas.js','utf8'),ctx);
for(const [a,b] of [['function sbLine','function sbPlay'],['function trailLine','function trailRiddle']])
  vm.runInNewContext(source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a))),ctx);
const roles={'마부':'cart_driver','제빵사 벨':'baker','배달원 애쉬':'courier','종업원 바질':'waiter','경비대장 쿠든':'captain','패스티':'girl','제빵사 프레스턴':'baker','시계 할아버지 틱':'grandpa','우체부 윌':'postman','아이':'child','나무꾼':'rv_extra_7','녹스':'guard','넬':'sb_nell','상인':'merchant','연금술사':'sb_alchemist'};
for(const [speaker,role] of Object.entries(roles)){
  const line=ctx.trailLine(speaker,'N:Hello','1:N:안녕');
  assert(fs.existsSync(line.portrait),line.portrait);
  const id=line.portrait.match(/npc_([\w]+)\.webp$/)[1];
  // The carpenter variant with both an axe and saw matches the forest rescue.
  assert.equal(role.includes('sb_')||role==='rv_extra_7'?id:ctx.window.NPC_ATLAS[id]?.profession,role,speaker);
}
console.log('PASS story portraits for '+Object.keys(roles).length+' roles');
