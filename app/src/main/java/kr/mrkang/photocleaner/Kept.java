package kr.mrkang.photocleaner;

import android.content.Context;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.PrintWriter;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

/** 사용자가 남기기로 한 사진 목록. 사진 자체는 건드리지 않는다. 일반 찾기(G)와 바코드 찾기(B)를 따로 기억한다. */
final class Kept {
    private final File file;
    private final Set<String> set = new HashSet<>();

    Kept(Context c) {
        file = new File(c.getFilesDir(), "kept.txt");
        try (BufferedReader r = new BufferedReader(new FileReader(file))) {
            for (String s; (s = r.readLine()) != null; ) if (!s.isEmpty()) set.add(s);
        } catch (Exception ignored) { }
    }
    private static String key(boolean code, Photo p) { return (code ? "B" : "G") + p.id + "," + p.size; }
    synchronized boolean has(boolean code, Photo p) { return set.contains(key(code, p)); }
    synchronized boolean any() { return !set.isEmpty(); }
    synchronized boolean add(boolean code, Collection<Photo> l) { for (Photo p : l) set.add(key(code, p)); return save(); }
    synchronized boolean remove(Collection<Photo> l) { for (Photo p : l) { set.remove(key(true, p)); set.remove(key(false, p)); } return save(); }
    private boolean save() {
        File t = new File(file.getPath() + ".tmp");
        try (PrintWriter w = new PrintWriter(t)) { for (String s : set) w.println(s); if (w.checkError()) return false; }
        catch (Exception e) { return false; }
        return t.renameTo(file);
    }
}
