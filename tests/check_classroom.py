"""실제 브라우저: 교실 제어(화면 잠금·이탈 감지) — 서버는 가짜로 대체"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os,sys,json
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
shot=sys.argv[1] if len(sys.argv)>1 else None
SV={'on':0,'mon':0,'msg':'','id':0};AW={};LOG=[]
def api(d):
    a=d.get('a');LOG.append(d)
    if a=='lock_get':return {'ok':True,**{k:SV[k] for k in('on','mon','msg','id')}}
    if a=='aw':
        if not SV['mon']:return {'ok':True,'off':1}
        e=AW.setdefault(d['n'],{'n':d['n'],'s':0,'c':0,'sec':0,'ts':1700000000000})
        if d['s']==1:
            if not e['s']:e['c']+=1
            e['s']=1
        else:e['s']=0;e['sec']+=d.get('sec',0)
        return {'ok':True}
    if a in('lock_set','aw_list','aw_clear'):
        if d.get('k')!='teach':return {'ok':False,'err':'key'}
        if a=='lock_set':
            if 'on' in d:SV['on']=1 if d['on'] else 0;SV['id']+=1
            if 'mon' in d:SV['mon']=1 if d['mon'] else 0
            if 'msg' in d:SV['msg']=d['msg']
        if a=='aw_clear':AW.clear()
        return {'ok':True,**{k:SV[k] for k in('on','mon','msg','id')},'list':sorted(AW.values(),key=lambda e:-e['s'])}
    return {'ok':False,'err':'x'}
with ThreadingHTTPServer(('127.0.0.1',0),partial(Q,directory=root)) as srv:
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.environ.get('GRAMMAR_CHROMIUM'))
        pg=br.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        def route(r):
            u=r.request.url
            if u.startswith(url):return r.continue_()
            if 'script.google.com' in u:
                return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(api(json.loads(r.request.post_data or '{}'))))
            return r.abort()
        pg.route('**/*',route)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(500)
        pg.evaluate("()=>{G=fresh('Student1');G.started=true;G.dev=false;SV=defSave();CLOUD={n:'Student1',h:'x'.repeat(20)};G.scr='level';render();}")
        pg.evaluate("clsPoll()");pg.wait_for_timeout(500)
        assert pg.locator('#clslock[open]').count()==0,'잠금 전에는 오버레이가 없어야 함'
        # 1) 잠금
        SV.update(on=1,msg='선생님을 봐 주세요!');pg.evaluate("clsPoll()");pg.wait_for_timeout(500)
        assert pg.locator('#clslock[open]').count()==1,'잠금이 켜지면 오버레이가 열려야 함'
        assert '선생님을 봐 주세요!' in pg.locator('#clslockmsg').inner_text()
        assert pg.evaluate("document.getElementById('clslock').matches(':modal')"),'모달이어야 함'
        px=pg.evaluate("""()=>{const c=document.createElement('canvas');return 0}""")
        bg=pg.evaluate("getComputedStyle(document.getElementById('clslock')).backgroundColor");assert bg=='rgb(0, 0, 0)',bg
        if shot:pg.screenshot(path=shot)
        # 뒤 화면 클릭 불가
        assert pg.evaluate("document.elementFromPoint(195,422).closest('#clslock')!==null"),'화면 중앙은 오버레이여야 함'
        # 2) 다른 팝업이 위로 올라와도 다시 맨 위로
        pg.evaluate("()=>{const d=document.createElement('dialog');d.id='zz';d.textContent='팝업';document.body.appendChild(d);d.showModal();}")
        pg.wait_for_timeout(1800)
        assert pg.evaluate("document.elementFromPoint(195,422).closest('#clslock')!==null"),'팝업이 열려도 잠금이 맨 위여야 함'
        pg.evaluate("document.getElementById('zz').remove()")
        # 3) 요소 삭제(개발자 도구) 시 복구
        pg.evaluate("document.getElementById('clslock').remove()");pg.wait_for_timeout(1800)
        assert pg.locator('#clslock[open]').count()==1,'오버레이를 지워도 복구되어야 함'
        # 4) 새로고침해도 즉시 잠김
        pg.reload();pg.wait_for_timeout(400)
        assert pg.locator('#clslock[open]').count()==1,'새로고침 직후에도 잠겨 있어야 함'
        # 5) 해제
        SV.update(on=0);pg.evaluate("()=>{G=fresh('Student1');G.started=true;G.dev=false;SV=defSave();CLOUD={n:'Student1',h:'x'.repeat(20)};G.scr='level';render();}")
        pg.evaluate("clsPoll()");pg.wait_for_timeout(500)
        assert pg.locator('#clslock[open]').count()==0,'해제하면 오버레이가 닫혀야 함'
        # 6) 이탈 감지
        SV.update(mon=1);pg.evaluate("clsPoll()");pg.wait_for_timeout(400)
        assert pg.locator('#clsmon').count()==1,'감지 중 표시가 있어야 함'
        pg.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));}")
        pg.wait_for_timeout(5600)
        assert AW.get('Student1',{}).get('s')==1 and AW['Student1']['c']==1,'5초 넘게 벗어나면 이탈 보고: %s'%AW
        pg.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));}")
        pg.wait_for_timeout(600)
        assert AW['Student1']['s']==0 and AW['Student1']['sec']>=5,'복귀 보고와 시간: %s'%AW
        n0=len([x for x in LOG if x.get('a')=='aw'])
        pg.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));}")
        pg.wait_for_timeout(300)
        assert len([x for x in LOG if x.get('a')=='aw'])==n0,'잠깐(5초 미만) 벗어난 것은 보고하지 않아야 함'
        # 7) 교사 화면
        SV.update(on=0,mon=0);AW.clear()
        pg.evaluate("()=>{G.sdtc={key:'teach',list:{wait:[],hide:[]},cm:[],busy:0,err:''};G.scr='sdtch';render();}")
        pg.wait_for_selector('#clsbox',timeout=5000)
        pg.locator('#clsin').fill('조용히 해 주세요');pg.locator('#clslk').click();pg.wait_for_timeout(700)
        assert SV['on']==1 and SV['msg']=='조용히 해 주세요','교사 잠금 버튼'
        assert '잠금 중' in pg.locator('#clsst').inner_text()
        pg.evaluate("clsPoll()");pg.wait_for_timeout(400)
        assert pg.locator('#clslock[open]').count()==0,'교사 화면은 잠기지 않아야 함'
        pg.locator('#clsmn').click();pg.wait_for_timeout(500);assert SV['mon']==1
        AW['정성우']={'n':'정성우','s':1,'c':2,'sec':75,'ts':1700000000000}
        pg.locator('#clsrf').click();pg.wait_for_timeout(500)
        assert '정성우' in pg.locator('#clsaw').inner_text() and '지금' in pg.locator('#clsaw').inner_text(),'이탈 현황 표시'
        pg.locator('#clsul').click();pg.wait_for_timeout(500);assert SV['on']==0
        pg.once('dialog',lambda d:d.accept());pg.locator('#clsclr').click();pg.wait_for_timeout(500);assert not AW
        if shot:pg.locator('#app').screenshot(path=shot.replace('.png','_t.png'))
        assert not errs,errs
        print('교실 제어 검사 통과')
