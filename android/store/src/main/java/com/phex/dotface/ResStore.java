package com.phex.dotface;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Predicate;

/**
 * What Pointella Assets keeps (docs/assets-app.md): each big file once, under
 * its SHA-256 (files/res/<hash>), and for each of our apps the list of what it
 * needs (files/needs/<package>). A file no app needs any more goes a week after
 * it was last read, or at once when the person says so.
 */
final class ResStore {
    static final long REST = 7 * 24 * 3600_000L, BIGGEST = 400_000_000L; // times and sizes chosen while building

    private final File dir, needs;
    private final ResFiles.Source source;
    private final Map<String, Object> locks = new ConcurrentHashMap<>();

    ResStore(File root, ResFiles.Source source) { dir = new File(root, "res"); needs = new File(root, "needs"); this.source = source; }

    static boolean isHash(String s) { return s != null && s.matches("[0-9a-f]{64}"); }
    private static boolean isPackage(String s) { return s != null && s.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+"); }

    /** The hashes of the files that are here. */
    Set<String> all() {
        Set<String> out = new HashSet<>();
        String[] names = dir.list();
        if (names != null) for (String n : names) if (isHash(n)) out.add(n);
        return out;
    }

    /** The file, downloaded first when it is not here. Several that ask for the same one wait for one download. */
    File need(String sha, long size) throws IOException { return get(sha, size, source); }

    /** Takes over a file an app had: the same check as for a download. */
    void take(String sha, long size, InputStream bytes) throws IOException { get(sha, size, (s) -> bytes); }

    private File get(String sha, long size, ResFiles.Source from) throws IOException {
        if (!isHash(sha) || size < 0 || size > BIGGEST) throw new IOException("not one of our files");
        File f = new File(dir, sha);
        synchronized (locks.computeIfAbsent(sha, (k) -> new Object())) {
            if (!f.isFile()) ResFiles.fetch(dir, sha, size, sha.substring(0, 8), from);
            f.setLastModified(System.currentTimeMillis()); // read last: see clean
            return f;
        }
    }

    /** What this app needs from now on. */
    void keep(String app, Collection<String> shas) throws IOException {
        if (!isPackage(app)) throw new IOException("no app");
        StringBuilder b = new StringBuilder();
        for (String s : shas) if (isHash(s)) b.append(s).append('\n');
        if (!needs.isDirectory() && !needs.mkdirs()) throw new IOException("no folder for the lists");
        File part = new File(needs, app + "~"); // no app has such a name
        Files.write(part.toPath(), b.toString().getBytes(StandardCharsets.UTF_8));
        if (!part.renameTo(new File(needs, app))) throw new IOException("the list could not be kept");
    }

    /** Each app's list. */
    Map<String, Set<String>> needs() {
        Map<String, Set<String>> out = new TreeMap<>();
        String[] apps = needs.list();
        if (apps != null) for (String app : apps) {
            if (!isPackage(app)) continue;
            try { out.put(app, new HashSet<>(Files.readAllLines(new File(needs, app).toPath(), StandardCharsets.UTF_8))); } catch (IOException e) { /* it tells again when it opens */ }
        }
        return out;
    }

    /** Forgets apps that are gone, deletes what nobody needs and nobody read for `rest` ms. How many bytes went. */
    long clean(long now, long rest, Predicate<String> installed) {
        Set<String> wanted = new HashSet<>();
        for (Map.Entry<String, Set<String>> e : needs().entrySet()) {
            if (installed.test(e.getKey())) wanted.addAll(e.getValue());
            else new File(needs, e.getKey()).delete();
        }
        long gone = 0;
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) {
            if (wanted.contains(f.getName())) continue;
            long wait = f.getName().endsWith(".part") ? 3600_000L : rest; // a .part may be downloading right now
            if (now - f.lastModified() < wait) continue;
            long n = f.length();
            if (f.delete()) gone += n;
        }
        return gone;
    }

    /** What is here, in bytes. */
    static final class Held {
        long all, spare; // everything; what no app needs
        final List<String> apps = new ArrayList<>();
        final List<Long> bytes = new ArrayList<>(); // of each app: its files that are here
    }

    Held held() {
        Held h = new Held();
        Set<String> wanted = new HashSet<>();
        for (Map.Entry<String, Set<String>> e : needs().entrySet()) {
            long n = 0;
            for (String s : e.getValue()) n += new File(dir, s).length(); // 0 when it is not here
            h.apps.add(e.getKey());
            h.bytes.add(n);
            wanted.addAll(e.getValue());
        }
        for (String s : all()) {
            long n = new File(dir, s).length();
            h.all += n;
            if (!wanted.contains(s)) h.spare += n;
        }
        return h;
    }
}
