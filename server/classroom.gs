/* ==========================================================================
   교실 제어 (화면 잠금 + 이탈 감지)  —  Grammar Saga 서버 추가 파일
   --------------------------------------------------------------------------
   적용 방법 (한 번만, 약 3분)
   1) Apps Script 편집기 왼쪽 '파일' 옆 [+] → '스크립트' → 이름을 classroom 으로 하고
      이 파일 내용 전체를 붙여 넣습니다. (기존 ranking 파일의 TEACHER_KEY 는 그대로 둡니다.)
   2) 기존 ranking 파일의 doPost 함수에서, 아래 줄을 찾아
        try { d = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, err: 'bad' }); }
      바로 다음 줄에 아래 한 줄을 추가합니다.
        var cr = classroom_(d); if (cr) return out_(cr);
   3) 배포 → 배포 관리 → 연필(수정) → 버전: '새 버전' → 배포.  (주소는 그대로입니다.)
   ========================================================================== */
var CLS_PROP = 'CLS_STATE';
var CLS_AWAY = 'CLS_AWAY';
var CLS_MAX_MIN = 120;     // 잠금을 풀지 않아도 이 시간(분)이 지나면 자동 해제
var CLS_AWAY_MAX = 300;    // 이탈 기록에 올리는 최대 학생 수

function clsDef_() { return { on: 0, mon: 0, msg: '', id: 0, ts: 0 }; }
function clsState_() {
  var c = CacheService.getScriptCache(), s = c.get(CLS_PROP);
  if (!s) {
    s = PropertiesService.getScriptProperties().getProperty(CLS_PROP) || JSON.stringify(clsDef_());
    c.put(CLS_PROP, s, 21600);
  }
  var st; try { st = JSON.parse(s); } catch (e) { st = clsDef_(); }
  if (st.on && st.ts && Date.now() - st.ts > CLS_MAX_MIN * 60000) st.on = 0; // 자동 해제
  return st;
}
function clsSave_(st) {
  var s = JSON.stringify(st);
  PropertiesService.getScriptProperties().setProperty(CLS_PROP, s);
  CacheService.getScriptCache().put(CLS_PROP, s, 21600);
}
function clsAway_() {
  var s = CacheService.getScriptCache().get(CLS_AWAY), o;
  try { o = s ? JSON.parse(s) : {}; } catch (e) { o = {}; }
  return o;
}

// doPost 맨 앞에서 호출. 처리했으면 결과 객체를, 아니면 null 을 돌려줍니다.
function classroom_(d) {
  var a = d && d.a;
  if (a === 'lock_get') { // 학생 → 현재 상태 (잠금 없이 빠르게)
    var st0 = clsState_();
    return { ok: true, on: st0.on ? 1 : 0, mon: st0.mon ? 1 : 0, msg: st0.msg || '', id: st0.id || 0 };
  }
  if (a === 'aw') { // 학생 → 이탈/복귀 보고
    var lk = LockService.getScriptLock();
    lk.waitLock(8000);
    try {
      if (!clsState_().mon) return { ok: true, off: 1 };
      var n = sdClean_(d.n, 20); if (!n) return { ok: false, err: 'n' };
      var m = clsAway_(), e = m[n] || { n: n, s: 0, c: 0, sec: 0, ts: 0 };
      if (+d.s === 1) { if (!e.s) e.c++; e.s = 1; e.ts = Date.now(); }
      else { e.s = 0; e.sec += Math.max(0, Math.min(+d.sec || 0, 7200)); }
      if (!m[n] && Object.keys(m).length >= CLS_AWAY_MAX) return { ok: true, full: 1 };
      m[n] = e;
      CacheService.getScriptCache().put(CLS_AWAY, JSON.stringify(m), 21600);
      return { ok: true };
    } finally { lk.releaseLock(); }
  }
  if (a === 'lock_set' || a === 'aw_list' || a === 'aw_clear') { // 교사용
    if (!sdAuthT_(d)) return { ok: false, err: 'key' };
    var lk2 = LockService.getScriptLock();
    lk2.waitLock(10000);
    try {
      var st = clsState_();
      if (a === 'lock_set') {
        if (d.on !== undefined) { st.on = d.on ? 1 : 0; st.ts = Date.now(); st.id = (st.id || 0) + 1; }
        if (d.mon !== undefined) st.mon = d.mon ? 1 : 0;
        if (d.msg !== undefined) st.msg = sdClean_(d.msg, 40);
        clsSave_(st);
      } else if (a === 'aw_clear') {
        CacheService.getScriptCache().remove(CLS_AWAY);
      }
      var m2 = clsAway_(), list = Object.keys(m2).map(function (k) { return m2[k]; });
      list.sort(function (x, y) { return (y.s - x.s) || (y.c - x.c) || (y.sec - x.sec); });
      return { ok: true, on: st.on ? 1 : 0, mon: st.mon ? 1 : 0, msg: st.msg || '', id: st.id || 0, list: list.slice(0, 120) };
    } finally { lk2.releaseLock(); }
  }
  return null;
}
