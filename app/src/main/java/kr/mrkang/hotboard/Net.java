package kr.mrkang.hotboard;
import java.io.*;
import java.net.*;
/** 목록 한 장만 받는다. 막힌 사이트는 우회하지 않고 실패로 알린다. */
public class Net {
    public static String get(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000);
        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) HotBoard/1.0 (personal reader)");
        c.setRequestProperty("Accept", "text/html,*/*;q=0.8"); c.setRequestProperty("Accept-Language", "ko-KR,ko;q=0.9");
        try {
            int code = c.getResponseCode(); if (code != 200) throw new IOException("응답 " + code);
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384];
            try (InputStream in = c.getInputStream()) { for (int n; (n = in.read(b)) > 0 && o.size() < 4_000_000; ) o.write(b, 0, n); }
            return Parser.decode(o.toByteArray(), c.getContentType());
        } finally { c.disconnect(); }
    }
}
