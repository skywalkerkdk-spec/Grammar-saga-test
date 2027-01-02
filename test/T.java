import kr.mrkang.hotboard.*; import java.util.*;
public class T { static void ok(boolean c, String m){ System.out.println((c?"OK   ":"FAIL ")+m); if(!c) System.exit(1);} 
 static Source s(String id){ for(Source x:Source.ALL) if(x.id.equals(id)) return x; return null; }
 public static void main(String[] z) throws Exception {
  List<Post> p=Parser.parse(s("dppom"),"<tr class=\"baseNotice\"><td>공지</td><td><a href='view.php?id=ppomppu&no=1'>규칙</a></td></tr><tr><td><a href=\"view.php?id=ppomppu&page=1&divpage=99&no=700\"><img></a></td><td><a class='t' href=\"view.php?id=ppomppu&amp;page=1&amp;divpage=99&amp;no=700\"><span>[쿠팡] 생수 2L &amp; 컵 (9,900원/무료)</span></a> <span class=\"list_comment2\"><span>27</span></span></td><td>18:20:11</td><td>4 - 0</td><td>3021</td></tr><tr><td><a href=\"view.php?id=ppomppu&page=1&no=701\"><span class=\"end2\">[11번가] 라면 (5,000원)</span></a></td><td>17:01:02</td><td>999</td></tr><a href=\"view.php?id=ppomppu4&page=1&no=5\">해외글</a>");
  ok(p.size()==2,"공지·다른 게시판 제외 "+p.size()); ok(p.get(0).title.equals("[쿠팡] 생수 2L & 컵 (9,900원/무료)"),p.get(0).title); ok(p.get(0).comments==27&&p.get(0).time.equals("18:20"),"댓글·시간"); ok(!p.get(0).ended&&p.get(1).ended,"종료 표시"); ok(p.get(1).comments==0,"조회수를 댓글로 착각하지 않음"); ok(p.get(0).url.endsWith("?id=ppomppu&no=700"),p.get(0).url);
  p=Parser.parse(s("clien"),"<div class=\"list_item\"><a href=\"/service/board/park/11\"><span>모공</span> <span>제목 하나</span></a><a href=\"/service/board/park/11#comment-point\"><span>13</span></a></div><div class=\"list_item\"><a href=\"/service/board/park/12\">조용한 글</a></div>");
  ok(p.size()==1&&p.get(0).title.equals("제목 하나")&&p.get(0).comments==13,"클리앙 댓글 10개 이상만");
  p=Parser.parse(s("ruli"),"<tr><td><a href=\"https://bbs.ruliweb.com/best/board/300143/read/77?m=all\">유머 글 <span class=\"num_reply\">(45)</span></a></td><td>12:03</td></tr>");
  ok(p.size()==1&&p.get(0).comments==45&&p.get(0).title.equals("유머 글")&&p.get(0).url.endsWith("300143/read/77"),"루리웹");
  p=Parser.parse(s("theqoo"),"<table><tr class=\"notice\"><td><a href=\"/hot/1\">공지글</a></td></tr><tr><td><a href=\"/hot/22\">더쿠 글 2026</a><a href=\"/hot/22#22_comment\" class=\"replyNum\">311</a></td><td>18:55</td></tr></table>");
  ok(p.size()==1&&p.get(0).comments==311,"더쿠"); ok(Parser.decode("<meta charset=euc-kr>한글".getBytes("MS949"),"text/html").endsWith("한글"),"한글 깨짐 없음");
  System.out.println("ALL PASS"); } }
