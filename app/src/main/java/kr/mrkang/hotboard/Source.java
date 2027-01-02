package kr.mrkang.hotboard;
import java.util.regex.Pattern;
/** 읽어 올 게시판 하나. link: 글 주소를 알아보는 규칙(마지막 괄호가 글 번호), view: 글을 열 주소. */
public class Source {
    public final String id, name, list, view; public final int color, minComments; public final boolean deal; public final Pattern link;
    Source(String id, String name, int color, boolean deal, int min, String list, String link, String view) {
        this.id = id; this.name = name; this.color = color; this.deal = deal; this.minComments = min; this.list = list; this.link = Pattern.compile(link); this.view = view;
    }
    public static final Source[] ALL = {
        new Source("ppom", "뽐뿌", 0xFF4A7FB5, false, 0, "https://www.ppomppu.co.kr/hot.php", "view\\.php\\?id=(\\w+)&no=(\\d+)", "https://www.ppomppu.co.kr/zboard/view.php?id=$1&no=$2"),
        new Source("ruli", "루리웹", 0xFF2B6CD4, false, 0, "https://bbs.ruliweb.com/best", "/best/board/(\\d+)/read/(\\d+)", "https://bbs.ruliweb.com/best/board/$1/read/$2"),
        new Source("clien", "클리앙", 0xFF5A7391, false, 5, "https://www.clien.net/service/", "/service/board/(park|news)/(\\d+)", "https://www.clien.net/service/board/$1/$2"),
        new Source("bobae", "보배드림", 0xFFC0782A, false, 0, "https://www.bobaedream.co.kr/list?code=best", "/view\\?code=best&No=(\\d+)", "https://www.bobaedream.co.kr/view?code=best&No=$1"),
        new Source("theqoo", "더쿠", 0xFF7A5BB0, false, 0, "https://theqoo.net/hot", "/hot/(\\d+)", "https://theqoo.net/hot/$1"),
        new Source("toh", "오늘의유머", 0xFF3E8E6B, false, 0, "https://www.todayhumor.co.kr/board/list.php?table=bestofbest", "view\\.php\\?table=bestofbest&s_no=(\\d+)", "https://www.todayhumor.co.kr/board/view.php?table=bestofbest&s_no=$1"),
        new Source("dc", "디시 실베", 0xFF3B4890, false, 0, "https://gall.dcinside.com/board/lists/?id=dcbest", "/board/view/\\?id=dcbest&no=(\\d+)", "https://gall.dcinside.com/board/view/?id=dcbest&no=$1"),
        new Source("dppom", "뽐뿌", 0xFF4A7FB5, true, 0, "https://www.ppomppu.co.kr/zboard/zboard.php?id=ppomppu", "view\\.php\\?id=ppomppu&(?:\\w+=[^&]*&)*no=(\\d+)", "https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=$1"),
        new Source("dppom4", "뽐뿌 해외", 0xFF6C8FB0, true, 0, "https://www.ppomppu.co.kr/zboard/zboard.php?id=ppomppu4", "view\\.php\\?id=ppomppu4&(?:\\w+=[^&]*&)*no=(\\d+)", "https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu4&no=$1"),
        new Source("druli", "루리웹", 0xFF2B6CD4, true, 0, "https://bbs.ruliweb.com/market/board/1020", "/market/board/1020/read/(\\d+)", "https://bbs.ruliweb.com/market/board/1020/read/$1"),
        new Source("dqz", "퀘이사존", 0xFFD0632B, true, 0, "https://quasarzone.com/bbs/qb_saleinfo", "/bbs/qb_saleinfo/views/(\\d+)", "https://quasarzone.com/bbs/qb_saleinfo/views/$1"),
        new Source("dclien", "클리앙", 0xFF5A7391, true, 0, "https://www.clien.net/service/board/jirum", "/service/board/jirum/(\\d+)", "https://www.clien.net/service/board/jirum/$1"),
    };
    /** 자동으로 읽는 것을 막아 둔 곳. 바로가기만 둔다. */
    public static final String[][] LINKS = {{"에펨코리아", "https://www.fmkorea.com/best"}, {"다모앙", "https://damoang.net"}, {"82쿡", "https://www.82cook.com"}};
}
