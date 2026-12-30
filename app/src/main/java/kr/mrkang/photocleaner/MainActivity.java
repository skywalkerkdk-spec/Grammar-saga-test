package kr.mrkang.photocleaner;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.LruCache;
import android.util.Size;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.*;

import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    static final int GREEN = 0xFF1F6F5C, INK = 0xFF1C2623, SUB = 0xFF5B6863, RED = 0xFFB3382C, BG = 0xFFF5F7F6;
    static final int HOME = 0, GRID = 1, VIEW = 2, TRASH = 3;
    static final int MAX_ONCE = 1000;
    static final String[] PERIOD = {"최근 3개월", "최근 1년", "전체"};
    static final long DAY = 86_400_000L;

    int screen = HOME, cat, pos, period = 1, gridTop;
    List<Photo> all;                       // 검사한 사진 전체
    List<Photo> shown = new ArrayList<>(); // 지금 화면의 사진
    final Set<Integer> seen = new HashSet<>();
    final Deque<List<Photo>> queue = new ArrayDeque<>();
    boolean restoring;                     // 휴지통 화면 또는 '남긴 사진' 화면
    boolean keptView;
    Kept kept;
    List<Photo> codes;                     // 오래된 바코드·QR
    int age = 1;
    static final String[] AGE = {"6개월 지난 것", "1년 지난 것", "2년 지난 것"};
    static final int[] AGE_DAYS = {183, 365, 730};
    int moved;
    Scanner scanner;
    final ExecutorService io = Executors.newFixedThreadPool(4);
    final LruCache<Long, Bitmap> thumbs = new LruCache<Long, Bitmap>(64 << 20) {
        @Override protected int sizeOf(Long k, Bitmap b) { return b.getByteCount(); }
    };
    TextView status; ProgressBar bar; Button bottom; GridView grid;

    @Override protected void onCreate(Bundle b) { super.onCreate(b); kept = new Kept(this); home(); }
    @Override protected void onDestroy() { if (scanner != null) scanner.stop = true; io.shutdownNow(); super.onDestroy(); }

    @Override public void onBackPressed() {
        if (screen == VIEW) grid(false);
        else if (screen != HOME) home();
        else super.onBackPressed();
    }

    // ───────── 첫 화면 ─────────
    ScrollView homeScroll; int homeY;
    void home() {
        if (screen == HOME && homeScroll != null && homeScroll.isAttachedToWindow() && scanner == null && !scanned) homeY = homeScroll.getScrollY();
        scanned = false;
        screen = HOME;
        LinearLayout v = col(20);
        v.addView(text("사진 정리", 28, INK, true));
        v.addView(text("지울 만한 사진을 찾아 드립니다.\n확인하고 고른 것만 지웁니다.", 16, SUB, false), lp(0, 6, 0, 18));

        if (scanner != null) {
            status = text("사진을 세고 있습니다", 17, INK, true);
            v.addView(status);
            bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
            v.addView(bar, lp(0, 12, 0, 8));
            v.addView(text("이 화면을 켜 두세요. 한 번 검사한 사진은 다음부터 건너뜁니다.", 15, SUB, false));
            v.addView(button("그만하기", false, x -> { scanner.stop = true; }), lp(0, 16, 0, 0));
            show(v, null);
            return;
        }

        if (!full()) {
            v.addView(text(partial() ? "지금은 고르신 사진 몇 장만 볼 수 있습니다. 설정에서 사진 권한을 '모두 허용'으로 바꿔 주세요."
                    : "사진을 살펴보려면 권한이 필요합니다. 다음 창에서 '모두 허용'을 눌러 주세요.", 17, INK, false));
            v.addView(button(partial() ? "설정 열기" : "권한 허용하기", true, x -> { if (partial()) settings(); else ask(); }), lp(0, 16, 0, 0));
            show(v, null);
            return;
        }

        v.addView(choice(PERIOD, period, k -> { period = k; home(); }));
        v.addView(button(all == null ? "지울 만한 사진 찾기" : "다시 찾기", all == null, x -> scan(false)), lp(0, 10, 0, 18));

        if (all != null) {
            int total = 0;
            for (Photo p : all) if (p.cat >= 0 && !p.best) total++;
            v.addView(text(total == 0 ? "지울 만한 사진이 없습니다." : "사진 " + n(all.size()) + "장에서 후보 " + n(total) + "장을 찾았습니다", 18, INK, true), lp(0, 0, 0, 10));
            for (int k = 0; k < Photo.NAME.length; k++) {
                int c = 0, on = 0; long size = 0;
                for (Photo p : all) if (p.cat == k && !p.best) { c++; size += p.size; if (p.checked) on++; }
                if (c > 0) v.addView(card(k, c, on, size), lp(0, 0, 0, 10));
            }
        }

        View line = new View(this); line.setBackgroundColor(0xFFDCE4E1);
        LinearLayout.LayoutParams lq = new LinearLayout.LayoutParams(-1, dp(1)); lq.setMargins(0, dp(10), 0, dp(18));
        v.addView(line, lq);
        v.addView(text("오래된 바코드·기프티콘", 20, INK, true), lp(0, 0, 0, 10));
        v.addView(choice(AGE, age, k -> { age = k; home(); }));
        v.addView(button(codes == null ? "오래된 바코드 찾기" : "바코드 다시 찾기", codes == null, x -> scan(true)), lp(0, 10, 0, 10));
        if (codes != null) {
            int on = 0;
            for (Photo p : codes) if (p.checked) on++;
            if (codes.isEmpty()) v.addView(text("오래된 바코드 사진이 없습니다.", 16, INK, false), lp(0, 0, 0, 10));
            else v.addView(card(Photo.CODE, codes.size(), on, sum(codes)), lp(0, 0, 0, 10));
        }
        if (kept.any()) v.addView(button("남기기로 한 사진 보기", false, x -> keptPhotos()), lp(0, 14, 0, 0));
        v.addView(button("휴지통에서 되살리기", false, x -> trash()), lp(0, 8, 0, 0));
        v.addView(text("이 앱에는 인터넷 권한이 없어\n사진이 휴대폰 밖으로 나가지 않습니다.", 14, SUB, false), lp(0, 14, 0, 0));

        List<Photo> pick = new ArrayList<>();
        Set<Long> once = new HashSet<>();
        for (Photo p : everything()) if (p.checked && seen.contains(p.cat) && once.add(p.id)) pick.add(p);
        Button del = null;
        if (!pick.isEmpty()) del = danger("확인한 " + n(pick.size()) + "장 한꺼번에 지우기 (" + mb(sum(pick)) + ")", x -> confirm(pick));
        show(v, del);
    }

    interface Pick { void on(int k); }
    LinearLayout choice(String[] names, int now, Pick f) {
        LinearLayout row = new LinearLayout(this);
        for (int i = 0; i < names.length; i++) {
            final int k = i;
            Button p = button(names[i], now == i, x -> f.on(k));
            p.setTextSize(15);
            LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(0, dp(48), 1);
            q.setMargins(i == 0 ? 0 : dp(6), 0, 0, 0);
            row.addView(p, q);
        }
        return row;
    }

    LinearLayout card(int k, int c, int on, long size) {
        LinearLayout card = col(16);
        card.setBackground(round(Color.WHITE, 14, 0xFFDCE4E1));
        card.addView(text(Photo.NAME[k], 18, INK, true));
        card.addView(text(n(c) + "장 · " + mb(size) + (seen.contains(k) ? " · 확인함, " + n(on) + "장 체크" : " · 눌러서 확인"), 15, seen.contains(k) ? GREEN : SUB, false), lp(0, 4, 0, 0));
        card.setOnClickListener(x -> { homeY = homeScroll.getScrollY(); cat = k; seen.add(k); gridTop = 0; grid(true); });
        return card;
    }

    List<Photo> everything() {
        List<Photo> l = new ArrayList<>();
        if (all != null) l.addAll(all);
        if (codes != null) l.addAll(codes);
        return l;
    }

    boolean scanned;
    void scan(boolean code) {
        homeY = code && homeScroll != null ? homeScroll.getScrollY() : 0;
        long before = System.currentTimeMillis() - AGE_DAYS[age] * DAY;
        long since = period == 2 ? 0 : System.currentTimeMillis() - (period == 0 ? 92 : 366) * DAY;
        Scanner s = scanner = new Scanner();
        if (code) { seen.remove(Photo.CODE); codes = null; } else { seen.removeIf(k -> k != Photo.CODE); all = null; }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        home();
        long[] last = {0};
        new Thread(() -> {
            List<Photo> r = null; String err = null;
            try {
                Scanner.Progress pr = (d, t) -> {
                    long now = System.currentTimeMillis();
                    if (d < t && now - last[0] < 150) return;
                    last[0] = now;
                    runOnUiThread(() -> { status.setText(n(t) + "장 중 " + n(d) + "장 확인"); bar.setMax(t); bar.setProgress(d); });
                };
                r = code ? s.scanCodes(this, before, kept, pr) : s.scan(this, since, kept, pr);
            } catch (Exception e) { err = String.valueOf(e.getMessage()); }
            final List<Photo> done = r; final String msg = err;
            runOnUiThread(() -> {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                scanner = null; scanned = true;
                if (isDestroyed()) return;
                if (!s.stop) { if (code) codes = done; else all = done; }
                if (msg != null) toast("검사하지 못했습니다: " + msg);
                else if (s.stop) toast("검사를 멈췄습니다. 지금까지 검사한 것은 기억합니다.");
                else if (s.failed.get() > 0) toast("열 수 없는 사진 " + s.failed.get() + "장은 건너뛰었습니다.");
                home();
            });
        }).start();
    }

    // ───────── 묶음 화면 ─────────
    void grid(boolean reload) {
        boolean t = restoring;
        screen = t ? TRASH : GRID;
        if (reload && !t) {
            shown = new ArrayList<>();
            for (Photo p : everything()) if (p.cat == cat) shown.add(p);
            if (cat == Photo.BLUR) shown.sort((a, b) -> Float.compare(b.r.blur, a.r.blur));
            else if (cat == Photo.SIMILAR) shown.sort((a, b) -> a.group != b.group ? b.group - a.group : Boolean.compare(b.best, a.best));
            else Collections.reverse(shown);
        }
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        LinearLayout head = col(16);
        head.addView(text(keptView ? "남기기로 한 사진" : t ? "휴지통에서 되살리기" : Photo.NAME[cat], 22, INK, true));
        head.addView(text(keptView ? "다음 찾기에서 빠지는 사진입니다. 다시 찾게 하려면 체크하세요. 사진은 지워지지 않습니다." : t ? "되살릴 사진을 체크하세요. 휴지통 사진은 약 30일 뒤 휴대폰이 완전히 지웁니다." : Photo.HELP[cat], 15, SUB, false), lp(0, 4, 0, 10));
        LinearLayout row = new LinearLayout(this);
        Button a = button("모두 체크", false, x -> mark(true)), b = button("모두 해제", false, x -> mark(false));
        a.setTextSize(15); b.setTextSize(15);
        row.addView(a, new LinearLayout.LayoutParams(0, dp(48), 1));
        LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(0, dp(48), 1); q.setMargins(dp(8), 0, 0, 0);
        row.addView(b, q);
        head.addView(row);
        v.addView(head);
        grid = new GridView(this);
        grid.setNumColumns(3); grid.setVerticalSpacing(dp(3)); grid.setHorizontalSpacing(dp(3));
        grid.setAdapter(new Cells());
        v.addView(grid, new LinearLayout.LayoutParams(-1, 0, 1));
        bottom = t || picked().isEmpty() ? button("", true, x -> act()) : danger("", x -> act());
        shell(v, bottom);
        refresh();
        grid.setSelection(gridTop);
    }

    void mark(boolean on) { for (Photo p : shown) p.checked = on && !p.best; refresh(); }

    List<Photo> picked() { List<Photo> l = new ArrayList<>(); for (Photo p : shown) if (p.checked) l.add(p); return l; }

    /** 체크하지 않은 사진 */
    List<Photo> left() { List<Photo> l = new ArrayList<>(); for (Photo p : shown) if (!p.checked && !p.best) l.add(p); return l; }

    void act() {
        List<Photo> l = picked();
        if (keptView) {
            if (l.isEmpty()) return;
            if (!kept.remove(l)) { toast("저장하지 못했습니다. 저장 공간을 확인해 주세요."); return; }
            toast(n(l.size()) + "장을 다음부터 다시 찾습니다."); home();
        } else if (!l.isEmpty()) confirm(l);
        else if (!restoring && !left().isEmpty()) { int c = left().size(); if (keep(shown)) { toast(n(c) + "장은 다음부터 찾지 않습니다."); home(); } }
    }

    /** 체크하지 않은 사진을 다음 찾기에서 뺀다. 비슷한 묶음은 대표 사진도 함께 빼야 다음에 대표가 후보로 바뀌지 않는다. */
    boolean keep(List<Photo> from) {
        List<Photo> g = new ArrayList<>(), b = new ArrayList<>();
        Set<Integer> groups = new HashSet<>();     // 대표 말고도 남긴 사진이 있는 묶음
        for (Photo p : from) if (!p.checked && !p.best && p.cat == Photo.SIMILAR) groups.add(p.group);
        for (Photo p : from) if (!p.checked && (!p.best || groups.contains(p.group))) (p.cat == Photo.CODE ? b : g).add(p);
        if (!kept.add(false, g) || !kept.add(true, b)) { toast("저장하지 못했습니다. 저장 공간을 확인해 주세요."); return false; }
        for (Photo p : g) p.cat = Photo.NONE;
        if (codes != null) codes.removeAll(b);
        shown.removeAll(g); shown.removeAll(b);
        return true;
    }

    void keptPhotos() {
        shown = Scanner.query(this, 0, false);
        shown.removeIf(p -> !kept.has(false, p) && !kept.has(true, p));
        if (shown.isEmpty()) { toast("남기기로 한 사진이 없습니다."); return; }
        Collections.reverse(shown);
        restoring = keptView = true; gridTop = 0;
        grid(false);
    }

    void refresh() {
        ((BaseAdapter) grid.getAdapter()).notifyDataSetChanged();
        List<Photo> l = picked();
        int rest = restoring ? 0 : left().size();
        boolean on = !l.isEmpty() || rest > 0;
        bottom.setEnabled(on); bottom.setAlpha(on ? 1 : .45f);
        bottom.setBackground(round(restoring || l.isEmpty() ? GREEN : RED, 12, 0));
        if (l.isEmpty() && rest > 0) bottom.setText(n(rest) + "장 모두 남기고 다음부터 빼기");
        else bottom.setText(keptView ? "체크한 " + n(l.size()) + "장 다시 찾기에 넣기" : restoring ? "체크한 " + n(l.size()) + "장 되살리기" : "체크한 " + n(l.size()) + "장 지우기 (" + mb(sum(l)) + ")");
    }

    class Cells extends BaseAdapter {
        public int getCount() { return shown.size(); }
        public Object getItem(int i) { return shown.get(i); }
        public long getItemId(int i) { return shown.get(i).id; }
        public View getView(int i, View old, ViewGroup g) {
            FrameLayout f; ImageView im; TextView ck, tag;
            if (old == null) {
                f = new FrameLayout(MainActivity.this);
                im = new ImageView(MainActivity.this); im.setScaleType(ImageView.ScaleType.CENTER_CROP);
                f.addView(im, new FrameLayout.LayoutParams(-1, -1));
                tag = text("", 12, Color.WHITE, true); tag.setPadding(dp(6), dp(2), dp(6), dp(2));
                f.addView(tag, new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START));
                FrameLayout hit = new FrameLayout(MainActivity.this);   // 체크 표시는 넓게 눌리게 한다
                ck = text("", 16, Color.WHITE, true); ck.setGravity(Gravity.CENTER);
                FrameLayout.LayoutParams c = new FrameLayout.LayoutParams(dp(30), dp(30), Gravity.TOP | Gravity.END);
                c.setMargins(0, dp(6), dp(6), 0);
                hit.addView(ck, c);
                f.addView(hit, new FrameLayout.LayoutParams(dp(56), dp(56), Gravity.TOP | Gravity.END));
                f.setTag(new View[]{im, tag, ck, hit});
            } else f = (FrameLayout) old;
            int side = Math.max(1, (g.getWidth() - dp(6)) / 3);
            f.setLayoutParams(new AbsListView.LayoutParams(-1, side));
            View[] t = (View[]) f.getTag();
            im = (ImageView) t[0]; tag = (TextView) t[1]; ck = (TextView) t[2];
            Photo p = shown.get(i);
            thumb(im, p);
            im.setAlpha(p.checked ? .6f : 1f);
            ck.setText(p.checked ? "✓" : "");
            ck.setBackground(round(p.checked ? (restoring ? GREEN : RED) : 0x66000000, 15, Color.WHITE));
            String s = p.best ? "남길 사진" : !restoring && cat == Photo.SIMILAR ? "묶음 " + p.group : !restoring && cat == Photo.CODE ? p.code + " · " + new SimpleDateFormat("yy.M", Locale.KOREA).format(new Date(p.taken)) : "";
            tag.setText(s); tag.setVisibility(s.isEmpty() ? View.GONE : View.VISIBLE);
            tag.setBackgroundColor(p.best ? GREEN : 0x99000000);
            t[3].setContentDescription(p.checked ? "체크됨" : "체크 안 됨");
            t[3].setOnClickListener(x -> { p.checked = !p.checked; refresh(); });
            f.setOnClickListener(x -> { gridTop = grid.getFirstVisiblePosition(); pos = i; viewer(); });
            return f;
        }
    }

    void thumb(ImageView im, Photo p) {
        im.setTag(p.id);
        Bitmap b = thumbs.get(p.id);
        im.setImageBitmap(b); im.setBackgroundColor(0xFFDCE4E1);
        if (b != null) return;
        io.execute(() -> {
            if (!Long.valueOf(p.id).equals(im.getTag())) return;
            try {
                Bitmap t = getContentResolver().loadThumbnail(p.uri(), new Size(320, 320), null);
                thumbs.put(p.id, t);
                runOnUiThread(() -> { if (Long.valueOf(p.id).equals(im.getTag())) im.setImageBitmap(t); });
            } catch (Exception ignored) { }
        });
    }

    // ───────── 크게 보기 ─────────
    void viewer() {
        screen = VIEW;
        Photo p = shown.get(pos);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        String when = new SimpleDateFormat("yyyy년 M월 d일 HH:mm", Locale.KOREA).format(new Date(p.taken));
        TextView h = text((pos + 1) + " / " + shown.size() + "   " + when + "   " + mb(p.size), 15, SUB, false);
        h.setPadding(dp(16), dp(14), dp(16), dp(10));
        v.addView(h);
        ImageView im = new ImageView(this);
        im.setScaleType(ImageView.ScaleType.FIT_CENTER); im.setBackgroundColor(0xFF101413);
        v.addView(im, new LinearLayout.LayoutParams(-1, 0, 1));
        im.setTag(p.id);
        im.setImageBitmap(thumbs.get(p.id));
        io.execute(() -> {
            try {
                Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), p.uri()), (d, info, src) -> {
                    int m = Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                    if (m > 2200) d.setTargetSampleSize((m + 2199) / 2200);
                });
                runOnUiThread(() -> { if (im.isAttachedToWindow()) im.setImageBitmap(b); });
            } catch (Exception e) { runOnUiThread(() -> toast("이 사진은 크게 열 수 없습니다.")); }
        });
        GestureDetector gd = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public boolean onFling(MotionEvent a, MotionEvent b, float vx, float vy) {
                if (Math.abs(vx) > Math.abs(vy)) move(vx < 0 ? 1 : -1);
                return true;
            }
        });
        im.setOnTouchListener((x, e) -> gd.onTouchEvent(e));
        LinearLayout row = new LinearLayout(this);
        row.setPadding(dp(12), dp(12), dp(12), 0);
        row.addView(button("이전", false, x -> move(-1)), new LinearLayout.LayoutParams(0, dp(52), 1));
        String s = keptView ? (p.checked ? "✓ 다시 찾을 사진" : "계속 빼 두기") : restoring ? (p.checked ? "✓ 되살릴 사진" : "휴지통에 둠") : p.checked ? "✓ 지울 사진" : "남길 사진";
        Button mid = p.checked && !restoring ? danger(s, null) : button(s, p.checked, null);
        mid.setOnClickListener(x -> { p.checked = !p.checked; viewer(); });
        LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(0, dp(52), 2); q.setMargins(dp(8), 0, dp(8), 0);
        row.addView(mid, q);
        row.addView(button("다음", false, x -> move(1)), new LinearLayout.LayoutParams(0, dp(52), 1));
        v.addView(row);
        shell(v, button("목록으로", false, x -> grid(false)));
    }

    void move(int d) {
        int k = pos + d;
        if (k < 0 || k >= shown.size()) { toast(d > 0 ? "마지막 사진입니다." : "첫 사진입니다."); return; }
        pos = k; viewer();
    }

    // ───────── 지우기·되살리기 ─────────
    void trash() {
        restoring = true; gridTop = 0;
        shown = Scanner.query(this, 0, true);
        Collections.reverse(shown);
        if (shown.isEmpty()) { restoring = false; toast("휴지통에 사진이 없습니다."); return; }
        grid(false);
    }

    void confirm(List<Photo> l) {
        if (restoring) { start(l); return; }
        new AlertDialog.Builder(this).setTitle(n(l.size()) + "장을 지울까요?")
                .setMessage("휴지통으로 옮깁니다. 약 30일 안에는 되살릴 수 있습니다."
                        + (l.size() > MAX_ONCE ? "\n\n장수가 많아 휴대폰 확인 창이 " + (l.size() + MAX_ONCE - 1) / MAX_ONCE + "번 뜹니다." : "")
                        + "\n\n구글 포토나 삼성 갤러리를 클라우드와 연결해 두셨다면 그쪽 사진에도 반영될 수 있습니다.")
                .setPositiveButton("지우기", (d, w) -> start(l)).setNegativeButton("취소", null).show();
    }

    void start(List<Photo> l) {
        queue.clear(); moved = 0;
        for (int i = 0; i < l.size(); i += MAX_ONCE) queue.add(new ArrayList<>(l.subList(i, Math.min(l.size(), i + MAX_ONCE))));
        next();
    }

    void next() {
        if (queue.isEmpty()) { finishMove(); return; }
        List<Uri> u = new ArrayList<>();
        for (Photo p : queue.peek()) u.add(p.uri());
        try {
            PendingIntent pi = MediaStore.createTrashRequest(getContentResolver(), u, !restoring);
            startIntentSenderForResult(pi.getIntentSender(), 7, null, 0, 0, 0);
        } catch (Exception e) { queue.clear(); toast("처리하지 못했습니다: " + e.getMessage()); finishMove(); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req != 7 || queue.isEmpty()) return;
        if (res != RESULT_OK) { queue.clear(); finishMove(); return; }
        List<Photo> batch = queue.poll();
        // 휴대폰이 실제로 옮겼는지 다시 확인한 것만 목록에서 뺀다
        Set<Long> there = new HashSet<>();
        for (Photo p : Scanner.query(this, 0, !restoring)) there.add(p.id);
        for (Photo p : batch) if (there.contains(p.id)) {
            moved++; shown.remove(p); thumbs.remove(p.id);
            if (!restoring) { if (all != null) all.removeIf(x -> x.id == p.id); if (codes != null) codes.removeIf(x -> x.id == p.id); }
        }
        next();
    }

    void finishMove() {
        toast(moved == 0 ? "취소했습니다. 바뀐 사진은 없습니다." : n(moved) + "장을 " + (restoring ? "되살렸습니다." : "휴지통으로 옮겼습니다."));
        if (moved > 0 && !restoring) {
            List<Photo> from = new ArrayList<>();
            if (screen == HOME) { for (Photo p : everything()) if (p.cat >= 0 && seen.contains(p.cat)) from.add(p); } else from.addAll(shown);
            int c = 0;
            for (Photo p : from) if (!p.checked && !p.best) c++;
            if (c > 0) {
                new AlertDialog.Builder(this).setTitle("남긴 " + n(c) + "장은 다음부터 뺄까요?")
                        .setMessage("다음에 찾을 때 이 사진들은 나오지 않습니다. 첫 화면의 '남기기로 한 사진 보기'에서 언제든 되돌릴 수 있습니다.")
                        .setPositiveButton("다음부터 빼기", (d, w) -> { keep(from); after(); })
                        .setNegativeButton("다음에도 보기", (d, w) -> after()).setOnCancelListener(d -> after()).show();
                return;
            }
        }
        after();
    }

    void after() {
        if (screen == HOME) { home(); return; }
        if (shown.isEmpty() || moved > 0 && restoring) { home(); return; }
        if (!restoring) { boolean any = false; for (Photo p : shown) any |= !p.best; if (!any) { for (Photo p : shown) p.cat = Photo.NONE; home(); return; } }
        grid(false);
    }

    // ───────── 권한 ─────────
    boolean ok(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    boolean full() { return ok(Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE); }
    boolean partial() { return !full() && Build.VERSION.SDK_INT >= 34 && ok(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED); }
    boolean denied;
    void ask() {
        if (denied) { settings(); return; }
        requestPermissions(Build.VERSION.SDK_INT >= 34 ? new String[]{Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED}
                : new String[]{Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE}, 1);
    }
    void settings() { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) { denied = !full() && !partial(); home(); }
    @Override protected void onResume() { super.onResume(); if (screen == HOME && scanner == null) home(); }

    // ───────── 화면 부품 ─────────
    int dp(float d) { return Math.round(d * getResources().getDisplayMetrics().density); }
    static String n(long v) { return String.format(Locale.KOREA, "%,d", v); }
    static String mb(long b) { return b >= 1L << 30 ? String.format(Locale.KOREA, "%.1fGB", b / 1073741824.0) : b >= 10L << 20 ? (b >> 20) + "MB" : String.format(Locale.KOREA, "%.1fMB", b / 1048576.0); }
    static long sum(List<Photo> l) { long s = 0; for (Photo p : l) s += p.size; return s; }
    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }
    LinearLayout col(int pad) { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setPadding(dp(pad), dp(pad), dp(pad), dp(pad)); return l; }
    LinearLayout.LayoutParams lp(int l, int t, int r, int b) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.setMargins(dp(l), dp(t), dp(r), dp(b)); return p; }
    TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color);
        t.setLineSpacing(0, 1.15f); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t;
    }
    GradientDrawable round(int c, float r, int line) { GradientDrawable g = new GradientDrawable(); g.setColor(c); g.setCornerRadius(dp(r)); if (line != 0) g.setStroke(dp(1), line); return g; }
    Button button(String s, boolean main, View.OnClickListener f) {
        Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextSize(17); b.setStateListAnimator(null);
        b.setMinHeight(dp(48)); b.setPadding(dp(6), 0, dp(6), 0);
        b.setTextColor(main ? Color.WHITE : GREEN); b.setBackground(round(main ? GREEN : Color.WHITE, 12, main ? 0 : 0xFFB9CBC5));
        b.setOnClickListener(f); return b;
    }
    Button danger(String s, View.OnClickListener f) { Button b = button(s, true, f); b.setBackground(round(RED, 12, 0)); return b; }
    void show(View body, Button foot) {
        if (screen == HOME) restoring = keptView = false;
        ScrollView s = homeScroll = new ScrollView(this); s.addView(body); shell(s, foot);
        final int y = scanner == null ? homeY : 0;
        s.getViewTreeObserver().addOnGlobalLayoutListener(new android.view.ViewTreeObserver.OnGlobalLayoutListener() {
            @Override public void onGlobalLayout() { s.getViewTreeObserver().removeOnGlobalLayoutListener(this); s.scrollTo(0, y); }
        });
    }
    void shell(View body, Button foot) {
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setBackgroundColor(BG); l.setFitsSystemWindows(true);
        l.addView(body, new LinearLayout.LayoutParams(-1, 0, 1));
        if (foot != null) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(54)); p.setMargins(dp(16), dp(10), dp(16), dp(12)); l.addView(foot, p); }
        setContentView(l);
    }
}
