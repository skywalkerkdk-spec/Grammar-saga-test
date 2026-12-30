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

final class Scanner {
    interface Progress { void on(int done, int total); }

    volatile boolean stop;
    final AtomicInteger failed = new AtomicInteger();

    static List<Photo> query(Context c, long since, boolean trashed) {
        Bundle b = new Bundle();
        b.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, Media.DATE_ADDED + " ASC");
        if (trashed) b.putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_ONLY);
        List<Photo> out = new ArrayList<>();
        String[] cols = {Media._ID, Media.SIZE, Media.DATE_MODIFIED, Media.DATE_TAKEN, Media.WIDTH, Media.HEIGHT, Media.RELATIVE_PATH, Media.IS_FAVORITE};
        try (Cursor q = c.getContentResolver().query(Media.EXTERNAL_CONTENT_URI, cols, b, null)) {
            while (q != null && q.moveToNext()) {
                Photo p = new Photo();
                p.id = q.getLong(0); p.size = q.getLong(1); p.modified = q.getLong(2); p.taken = q.getLong(3);
                if (p.taken <= 0) { p.noTime = true; p.taken = p.modified * 1000; }
                p.w = q.getInt(4); p.h = q.getInt(5);
                if (q.getString(6) != null) p.path = q.getString(6);
                p.favorite = q.getInt(7) == 1;
                if (p.taken >= since) out.add(p);
            }
        }
        out.sort((x, y) -> Long.compare(x.taken, y.taken));
        return out;
    }

    List<Photo> scan(Context c, long since, Progress progress) throws InterruptedException {
        List<Photo> all = query(c, since, false);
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
        all.sort((x, y) -> Long.compare(x.taken, y.taken));
        if (!stop) Sorter.sort(all);
        return all;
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
            if (p.noTime) try {
                Os.lseek(fd.getFileDescriptor(), 0, OsConstants.SEEK_SET);
                String t = new ExifInterface(fd.getFileDescriptor()).getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                if (t != null) r.taken = new SimpleDateFormat("yyyy:MM:dd HH:mm:ss", Locale.US).parse(t).getTime();
            } catch (Exception ignored) { }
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
