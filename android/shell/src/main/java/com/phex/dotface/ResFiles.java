package com.phex.dotface;

import android.content.Context;
import android.net.ConnectivityManager;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The app's big files (3D models, music, the voice filter), kept out of the
 * APK and downloaded once, when first needed (docs/resources.md). The APK's
 * res-list.json (android/tools/split-res.mjs) says which path has which
 * SHA-256; the file comes from this repo's release "res" (or the next one of
 * TAGS, GitHub allows 1000 files in each), where its name is that hash, and is kept as files/res/<hash>. An update brings a new list:
 * what did not change is there already, what changed downloads, what no list
 * entry names any more is deleted.
 *
 * Nothing asks for this class by name: WebAssets.open falls back to it for a
 * path the APK does not hold, so a page (or VoiceModel) just reads its file.
 *
 * With Pointella Assets on the phone (android/store, docs/assets-app.md) the
 * files are kept there, once for all our apps: this one reads them from it,
 * hands over what it had itself, and downloads for itself again whenever that
 * app is gone or does not answer.
 *
 * Safety: the list is inside the signed APK, so the release can only give the
 * bytes that build was made with; anything else is refused and not kept. The
 * same goes for what Pointella Assets hands out.
 */
final class ResFiles {
    static final String TAG = "res", LIST = "web/res-list.json", ROOT = "web/";
    static final String[] TAGS = { TAG, "res-2", "res-3", "res-4" }; // the same as in android/tools/upload-res.sh
    static final int TRIES = 2;

    static final class Entry {
        final String path, sha, bundle;
        final long size;
        Entry(String path, String sha, long size, String bundle) { this.path = path; this.sha = sha; this.size = size; this.bundle = bundle; }
    }

    /** Where a file's bytes come from (a test gives its own). */
    interface Source { InputStream open(String sha) throws IOException; }

    /** Hears that a bundle with a title starts downloading, or could not (why != null). */
    interface News { void say(String title, long bytes, String why); }

    /** The store all our apps share (Pointella Assets; a test gives its own). Every call may take a while: off the main thread. */
    interface Shared {
        /** The hashes it holds, or null when it is not on this phone. */
        Set<String> all();
        /** The file, downloaded there first when it is not. */
        FileInputStream open(String sha, long size) throws IOException;
        /** Takes over a file this app had. */
        boolean take(String sha, File file);
        /** What this app needs from now on; the rest may go once no other app needs it. */
        void keep(List<String> shas);
    }

    private final File dir;
    private final Shared shared; // or null: this app has only its own
    private volatile Set<String> there; // what the shared store holds; null: not asked yet, or it is not there
    private volatile boolean asked;
    private final Set<String> checked = ConcurrentHashMap.newKeySet(), wrong = ConcurrentHashMap.newKeySet(); // the shared files whose bytes were checked
    private final Source source;
    private final News news;
    private final Map<String, Entry> files = new LinkedHashMap<>();
    private final Map<String, String> titles = new LinkedHashMap<>();
    private final Set<String> each = new HashSet<>();
    private final Map<String, Object> locks = new ConcurrentHashMap<>();
    private final Set<String> coming = ConcurrentHashMap.newKeySet(); // bundles being fetched now
    private final ExecutorService behind = Executors.newFixedThreadPool(2, (r) -> { Thread t = new Thread(r, "pointella-res"); t.setDaemon(true); return t; });

    ResFiles(File dir, String list, Source source, News news) throws JSONException { this(dir, list, source, news, null); }

    ResFiles(File dir, String list, Source source, News news, Shared shared) throws JSONException {
        this.dir = dir; this.source = source; this.news = news; this.shared = shared;
        JSONObject root = new JSONObject(list), bundles = root.getJSONObject("bundles"), all = root.getJSONObject("files");
        for (Iterator<String> it = bundles.keys(); it.hasNext(); ) {
            String id = it.next();
            if (!Packs.validId(id)) continue;
            titles.put(id, bundles.getJSONObject(id).optString("title"));
            if (bundles.getJSONObject(id).optBoolean("each")) each.add(id);
        }
        for (Iterator<String> it = all.keys(); it.hasNext(); ) {
            String path = it.next();
            JSONObject f = all.getJSONObject(path);
            String sha = f.optString("sha"), bundle = f.optString("bundle");
            long size = f.optLong("size", -1);
            if (sha.matches("[0-9a-f]{64}") && size >= 0 && titles.containsKey(bundle)) files.put(path, new Entry(path, sha, size, bundle));
        }
    }

    /** The entry of an assets path (web/...), or null when it is not one of the big files. */
    Entry find(String assetPath) {
        return assetPath != null && assetPath.startsWith(ROOT) ? files.get(assetPath.substring(ROOT.length())) : null;
    }

    java.util.Collection<Entry> all() { return files.values(); }

    private File place(Entry e) { return new File(dir, e.sha); }

    /** Does this app have it itself, whole? (Its hash was checked before it got its name.) */
    boolean mine(Entry e) { File f = place(e); return f.isFile() && f.length() == e.size; }

    /** Is it on the phone, here or in the shared store? (As last asked: this waits for nothing.) */
    boolean has(Entry e) { Set<String> t = there; return mine(e) || (t != null && t.contains(e.sha) && !wrong.contains(e.sha)); }

    /** Asks the shared store what it holds. Blocks: it may have to start first. */
    private synchronized void look(boolean again) {
        if (shared == null || (asked && !again)) return;
        Set<String> all = shared.all();
        if (all == null) there = null;
        else { Set<String> t = ConcurrentHashMap.newKeySet(); t.addAll(all); there = t; }
        asked = true;
    }

    /**
     * The file's bytes: its own copy, else the shared store's (which downloads
     * it), else downloaded here. Blocks: off the main thread only.
     */
    FileInputStream get(Entry e) throws IOException {
        if (mine(e)) {
            try { return new FileInputStream(place(e)); } catch (FileNotFoundException x) { /* handed over a moment ago */ }
        }
        look(false);
        Set<String> t = there;
        if (t != null && !wrong.contains(e.sha)) {
            try {
                FileInputStream in = right(e, shared.open(e.sha, e.size));
                t.add(e.sha);
                return in;
            } catch (IOException x) {
                t.remove(e.sha); // that app is gone, or could not get it either
            }
        }
        return new FileInputStream(need(e));
    }

    /** The shared store's file, with its bytes checked once while this app runs. */
    private FileInputStream right(Entry e, FileInputStream in) throws IOException {
        if (checked.contains(e.sha)) return in;
        try {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] buf = new byte[65536];
            for (int k; (k = in.read(buf)) > 0; ) d.update(buf, 0, k);
            if (!hex(d.digest()).equals(e.sha)) { wrong.add(e.sha); throw new IOException(e.path + ": the shared one failed its check"); }
            in.getChannel().position(0);
            checked.add(e.sha);
            return in;
        } catch (NoSuchAlgorithmException x) {
            throw new IllegalStateException(x);
        } catch (IOException x) {
            in.close();
            throw x;
        }
    }

    /**
     * This app's own copy, downloaded first when it is not here. Blocks: off
     * the main thread only. Two that want the same file wait for one download.
     */
    File need(Entry e) throws IOException {
        if (mine(e)) return place(e);
        synchronized (locks.computeIfAbsent(e.sha, (k) -> new Object())) {
            if (mine(e)) return place(e);
            IOException last = null;
            for (int i = 0; i < TRIES; i++) {
                try { fetch(dir, e.sha, e.size, e.path, source); return place(e); } catch (IOException x) { last = x; } // once it landed it is not looked for again: a tidy up may have taken it already
            }
            throw last;
        }
    }

    static String hex(byte[] d) {
        StringBuilder hex = new StringBuilder();
        for (byte b : d) hex.append(String.format(Locale.ROOT, "%02x", b));
        return hex.toString();
    }

    /** Downloads a file to dir/<hash>, or nothing when its bytes are not the right ones. */
    static void fetch(File dir, String sha, long size, String name, Source source) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("no folder for the files");
        File part = new File(dir, sha + ".part");
        try {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            long n = 0;
            try (InputStream in = source.open(sha); OutputStream out = new FileOutputStream(part)) {
                byte[] buf = new byte[65536];
                for (int k; (k = in.read(buf)) > 0; ) {
                    n += k;
                    if (n > size) throw new IOException(name + ": bigger than the list says");
                    d.update(buf, 0, k);
                    out.write(buf, 0, k);
                }
            }
            if (n != size) throw new IOException(name + ": did not download whole");
            if (!hex(d.digest()).equals(sha)) throw new IOException(name + ": failed its check");
            if (!part.renameTo(new File(dir, sha))) throw new IOException(name + ": could not be put in place");
        } catch (NoSuchAlgorithmException x) {
            throw new IllegalStateException(x);
        } finally {
            part.delete(); // gone already when it worked
        }
    }

    /**
     * A stream of the file that downloads it on the first read, not before:
     * a WebView asks for its files on one thread, and a download there would
     * hold up every other file of the page.
     */
    InputStream open(Entry e) { return new Late(e); }

    private final class Late extends InputStream {
        private final Entry e;
        private InputStream in;
        private long skip;
        Late(Entry e) { this.e = e; }
        private InputStream in() throws IOException {
            if (in == null) {
                wanted(e);
                try {
                    in = get(e);
                } catch (IOException x) {
                    tell(e, x);
                    throw x;
                }
                while (skip > 0) { long s = in.skip(skip); if (s <= 0) break; skip -= s; }
            }
            return in;
        }
        @Override public int read() throws IOException { return in().read(); }
        @Override public int read(byte[] b, int off, int len) throws IOException { return in().read(b, off, len); }
        @Override public long skip(long n) throws IOException {
            if (in != null) return in.skip(n);
            if (n <= 0) return 0;
            skip += n;
            return n;
        }
        @Override public void close() throws IOException { if (in != null) in.close(); }
    }

    /** Someone asks for a file: its bundle is in use from now on, and the rest of it comes along. */
    private void wanted(Entry e) {
        File mark = new File(dir, "used-" + e.bundle);
        if (!mark.exists()) {
            dir.mkdirs();
            try { mark.createNewFile(); } catch (IOException x) { /* asked again next time */ }
        }
        look(false);
        if (!has(e)) {
            if (each.contains(e.bundle)) tell(e, null);
            else bring(e.bundle, true);
        }
    }

    /** What of a bundle is not on the phone yet. */
    List<Entry> missing(String bundle) {
        List<Entry> out = new ArrayList<>();
        for (Entry e : files.values()) if (e.bundle.equals(bundle) && !has(e)) out.add(e);
        return out;
    }

    private void bring(String bundle, boolean say) {
        List<Entry> want = missing(bundle);
        if (want.isEmpty() || !coming.add(bundle)) return;
        if (say) tell(want.get(0), null);
        behind.execute(() -> {
            try {
                for (Entry e : want) if (!has(e)) get(e).close();
            } catch (IOException x) {
                // no network now: whoever needs a file asks for it again
            } finally {
                coming.remove(bundle);
            }
        });
    }

    /** What comes now: this file alone, or with the rest of its bundle. */
    private void tell(Entry e, IOException x) {
        String title = titles.get(e.bundle);
        if (news == null || title == null || title.isEmpty()) return;
        long bytes = e.size;
        if (!each.contains(e.bundle)) { bytes = 0; for (Entry m : missing(e.bundle)) bytes += m.size; }
        news.say(title, bytes, x == null ? null : String.valueOf(x.getMessage()));
    }

    /** Deletes what the list does not name (any more) and half downloads left over from before. */
    int clean(long now) {
        File[] all = dir.listFiles();
        if (all == null) return 0;
        Set<String> keep = new HashSet<>();
        for (Entry e : files.values()) keep.add(e.sha);
        for (String id : titles.keySet()) keep.add("used-" + id);
        int gone = 0;
        for (File f : all) {
            if (keep.contains(f.getName())) continue;
            if (f.getName().endsWith(".part") && now - f.lastModified() < 3600_000L) continue; // may be downloading right now
            if (f.delete()) gone++;
        }
        return gone;
    }

    /**
     * Pointella Assets is on the phone: it hears what this app needs, takes the
     * files this app has, and each one goes here only once it is there. How many went.
     */
    int share() {
        look(true);
        Set<String> t = there;
        if (t == null) return 0;
        Set<String> all = new LinkedHashSet<>();
        for (Entry e : files.values()) all.add(e.sha);
        shared.keep(new ArrayList<>(all));
        int gone = 0;
        for (Entry e : files.values()) {
            if (!mine(e) || wrong.contains(e.sha)) continue;
            if (!t.contains(e.sha)) {
                if (!shared.take(e.sha, place(e))) return gone; // no room there, or it went away: this app keeps its own
                t.add(e.sha);
            }
            if (place(e).delete()) gone++;
        }
        return gone;
    }

    /** After an update: the changed files of the bundles in use, before someone waits for them. */
    void refresh() {
        for (String id : titles.keySet()) if (!each.contains(id) && new File(dir, "used-" + id).exists()) bring(id, false);
    }

    // ---------- in the app ----------

    private static ResFiles one;
    private static boolean looked;

    /** This app's big files, or null when its APK has no list (the dice apps carry everything). */
    static synchronized ResFiles of(Context c) {
        if (looked) return one;
        looked = true;
        Context app = c.getApplicationContext() != null ? c.getApplicationContext() : c;
        try (InputStream in = WebAssets.own(app, LIST)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            one = new ResFiles(new File(app.getFilesDir(), "res"), out.toString(StandardCharsets.UTF_8.name()), ResFiles::web,
                    (title, bytes, why) -> Toasts.show(app, words(title, bytes, why)), new SharedRes(app));
        } catch (IOException | JSONException e) {
            one = null;
        }
        return one;
    }

    /** Another set of pages is in use (WebSet), with its own list. */
    static synchronized void again() { looked = false; one = null; }

    static String words(String title, long bytes, String why) {
        if (why != null) return "Could not get " + title + ". It needs the internet once: try again";
        return "Getting " + title + ", " + Math.max(1, Math.round(bytes / 1e6)) + " MB, only this once";
    }

    /**
     * When an app opens: old files go; on a network that costs nothing (Wi-Fi)
     * the changed ones of the bundles in use come down. Elsewhere they wait
     * until they are needed.
     */
    static void tidy(Context c) {
        new Thread(() -> {
            ResFiles r = of(c);
            if (r == null) return;
            if (!WebSet.trying(c)) { // the APK's own pages may be needed again
                r.clean(System.currentTimeMillis());
                r.share();
            }
            ConnectivityManager net = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (net != null && net.getActiveNetwork() != null && !net.isActiveNetworkMetered()) r.refresh();
        }, "pointella-res-tidy").start();
    }

    static InputStream web(String sha) throws IOException { return among(TAGS, (tag) -> web(tag, sha)); }

    /** From the first release that has it. Only "not there" goes on to the next: with no network there is nothing to look for. */
    static InputStream among(String[] tags, Source in) throws IOException {
        FileNotFoundException none = null;
        for (String tag : tags) try { return in.open(tag); } catch (FileNotFoundException e) { none = e; }
        throw none == null ? new FileNotFoundException("no release") : none;
    }

    private static InputStream web(String tag, String sha) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(ReleaseCheck.downloadUrl(tag, sha)).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "Pointella-res");
        if (c.getResponseCode() / 100 != 2) { int code = c.getResponseCode(); c.disconnect(); if (code == 404) throw new FileNotFoundException("HTTP 404"); throw new IOException("HTTP " + code); }
        return c.getInputStream();
    }
}
