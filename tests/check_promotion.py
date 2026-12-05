"""실제 브라우저: 승급의 신전 — 5갈래(방패/망치/탱버프/딜버프/소환), 주격·목적격 보어 구분, 이름 변경"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os,sys
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
shot=sys.argv[1] if len(sys.argv)>1 else None
with ThreadingHTTPServer(('127.0.0.1',0),partial(Q,directory=root)) as srv:
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.environ.get('GRAMMAR_CHROMIUM'))
        pg=br.new_page(viewport={'width':430,'height':900},is_mobile=True,has_touch=True)
        pg.route('**/*',lambda r:r.continue_() if (r.request.url.startswith(url) or r.request.url.startswith('data:')) else r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(1200)
        # 키 매핑
        m=pg.evaluate("""()=>({S:TKEY('S'),O:TKEY('O'),IO:TKEY('IO'),DO:TKEY('DO'),C:TKEY('C'),OC:TKEY('OC'),M:TKEY('M'),ord:TORD.join('')})""")
        print(m)
        assert m['C']=='C' and m['OC']=='D' and m['ord']=='SOCDM' and m['S']=='S' and m['O']=='O' and m['M']=='M'
        # 모든 trait 문제 데이터가 5갈래 어디로든 매핑되는지
        r=pg.evaluate("""()=>{const o={};for(const j of ['d7','d8']){for(const it of POOL.verbal[j].V){const k=TKEY(it.c[it.v][1]);o[j+k]=(o[j+k]||0)+1;if(!JOB[j==='d7'?'knight':'druid'].tr[k])return 'bad '+k;}}return o;}""")
        print(r);assert isinstance(r,dict) and all(r.get(j+k) for j in('d7','d8') for k in 'SOCDM')
        # 신전 화면
        pg.evaluate("""()=>{G=fresh('Promo');SV=defSave();SV.cleared=['d1','d2','d3','d4','d5','d6'];G.started=true;G.scr='dsel';render();temple();}""")
        pg.wait_for_timeout(800)
        assert pg.locator('.tcard').count()==10,'갈래 카드는 직업당 5장 × 2: %d'%pg.locator('.tcard').count()
        txt=pg.locator('.temple').inner_text()
        for w in ['승급의 신전','탱버프 성기사','딜버프 성기사','탱버프 드루이드','딜버프 드루이드','서브탱커(기사)','to부정사의 힘','-ing의 힘','주인공 승급']:
            assert w in txt,'신전에 "%s"가 보여야 함'%w
        assert '전직' not in txt,'화면에 전직 표기가 남으면 안 됨'
        pg.wait_for_timeout(800)
        ks=pg.evaluate("['sw_dual','sw_spear','sw_axe','pet_bulk','pet_claw','pal_tankbuff','pal_dealbuff','dru_tankbuff','dru_dealbuff'].map(k=>!!(SPR[k]&&SPR[k].img))")
        assert all(ks),'새 전투 그림 9장이 SPR에 등록돼야 함: %s'%ks
        used=pg.evaluate("['knight','druid'].map(j=>TORD.map(k=>JOB[j].tr[k].spr))")
        print(used)
        assert used[0][2]=='pal_tankbuff' and used[0][3]=='pal_dealbuff' and used[1][2]=='dru_tankbuff' and used[1][3]=='dru_dealbuff'
        if shot:pg.screenshot(path=shot,full_page=True)
        # 문제 풀이: 주격보어(C)는 탱버프, 목적격보어(OC)는 딜버프가 정답
        for job,pool,want in (('knight','d7',{'C':'탱버프 성기사','OC':'딜버프 성기사'}),('druid','d8',{'C':'탱버프 드루이드','OC':'딜버프 드루이드'})):
            for role,nm in want.items():
                res=pg.evaluate("""([job,pool,role])=>{const it=POOL.verbal[pool].V.find(x=>x.c[x.v][1]===role);
                  G=fresh('Q');SV=defSave();G.started=true;const e={type:'trait',job,c:it.c,tr:it.tr,n:'',v:it.v,mon:'goblin',mname:'테스트'};e.sentence=it.c.map(x=>x[0]).join(' ')+'.';
                  return rightAns(e);}""",[job,pool,role])
                print(job,role,res);assert nm in res,(job,role,res)
        # 도감
        pg.wait_for_timeout(500)
        assert pg.evaluate("!!(SPR.pal_holy&&SPR.pal_holy.img)"),'성기사 원본 그림(pal_holy) 보존'
        pg.evaluate("openGuide()");pg.wait_for_timeout(400)
        g=pg.locator('#layer').inner_text();assert '기사' in g and '성기사' in g and '드루이드' in g and '승급' in g
        for w in ['쌍검전사','장창전사','도끼전사','덩치 펫','발톱 펫','탱버프 성기사','딜버프 드루이드','큐티 펫','상인']:assert w in g,'도감에 %s'%w
        assert pg.locator('#layer .gc').count()==23,pg.locator('#layer .gc').count()
        pg.wait_for_timeout(800)
        for k,w in (('tank','방어와 탱킹'),('pal_shield','탱커(주어)의 역할을 대신'),('pal_tankbuff','서브탱커(주격보어)의 역할을 대신'),('dru_dealbuff','현재분사의 목적격보어 역할'),('sw_axe','딜러(목적어)의 뒤에서')):
            pg.locator('#layer .gc[data-g="%s"]'%k).click();pg.wait_for_timeout(200)
            t=pg.locator('#gdetail').inner_text();assert w in t,(k,t)
        n=pg.evaluate("GTREE.reduce((a,r)=>a+r[1].filter(c=>c[4]&&c[6]).length,0)");assert n==23,n
        pg.locator('#layer .gc[data-g="pal_shield"]').click();pg.wait_for_timeout(400)
        if shot:pg.screenshot(path=shot.replace('.png','_guide.png'),full_page=False)
        print('errors',errs);assert not errs,errs
print('OK')
