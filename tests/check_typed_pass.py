"""주관식(직접 쓰기) 문제: 2번 틀리면 패스 버튼 — 하트 유지, 이후 정답 처리"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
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
        pg=br.new_page(viewport={'width':430,'height':900})
        pg.route('**/*',lambda r:r.continue_() if (r.request.url.startswith(url) or r.request.url.startswith('data:')) else r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(1200)
        pg.evaluate("SV.cleared=['d1','d2','d3','d4','d5','d6','d7','d8'];SV.mode='learn'")
        pg.evaluate("""()=>{const d=DUNGEONS.find(x=>x.id==='tn');G.dg=d;G.mates=d.need.slice();G.pets=1;G.rpg=false;G.set=null;G.promo=false;
          const base=genRun(d).filter(e=>e.type==='gq');let r=[];while(r.length<12)r=r.concat(base.map(e=>Object.assign({},e,{type:'gw'})));
          G.run=r;G.hp=3;G.deaths=0;G.streak=0;G.cmb=0;G.ei=0;G.done=false;G.first=true;G.b=null;G.pick=null;G.ok=0;G.tot=0;G.okw=0;G.wrongs=[];setReset();G.scr='battle';render();}""")
        pg.wait_for_timeout(400)
        def wrong():
            pg.fill('#gwin','zzzz');pg.click('#sub');pg.wait_for_timeout(250)
        def nxt():
            pg.evaluate("G.ei++;G.done=false;G.first=true;G.pick=null;G.sel=null;G.b=null;render()");pg.wait_for_timeout(250)
        assert pg.locator('#tpass').count()==0
        wrong();assert pg.evaluate("G.hp")==2;nxt()
        assert pg.locator('#tpass').count()==0,'1번 틀려선 안 보임'
        wrong();assert pg.evaluate("G.hp")==1;nxt()
        assert pg.locator('#tpass').count()==1,'2번 틀리면 보임'
        pg.click('#tpass');pg.wait_for_timeout(300)
        assert pg.evaluate("G.hp")==1,'패스는 하트를 줄이지 않음' and pg.evaluate("G.done") and pg.evaluate("G.pick")=='no'
        assert pg.evaluate("G.wrongs.length")==3 and pg.evaluate("G.passing")in(False,None)
        # 패스 문구에 '하트' 대신 상황에 맞는 설명
        assert '하트는 줄지 않아요' not in pg.inner_text('#qc')
        # RPG 모드: 같은 규칙(직접 쓰기 2번 틀리면 패스)
        pg.evaluate("SV.promoPref='normal';rpgStart(DUNGEONS.find(d=>d.id==='d1'))");pg.wait_for_timeout(600)
        SETQ="""()=>{const R=G.rp;const q=Object.assign({},genRun(DUNGEONS.find(d=>d.id==='tn')).filter(e=>e.type==='gq')[0],{type:'gw'});q.mname=R.en[R.ei].mname;q.boss=false;R.q=q;R.phase='atk';R.healing=false;R.special=false;G.done=false;G.b=null;G.pick=null;G.sel=null;G.first=true;render();}"""
        def rwrong():
            pg.evaluate(SETQ);pg.wait_for_timeout(300);pg.fill('#gwin','zzzz');pg.click('#sub');pg.wait_for_timeout(300)
        pg.evaluate(SETQ);pg.wait_for_timeout(300);assert pg.locator('#tpass').count()==0
        rwrong();rwrong()
        pg.evaluate(SETQ);pg.wait_for_timeout(300)
        assert pg.locator('#tpass').count()==1,'RPG에서도 2번 틀리면 패스 버튼'
        pg.click('#tpass');pg.wait_for_timeout(400)
        assert pg.evaluate("G.done")==True and pg.evaluate("G.pick")=='no'
        # 새 던전 입장 시 초기화
        pg.evaluate("G.rpg=false;setReset()");assert pg.evaluate("G.tmiss")==0
        assert not errs,errs
        print('OK')
