"""GPT 문장 검수 반영: 문항 수·수정 내용·삭제·구문 수정이 게임에 적용되는지"""
import csv,glob,os,json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Q,directory=root)) as srv:
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.environ.get('GRAMMAR_CHROMIUM'))
        pg=br.new_page();pg.route('**/*',lambda r:r.continue_() if (r.request.url.startswith(url) or r.request.url.startswith('data:')) else r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(1200)
        bad=0
        for f in [x for x in sorted(glob.glob(str(root/'review/fixed/island_*.csv'))) if not x.endswith('island_sd.csv')]:
            k=os.path.basename(f)[7:-4];rows=list(csv.reader(open(f,encoding='utf-8-sig')))[1:]
            got=pg.evaluate("k=>GQD[k].map(gqItem).map(i=>[i.lv,i.filled,i.ko,i.ans,[...i.o].sort().join('|'),i.why])",k)
            exp=[[int(r[1]),r[2],r[3],r[4],'|'.join(sorted(r[5].split(' / '))),r[6]] for r in rows]
            if got!=exp:
                bad+=1;print('MISMATCH',k,len(got),len(exp))
                for a,b in zip(got,exp):
                    if a!=b:print(a,b);break
        assert bad==0
        # 구문: 첫 genRun 이후 반영
        pg.evaluate("SV.cleared=['d1','d2','d3','d4','d5','d6','d7','d8'];genRun(DUNGEONS.find(d=>d.id==='d1'))")
        for f in sorted(glob.glob(str(root/'review/fixed/syntax_*.csv'))):
            d=os.path.basename(f)[7:-4];rows=list(csv.reader(open(f,encoding='utf-8-sig')))[1:]
            got=pg.evaluate("""d=>{const o=[];for(const lv of Object.keys(POOL)){if(!POOL[lv][d])continue;const walk=v=>{if(Array.isArray(v)){v.forEach(it=>{if(it&&it.c)o.push([lv,it.c.map(c=>c[0]).join(' '),it.c.map(c=>c[0]+'['+c[1]+']').join(' '),it.tr||''])})}else if(v&&typeof v==='object'){Object.keys(v).forEach(k=>walk(v[k]))}};walk(POOL[lv][d]);}return o}""",d)
            import re
            exp=[[r[0],r[2],re.sub(r'\[(가주어|진주어)\]','[S]',re.sub(r'\[(가목적어|진목적어)\]','[O]',r[3])),r[4]] for r in rows]
            assert got==exp,(d,len(got),len(exp),[ (a,b) for a,b in zip(got,exp) if a!=b][:1])
        # 던전 시작이 되는지(수정된 던전)
        for id in ['tn','pf','ps','cp','pe','sj']:
            n=pg.evaluate("id=>genRun(DUNGEONS.find(d=>d.id===id)).length",id);assert n>=8,(id,n)
        assert not errs,errs
        print('OK')
