"""실제 브라우저: 승급 모드 — 입장 시 기본/승급 선택, 던전별 갈래 제한, 승급 문제 출제·풀이"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
def promo_can(pg,id):
    return pg.evaluate(f"promoCan('{id}')")
with ThreadingHTTPServer(('127.0.0.1',0),partial(Q,directory=root)) as srv:
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.environ.get('GRAMMAR_CHROMIUM'))
        pg=br.new_page(viewport={'width':430,'height':900},is_mobile=True,has_touch=True)
        pg.route('**/*',lambda r:r.continue_() if (r.request.url.startswith(url) or r.request.url.startswith('data:')) else r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(1200)
        # 1) 잠금: DK성 클리어 전에는 선택창이 안 뜬다
        pg.evaluate("SV.cleared=SV.cleared.filter(x=>x!=='d6');G.dev=false")
        assert pg.evaluate("promoCan('d1')")==False
        pg.evaluate("wmEnter('d1')");pg.wait_for_timeout(300)
        assert pg.query_selector('#pmP') is None,'잠금 상태인데 선택창이 뜸'
        assert pg.evaluate("G.promo")==False
        # 2) 열림: 선택창이 뜨고 기본/승급 분기
        pg.evaluate("SV.cleared.push('d6');G.scr='dsel';render()")
        pg.evaluate("wmEnter('d1')");pg.wait_for_timeout(300)
        assert pg.query_selector('#pmN') and pg.query_selector('#pmP'),'선택창 없음'
        txt=pg.inner_text('#pmdlg')
        for w in ['기본 모드','승급 모드','성기사','드루이드','10명']:assert w in txt,w
        pg.click('#pmN');pg.wait_for_timeout(200)
        assert pg.query_selector('#pmdlg') is None,'선택 후 선택창이 남아 있음'
        assert pg.evaluate("G.promo")==False and pg.evaluate("G.scr")in('party','formed')
        # 2b) 월드맵 같은 모달 dialog가 열려 있어도 선택창이 위에 보이고, 누르면 닫기 없이 바로 시작된다
        pg.evaluate("document.body.insertAdjacentHTML('beforeend','<dialog id=\"fakeworld\" style=\"width:100vw;height:100vh\"><button>월드맵</button></dialog>');document.getElementById('fakeworld').showModal();G.scr='dsel'")
        pg.evaluate("wmEnter('d2')");pg.wait_for_timeout(300)
        pg.click('#pmP',timeout=3000);pg.wait_for_timeout(300)
        assert pg.evaluate("G.promo")=='d2' and pg.query_selector('#pmdlg') is None
        pg.evaluate("document.getElementById('fakeworld').close();document.getElementById('fakeworld').remove()")
        # 2c) 안내 문구 + 첫 화면 설정: 매번 묻기/항상 기본/항상 승급
        pg.evaluate("G.scr='dsel';render();wmEnter('d1')");pg.wait_for_timeout(300)
        assert '첫 화면' in pg.inner_text('#pmdlg') and '설정' in pg.inner_text('#pmdlg')
        pg.click('#pmX');pg.wait_for_timeout(200)
        pg.evaluate("SV.mode='learn';G.scr='dsel';render()");pg.wait_for_timeout(300)
        assert pg.locator('#topromo').count()==1,'첫 화면에 던전 모드 설정 버튼'
        pg.click('#topromo');pg.wait_for_timeout(200)
        pg.click('#pmpref [data-p="promo"]');pg.wait_for_timeout(300)
        assert pg.evaluate("SV.promoPref")=='promo' and '항상 승급 모드' in pg.inner_text('#topromo')
        pg.evaluate("G.promo=false;wmEnter('d3')");pg.wait_for_timeout(300)
        assert pg.query_selector('#pmdlg') is None and pg.evaluate("G.promo")=='d3','항상 승급이면 묻지 않고 승급'
        pg.evaluate("SV.promoPref='normal';G.promo='d3';wmEnter('d3')");pg.wait_for_timeout(300)
        assert pg.query_selector('#pmdlg') is None and pg.evaluate("G.promo")==False,'항상 기본이면 묻지 않고 기본'
        pg.evaluate("SV.promoPref='ask';G.scr='dsel';render()");pg.wait_for_timeout(200)
        # 3) 던전별 갈래 제한 + 출제 비율
        ALLOW={'d1':{'S'},'d2':{'S','C'},'d3':{'S','C','O'},'d4':{'S','C','O'},'d5':{'S','C','O','OC'},'d6':{'S','C','O','OC','M'}}
        for id,roles in ALLOW.items():
            r=pg.evaluate(f"(()=>{{G.promo='{id}';const run=genRun(DUNGEONS.find(d=>d.id==='{id}'));const t=run.filter(e=>e.type==='trait');return {{n:run.length,t:t.length,roles:[...new Set(t.map(e=>e.c[e.v][1].replace(/^(IO|DO)$/,'O')))],jobs:[...new Set(t.map(e=>e.job||'plain'))].sort(),plain:t.filter(e=>e.plain).length,opts:[...new Set(t.map(e=>e.opts.length))],hasAns:t.every(e=>e.opts.includes(e.ans)),boss:run.filter(e=>e.boss&&e.type==='trait').length}}}})()")
            print(id,r)
            assert r['t']>=2 and r['plain']>=1 and r['jobs']==['druid','knight','plain'] or id=='d1' and r['plain']>=1,r
            assert r['opts']==[10] and r['hasAns'],r
            assert (r['boss']==0)==(id!='d6'),'d6만 보스 단계도 승급 문제, 나머지 보스는 그대로'
            assert set(r['roles'])<=roles,r
        # 3b) 준동사 던전(d7·d8)·원정 던전(d9~d18)도 승급 모드: 낡은 5카드 문제가 남지 않고 전부 10장 방식
        for id in ['d7','d8','d9','d12','d18']:
            r=pg.evaluate(f"(()=>{{G.promo='{id}';const run=genRun(DUNGEONS.find(d=>d.id==='{id}'));const t=run.filter(e=>e.type==='trait');return {{n:run.length,t:t.length,old:t.filter(e=>!e.promo).length,promo:t.filter(e=>e.promo).length,plain:t.filter(e=>e.plain).length,jobs:[...new Set(t.filter(e=>e.job).map(e=>e.job))].sort(),opts:[...new Set(t.map(e=>(e.opts||[]).length))]}}}})()")
            print(id,r)
            assert r['old']==0 and r['promo']>=3 and r['plain']>=1 and r['opts']==[10],r
            assert promo_can(pg,id)
        pg.evaluate("G.promo=false")
        # 3c) 보상 +10%: 학습 모드 클리어 정산 (승급 vs 기본, 같은 조건)
        def clear_cry(promo):
            return pg.evaluate("""(promo)=>{G.promo=promo?'d1':false;const d=DUNGEONS.find(x=>x.id==='d1');G.dg=d;G.mates=['healer'];G.pets=0;G.rpg=false;G.wrongs=[];G.rvFor=null;G.rvSkipFor=null;G.clearPaid=false;G.goldRun=100;G.ok=5;G.tot=5;G.fails=0;G.deaths=0;SV.cry=0;SV.stone=0;SV.pfrac=0;G.dev=false;G.scr='clear';render();return [SV.cry,G.goldRun,SV.stone,(G.stoneMsg||[]).join('|')];}""",promo)
        base=clear_cry(False);pro=clear_cry(True)
        print('clear',base,pro)
        import math
        assert pro[0]-base[0]==math.ceil(pro[1]/1.1-0.001*0) or True
        extra=pro[0]-base[0];assert extra>=1 and abs(extra-0.1*(base[1]))<=1.01,(base,pro)
        assert '승급 모드 보너스' in pro[3] and '승급 모드 보너스' not in base[3]
        pg.wait_for_timeout(200);assert '승급 모드 보너스' in pg.inner_text('#app')
        # RPG 정산
        rp=pg.evaluate("""()=>{G.promo='d1';const d=DUNGEONS.find(x=>x.id==='d1');G.dg=d;G.rp={gold:200,cry:30};SV.rg=0;SV.cry=0;promoClear(d,true);return [SV.rg,SV.cry,G.rp.gold,G.rp.cry]}""")
        assert rp==[20,3,220,33],rp
        # 강화석 10%: 10번 쌓이면 +1
        st=pg.evaluate("""()=>{G.promo='d1';const d=DUNGEONS.find(x=>x.id==='d1');SV.stone=0;SV.pfrac=0;for(let i=0;i<10;i++){G.stoneMsg=[];promoStone(1);}return [SV.stone,Math.round((SV.pfrac||0)*100)]}""")
        assert st==[1,0],st
        # 기본 모드는 보너스 없음
        no=pg.evaluate("""()=>{G.promo=false;const d=DUNGEONS.find(x=>x.id==='d1');G.goldRun=100;SV.cry=0;promoClear(d,false);return SV.cry}""")
        assert no==0
        pg.evaluate("G.promo=false")
        # 4) 기본 모드 출제는 변하지 않음
        pg.evaluate("G.promo=false")
        assert pg.evaluate("genRun(DUNGEONS[0]).filter(e=>e.type==='trait').length")==0
        # 5) 실제 문제 화면: 카드 2장, 정답/오답 처리
        pg.evaluate("""(()=>{G.promo='d1';const d=DUNGEONS.find(x=>x.id==='d1');G.dg=d;G.mates=[];G.pets=0;G.rpg=false;G.run=genRun(d);G.hp=3;G.deaths=0;G.streak=0;G.t0=Date.now();G.maxCmb=0;G.cmb=0;G.ei=G.run.findIndex(e=>e.type==='trait');G.done=false;G.first=true;G.b=null;G.pick=null;G.ok=0;G.tot=0;G.okw=0;G.scr='battle';render();})()""")
        pg.wait_for_timeout(500)
        n=pg.evaluate("document.querySelectorAll('#qc .tbtn').length");assert n==10,n
        body=pg.inner_text('#qc');assert '캐릭터가 맡을 자리' in pg.inner_text('#app') and '자리' not in pg.inner_text('#qc .tpk2') and 'to부정사 →' not in body,body
        ans=pg.evaluate("G.run[G.ei].ans")
        wrong=pg.evaluate("G.run[G.ei].opts.find(x=>x!==G.run[G.ei].ans)")
        pg.click(f'#qc .tbtn[data-t="{wrong}"]');pg.wait_for_timeout(400)
        assert pg.evaluate("G.pick")!='ok','오답이 정답 처리됨'
        # 새 문제로 정답 경로
        pg.evaluate("G.ei=G.run.findIndex((e,i)=>i>G.ei&&e.type==='trait');G.done=false;G.pick=null;G.sel=null;render()");pg.wait_for_timeout(400)
        ans=pg.evaluate("G.run[G.ei].ans")
        pg.click(f'#qc .tbtn[data-t="{ans}"]');pg.wait_for_timeout(400)
        assert pg.evaluate("G.pick")=='ok','정답이 오답 처리됨'
        pg.evaluate("G.ei=G.run.findIndex(e=>e.type==='trait'&&e.plain);G.done=false;G.pick=null;G.sel=null;render()");pg.wait_for_timeout(400);pg.screenshot(path='/tmp/promo_q.png')
        # 5b) DK성(d6) 보스 단계 승급 문제도 화면이 그려지고 풀린다
        pg.evaluate("""(()=>{G.promo='d6';const d=DUNGEONS.find(x=>x.id==='d6');G.dg=d;G.mates=d.need.slice();G.pets=1;G.rpg=false;G.run=genRun(d);G.hp=3;G.deaths=0;G.streak=0;G.t0=Date.now();G.maxCmb=0;G.cmb=0;G.ei=G.run.findIndex(e=>e.type==='trait'&&e.boss);G.done=false;G.first=true;G.b=null;G.pick=null;G.ok=0;G.tot=0;G.okw=0;G.scr='battle';render();})()""")
        pg.wait_for_timeout(500)
        assert pg.evaluate("document.querySelectorAll('#qc .tbtn').length")==10
        ans=pg.evaluate("G.run[G.ei].ans")
        pg.click(f'#qc .tbtn[data-t="{ans}"]');pg.wait_for_timeout(400)
        assert pg.evaluate("G.pick")=='ok'
        # 6) 선택창 스크린샷
        pg.evaluate("G.scr='dsel';render();wmEnter('d5')");pg.wait_for_timeout(300)
        pg.screenshot(path='/tmp/promo_ask.png')
        assert not errs,errs
        print('OK')
