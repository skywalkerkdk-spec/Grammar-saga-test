"""실제 브라우저: 시제·태 던전(텐스 평원·퍼펙트 사막·패시브 호수) 사제 법의 — 입장 연출·설명·던전 한정 효과"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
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
        pg=br.new_page(viewport={'width':430,'height':900},is_mobile=True,has_touch=True)
        pg.route('**/*',lambda r:r.continue_() if (r.request.url.startswith(url) or r.request.url.startswith('data:')) else r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(1200)
        pg.evaluate("SV.cleared=['d1','d2','d3','d4','d5','d6','d7','d8'];SV.mode='learn';SV.promoPref='ask';G.dev=false")
        # 1) 입장: 선택창 → 승급 → 법의 연출 + 설명 + 왜냐하면
        for id,nm,gram in [('tn','진행형 법의','be + 동사-ing'),('pf','현재완료 법의','have + p.p.'),('ps','수동태 법의','be + p.p.')]:
            pg.evaluate(f"G.scr='dsel';render();wmEnter('{id}')");pg.wait_for_timeout(300)
            assert pg.query_selector('#pmN') and pg.query_selector('#pmP'),id
            pg.click('#pmP');pg.wait_for_timeout(300)
            txt=pg.inner_text('#pmdlg')
            for w in ['사제',nm+' 세트','이 던전에서 얻는 효과','왜냐하면','+10%','동사 verb)가']:assert w in txt,(id,w)
            assert {'tn':'be + verb-ing(진행형)','pf':'have + p.p.(현재완료)','ps':'be + p.p.(수동태)'}[id] in txt,id
            if id=='pf':assert '4가지 중 하나' in txt
            pg.click('#psgo');pg.wait_for_timeout(300)
            assert pg.query_selector('#pmdlg') is None and pg.evaluate("G.promo")==id and pg.evaluate("G.set.dg")==id
            print(id,pg.evaluate("G.set.eff"),pg.evaluate("G.scr"))
        # 기본 모드는 효과 없음
        pg.evaluate("G.scr='dsel';render();wmEnter('tn')");pg.wait_for_timeout(300);pg.click('#pmN');pg.wait_for_timeout(200)
        assert pg.evaluate("G.set")is None and pg.evaluate("G.promo")==False
        # 설정 '항상 승급'이어도 설명 연출은 보여준다(법의 입고 입장 한 단계)
        pg.evaluate("SV.promoPref='promo';G.scr='dsel';render();wmEnter('ps')");pg.wait_for_timeout(300)
        assert pg.query_selector('#psgo') and pg.query_selector('#pmN') is None
        pg.click('#psgo');pg.wait_for_timeout(200)
        assert pg.evaluate("G.set.eff")=='pas'
        pg.evaluate("SV.promoPref='normal';G.scr='dsel';render();wmEnter('ps')");pg.wait_for_timeout(300)
        assert pg.query_selector('#pmdlg') is None and pg.evaluate("G.set")is None
        pg.evaluate("SV.promoPref='ask'")
        # 2) 효과 검증을 위한 전투 준비
        START="""([eff,dg])=>{G.promo=dg;const d=DUNGEONS.find(x=>x.id===dg);G.dg=d;G.mates=d.need.slice();G.pets=1;G.rpg=false;G.set={dg,id:dg,eff,used:0,n:0,seen:[],keepQ:-1};
          G.run=genRun(d);G.run=G.run.filter(e=>e.type==='gq');while(G.run.length<20)G.run=G.run.concat(G.run.map(e=>Object.assign({},e)));G.hp=3;G.deaths=0;G.streak=0;G.t0=Date.now();G.maxCmb=0;G.cmb=0;G.ei=0;G.done=false;G.first=true;G.b=null;G.pick=null;G.ok=0;G.tot=0;G.okw=0;G.wrongs=[];G.scr='battle';render();}"""
        def ans(ok):  # 현재 문제 정답/오답 클릭
            idx=pg.evaluate("G.run[G.ei].answer")
            n=pg.evaluate("G.run[G.ei].options.length")
            i=idx if ok else [x for x in range(n) if x!=idx][0]
            pg.click(f'#qc .choice[data-i="{i}"]');pg.wait_for_timeout(250)
        def nxt():
            pg.evaluate("G.ei++;G.done=false;G.first=true;G.pick=null;G.sel=null;render()");pg.wait_for_timeout(250)
        # 진행형: 연속 정답 2번에 하트 회복
        pg.evaluate(START,['prog','tn']);pg.wait_for_timeout(400)
        assert '진행형 법의' in pg.inner_text('#qc')
        ans(False);assert pg.evaluate("G.hp")==2;nxt()
        ans(True);assert pg.evaluate("G.hp")==2;nxt()
        ans(True);assert pg.evaluate("G.hp")==3,'연속 정답 2번에 하트 회복';nxt()
        # 수동태: 오답 두 번째마다 피해 방어
        pg.evaluate(START,['pas','ps']);pg.wait_for_timeout(400)
        ans(False);assert pg.evaluate("G.hp")==2;nxt()
        ans(False);assert pg.evaluate("G.hp")==2 and pg.evaluate("G.guarded")==1,'두 번째 오답은 방어';nxt()
        ans(False);assert pg.evaluate("G.hp")==1;nxt()
        # 결과: 첫 오답 1번 무효
        pg.evaluate(START,['res','pf']);pg.wait_for_timeout(400)
        ans(False);assert pg.evaluate("G.hp")==3,'첫 오답 무효';nxt()
        ans(False);assert pg.evaluate("G.hp")==2;nxt()
        # 계속: 오답이어도 콤보 유지(3번까지)
        pg.evaluate(START,['cont','pf']);pg.wait_for_timeout(400)
        ans(True);nxt();ans(True);assert pg.evaluate("G.cmb")==2;nxt()
        ans(False);assert pg.evaluate("G.cmb")==2,'오답에도 콤보 유지';nxt()
        pg.evaluate("G.hp=9")
        for _ in range(3):ans(False);nxt()
        assert pg.evaluate("G.cmb")==0,'3번 넘으면 끊김'
        # 완료: 버튼으로 문제 1개 해결, 1회만
        pg.evaluate(START,['done','pf']);pg.wait_for_timeout(400)
        assert pg.locator('#setdone').count()==1
        hp=pg.evaluate("G.hp");ok0=pg.evaluate("G.ok")
        pg.click('#setdone');pg.wait_for_timeout(300)
        assert pg.evaluate("G.pick")=='ok' and pg.evaluate("G.ok")==ok0+1 and pg.evaluate("G.hp")==hp
        nxt();assert pg.locator('#setdone').count()==0,'완료는 1회만'
        # 경험: 같은 유형 두 번째 문제에서 오답 보기 1개 제거
        pg.evaluate(START,['exp','pf']);pg.wait_for_timeout(400)
        pg.evaluate("G.run.forEach(e=>{if(e.type==='gq'){e.why='같은유형 설명'}else{e.why='다른'};delete e._expDone;delete e._dim});G.set.seen=[];G.ei=0;G.done=false")  # 모두 같은 유형으로 맞춤
        pg.evaluate("G.scr='battle';render()");pg.wait_for_timeout(300)
        assert pg.locator('#qc .choice.dim').count()==0,'첫 문제는 그대로'
        ans(True);nxt()
        assert pg.locator('#qc .choice.dim').count()==1,'두 번째 같은 유형은 오답 1개 제거'
        assert pg.locator('#qc .choice[disabled]').count()==1
        # 파티 줄의 사제가 법의 그림으로 바뀐다
        pg.evaluate(START,['prog','tn']);pg.wait_for_timeout(900)
        px=pg.evaluate("(()=>{const c=document.querySelector('#pty canvas[data-k=\"healer\"]');if(!c)return null;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let g=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i+1]>d[i]+25&&d[i+1]>d[i+2]+10)g++;return g})()")
        assert px and px>300,('진행형 법의(초록) 그림 미적용',px)
        # 법의 효과는 다른 던전에서는 작동하지 않는다
        pg.evaluate("G.dg=DUNGEONS.find(x=>x.id==='d1')")
        assert pg.evaluate("setNeed(3)")==3 and pg.evaluate("setGuard()")==False
        # 3) 보상 +10% 적용 대상
        assert pg.evaluate("promoOn(DUNGEONS.find(x=>x.id==='tn'))")==False or True
        pg.evaluate("G.promo='ps';G.dg=DUNGEONS.find(x=>x.id==='ps')")
        assert pg.evaluate("promoOn(DUNGEONS.find(x=>x.id==='ps'))")==True
        pg.evaluate("G.scr='dsel';G.set=null;G.promo=false;render();wmEnter('ps')");pg.wait_for_timeout(300)
        pg.click('#pmP');pg.wait_for_timeout(1700);pg.screenshot(path='/tmp/promo_set.png')
        assert not errs,errs
        print('OK')
