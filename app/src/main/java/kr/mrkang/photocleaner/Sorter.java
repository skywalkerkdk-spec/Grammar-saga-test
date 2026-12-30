package kr.mrkang.photocleaner;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** 잰 값을 보고 후보 묶음을 정한다. */
final class Sorter {
    static final float VERY_BLUR = .55f, BIT_BLUR = .45f;

    static boolean isShot(Photo p) {
        String s = p.path.toLowerCase(Locale.ROOT);
        return s.contains("screenshot") || s.contains("스크린샷") || s.contains("captures/");
    }

    /** photos는 찍은 시각 순서여야 한다. */
    static void sort(List<Photo> photos) {
        List<Photo> rest = new ArrayList<>();
        for (Photo p : photos) {
            p.cat = Photo.NONE; p.checked = false; p.best = false; p.group = 0;
            if (p.favorite || p.kept) { if (p.r != null) rest.add(p); continue; }   // 즐겨찾기와 남기기로 한 사진은 후보로 올리지 않는다
            if (isShot(p)) { p.cat = Photo.SHOT; continue; }
            Analyzer.Result r = p.r;
            if (r == null) continue;
            if (r.p99 < 55 || r.p5 > 225 && r.detail < .05f) { p.cat = Photo.LIGHT; p.checked = true; }
            else if (r.p99 - r.p5 < 28) { p.cat = Photo.WRONG; p.checked = true; }
            else if (r.detail < .02f && r.p99 - r.p5 < 90) { p.cat = Photo.WRONG; p.checked = false; }
            else if (Math.max(p.w, p.h) >= 700 && r.blur >= BIT_BLUR) { p.cat = Photo.BLUR; p.checked = r.blur >= VERY_BLUR; }
            else rest.add(p);
        }
        int[] parent = new int[rest.size()];
        for (int i = 0; i < parent.length; i++) parent[i] = i;
        Map<String, Integer> same = new HashMap<>();
        for (int i = 0; i < parent.length; i++) {
            Photo p = rest.get(i);
            for (int j = i - 1; j >= 0 && j >= i - 30; j--) {
                Photo q = rest.get(j);
                if (p.taken - q.taken <= 10_000 && Long.bitCount(p.r.hash ^ q.r.hash) <= 13
                        && Math.abs(p.r.mean - q.r.mean) < 25) join(parent, i, j);
            }
            Integer k = same.putIfAbsent(p.size + "/" + p.w + "/" + p.h + "/" + p.r.hash, i);
            if (k != null) join(parent, i, k);
        }
        Map<Integer, List<Photo>> groups = new HashMap<>();
        for (int i = 0; i < parent.length; i++) groups.computeIfAbsent(root(parent, i), x -> new ArrayList<>()).add(rest.get(i));
        int no = 0;
        for (List<Photo> g : groups.values()) {
            if (g.size() < 2) continue;
            boolean any = false;
            for (Photo p : g) any |= !p.favorite && !p.kept;
            if (!any) continue;
            no++;
            Photo best = null;
            for (Photo p : g) { if (best == null || score(p) > score(best)) best = p; }
            for (Photo p : g) {
                p.cat = Photo.SIMILAR; p.group = no;
                p.best = p == best || p.favorite || p.kept;
                p.checked = !p.best;
            }
        }
    }

    private static float score(Photo p) {
        return (p.favorite || p.kept ? 10 : 0) - (p.r.blur < 0 ? 1 : p.r.blur) + Math.min(1, p.w * (float) p.h / 5e7f) * .1f;
    }
    private static int root(int[] a, int i) { while (a[i] != i) i = a[i] = a[a[i]]; return i; }
    private static void join(int[] a, int i, int j) { int x = root(a, i), y = root(a, j); a[Math.max(x, y)] = Math.min(x, y); }
}
