package kr.mrkang.photocleaner;

import java.util.Arrays;

/** 사진 한 장의 품질을 재는 순수 계산 코드. 안드로이드 기능을 쓰지 않는다. */
public final class Analyzer {
    static final int LONG_SIDE = 800;

    public static final class Result {
        /** 0(선명)~1(흐림). 무늬가 거의 없어 잴 수 없으면 -1 */
        public float blur;
        /** 무늬가 있는 칸의 비율 */
        public float detail;
        public float p5, p50, p99, mean;
        public long hash;
        /** 사진 안에 적힌 촬영 시각. 갤러리에 시각이 있으면 0 */
        public long taken;
    }

    public static Result analyze(int[] argb, int w, int h) {
        float scale = Math.max(1f, Math.max(w, h) / (float) LONG_SIDE);
        int W = Math.max(16, Math.round(w / scale)), H = Math.max(16, Math.round(h / scale));
        float[] g = shrink(argb, w, h, W, H);
        Result r = new Result();

        int[] hist = new int[256];
        double sum = 0;
        for (float v : g) { hist[Math.min(255, Math.max(0, (int) v))]++; sum += v; }
        r.mean = (float) (sum / g.length);
        r.p5 = pct(hist, g.length, .05f);
        r.p50 = pct(hist, g.length, .5f);
        r.p99 = pct(hist, g.length, .99f);

        // 칸별로 흐림 정도를 재고, 가장 선명한 쪽 칸을 대표값으로 쓴다.
        // 배경만 흐린 인물 사진은 얼굴 칸이 선명하므로 걸리지 않는다.
        int nx = W >= H ? 10 : 8, ny = W >= H ? 8 : 10;
        float[] bx = blurH(g, W, H), by = blurV(g, W, H);
        float[] tiles = new float[nx * ny], hs = new float[nx * ny], vs = new float[nx * ny];
        int n = 0, nh = 0, nv = 0;
        for (int ty = 0; ty < ny; ty++) for (int tx = 0; tx < nx; tx++) {
            int x0 = Math.max(6, tx * W / nx), x1 = Math.min(W - 6, (tx + 1) * W / nx);
            int y0 = Math.max(6, ty * H / ny), y1 = Math.min(H - 6, (ty + 1) * H / ny);
            double dx = 0, vx = 0, dy = 0, vy = 0; int c = 0;
            for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) {
                int i = y * W + x;
                float a = Math.abs(g[i] - g[i - 1]), b = Math.abs(bx[i] - bx[i - 1]);
                dx += a; vx += Math.max(0, a - b);
                a = Math.abs(g[i] - g[i - W]); b = Math.abs(by[i] - by[i - W]);
                dy += a; vy += Math.max(0, a - b);
                c++;
            }
            if (c == 0) continue;
            float t = -1;
            if (dx / c > 1.6) { t = (float) (1 - vx / dx); hs[nh++] = t; }
            if (dy / c > 1.6) { float q = (float) (1 - vy / dy); vs[nv++] = q; t = Math.max(t, q); }
            if (t >= 0) tiles[n++] = t;
        }
        r.detail = n / (float) (nx * ny);
        if (n < 3) r.blur = -1;
        else {
            r.blur = low(tiles, n);
            // 손떨림은 한 방향만 흐려진다. 가로·세로를 따로 재서 더 흐린 쪽을 본다.
            if (nh >= 8 && nv >= 8) r.blur = Math.max(r.blur, Math.max(low(hs, nh), low(vs, nv)));
        }

        float[] s = resizeGray(g, W, H, 9, 8);
        long hash = 0;
        for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++)
            hash = (hash << 1) | (s[y * 9 + x] > s[y * 9 + x + 1] ? 1 : 0);
        r.hash = hash;
        return r;
    }

    private static float low(float[] a, int n) {
        Arrays.sort(a, 0, n);
        return a[Math.min(n - 1, Math.max(1, n / 8))];
    }

    private static float pct(int[] hist, int n, float p) {
        long need = (long) (n * p), c = 0;
        for (int i = 0; i < 256; i++) { c += hist[i]; if (c > need) return i; }
        return 255;
    }

    private static float[] shrink(int[] p, int w, int h, int W, int H) {
        float[] g = new float[w * h];
        for (int i = 0; i < g.length; i++) {
            int c = p[i];
            g[i] = .299f * ((c >> 16) & 255) + .587f * ((c >> 8) & 255) + .114f * (c & 255);
        }
        return W == w && H == h ? g : resizeGray(g, w, h, W, H);
    }

    /** 넓이 평균 축소 */
    static float[] resizeGray(float[] g, int w, int h, int W, int H) {
        float[] o = new float[W * H];
        for (int y = 0; y < H; y++) {
            int y0 = (int) ((long) y * h / H), y1 = Math.max(y0 + 1, (int) ((long) (y + 1) * h / H));
            for (int x = 0; x < W; x++) {
                int x0 = (int) ((long) x * w / W), x1 = Math.max(x0 + 1, (int) ((long) (x + 1) * w / W));
                float s = 0;
                for (int j = y0; j < y1; j++) for (int i = x0; i < x1; i++) s += g[j * w + i];
                o[y * W + x] = s / ((y1 - y0) * (x1 - x0));
            }
        }
        return o;
    }

    private static float[] blurH(float[] g, int W, int H) {
        float[] o = g.clone();
        for (int y = 0; y < H; y++) for (int x = 4; x < W - 4; x++) {
            float s = 0; int i = y * W + x;
            for (int k = -4; k <= 4; k++) s += g[i + k];
            o[i] = s / 9;
        }
        return o;
    }

    private static float[] blurV(float[] g, int W, int H) {
        float[] o = g.clone();
        for (int y = 4; y < H - 4; y++) for (int x = 0; x < W; x++) {
            float s = 0; int i = y * W + x;
            for (int k = -4; k <= 4; k++) s += g[i + k * W];
            o[i] = s / 9;
        }
        return o;
    }
}
