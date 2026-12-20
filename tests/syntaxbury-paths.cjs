const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync('story/maps/sb-field.js','utf8'),ctx);
const {tiles,spawn,points}=ctx.window.chapterFields.sb;
const src=fs.readFileSync('story/chapter2.js','utf8').split('function syntaxburyField()')[1];
const spots=JSON.parse(src.match(/const spots=(\[.*?\]);/)[1]);
const pins=[...Object.values(points),[95,28],...spots];
for(const [x,y] of pins)assert.equal(tiles[y][x],'.','pin '+[x,y]);
const blocked=new Set(pins.map(p=>p.join(',')));
const q=[spawn],seen=new Set([spawn.slice(0,2).join(',')]);
for(const [x,y] of q)for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
  const k=a+','+b;
  if(tiles[b]?.[a]==='.'&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push([a,b]);}
}
for(const [x,y] of pins)assert(q.some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)===1),'unreachable '+[x,y]);
assert.equal(seen.size+blocked.size,tiles.join('').split('.').length-1);
for(const k of ['18,37','34,39','57,38','74,38','26,22','70,22','26,53','65,53'])assert(seen.has(k),k);
for(const [x,y] of [[46,31],[39,47],[89,34],[70,18],[54,47]])assert.equal(tiles[y][x],'#');
console.log('PASS Syntaxbury streets, facility doors, exits, resident locations and obstacles');
