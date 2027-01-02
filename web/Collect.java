import kr.mrkang.hotboard.*; import java.nio.file.*; import java.util.*; import java.util.regex.*; import java.time.*;
/** 목록을 모아 data.json으로 쓴다. 못 읽은 곳은 지난 목록을 그대로 두고 표시만 남긴다. */
public class Collect {
    /** 2027-01-02 확인: GitHub에서의 접속을 거부한 곳. 요청하지 않고 바로가기만 둔다. */
    static final Set<String> BLOCKED = Set.of("ppom", "ruli", "toh", "dppom", "dppom4", "druli", "dqz");
    /** 뒤 페이지까지 읽는 곳 */
    static final Map<String, Integer> PAGES = Map.of("bobae", 3, "theqoo", 4, "dc", 2);
    /** 뒤 페이지 수집을 막은 곳은 지난번에 모은 글을 이 시간(시) 동안 이어서 보여 준다. */
    static final Map<String, Integer> KEEP = Map.of("clien", 48, "dclien", 168);
    static void keep(Path f, List<Post> l, Set<String> seen, Map<String, Long> first, long now, int hours) throws Exception {
        if (!Files.exists(f)) return;
        Matcher m = Pattern.compile("\\{\"t\":\"((?:[^\"\\\\]|\\\\.)*)\",\"u\":\"([^\"]*)\",\"c\":(\\d+),\"m\":\"([^\"]*)\",\"e\":(true|false)(?:,\"f\":(\\d+))?\\}").matcher(Files.readString(f));
        ZoneId z = ZoneId.of("Asia/Seoul"); LocalDate today = Instant.ofEpochMilli(now).atZone(z).toLocalDate();
        while (m.find()) {
            long t = m.group(6) == null ? now : Long.parseLong(m.group(6)); first.put(m.group(2), t);
            if (now - t > hours * 3600_000L || l.size() >= 120 || !seen.add(m.group(2))) continue;
            Post p = new Post(); p.title = m.group(1).replaceAll("\\\\(.)", "$1"); p.url = m.group(2); p.comments = Integer.parseInt(m.group(3)); p.time = m.group(4); p.ended = m.group(5).equals("true");
            LocalDate d = Instant.ofEpochMilli(t).atZone(z).toLocalDate(); if (p.time.contains(":") && !d.equals(today)) p.time = String.format("%02d-%02d", d.getMonthValue(), d.getDayOfMonth());
            l.add(p);
        }
    }
    static String q(String s) { StringBuilder b = new StringBuilder("\""); for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32 || c == '\u2028' || c == '\u2029') b.append(' '); else b.append(c); } return b.append('"').toString(); }
    public static void main(String[] a) throws Exception {
        Path dir = Paths.get(a[0]); Files.createDirectories(dir); long now = System.currentTimeMillis(); int good = 0;
        for (Source s : Source.ALL) {
            if (BLOCKED.contains(s.id)) continue;
            try {
                List<Post> l = new ArrayList<>(); Set<String> seen = new HashSet<>();
                for (int n = 1; n <= PAGES.getOrDefault(s.id, 1); n++) {
                    if (n > 1) Thread.sleep(1500);
                    try { for (Post p : Parser.parse(s, Net.get(n == 1 ? s.list : s.list + (s.list.contains("?") ? "&" : "?") + "page=" + n))) if (seen.add(p.url)) l.add(p); }
                    catch (Exception e) { if (n == 1) throw e; System.out.println("     " + s.id + " " + n + "쪽 " + e); break; }
                }
                if (l.isEmpty()) throw new Exception("목록 없음");
                Map<String, Long> first = new HashMap<>(); int fresh = l.size();
                if (KEEP.containsKey(s.id)) keep(dir.resolve(s.id + ".json"), l, seen, first, now, KEEP.get(s.id));
                StringBuilder b = new StringBuilder("{\"at\":" + now + ",\"posts\":[");
                for (int i = 0; i < l.size(); i++) { Post p = l.get(i); if (i > 0) b.append(",\n"); b.append("{\"t\":" + q(p.title) + ",\"u\":" + q(p.url) + ",\"c\":" + p.comments + ",\"m\":" + q(p.time) + ",\"e\":" + p.ended + (KEEP.containsKey(s.id) ? ",\"f\":" + first.getOrDefault(p.url, now) : "") + "}"); }
                Files.writeString(dir.resolve(s.id + ".json"), b.append("]}")); good++; System.out.println("OK   " + s.id + " " + l.size() + " (새로 읽음 " + fresh + ")");
            } catch (Exception e) { System.out.println("FAIL " + s.id + " " + e); }
            Thread.sleep(1000);
        }
        StringBuilder o = new StringBuilder("{\"at\":" + now + ",\"sites\":[");
        for (int i = 0; i < Source.ALL.length; i++) { Source s = Source.ALL[i]; Path f = dir.resolve(s.id + ".json"); String d = Files.exists(f) ? Files.readString(f) : "{\"at\":0,\"posts\":[]}";
            o.append(i > 0 ? "," : "").append("{\"id\":" + q(s.id) + ",\"name\":" + q(s.name) + ",\"color\":" + q(String.format("#%06X", s.color & 0xFFFFFF)) + ",\"deal\":" + s.deal + ",\"link\":" + q(BLOCKED.contains(s.id) ? s.list : "") + ",\"data\":" + d + "}"); }
        Files.writeString(dir.resolve("data.json"), o.append("]}")); if (good == 0) System.exit(1);
    }
}
