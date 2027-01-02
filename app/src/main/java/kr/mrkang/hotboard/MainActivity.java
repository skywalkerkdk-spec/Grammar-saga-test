package kr.mrkang.hotboard;
import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;
import java.util.*;
import java.util.concurrent.*;
public class MainActivity extends Activity {
    static final int POP = 0, DEAL = 1, SAVED = 2;
    final ExecutorService pool = Executors.newFixedThreadPool(4); final Handler ui = new Handler(Looper.getMainLooper());
    final Map<String, List<Post>> data = new HashMap<>(); final Map<String, String> fail = new LinkedHashMap<>(); final Map<String, Long> at = new HashMap<>();
    final Map<String, Source> src = new HashMap<>(); final Set<String> busy = new HashSet<>(); final List<Post> shown = new ArrayList<>();
    Store st; int tab = POP; String only = ""; boolean dark; int bg, card, ink, sub, line, accent;
    LinearLayout chips; TextView status; TextView[] tabs = new TextView[3]; ListView list; TextView sort; BaseAdapter ad;

    int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    TextView tv(String t, float sp, int color) { TextView v = new TextView(this); v.setText(t); v.setTextSize(sp); v.setTextColor(color); return v; }
    Drawable round(int color, int r) { GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(r)); return d; }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); st = new Store(this); for (Source s : Source.ALL) { src.put(s.id, s); data.put(s.id, st.load("c_" + s.id)); }
        if (b != null) { tab = b.getInt("tab"); only = b.getString("only", ""); }
        build(); refresh(false);
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putInt("tab", tab); b.putString("only", only); }
    @Override protected void onDestroy() { super.onDestroy(); pool.shutdownNow(); }
    @Override protected void onStart() { super.onStart(); if (ad != null) refresh(false); }

    void build() {
        dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        bg = dark ? 0xFF14171A : 0xFFF4F5F7; card = dark ? 0xFF1E2327 : 0xFFFFFFFF; ink = dark ? 0xFFE8EBED : 0xFF1B2126; sub = dark ? 0xFF98A2AA : 0xFF66717A; line = dark ? 0xFF2D343A : 0xFFE3E6E9; accent = dark ? 0xFFFF8A65 : 0xFFC8452B;
        getWindow().setStatusBarColor(bg); getWindow().setNavigationBarColor(card);
        getWindow().getInsetsController(); int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(bg); root.setFitsSystemWindows(true);
        LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL); top.setPadding(dp(16), dp(8), dp(6), dp(4));
        TextView h = tv("모아보기", 21, ink); h.setTypeface(Typeface.DEFAULT_BOLD); top.addView(h, new LinearLayout.LayoutParams(0, -2, 1));
        sort = btn("", v -> { st.flag("byc", !st.flag("byc")); render(true); }); top.addView(sort); top.addView(btn("새로고침", v -> refresh(true))); top.addView(btn("설정", v -> settings())); root.addView(top);
        HorizontalScrollView hs = new HorizontalScrollView(this); hs.setHorizontalScrollBarEnabled(false); chips = new LinearLayout(this); chips.setPadding(dp(12), dp(4), dp(12), dp(8)); hs.addView(chips); root.addView(hs);
        status = tv("", 13, sub); status.setPadding(dp(16), 0, dp(16), dp(6)); root.addView(status);
        list = new ListView(this); list.setDivider(new ColorDrawable(line)); list.setDividerHeight(1); list.setBackgroundColor(card); list.setAdapter(ad = new Rows());
        list.setOnItemClickListener((p, v, i, id) -> open(shown.get(i)));
        list.setOnItemLongClickListener((p, v, i, id) -> { Post x = shown.get(i); st.toggle(x); Toast.makeText(this, st.isSaved(x) ? "보관했습니다" : "보관을 풀었습니다", Toast.LENGTH_SHORT).show(); render(false); return true; });
        root.addView(list, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout nav = new LinearLayout(this); nav.setBackgroundColor(card); String[] n = {"인기글", "핫딜", "보관함"};
        for (int i = 0; i < 3; i++) { int k = i; TextView t = tabs[i] = tv(n[i], 16, sub); t.setGravity(Gravity.CENTER); t.setOnClickListener(v -> { tab = k; only = ""; render(true); refresh(false); }); nav.addView(t, new LinearLayout.LayoutParams(0, dp(54), 1)); }
        root.addView(nav); setContentView(root); getWindow().getInsetsController().setSystemBarsAppearance(dark ? 0 : light, light); render(true);
    }
    TextView btn(String t, View.OnClickListener l) { TextView v = tv(t, 15, accent); v.setGravity(Gravity.CENTER); v.setMinHeight(dp(44)); v.setPadding(dp(10), 0, dp(10), 0); v.setOnClickListener(l); return v; }

    void refresh(boolean force) {
        if (tab == SAVED) return; long now = SystemClock.elapsedRealtime();
        for (Source s : Source.ALL) {
            if (s.deal != (tab == DEAL) || !st.on(s) || busy.contains(s.id)) continue;
            Long t = at.get(s.id); if (t != null && now - t < (force ? 30_000 : 300_000)) continue; // 사이트에 부담을 주지 않도록 간격을 둔다
            at.put(s.id, now); busy.add(s.id);
            pool.execute(() -> { List<Post> r = null; String err = null; try { r = Parser.parse(s, Net.get(s.list)); if (r.isEmpty()) err = "목록 없음"; } catch (Exception e) { err = String.valueOf(e.getMessage()); } List<Post> g = r; String er = err; ui.post(() -> done(s, g, er)); });
        }
        render(false);
    }
    void done(Source s, List<Post> r, String err) {
        if (isDestroyed()) return; busy.remove(s.id);
        if (err == null) { data.put(s.id, r); st.save("c_" + s.id, r); fail.remove(s.id); } else { fail.put(s.id, err); android.util.Log.w("HotBoard", s.id + ": " + err); }
        render(false);
    }
    void render(boolean toTop) {
        shown.clear(); String[] words = st.words().split("[,\\n]");
        if (tab == SAVED) shown.addAll(st.saved);
        else {
            List<List<Post>> ls = new ArrayList<>(); for (Source s : Source.ALL) if (s.deal == (tab == DEAL) && st.on(s) && (only.isEmpty() || only.equals(s.id))) ls.add(data.get(s.id));
            out: for (Post p : Parser.mix(ls)) { for (String w : words) if (!w.trim().isEmpty() && p.title.toLowerCase().contains(w.trim().toLowerCase())) continue out; if (p.ended && st.flag("hideEnd")) continue; shown.add(p); }
            if (st.flag("byc")) shown.sort((a, b) -> b.comments - a.comments);
        }
        sort.setVisibility(tab == SAVED ? View.GONE : View.VISIBLE); sort.setText(st.flag("byc") ? "댓글순" : "골고루");
        for (int i = 0; i < 3; i++) { tabs[i].setTextColor(i == tab ? accent : sub); tabs[i].setTypeface(i == tab ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT); tabs[i].setSelected(i == tab); }
        chips.removeAllViews(); ((View) chips.getParent()).setVisibility(tab == SAVED ? View.GONE : View.VISIBLE); List<String> bad = new ArrayList<>(); boolean load = false;
        if (tab != SAVED) {
            chip("전체", only.isEmpty(), v -> { only = ""; render(true); });
            for (Source s : Source.ALL) if (s.deal == (tab == DEAL) && st.on(s)) { chip(s.name, only.equals(s.id), v -> { only = s.id; render(true); }); if (fail.containsKey(s.id)) bad.add(s.name); load |= busy.contains(s.id); }
            if (tab == POP) for (String[] l : Source.LINKS) chip(l[0] + " ↗", false, v -> web(l[1]));
        }
        String m = load ? "불러오는 중…" : !bad.isEmpty() ? "못 불러온 곳: " + TextUtils.join(", ", bad) : shown.isEmpty() ? (tab == SAVED ? "글을 길게 누르면 여기에 보관됩니다." : "보여 줄 글이 없습니다. 설정에서 사이트를 켜 주세요.") : "";
        status.setText(m); status.setVisibility(m.isEmpty() ? View.GONE : View.VISIBLE); ad.notifyDataSetChanged(); if (toTop) list.setSelection(0);
    }
    void chip(String t, boolean on, View.OnClickListener l) {
        TextView v = tv(t, 14, on ? (dark ? 0xFF14171A : 0xFFFFFFFF) : ink); v.setBackground(round(on ? accent : card, 18)); v.setGravity(Gravity.CENTER); v.setPadding(dp(14), 0, dp(14), 0); v.setOnClickListener(l);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(38)); p.rightMargin = dp(7); chips.addView(v, p);
    }
    void open(Post p) { st.markRead(p.key); web(p.url); render(false); }
    void web(String u) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (ActivityNotFoundException e) { Toast.makeText(this, "인터넷 앱이 없습니다", Toast.LENGTH_SHORT).show(); } }

    void settings() {
        LinearLayout v = new LinearLayout(this); v.setOrientation(LinearLayout.VERTICAL); v.setPadding(dp(22), dp(6), dp(22), dp(6));
        int c = dark ? 0xFFE8EBED : 0xFF1B2126; Map<Source, CheckBox> box = new LinkedHashMap<>();
        for (int d = 0; d < 2; d++) { TextView t = tv(d == 0 ? "인기글에 넣을 곳" : "핫딜에 넣을 곳", 15, accent); t.setPadding(0, dp(12), 0, dp(2)); v.addView(t); for (Source s : Source.ALL) if (s.deal == (d == 1)) { CheckBox k = new CheckBox(this); k.setText(s.name); k.setTextSize(16); k.setTextColor(c); k.setChecked(st.on(s)); v.addView(k); box.put(s, k); } }
        CheckBox he = new CheckBox(this); he.setText("끝난 핫딜 숨기기"); he.setTextSize(16); he.setTextColor(c); he.setChecked(st.flag("hideEnd")); v.addView(he);
        TextView t = tv("제목에 이 말이 있으면 숨기기 (쉼표로 구분)", 15, accent); t.setPadding(0, dp(12), 0, 0); v.addView(t);
        EditText w = new EditText(this); w.setText(st.words()); w.setTextColor(c); w.setHintTextColor(sub); w.setHint("예: 스포, 주식"); v.addView(w); ScrollView sv = new ScrollView(this); sv.addView(v);
        new AlertDialog.Builder(this).setTitle("설정").setView(sv).setNegativeButton("취소", null).setPositiveButton("저장", (d, i) -> { box.forEach((s, k) -> st.on(s, k.isChecked())); st.flag("hideEnd", he.isChecked()); st.words(w.getText().toString()); only = ""; render(true); refresh(false); }).show();
    }
    class Rows extends BaseAdapter {
        public int getCount() { return shown.size(); } public Object getItem(int i) { return shown.get(i); } public long getItemId(int i) { return i; }
        public View getView(int i, View old, ViewGroup g) {
            LinearLayout v = (LinearLayout) old; TextView a, b, t;
            if (v == null) {
                v = new LinearLayout(MainActivity.this); v.setOrientation(LinearLayout.VERTICAL); v.setPadding(dp(16), dp(11), dp(16), dp(11));
                t = tv("", 16.5f, ink); t.setMaxLines(2); t.setEllipsize(TextUtils.TruncateAt.END); v.addView(t);
                LinearLayout r = new LinearLayout(MainActivity.this); r.setGravity(Gravity.CENTER_VERTICAL); r.setPadding(0, dp(5), 0, 0); a = tv("", 12, 0xFFFFFFFF); a.setPadding(dp(7), dp(1), dp(7), dp(2)); r.addView(a); b = tv("", 13, sub); b.setPadding(dp(8), 0, 0, 0); r.addView(b); v.addView(r);
            }
            t = (TextView) v.getChildAt(0); LinearLayout r = (LinearLayout) v.getChildAt(1); a = (TextView) r.getChildAt(0); b = (TextView) r.getChildAt(1);
            Post p = shown.get(i); Source s = src.get(p.site); boolean rd = tab != SAVED && st.read.contains(p.key);
            t.setText(p.title); t.setTextColor(rd || p.ended ? sub : ink); a.setText(s == null ? "" : s.name); a.setBackground(round(s == null ? sub : s.color, 5));
            List<String> m = new ArrayList<>(); if (p.ended) m.add("종료"); if (p.comments > 0) m.add("댓글 " + p.comments); if (tab != SAVED && !p.time.isEmpty()) m.add(p.time); if (rd) m.add("읽음"); if (tab != SAVED && st.isSaved(p)) m.add("보관함"); b.setText(TextUtils.join(" · ", m));
            return v;
        }
    }
}
