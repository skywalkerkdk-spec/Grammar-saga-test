import kr.mrkang.hotboard.*; import java.util.*;
/** 실제 사이트에서 몇 건 읽히는지만 센다. 글 내용은 남기지 않는다. */
public class Live { public static void main(String[] a) { for (Source s : Source.ALL) try { String h = Net.get(s.list); List<Post> p = Parser.parse(s, h); int c = 0, t = 0, L = 0; for (Post x : p) { if (x.comments > 0) c++; if (!x.time.isEmpty()) t++; L += x.title.length(); } System.out.println(s.id + " html=" + h.length() + " 글=" + p.size() + " 댓글있음=" + c + " 시간있음=" + t + " 제목평균=" + (p.isEmpty() ? 0 : L / p.size())); } catch (Exception e) { System.out.println(s.id + " 실패 " + e); } } }
