// Node test of the actual dialogue renderer with a minimal DOM.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('story/chapter2.js','utf8');
function node(tag,text='',cls=''){
  return {tag,cls,text,children:[],style:{},dataset:{},classList:{add(){}},
    append(...els){this.children.push(...els)},replaceChildren(...els){this.children=els},
    addEventListener(ev,fn){this[ev]=fn},setAttribute(k,v){this[k]=v},
    showModal(){},querySelector(){return {focus(){}}}};
}
const ctx={node,document:{body:node('body')},window:{},dialogue:null,
  reading:{mode:'literal',color:true},companionIds:{},story:{palette:['gold','blue']},
  displayName:(_,s)=>s,atlasFor:()=>null,persistReading(){},
  button(text,click){return {...node('button',text),click}}};
vm.runInNewContext(src.slice(src.indexOf('  function roleColor'),src.indexOf('  function progress()')),ctx);
const line={speaker:'아이',phrases:{en:[{key:0,text:'Dad'},{key:1,text:'came back.'}],
  ko:[{key:0,text:'아빠가'},{key:1,text:'돌아왔어요.'}]}};
ctx.show('test',[line,line],null,null,{dock:true});
function nodes(el=ctx.dialogue){return [el,...(el.children||[]).flatMap(nodes)]}
const has=t=>nodes().some(e=>e.text===t);
const press=t=>nodes().find(e=>e.text===t&&e.tag==='button').click();
const cover=()=>nodes().find(e=>e.cls==='c2-translation');
function hidden(){assert(has('Dad'));assert(!has('아빠가'));assert.equal(cover()['aria-expanded'],'false')}
hidden();cover().click();assert(has('아빠가'));
assert.equal(nodes().find(e=>e.text==='돌아왔어요.').style.color,'blue');
press('색상');assert(has('아빠가'));cover().click();hidden();
cover().click();press('다음');hidden();cover().click();press('이전');hidden();
console.log('PASS hidden by default, paired colors, toggle, next and previous');
const html=fs.readFileSync('index.html','utf8');
ctx.NBUST={tank:'data:tank'};
vm.runInNewContext(html.match(/const RCOL=.*?;/)[0]+';this.colors=RCOL;'+src.slice(src.indexOf('  function sbLine('),src.indexOf('  function sbPlay(')),ctx);
const sample=ctx.sbLine('나','S:Bee V:gave IO:us DO:the page.','1:S:비이가 IO:우리에게 DO:페이지를 V:줬어.');
ctx.reading.color=true;
ctx.show('test',[sample],null,null,{dock:true});
const color=t=>nodes().find(e=>e.text===t).style.color;
assert.equal(color('gave'),ctx.colors.V);assert(!has('줬어.'));
cover().click();
for(const [a,b,k] of [['gave','줬어.','V'],['Bee','비이가','S'],['us','우리에게','IO'],['the page.','페이지를','DO']]){
 assert.equal(color(a),ctx.colors[k]);assert.equal(color(b),color(a));
}
press('색상');assert(!color('gave'));press('색상');assert.equal(color('gave'),ctx.colors.V);
ctx.reading.mode='english';
ctx.show('test',[ctx.sbLine('나','S:I’m C:twelve!','1:C:열두 살이요!')],null,null,{dock:true});
assert.equal(color('I'),ctx.colors.S);assert.equal(color('’m'),ctx.colors.V);assert(!cover());
let count=0;
for(const match of src.matchAll(/['"]([^'"\n]+)['"],\s*['"]([A-Z]+:[^'"\n]+)['"],\s*['"](\d+:[^'"\n]+)['"]/g)){
 const l=ctx.sbLine(match[1],match[2],match[3]);
 assert(!/\b[A-Z]+:/.test(l.en+l.ko));
 for(const p of [...l.phrases.en,...l.phrases.ko])for(const t of p.parts)assert(t.role==='N'||ctx.colors[t.role],t.text);
 count++;
}
assert(count>=198);
console.log('PASS',count,'tagged dialogues, role colors, English only, translation, contractions');
const proof={label:'BAKERY',motion:'rewind',rows:[[['S','I '],['V','baked '],['O','the cake.']],[['S','I '],['V','will bake '],['O','the cake.']]]};
ctx.reading.mode='literal';
ctx.show('test',[{...sample,proof}],null,null,{dock:true});
assert.equal(color('baked '),ctx.colors.V);assert.equal(color('will bake '),ctx.colors.V);
assert(!has('줬어.'));press('색상');assert(!color('will bake '));press('색상');
cover().click();assert(has('줬어.'));assert.equal(color('I '),ctx.colors.S);
console.log('PASS Tensefield evidence colors and covered translation');
