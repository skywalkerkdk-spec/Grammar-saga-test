package kr.mrkang.photocleaner;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.ExifInterface;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.system.Os;
import android.system.OsConstants;
import android.provider.MediaStore.Images.Media;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.PrintWriter;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class Scanner {
    interface Progress { void on(int done, int total); }

    volatile boolean stop;
    final AtomicInteger failed = new AtomicInteger();

    static List<Photo> query(Context c, long since, boolean trashed) {
        Bundle b = new Bundle();
        b.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, Media.DATE_ADDED + " ASC");
        if (trashed) b.putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_ONLY);
        List<Photo> out = new ArrayList<>();
        String[] cols = {Media._ID, Media.SIZE, Media.DATE_MODIFIED, Media.DATE_TAKEN, Media.WIDTH, Media.HEIGHT, Media.RELATIVE_PATH, Media.IS_FAVORITE, Media.DISPLAY_NAME};
        try (Cursor q = c.getContentResolver().query(Media.EXTERNAL_CONTENT_URI, cols, b, null)) {
            while (q != null && q.moveToNext()) {
                Photo p = new Photo();
                p.id = q.getLong(0); p.size = q.getLong(1); p.modified = q.getLong(2); p.taken = q.getLong(3);
                if (p.taken <= 0) { p.noTime = true; p.taken = nameTime(q.getString(8), p.modified * 1000); }
                p.w = q.getInt(4); p.h = q.getInt(5);
                if (q.getString(6) != null) p.path = q.getString(6);
                p.favorite = q.getInt(7) == 1;
                if (p.taken >= since) out.add(p);
            }
        }
        out.sort((x, y) -> Long.compare(x.taken, y.taken));
        return out;
    }

    List<Photo> scan(Context c, long since, Kept kept, Progress progress) throws InterruptedException {
        List<Photo> all = query(c, since, false);
        for (Photo p : all) p.kept = kept.has(false, p);
        File file = new File(c.getFilesDir(), "measured-v2.csv");
        Map<String, String> cache = load(file);
        ExecutorService pool = Executors.newFixedThreadPool(Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 2)));
        AtomicInteger done = new AtomicInteger();
        for (Photo p : all) pool.execute(() -> {
            if (stop) return;
            if (!Sorter.isShot(p) || p.favorite) {
                String key = p.id + "," + p.modified + "," + p.size, v = cache.get(key);
                if (v != null) p.r = parse(v);
                if (p.r == null) try {
                    p.r = measure(c, p);
                    if (p.r != null) cache.put(key, text(p.r)); else failed.incrementAndGet();
                } catch (Throwable e) { failed.incrementAndGet(); }
            }
            progress.on(done.incrementAndGet(), all.size());
        });
        pool.shutdown();
        int tick = 0;
        while (!pool.awaitTermination(1, TimeUnit.SECONDS)) if (++tick % 20 == 0) save(file, cache);
        save(file, cache);
        // 휴대폰을 바꾸며 옮긴 사진은 갤러리에 촬영 시각이 없을 수 있어, 사진 안에 적힌 시각을 쓴다
        for (Photo p : all) if (p.noTime && p.r != null && p.r.taken > 0) p.taken = p.r.taken;
        all.removeIf(p -> p.taken < since);
        all.sort((x, y) -> Long.compare(x.taken, y.taken));
        if (!stop) Sorter.sort(all);
        return all;
    }

    /** before보다 먼저 찍거나 저장한 사진 가운데 바코드·QR이 있는 것만 찾는다. */
    List<Photo> scanCodes(Context c, long before, Kept kept, Progress progress) throws InterruptedException {
        List<Photo> all = query(c, 0, false);
        all.removeIf(p -> p.favorite || p.taken >= before && !p.noTime || kept.has(true, p));
        File file = new File(c.getFilesDir(), "codes-v1.csv");
        Map<String, String> cache = load(file);
        ExecutorService pool = Executors.newFixedThreadPool(Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 2)));
        AtomicInteger done = new AtomicInteger();
        for (Photo p : all) pool.execute(() -> {
            if (stop) return;
            String key = p.id + "," + p.modified + "," + p.size, v = cache.get(key);
            try {
                if (v == null) { v = readCode(c, p); cache.put(key, v); }
                String[] a = v.split(",", 2);
                if (p.noTime && Long.parseLong(a[0]) > 0) p.taken = Long.parseLong(a[0]);
                p.code = a[1];
            } catch (Throwable e) { failed.incrementAndGet(); }
            progress.on(done.incrementAndGet(), all.size());
        });
        pool.shutdown();
        int tick = 0;
        while (!pool.awaitTermination(1, TimeUnit.SECONDS)) if (++tick % 20 == 0) save(file, cache);
        save(file, cache);
        all.removeIf(p -> p.code.isEmpty() || p.taken >= before);
        for (Photo p : all) p.cat = Photo.CODE;     // 돈이 될 수 있으므로 미리 체크하지 않는다
        all.sort((x, y) -> Long.compare(x.taken, y.taken));
        return all;
    }

    private static String readCode(Context c, Photo p) throws Exception {
        try (ParcelFileDescriptor fd = c.getContentResolver().openFileDescriptor(p.uri(), "r")) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFileDescriptor(fd.getFileDescriptor(), null, o);
            if (o.outWidth <= 0) throw new Exception("열 수 없음");
            int s = 1;     // 세로로 긴 쿠폰 그림도 바코드가 뭉개지지 않게 짧은 쪽을 기준으로 줄인다
            while (Math.min(o.outWidth, o.outHeight) / (s * 2) >= 800) s *= 2;
            while ((long) o.outWidth * o.outHeight / ((long) s * s) > 12_000_000L) s *= 2;
            o.inJustDecodeBounds = false; o.inSampleSize = s;
            Bitmap b = BitmapFactory.decodeFileDescriptor(fd.getFileDescriptor(), null, o);
            if (b == null) throw new Exception("열 수 없음");
            int w = b.getWidth(), h = b.getHeight();
            int[] px = new int[w * h];
            b.getPixels(px, 0, w, 0, 0, w, h);
            b.recycle();
            for (int i = 0; i < px.length; i++) if (px[i] >>> 24 == 0) px[i] = 0xFFFFFFFF;   // 투명 배경은 흰색으로
            return (p.noTime ? exifTime(fd) : 0) + "," + Codes.find(px, w, h);
        }
    }

    private static long exifTime(ParcelFileDescriptor fd) {
        try {
            Os.lseek(fd.getFileDescriptor(), 0, OsConstants.SEEK_SET);
            String t = new ExifInterface(fd.getFileDescriptor()).getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
            return t == null ? 0 : new SimpleDateFormat("yyyy:MM:dd HH:mm:ss", Locale.US).parse(t).getTime();
        } catch (Exception e) { return 0; }
    }

    private static final Pattern DAY = Pattern.compile("(?<!\\d)(20[012]\\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\\d|3[01])(?!\\d)");
    private static final Pattern MILLIS = Pattern.compile("(?<!\\d)(1[2-9]\\d{11})(?!\\d)");
    /** 캡처나 받은 그림은 촬영 시각이 없다. 파일 이름의 날짜가 더 오래됐으면 그것을 쓴다. */
    static long nameTime(String name, long modified) {
        if (name == null) return modified;
        try {
            Matcher m = MILLIS.matcher(name);
            if (m.find()) return Math.min(modified, Long.parseLong(m.group(1)));
            m = DAY.matcher(name);
            if (m.find()) {
                long t = new SimpleDateFormat("yyyyMMdd", Locale.US).parse(m.group(1) + m.group(2) + m.group(3)).getTime();
                if (modified - t > 86_400_000L) return t;
            }
        } catch (Exception ignored) { }
        return modified;
    }

    private static Analyzer.Result measure(Context c, Photo p) throws Exception {
        try (ParcelFileDescriptor fd = c.getContentResolver().openFileDescriptor(p.uri(), "r")) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFileDescriptor(fd.getFileDescriptor(), null, o);
            if (o.outWidth <= 0) return null;
            p.w = o.outWidth; p.h = o.outHeight;
            int s = 1;
            while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= Analyzer.LONG_SIDE) s *= 2;
            o.inJustDecodeBounds = false; o.inSampleSize = s;
            Bitmap b = BitmapFactory.decodeFileDescriptor(fd.getFileDescriptor(), null, o);
            if (b == null) return null;
            int w = b.getWidth(), h = b.getHeight();
            int[] px = new int[w * h];
            b.getPixels(px, 0, w, 0, 0, w, h);
            b.recycle();
            Analyzer.Result r = Analyzer.analyze(px, w, h);
            if (p.noTime) r.taken = exifTime(fd);
            return r;
        }
    }

    private static String text(Analyzer.Result r) {
        return r.blur + "," + r.detail + "," + r.p5 + "," + r.p50 + "," + r.p99 + "," + r.mean + "," + r.hash + "," + r.taken;
    }
    private static Analyzer.Result parse(String s) {
        try {
            String[] a = s.split(",");
            Analyzer.Result r = new Analyzer.Result();
            r.blur = Float.parseFloat(a[0]); r.detail = Float.parseFloat(a[1]); r.p5 = Float.parseFloat(a[2]);
            r.p50 = Float.parseFloat(a[3]); r.p99 = Float.parseFloat(a[4]); r.mean = Float.parseFloat(a[5]); r.hash = Long.parseLong(a[6]); r.taken = Long.parseLong(a[7]);
            return r;
        } catch (RuntimeException e) { return null; }
    }
    private static Map<String, String> load(File f) {
        Map<String, String> m = new ConcurrentHashMap<>();
        try (BufferedReader r = new BufferedReader(new FileReader(f))) {
            for (String s; (s = r.readLine()) != null; ) { int i = s.indexOf(';'); if (i > 0) m.put(s.substring(0, i), s.substring(i + 1)); }
        } catch (Exception ignored) { }
        return m;
    }
    private static void save(File f, Map<String, String> m) {
        File t = new File(f.getPath() + ".tmp");
        try (PrintWriter w = new PrintWriter(t)) { m.forEach((k, v) -> w.println(k + ";" + v)); }
        catch (Exception e) { return; }
        t.renameTo(f);
    }
}
