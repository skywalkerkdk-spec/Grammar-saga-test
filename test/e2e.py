"""가상 휴대폰에서 앱을 직접 눌러 보며 확인한다."""
import re, subprocess as sp, sys, time, os
P = 'kr.mrkang.hotboard'; os.makedirs('shots', exist_ok=True); no = 0
def adb(*a): return sp.run(['adb', *a], capture_output=True, timeout=120).stdout
def sh(c): return adb('shell', c).decode(errors='replace')
def ui():
    for _ in range(8):
        sh('uiautomator dump /sdcard/u.xml'); x = sh('cat /sdcard/u.xml')
        if '<hierarchy' in x: return x
        time.sleep(1)
    return ''
def shot(n):
    global no; no += 1; open(f'shots/{no:02d}_{n}.png', 'wb').write(adb('exec-out', 'screencap', '-p'))
def find(pat, x):
    for n in re.findall(r'<node [^>]*>', x):
        t = [re.search(k + r'="([^"]*)"', n).group(1) for k in (' text', 'content-desc')]
        if any(v and re.search(pat, v) for v in t):
            a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups()); return (a+c)//2, (b+d)//2
def wait(pat, s=60):
    e = time.time() + s
    while time.time() < e:
        x = ui()
        # 가상 휴대폰 자체의 '응답 없음' 창만 넘긴다. 우리 앱이 멈춘 것이면 실패로 둔다.
        if 'aerr_wait' in x and '모아보기' not in x:
            w = find('^Wait$', x); sh(f'input tap {w[0]} {w[1]}'); time.sleep(3); continue
        q = find(pat, x)
        if q: return q, x
        time.sleep(1)
    shot('fail'); print(ui()[-6000:]); print(sh('logcat -d -t 200 *:E')[-5000:]); sys.exit(f'FAIL: "{pat}" 이(가) 나타나지 않음')
def tap(pat, s=60): (q, _) = wait(pat, s); sh(f'input tap {q[0]} {q[1]}'); time.sleep(1.2)
def check(c, m):
    print('OK  ' if c else 'FAIL', m)
    if not c: shot('fail'); sys.exit(1)
time.sleep(20); sh('settings put global hide_error_dialogs 1'); sh('settings put system screen_off_timeout 1800000')
sh(f'am start -n {P}/.MainActivity'); wait('^인기글$'); time.sleep(25); x = ui()
print('상태:', re.findall(r'text="((?:못 불러온|불러오는)[^"]*)"', x)); print('보이는 글 수:', len(re.findall(r'text="댓글 ', x)))
tap('^핫딜$'); time.sleep(20); x = ui(); print('핫딜 상태:', re.findall(r'text="((?:못 불러온|불러오는)[^"]*)"', x)); print('보이는 핫딜 수:', len(re.findall(r'text="댓글 ', x)))
tap('^설정$'); wait('인기글에 넣을 곳'); shot('settings'); tap('^(취소)$'); tap('^(골고루|댓글순)$'); wait('^댓글순$'); tap('^보관함$'); wait('길게 누르면'); shot('saved_empty')
check(P in sh('dumpsys activity activities | grep -i resumed'), '앱이 꺼지지 않음'); print('ALL PASS')
