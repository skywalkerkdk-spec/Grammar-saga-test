package kr.mrkang.hotboard;
import java.nio.charset.Charset;
import java.util.*;
import java.util.regex.*;
/** 목록 화면에서 글 주소·제목·댓글 수·시간을 뽑는다. 화면 꾸밈이 조금 바뀌어도 주소 규칙이 같으면 계속 동작한다. */
public class Parser {
    static final Pattern A = Pattern.compile("<a\\b([^>]*)>(.*?)</a>", Pattern.DOTALL | Pattern.CASE_INSENSITIVE);
    static final Pattern HREF = Pattern.compile("href\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", Pattern.CASE_INSENSITIVE);
    static final Pattern NUM = Pattern.compile("[\\[(]?\\s*([\\d,]{1,7})\\s*[\\])]?");
    static final Pattern TAIL = Pattern.compile("^(.+?)\\s*[\\[(](\\d{1,5})[\\])]$", Pattern.DOTALL);
    static final Pattern ROW = Pattern.compile("<tr\\b|<li\\b|<div[^>]*class=\"[^\"]*\\blist_item\\b", Pattern.CASE_INSENSITIVE);
    static final Pattern CELL = Pattern.compile("</?(?:td|tr|li|a)\\b", Pattern.CASE_INSENSITIVE);
    static final Pattern TIME = Pattern.compile("(?<![\\d:])(\\d{1,2}:\\d{2})(?::\\d{2})?(?![\\d:])");
    static final Pattern NOTICE = Pattern.compile("class=\"[^\"]*\\bnotice|>\\s*공지\\s*<|>\\s*AD\\s*<|알리정보", Pattern.CASE_INSENSITIVE);
    static final Pattern ENDED = Pattern.compile("class=\"?[^\"<>]*\\bend2\\b|>\\s*(?:품절|종료|판매종료)\\s*<|\\[(?:품절|종료)\\]");

    public static String decode(byte[] b, String type) {
        Pattern p = Pattern.compile("charset\\s*=\\s*[\"']?([\\w-]+)", Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(type == null ? "" : type);
        String cs = m.find() ? m.group(1) : null;
        if (cs == null) { m = p.matcher(new String(b, 0, Math.min(b.length, 3000), java.nio.charset.StandardCharsets.ISO_8859_1)); cs = m.find() ? m.group(1) : "UTF-8"; }
        if (cs.toLowerCase(Locale.ROOT).matches("euc-?kr|ks_c_5601.*")) cs = "MS949";
        try { return new String(b, Charset.forName(cs)); } catch (Exception e) { try { return new String(b, Charset.forName("EUC-KR")); } catch (Exception x) { return new String(b); } }
    }
    static String text(String h) { return unescape(h.replaceAll("(?s)<[^>]*>", " ")).replaceAll("[\\s\\u00a0]+", " ").trim(); }
    static String unescape(String s) {
        Matcher m = Pattern.compile("&#(x?)([0-9a-fA-F]{1,6});").matcher(s); StringBuffer o = new StringBuffer();
        while (m.find()) { String r; try { r = new String(Character.toChars(Integer.parseInt(m.group(2), m.group(1).isEmpty() ? 10 : 16))); } catch (Exception e) { r = ""; } m.appendReplacement(o, Matcher.quoteReplacement(r)); }
        return m.appendTail(o).toString().replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&nbsp;", " ").replace("&hellip;", "…").replace("&middot;", "·").replace("&amp;", "&");
    }
    static int num(String s) { Matcher m = NUM.matcher(s); return m.matches() ? Integer.parseInt(m.group(1).replace(",", "")) : -1; }

    public static List<Post> parse(Source src, String html) {
        html = html.replaceAll("(?is)<script\\b.*?</script>|<style\\b.*?</style>|<!--.*?-->", "");
        List<Integer> rows = new ArrayList<>(); Matcher r = ROW.matcher(html); while (r.find()) rows.add(r.start());
        Map<String, Post> all = new LinkedHashMap<>(); Set<String> skip = new HashSet<>();
        Matcher a = A.matcher(html);
        while (a.find()) {
            Matcher h = HREF.matcher(a.group(1)); if (!h.find()) continue;
            String href = unescape(h.group(1) != null ? h.group(1) : h.group(2) != null ? h.group(2) : h.group(3));
            Matcher l = src.link.matcher(href); if (!l.find()) continue;
            StringBuilder url = new StringBuilder(src.view); for (int i = l.groupCount(); i > 0; i--) { int p = url.indexOf("$" + i); url.replace(p, p + 2, l.group(i)); }
            String key = url.toString(); if (skip.contains(key)) continue;
            int i = Collections.binarySearch(rows, a.start()); if (i < 0) i = -i - 2;
            int s = i >= 0 ? rows.get(i) : a.start(), e = i + 1 < rows.size() ? rows.get(i + 1) : Math.min(html.length(), a.end() + 1500);
            if (a.start() - s > 8000) s = a.start(); if (e - a.end() > 8000) e = a.end() + 1500;
            String row = html.substring(s, e);
            if (NOTICE.matcher(row).find()) { skip.add(key); all.remove(key); continue; }
            Post p = all.get(key); if (p == null) { p = new Post(); p.site = src.id; p.key = key; p.url = key; p.title = ""; all.put(key, p); }
            String t = text(a.group(2)); int n = num(t);
            if (n >= 0) { if (href.contains("#") || t.startsWith("[") || t.startsWith("(") || !p.title.isEmpty()) p.comments = Math.max(p.comments, n); continue; }
            Matcher tail = TAIL.matcher(t); if (tail.matches()) { t = tail.group(1); p.comments = Math.max(p.comments, Integer.parseInt(tail.group(2))); }
            if (src.id.equals("clien")) t = t.replaceFirst("^(?:모공|새소식)\\s+", "");
            if (t.length() <= p.title.length()) continue;
            p.title = t;
            // 제목 바로 뒤, 같은 칸 안에 붙은 숫자는 댓글 수
            String after = html.substring(a.end(), Math.min(html.length(), a.end() + 500)); Matcher c = CELL.matcher(after); if (c.find()) after = after.substring(0, c.start());
            Matcher f = Pattern.compile("^[\\[(]?\\s*(\\d{1,5})\\b").matcher(text(after.replaceAll("<[^>]*$", ""))); if (f.find()) p.comments = Math.max(p.comments, Integer.parseInt(f.group(1)));
            Matcher tm = TIME.matcher(text(row).replace(t, " ")); if (tm.find()) p.time = tm.group(1);
            Matcher dt = Pattern.compile("(20\\d\\d)-(\\d\\d-\\d\\d) \\d{1,2}:\\d{2}").matcher(text(row)); // 오늘 글이 아니면 시간 대신 날짜
            if (dt.find() && !java.time.LocalDate.now(java.time.ZoneId.of("Asia/Seoul")).toString().equals(dt.group(1) + "-" + dt.group(2))) p.time = dt.group(2);
            p.ended = ENDED.matcher(row).find();
        }
        List<Post> out = new ArrayList<>();
        for (Post p : all.values()) if (p.title.length() > 1 && p.comments >= src.minComments) out.add(p);
        return out.size() > 100 ? new ArrayList<>(out.subList(0, 100)) : out;
    }
    /** 사이트마다 1위끼리, 2위끼리 번갈아 섞는다. */
    public static List<Post> mix(List<List<Post>> lists) {
        List<Post> o = new ArrayList<>(); for (int i = 0, more = 1; more > 0; i++) { more = 0; for (List<Post> l : lists) if (i < l.size()) { o.add(l.get(i)); more = 1; } } return o;
    }
}
