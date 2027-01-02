package com.phex.dotface;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.PublicKey;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The games, films and tools of Pointella Launcher (docs/launcher.md), the same way as the iPad app keeps them
 * (ios/Pointella/PackStore.swift): a pack IS the signed set of pages that the app of that game publishes (WebSet), fetched, checked
 * and kept here.
 *
 *   packs/<id>/state.json    { build, ok, tries, bad, prev }: which build is in use, and whether it has shown that it starts
 *   packs/<id>/<build>/      its files, with its list as .list
 *   res/<hash>               the big files of all packs, each once (ResFiles; with Pointella Assets on the phone they are there)
 *
 * Everything here blocks: off the main thread, but for open() and look(), which only read small files.
 */
final class PackStore {
    static final int MAX_TRIES = 3, AT_ONCE = 8;
    static final long MAX_BUNDLE = 64L << 20;

    /** Reads an address (a test gives its own). FileNotFoundException: it has no such file. */
    interface Net { InputStream open(String url) throws IOException; }

    /** stage: download, unpack, models. */
    interface Say { void at(String stage, int pct); }

    /** A line of the list (ios/packs.json). */
    static final class Pack {
        final String id, app, page, release, branch;
        final JSONObject said;

        Pack(JSONObject o) throws JSONException {
            said = o;
            id = word(o.getString("id")); app = word(o.getString("app")); release = word(o.getString("release")); branch = word(o.optString("branch", "main"));
            page = inside(o.getString("page"));
        }

        /** The page of one of its items, or its own. */
        String page(String item) throws JSONException {
            if (item == null || item.isEmpty()) return page;
            JSONArray all = said.optJSONArray("items");
            for (int i = 0; all != null && i < all.length(); i++) if (item.equals(all.getJSONObject(i).getString("id"))) return inside(all.getJSONObject(i).getString("page"));
            throw new JSONException("no such page");
        }

        private static String word(String s) throws JSONException { if (!s.matches("[a-z0-9-]+")) throw new JSONException("a pack with a wrong name"); return s; }
        private static String inside(String p) throws JSONException { if (Packs.safeEntry(p) == null) throw new JSONException("a page outside its pack"); return p; }
    }

    static List<Pack> read(JSONObject list) throws JSONException {
        if (list.getInt("v") != 1 || !"ios-packs".equals(list.getString("kind"))) throw new JSONException("not a list of packs");
        List<Pack> out = new ArrayList<>();
        JSONArray all = list.getJSONArray("packs");
        for (int i = 0; i < all.length(); i++) out.add(new Pack(all.getJSONObject(i)));
        return out;
    }

    static final class State {
        long build, bad, prev;
        boolean ok;
        int tries;
    }

    /** An installed pack, ready to be read from any thread. */
    final class Open implements WebAssets.Files {
        final Pack pack;
        final long build;
        private final WebSet.Set set;
        private final ResFiles big; // or null

        private Open(Pack pack, File dir) throws IOException {
            this.pack = pack;
            try {
                set = new WebSet.Set(Packs.read(new File(dir, ".list")));
                set.dir = dir;
                build = set.build;
                big = set.files.containsKey("res-list.json") ? new ResFiles(res, Packs.read(new File(dir, "res-list.json")), PackStore.this::release, news, shared) : null;
            } catch (JSONException e) { throw new IOException("the pack's list is broken", e); }
        }

        @Override public InputStream open(String path) throws IOException {
            WebSet.Item it = set.files.get(path);
            if (it != null) return new FileInputStream(it.stay ? stay(pack, path, it) : new File(set.dir, path));
            ResFiles.Entry e = big == null ? null : big.find(ResFiles.ROOT + path);
            if (e == null) throw new FileNotFoundException(path);
            return big.open(e);
        }

        @Override public long length(String path) {
            WebSet.Item it = set.files.get(path);
            if (it != null) return it.size;
            ResFiles.Entry e = big == null ? null : big.find(ResFiles.ROOT + path);
            return e == null ? -1 : e.size;
        }

        /** What it takes up in this app. */
        long bytes() {
            Map<String, Long> all = new LinkedHashMap<>();
            for (WebSet.Item it : set.files.values()) if (!it.stay || here(it.sha, it.size)) all.put(it.sha, it.size);
            if (big != null) for (ResFiles.Entry e : big.all()) if (big.mine(e)) all.put(e.sha, e.size);
            long n = 0;
            for (long b : all.values()) n += b;
            return n;
        }
    }

    private final File root, res;
    private final Net net;
    private final PublicKey key;
    private final ResFiles.Shared shared;
    private final ResFiles.News news;
    private final Set<String> busy = new HashSet<>();
    private final Map<String, Object> locks = new ConcurrentHashMap<>();

    PackStore(File root, File res, Net net, PublicKey key, ResFiles.Shared shared, ResFiles.News news) {
        this.root = root; this.res = res; this.net = net; this.key = key; this.shared = shared; this.news = news;
    }

    private File home(String id) { return new File(root, id); }

    synchronized State state(String id) {
        State s = new State();
        try {
            JSONObject o = new JSONObject(Packs.read(new File(home(id), "state.json")));
            s.build = o.optLong("build"); s.ok = o.optBoolean("ok"); s.tries = o.optInt("tries"); s.bad = o.optLong("bad"); s.prev = o.optLong("prev");
        } catch (IOException | JSONException e) { /* not there */ }
        return s;
    }

    private void save(String id, State s) throws IOException {
        home(id).mkdirs();
        File to = new File(home(id), "state.json"), tmp = new File(home(id), "state.new");
        try (OutputStream out = new FileOutputStream(tmp)) {
            out.write(new JSONObject().put("build", s.build).put("ok", s.ok).put("tries", s.tries).put("bad", s.bad).put("prev", s.prev).toString().getBytes(StandardCharsets.UTF_8));
        } catch (JSONException e) { throw new IOException(e); }
        if (!tmp.renameTo(to)) throw new IOException("the state could not be kept");
    }
    private void trySave(String id, State s) { try { save(id, s); } catch (IOException e) { /* asked again the next time */ } }

    // ---------- from the web ----------

    private static String at(String release, String file) { return ReleaseCheck.downloadUrl(release, file); }

    private byte[] small(String url, long max) throws IOException {
        try (InputStream in = net.open(url)) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) { out.write(buf, 0, n); if (out.size() > max) throw new IOException("too big"); }
            return out.toByteArray();
        }
    }

    /** The newest list of a pack, its signature checked before anything in it is read. */
    private String list(Pack p) throws IOException {
        String url = at(p.release, "web-" + p.app + ".json");
        byte[] list = small(url, WebSet.MAX_LIST), sig = small(url + ".sig", 4096);
        if (!WebSet.signed(list, new String(sig, StandardCharsets.US_ASCII), key)) throw new IOException("The signature is not ours, so nothing was taken.");
        return new String(list, StandardCharsets.UTF_8);
    }

    private static WebSet.Set read(String list, Pack p) throws IOException {
        try {
            WebSet.Set s = new WebSet.Set(list);
            if (!s.app.equals(p.app)) throw new IOException("That is another game's pack.");
            return s;
        } catch (JSONException e) { throw new IOException("The pack's list is broken.", e); }
    }

    /** The newer build of a pack that is here, or 0. */
    long newer(Pack p) throws IOException {
        State s = state(p.id);
        long b = read(list(p), p).build;
        return b > s.build && b != s.bad ? b : 0;
    }

    /** Gets the newest build, and switches to it once all of it is right. */
    void install(Pack p, Say say) throws IOException {
        synchronized (this) { if (!busy.add(p.id)) throw new IOException("It is being downloaded already."); }
        File gz = new File(root, p.id + ".part"), part = new File(home(p.id), "new");
        try {
            say.at("download", 0);
            String list = list(p);
            WebSet.Set set = read(list, p);
            if (set.build <= state(p.id).build) return;
            if (set.bundleSize > MAX_BUNDLE) throw new IOException("The pack is too big.");
            root.mkdirs();
            String sha = save(at(p.release, "web-" + p.app + ".bin"), gz, set.bundleSize, (n) -> say.at("download", SelfUpdate.percent(n, set.bundleSize)));
            if (!sha.equals(set.bundleSha)) throw new IOException("The download failed its check. Try again.");
            say.at("unpack", 0);
            try (InputStream in = new FileInputStream(gz)) { WebSet.unpack(in, set, part); }
            try (OutputStream out = new FileOutputStream(new File(part, ".list"))) { out.write(list.getBytes(StandardCharsets.UTF_8)); }
            say.at("models", 0);
            stays(p, set, say);
            File to = new File(home(p.id), String.valueOf(set.build));
            Packs.deleteAll(to);
            if (!part.renameTo(to)) throw new IOException("The pack could not be put in place.");
            synchronized (this) {
                State s = state(p.id);
                s.prev = s.ok ? s.build : s.prev; s.build = set.build; s.ok = false; s.tries = 0;
                save(p.id, s);
                clean(p.id, s);
            }
        } finally {
            gz.delete();
            Packs.deleteAll(part);
            synchronized (this) { busy.remove(p.id); }
        }
    }

    private interface Count { void got(long n); }

    /** A file of the web to a place of its own; its hash. */
    private String save(String url, File to, long max, Count count) throws IOException {
        try (InputStream in = net.open(url); OutputStream out = new FileOutputStream(to)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] buf = new byte[65536];
            long n = 0;
            for (int k; (k = in.read(buf)) > 0; ) {
                n += k;
                if (n > max) throw new IOException("The download is bigger than its list says.");
                d.update(buf, 0, k); out.write(buf, 0, k); count.got(n);
            }
            return ResFiles.hex(d.digest());
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    // A file over 1 MB, or one of an app's many voices, is in the Android app of that game itself, not in its set: here it comes from
    // where that build took it, or from the site. Its hash decides, not the place.
    static String[] addresses(Pack p, String path) {
        if (path.startsWith("vendor/npm/")) return new String[] { "https://" + WebAssets.CDN + "/npm/" + path.substring(11) };
        String raw = "https://raw.githubusercontent.com/" + ReleaseCheck.REPO + "/";
        return new String[] { raw + p.branch + "/" + path, raw + "main/" + path, "https://phexdsa-ui.github.io/pointella/" + path };
    }

    private boolean here(String sha, long size) { File f = new File(res, sha); return f.isFile() && f.length() == size; }

    private File stay(Pack p, String path, WebSet.Item it) throws IOException {
        File f = new File(res, it.sha);
        if (here(it.sha, it.size)) return f;
        synchronized (locks.computeIfAbsent(it.sha, (k) -> new Object())) {
            IOException last = null;
            for (int turn = 0; turn < ResFiles.TRIES; turn++) {
                for (String url : addresses(p, path)) {
                    if (here(it.sha, it.size)) return f;
                    try { ResFiles.fetch(res, it.sha, it.size, path, (sha) -> net.open(url)); return f; } catch (IOException e) { last = e; }
                }
            }
            throw last;
        }
    }

    /** With the pack, so that it starts without the internet. Several at once: the Scene editor has 2400 voices. */
    private void stays(Pack p, WebSet.Set set, Say say) throws IOException {
        List<Map.Entry<String, WebSet.Item>> all = new ArrayList<>();
        for (Map.Entry<String, WebSet.Item> f : set.files.entrySet()) if (f.getValue().stay) all.add(f);
        ExecutorService many = Executors.newFixedThreadPool(AT_ONCE);
        try {
            List<Future<File>> coming = new ArrayList<>();
            for (Map.Entry<String, WebSet.Item> f : all) coming.add(many.submit(() -> stay(p, f.getKey(), f.getValue())));
            for (int i = 0; i < coming.size(); i++) { coming.get(i).get(); say.at("models", (i + 1) * 100 / coming.size()); }
        } catch (ExecutionException e) {
            throw e.getCause() instanceof IOException ? (IOException) e.getCause() : new IOException(e.getCause());
        } catch (InterruptedException e) { throw new IOException(e); }
        finally { many.shutdownNow(); }
    }

    private InputStream release(String sha) throws IOException { return ResFiles.among(ResFiles.TAGS, (tag) -> net.open(at(tag, sha))); }

    // ---------- on the phone ----------

    private Open read(Pack p, long build) throws IOException { return new Open(p, new File(home(p.id), String.valueOf(build))); }

    /** The pack as it stands, to look at; null: not here. */
    Open look(Pack p) {
        long b = state(p.id).build;
        try { return b > 0 ? read(p, b) : null; } catch (IOException e) { return null; }
    }

    /** The pack to play. A build that did not start three times gives way to the one before. */
    synchronized Open open(Pack p) throws IOException {
        State s = state(p.id);
        if (s.build > 0 && !s.ok) {
            if (s.tries >= MAX_TRIES) s = drop(p.id, s.build);
            else { s.tries++; trySave(p.id, s); }
        }
        if (s.build <= 0) throw new IOException("It is not on this phone. Get it first.");
        return read(p, s.build);
    }

    /** Its page runs (window.__started): this build is trusted from now on. */
    synchronized void started(String id, long build) {
        State s = state(id);
        if (s.build != build || s.ok) return;
        s.ok = true; s.tries = 0; s.prev = 0;
        trySave(id, s);
        clean(id, s);
    }

    /** Closed before it could say so: that is no failed start. */
    synchronized void closed(String id, long build) {
        State s = state(id);
        if (s.build == build && !s.ok && s.tries > 0) { s.tries--; trySave(id, s); }
    }

    /** This build does not start: back to the one before, and it is not offered again. */
    synchronized State drop(String id, long build) {
        State s = state(id);
        if (s.ok || s.build != build) return s;
        s.bad = s.build; s.build = s.prev; s.ok = s.prev > 0; s.tries = 0; s.prev = 0;
        trySave(id, s);
        clean(id, s);
        return s;
    }

    synchronized void remove(String id) { if (!busy.contains(id)) Packs.deleteAll(home(id)); }

    private void clean(String id, State s) {
        List<String> keep = Arrays.asList("state.json", "new", String.valueOf(s.build), String.valueOf(s.prev));
        File[] all = home(id).listFiles();
        if (all != null) for (File f : all) if (!keep.contains(f.getName())) Packs.deleteAll(f);
    }

    /** Big files that no pack here names go, and Pointella Assets hears what this app needs. */
    synchronized void tidy(List<Pack> packs) {
        if (!busy.isEmpty()) return;
        Set<String> keep = new HashSet<>(), big = new HashSet<>();
        for (Pack p : packs) {
            State s = state(p.id);
            for (long b : new long[] { s.build, s.prev }) {
                if (b <= 0) continue;
                try {
                    Open o = read(p, b);
                    for (WebSet.Item it : o.set.files.values()) if (it.stay) keep.add(it.sha);
                    if (o.big != null) for (ResFiles.Entry e : o.big.all()) big.add(e.sha);
                } catch (IOException e) { return; } // not readable: rather keep all
            }
        }
        keep.addAll(big);
        File[] all = res.listFiles();
        if (all != null) for (File f : all) if (f.getName().matches("[0-9a-f]{64}") && !keep.contains(f.getName())) f.delete();
        if (shared != null) shared.keep(new ArrayList<>(big));
    }
}
