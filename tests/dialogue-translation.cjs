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
vm.runInNewContext(src.slice(src.indexOf('  function translationCover'),src.indexOf('  function progress()')),ctx);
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
