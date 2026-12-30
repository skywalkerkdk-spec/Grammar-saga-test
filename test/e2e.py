"""가상 휴대폰에서 앱을 직접 눌러 보며 확인한다."""
import re, subprocess as sp, sys, time, os
P = 'kr.mrkang.photocleaner'; os.makedirs('shots', exist_ok=True); no = 0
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
        if 'aerr_wait' in x and '사진 정리' not in x:
            w = find('^Wait$', x); sh(f'input tap {w[0]} {w[1]}'); time.sleep(3); continue
        q = find(pat, x)
        if q: return q, x
        time.sleep(1)
    shot('fail'); print(ui()[-6000:]); print(sh('logcat -d -t 200 *:E')[-5000:]); sys.exit(f'FAIL: "{pat}" 이(가) 나타나지 않음')
def tap(pat, s=60): (q, _) = wait(pat, s); sh(f'input tap {q[0]} {q[1]}'); time.sleep(1.2)
def check(c, m):
    print('OK  ' if c else 'FAIL', m)
    if not c: shot('fail'); sys.exit(1)
print(sh('content query --uri content://media/external/images/media --projection _id:_display_name:_size:datetaken:date_modified:width:relative_path'))
ls = lambda: set(sh('ls -a /sdcard/DCIM/Camera /sdcard/DCIM/Screenshots /sdcard/Pictures/KakaoTalk').split())
time.sleep(20); sh('settings put global hide_error_dialogs 1'); sh('settings put system screen_off_timeout 1800000')
sh(f'am start -n {P}/.MainActivity'); wait('권한 허용하기'); shot('permission')
tap('권한 허용하기'); tap('^(Allow all|모두 허용|Allow)$'); wait('지울 만한 사진 찾기'); shot('home')
tap('지울 만한 사진 찾기'); _, x = wait('후보 .*찾았습니다'); shot('result')
print(re.findall(r' text="([^"]+)"', x))
def count(name):
    t = re.findall(r' text="([^"]*)"', x); i = [k for k, v in enumerate(t) if v == name]
    return int(re.match(r'\d+', t[i[0]+1]).group()) if i else 0
for n, want in (('초점이 안 맞거나 흔들린 사진', 3), ('잘못 찍힌 사진', 1), ('너무 어둡거나 하얀 사진', 2), ('거의 똑같은 사진', 2), ('화면 캡처', 1)):
    check(count(n) == want, f'{n}: {count(n)}장 (기대 {want}장)')
check('한꺼번에 지우기' not in x, '확인하기 전에는 지우기 단추가 없음')
tap('^초점이 안'); wait('체크한 3장 지우기'); shot('blur')
q, _ = wait('^체크됨$'); sh(f'input tap {q[0]-120} {q[1]+90}'); wait('^[123] / 3'); time.sleep(2); shot('viewer')
tap('✓ 지울 사진'); wait('^남길 사진$'); tap('목록으로'); wait('체크한 2장 지우기')
sh('input keyevent 4'); wait('다시 찾기'); tap('^거의 똑같은'); wait('체크한 2장'); shot('similar'); sh('input keyevent 4')
tap('^너무 어둡'); wait('체크한 2장'); sh('input keyevent 4')
_, x = wait('확인한 6장 한꺼번에'); shot('ready')
before = ls()
tap('확인한 6장'); shot('confirm'); tap('^(지우기|DELETE)$'); time.sleep(2); shot('system')
tap("^(Don.t allow|Deny|거부|허용 안함)$"); time.sleep(2); check(ls() == before, '거부하면 아무것도 지워지지 않음')
tap('확인한 6장'); tap('^(지우기|DELETE)$'); tap('^(Allow|허용)$'); wait('남긴 1장은 다음부터'); shot('ask'); tap('^다음부터 빼기$'); wait('다시 찾기'); time.sleep(1); shot('after')
a = ls(); live = {f for f in a if f.endswith('.jpg') and not f.startswith('.')}; tr = [f for f in a if f.startswith('.trashed')]
print(sorted(a)); check(len(tr) == 6, f'휴지통으로 간 사진 {len(tr)}장')
check({'keep_coffee.jpg', 'keep_cat.jpg', 'keep_astro.jpg', 'wrong_floor.jpg', 'shot_1.jpg'} <= live, '남겨야 할 사진은 그대로')
check(sum(f.startswith('same_') for f in live) == 1, '똑같은 사진은 한 장 남음'); check(sum(f.startswith('blur_') for f in live) == 1, '체크를 푼 흐린 사진은 남음')
tap('휴지통에서 되살리기'); wait('체크한 0장'); tap('모두 체크'); wait('체크한 6장'); shot('trash'); tap('체크한 6장'); tap('^(Allow|허용)$'); time.sleep(3); shot('restored')
check(not any(f.startswith('.trashed') for f in ls()), '6장 모두 되살아남')
tap('^다시 찾기$'); _, x = wait('후보 .*찾았습니다', 90)
check(count('초점이 안 맞거나 흔들린 사진') == 2, '남긴 흐린 사진은 다시 찾지 않음 (되살린 2장만 나옴)')
def down(): sh('input swipe 540 1800 540 500 300'); time.sleep(1.5)
down(); tap('오래된 바코드 찾기'); wait('지울 만한|다시 찾기', 90); down(); _, x = wait('^오래된 바코드·QR$', 90); shot('codes')
check(count('오래된 바코드·QR') == 2, '1년 지난 바코드와 QR만 2장 (최근 쿠폰과 바코드 없는 옛 사진은 빠짐)')
tap('^오래된 바코드·QR$'); wait('2장 모두 남기고'); shot('codegrid')
q, _ = wait('^체크 안 됨$'); sh(f'input tap {q[0]} {q[1]}'); tap('체크한 1장 지우기'); tap('^(지우기|DELETE)$'); tap('^(Allow|허용)$'); tap('^다음부터 빼기$'); time.sleep(2)
f = ls(); check(sum(i.startswith('.trashed') and 'old_' in i for i in f) == 1 and 'new_bar.jpg' in f and 'old_plain.jpg' in f, '바코드는 고른 1장만 지워짐')
sh('am force-stop ' + P); sh(f'am start -n {P}/.MainActivity'); wait('지울 만한 사진 찾기'); down()
tap('오래된 바코드 찾기'); wait('지울 만한 사진 찾기', 90); down(); wait('오래된 바코드 사진이 없습니다'); check(True, '앱을 껐다 켜도 남긴 바코드는 다시 찾지 않음'); shot('codes_none')
tap('남기기로 한 사진 보기'); wait('체크한 0장 다시'); shot('kept'); tap('모두 체크'); tap('체크한 2장 다시 찾기에'); wait('지울 만한 사진 찾기')
down(); tap('바코드 다시 찾기|오래된 바코드 찾기'); wait('지울 만한 사진 찾기', 90); down(); wait('^오래된 바코드·QR$'); check(True, '되돌린 바코드는 다시 찾음')
check(P in sh('dumpsys activity activities | grep -i resumed'), '앱이 꺼지지 않음'); print('ALL PASS')
