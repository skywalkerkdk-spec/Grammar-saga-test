package kr.mrkang.hotboard;
import android.content.*;
import org.json.*;
import java.util.*;
/** 읽은 글·보관한 글·숨길 말·켠 사이트·마지막 목록을 휴대폰 안에만 저장한다. */
public class Store {
    final SharedPreferences p; final LinkedHashSet<String> read = new LinkedHashSet<>(); final List<Post> saved;
    Store(Context c) { p = c.getSharedPreferences("s", 0); for (String s : p.getString("read", "").split("\n")) if (!s.isEmpty()) read.add(s); saved = load("saved"); }
    boolean on(Source s) { return p.getBoolean("on_" + s.id, !s.id.equals("dc")); }
    void on(Source s, boolean v) { p.edit().putBoolean("on_" + s.id, v).apply(); }
    String words() { return p.getString("words", ""); }
    void words(String w) { p.edit().putString("words", w).apply(); }
    boolean flag(String k) { return p.getBoolean(k, false); }
    void flag(String k, boolean v) { p.edit().putBoolean(k, v).apply(); }
    void markRead(String k) { read.remove(k); read.add(k); Iterator<String> i = read.iterator(); while (read.size() > 3000) { i.next(); i.remove(); } p.edit().putString("read", String.join("\n", read)).apply(); }
    boolean isSaved(Post x) { for (Post s : saved) if (s.key.equals(x.key)) return true; return false; }
    void toggle(Post x) { if (!saved.removeIf(s -> s.key.equals(x.key))) saved.add(0, x); save("saved", saved); }
    List<Post> load(String k) {
        List<Post> l = new ArrayList<>();
        try { JSONArray a = new JSONArray(p.getString(k, "[]")); for (int i = 0; i < a.length(); i++) { JSONObject o = a.getJSONObject(i); Post x = new Post(); x.site = o.getString("s"); x.key = x.url = o.getString("u"); x.title = o.getString("t"); x.time = o.optString("m"); x.comments = o.optInt("c"); x.ended = o.optBoolean("e"); l.add(x); } } catch (JSONException e) { l.clear(); }
        return l;
    }
    void save(String k, List<Post> l) {
        JSONArray a = new JSONArray();
        try { for (Post x : l) a.put(new JSONObject().put("s", x.site).put("u", x.url).put("t", x.title).put("m", x.time).put("c", x.comments).put("e", x.ended)); } catch (JSONException e) { return; }
        p.edit().putString(k, a.toString()).apply();
    }
}
