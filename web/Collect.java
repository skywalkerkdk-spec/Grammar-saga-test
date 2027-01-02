import kr.mrkang.hotboard.*; import java.nio.file.*; import java.util.*;
/** 목록을 모아 data.json으로 쓴다. 못 읽은 곳은 지난 목록을 그대로 두고 표시만 남긴다. */
public class Collect {
    static String q(String s) { StringBuilder b = new StringBuilder("\""); for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32 || c == '\u2028' || c == '\u2029') b.append(' '); else b.append(c); } return b.append('"').toString(); }
    public static void main(String[] a) throws Exception {
        Path dir = Paths.get(a[0]); Files.createDirectories(dir); long now = System.currentTimeMillis(); int good = 0;
        for (Source s : Source.ALL) {
            try {
                List<Post> l = Parser.parse(s, Net.get(s.list)); if (l.isEmpty()) throw new Exception("목록 없음");
                StringBuilder b = new StringBuilder("{\"at\":" + now + ",\"posts\":[");
                for (int i = 0; i < l.size(); i++) { Post p = l.get(i); if (i > 0) b.append(",\n"); b.append("{\"t\":" + q(p.title) + ",\"u\":" + q(p.url) + ",\"c\":" + p.comments + ",\"m\":" + q(p.time) + ",\"e\":" + p.ended + "}"); }
                Files.writeString(dir.resolve(s.id + ".json"), b.append("]}")); good++; System.out.println("OK   " + s.id + " " + l.size());
            } catch (Exception e) { System.out.println("FAIL " + s.id + " " + e); }
            Thread.sleep(1000);
        }
        StringBuilder o = new StringBuilder("{\"at\":" + now + ",\"sites\":[");
        for (int i = 0; i < Source.ALL.length; i++) { Source s = Source.ALL[i]; Path f = dir.resolve(s.id + ".json"); String d = Files.exists(f) ? Files.readString(f) : "{\"at\":0,\"posts\":[]}";
            o.append(i > 0 ? "," : "").append("{\"id\":" + q(s.id) + ",\"name\":" + q(s.name) + ",\"color\":" + q(String.format("#%06X", s.color & 0xFFFFFF)) + ",\"deal\":" + s.deal + ",\"data\":" + d + "}"); }
        Files.writeString(dir.resolve("data.json"), o.append("]}")); if (good == 0) System.exit(1);
    }
}
