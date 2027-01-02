package com.phex.dotface;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

/** ResFiles.java: big files kept out of the APK download once, are checked, survive an update, and go when unused. */
public class ResFilesTest {
    private File dir;
    private final Map<String, byte[]> web = new HashMap<>();
    private final List<String> asked = Collections.synchronizedList(new ArrayList<>());
    private final List<String> said = Collections.synchronizedList(new ArrayList<>());
    private volatile boolean offline;

    @Before public void setUp() throws Exception { dir = new File(Files.createTempDirectory("res").toFile(), "res"); }
    @After public void tearDown() { Packs.deleteAll(dir.getParentFile()); }

    private static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }

    /** A build's list: path, content, bundle; ... ("songs" gets one file at a time, "models" has a title) */
    private ResFiles build(String... pcb) throws Exception {
        JSONObject files = new JSONObject();
        for (int i = 0; i < pcb.length; i += 3) {
            byte[] c = b(pcb[i + 1]);
            String sha = Packs.sha256(c);
            web.put(sha, c);
            files.put(pcb[i], new JSONObject().put("sha", sha).put("size", c.length).put("bundle", pcb[i + 2]));
        }
        JSONObject bundles = new JSONObject().put("models", new JSONObject().put("title", "the models").put("each", false))
                .put("songs", new JSONObject().put("title", "").put("each", true))
                .put("people", new JSONObject().put("title", "the character").put("each", true));
        return new ResFiles(dir, new JSONObject().put("v", 1).put("bundles", bundles).put("files", files).toString(), (sha) -> {
            asked.add(sha);
            if (offline || !web.containsKey(sha)) throw new IOException("no network");
            return new ByteArrayInputStream(web.get(sha));
        }, (title, bytes, why) -> said.add(why == null ? title + " " + bytes : title + " failed"), shared);
    }

    /** Pointella Assets, made up: here = is it on the phone. */
    private class Assets implements ResFiles.Shared {
        volatile boolean here = true, room = true;
        final File at = new File(dir.getParentFile(), "assets");
        final List<String> gave = Collections.synchronizedList(new ArrayList<>()), took = new ArrayList<>(), kept = new ArrayList<>();
        Assets() { at.mkdirs(); }
        @Override public Set<String> all() { return here ? new HashSet<>(List.of(at.list())) : null; }
        // one at a time: a page and the bundle behind it ask for the same file at once, and half a file must not go out (the real one renames)
        @Override public synchronized FileInputStream open(String sha, long size) throws IOException {
            if (!here) throw new IOException("gone");
            File f = new File(at, sha);
            if (!f.exists()) { if (offline || !web.containsKey(sha)) throw new IOException("no network there"); Files.write(f.toPath(), web.get(sha)); }
            gave.add(sha);
            return new FileInputStream(f);
        }
        @Override public boolean take(String sha, File file) {
            if (!here || !room) return false;
            try { Files.copy(file.toPath(), new File(at, sha).toPath()); } catch (IOException e) { return false; }
            took.add(sha);
            return true;
        }
        @Override public void keep(List<String> shas) { kept.clear(); kept.addAll(shas); }
    }
    private Assets shared; // null: that app was never there

    @Test public void theSharedStoreHasItOnce() throws Exception {
        shared = new Assets();
        ResFiles r = build("a.glb", "AAAA", "models", "b.glb", "BB", "models", "s.mp3", "song", "songs");
        assertArrayEquals(b("AAAA"), all(r.open(r.find("web/a.glb"))));
        until(() -> r.missing("models").isEmpty());
        assertTrue("this app downloads nothing", asked.isEmpty());
        assertFalse("and keeps nothing", r.mine(r.find("web/a.glb")) || r.mine(r.find("web/b.glb")));
        assertEquals("the models 6", said.get(0));
        ResFiles other = build("x/a.glb", "AAAA", "models"); // another of our apps
        shared.gave.clear();
        offline = true;
        assertArrayEquals("there for the next app, without a network", b("AAAA"), all(other.open(other.find("web/x/a.glb"))));
        assertEquals("no note: nothing downloads", 1, said.size());
        InputStream in = other.open(other.find("web/x/a.glb"));
        in.skip(2);
        assertArrayEquals("a part of it", b("AA"), all(in));
    }

    @Test public void handsOverWhatItHad() throws Exception {
        ResFiles before = build("a.glb", "AAAA", "models", "b.glb", "BB", "models", "s.mp3", "song", "songs");
        all(before.open(before.find("web/a.glb")));
        until(() -> before.missing("models").isEmpty());
        shared = new Assets();
        shared.room = false;
        ResFiles r = build("a.glb", "AAAA", "models", "b.glb", "BB", "models", "s.mp3", "song", "songs");
        assertEquals("no room there: it keeps its own", 0, r.share());
        assertTrue(r.mine(r.find("web/a.glb")));
        shared.room = true;
        asked.clear();
        assertEquals(2, r.share());
        assertEquals("told what it needs, the song too", 3, shared.kept.size());
        assertEquals(2, shared.took.size());
        assertFalse(r.mine(r.find("web/a.glb")));
        assertTrue(r.has(r.find("web/a.glb")));
        assertArrayEquals(b("BB"), all(r.open(r.find("web/b.glb"))));
        assertTrue("without a download", asked.isEmpty());
        assertEquals("nothing left to hand over", 0, r.share());
    }

    @Test public void goesOnAloneWhenTheSharedStoreIsGone() throws Exception {
        shared = new Assets();
        ResFiles r = build("a.glb", "AAAA", "models", "s.mp3", "song", "songs");
        all(r.open(r.find("web/a.glb")));
        shared.here = false; // removed while this app runs
        assertArrayEquals(b("AAAA"), all(r.open(r.find("web/a.glb"))));
        assertEquals("downloaded for itself", List.of(sha("AAAA")), asked);
        assertTrue(r.mine(r.find("web/a.glb")));
        ResFiles next = build("a.glb", "AAAA", "models", "s.mp3", "song", "songs"); // and at the next start
        assertEquals(0, next.share());
        assertArrayEquals(b("song"), all(next.open(next.find("web/s.mp3"))));
        assertTrue(next.mine(next.find("web/s.mp3")));
    }

    @Test public void theSharedStoresBytesAreCheckedToo() throws Exception {
        shared = new Assets();
        ResFiles r = build("a.glb", "AAAA", "models");
        Files.write(new File(shared.at, sha("AAAA")).toPath(), b("AAAB"));
        assertArrayEquals("not the wrong ones: its own download", b("AAAA"), all(r.open(r.find("web/a.glb"))));
        assertTrue(r.mine(r.find("web/a.glb")));
        assertEquals("and it is not given up for the wrong one", 0, r.share());
        assertTrue(r.mine(r.find("web/a.glb")));
    }

    private static byte[] all(InputStream in) throws IOException {
        try (InputStream i = in) { return i.readAllBytes(); }
    }

    private static void until(java.util.function.BooleanSupplier ok) throws InterruptedException {
        for (int i = 0; i < 300 && !ok.getAsBoolean(); i++) Thread.sleep(10);
        assertTrue(ok.getAsBoolean());
    }

    private String sha(String content) { return Packs.sha256(b(content)); }

    /** The Lip tool said "the character, 102 MB" for one of 6 MB: the size of all of them. */
    @Test public void oneAtATimeSaysOnlyItsOwnSize() throws Exception {
        ResFiles r = build("nova.glb", "NOVA", "people", "ivan.glb", "IVAN THE BIG", "people");
        all(r.open(r.find("web/nova.glb")));
        assertEquals(List.of("the character 4"), said);
        assertFalse("the other one does not come along", r.has(r.find("web/ivan.glb")));
    }

    @Test public void downloadsOnceAndBringsTheBundle() throws Exception {
        ResFiles r = build("a.glb", "AAAA", "models", "b.glb", "BB", "models", "s.mp3", "song", "songs");
        ResFiles.Entry a = r.find("web/a.glb");
        InputStream in = r.open(a);
        assertTrue("nothing downloads before the first read", asked.isEmpty());
        assertArrayEquals(b("AAAA"), all(in));
        until(() -> r.missing("models").isEmpty());
        assertEquals("the models 6", said.get(0));
        assertArrayEquals(b("AAAA"), all(r.open(a)));
        assertArrayEquals(b("BB"), all(r.open(r.find("web/b.glb"))));
        assertEquals("each file once", 2, asked.size());
        assertFalse("the song was not asked for", r.has(r.find("web/s.mp3")));
        assertEquals(1, said.size());
    }

    @Test public void anUpdateGetsOnlyWhatChanged() throws Exception {
        ResFiles old = build("a.glb", "AAAA", "models", "b.glb", "BB", "models");
        all(old.open(old.find("web/a.glb")));
        until(() -> old.missing("models").isEmpty());
        asked.clear();
        ResFiles next = build("moved/a.glb", "AAAA", "models", "b.glb", "BB2", "models", "c.glb", "C", "models");
        assertTrue("the same bytes under another path are here already", next.has(next.find("web/moved/a.glb")));
        assertEquals("only the old b goes", 1, next.clean(System.currentTimeMillis()));
        assertFalse(new File(dir, sha("BB")).exists());
        next.refresh();
        until(() -> next.missing("models").isEmpty());
        Collections.sort(asked);
        List<String> want = new ArrayList<>(List.of(sha("BB2"), sha("C")));
        Collections.sort(want);
        assertEquals(want, asked);
    }

    @Test public void refreshLeavesBundlesNobodyUsed() throws Exception {
        ResFiles r = build("a.glb", "AAAA", "models", "s.mp3", "song", "songs");
        all(r.open(r.find("web/s.mp3")));
        r.refresh();
        Thread.sleep(100);
        assertEquals(List.of(sha("song")), asked);
    }

    @Test public void refusesOtherBytes() throws Exception {
        ResFiles r = build("a.glb", "AAAA", "models");
        ResFiles.Entry a = r.find("web/a.glb");
        for (String wrong : new String[] { "AAAB", "AAA", "AAAAA" }) {
            web.put(a.sha, b(wrong));
            try { all(r.open(a)); fail("took " + wrong); } catch (IOException e) { /* right */ }
            assertFalse(r.has(a));
        }
        assertTrue(said.contains("the models failed"));
        web.put(a.sha, b("AAAA"));
        assertArrayEquals(b("AAAA"), all(r.open(a)));
        until(() -> { String[] l = dir.list(); return l != null && l.length == 2; }); // the file and the bundle's mark, no .part
    }

    @Test public void offlineThenOnline() throws Exception {
        ResFiles r = build("a.glb", "AAAA", "models");
        offline = true;
        try { all(r.open(r.find("web/a.glb"))); fail("no network, no file"); } catch (IOException e) { /* right */ }
        offline = false;
        assertArrayEquals(b("AAAA"), all(r.open(r.find("web/a.glb"))));
        offline = true;
        assertArrayEquals("and offline from now on", b("AAAA"), all(r.open(r.find("web/a.glb"))));
    }

    @Test public void twoReadersOneDownload() throws Exception {
        ResFiles r = build("s.mp3", "a song of some length", "songs");
        List<Thread> ts = new ArrayList<>();
        List<byte[]> got = Collections.synchronizedList(new ArrayList<>());
        for (int i = 0; i < 6; i++) { Thread t = new Thread(() -> { try { got.add(all(r.open(r.find("web/s.mp3")))); } catch (IOException e) { /* counted below */ } }); ts.add(t); t.start(); }
        for (Thread t : ts) t.join();
        assertEquals(6, got.size());
        assertEquals(1, asked.size());
    }

    /** A song's position bar asks for a byte range: skipping before the first read must not download, and must land right. */
    @Test public void skipsLikeAFile() throws Exception {
        ResFiles r = build("s.mp3", "0123456789", "songs");
        InputStream in = r.open(r.find("web/s.mp3"));
        assertEquals(6, in.skip(6));
        assertTrue(asked.isEmpty());
        assertEquals('6', in.read());
        assertEquals(1, in.skip(1));
        assertEquals('8', in.read());
        in.close();
    }

    @Test public void theListIsReadCarefully() throws Exception {
        String ok = sha("x");
        ResFiles r = new ResFiles(dir, "{\"v\":1,\"bundles\":{\"m\":{\"title\":\"\"},\"../x\":{}},\"files\":{"
                + "\"a\":{\"sha\":\"" + ok + "\",\"size\":1,\"bundle\":\"m\"},"
                + "\"b\":{\"sha\":\"../../evil\",\"size\":1,\"bundle\":\"m\"},"
                + "\"c\":{\"sha\":\"" + ok + "\",\"bundle\":\"m\"},"
                + "\"d\":{\"sha\":\"" + ok + "\",\"size\":1,\"bundle\":\"../x\"}}}", (s) -> null, null);
        assertNotNull(r.find("web/a"));
        assertNull(r.find("web/b"));
        assertNull(r.find("web/c"));
        assertNull(r.find("web/d"));
        assertNull(r.find("a"));
        assertNull(r.find(null));
    }

    @Test public void looksInTheNextReleaseToo() throws Exception {
        List<String> at = new ArrayList<>();
        ResFiles.Source second = (tag) -> { at.add(tag); if (!tag.equals("res-2")) throw new FileNotFoundException("HTTP 404"); return new ByteArrayInputStream(b("x")); };
        assertEquals('x', ResFiles.among(ResFiles.TAGS, second).read());
        assertEquals(Arrays.asList("res", "res-2"), at);
        at.clear();
        try { ResFiles.among(ResFiles.TAGS, (tag) -> { at.add(tag); throw new FileNotFoundException("HTTP 404"); }); fail(); } catch (FileNotFoundException e) { /* in none */ }
        assertEquals(Arrays.asList(ResFiles.TAGS), at);
        at.clear();
        try { ResFiles.among(ResFiles.TAGS, (tag) -> { at.add(tag); throw new IOException("no network"); }); fail(); } catch (IOException e) { assertEquals("no network", e.getMessage()); }
        assertEquals("no network: the others are not asked", 1, at.size());
    }

    /** An older Pointella Assets knows only the first release: the app then gets the file itself. */
    @Test public void anOldSharedStoreCannotGetIt() throws Exception {
        shared = new Assets() {
            @Override public FileInputStream open(String sha, long size) throws IOException { throw new IOException("HTTP 404"); }
        };
        ResFiles r = build("hall.bin", "a new piece", "songs");
        assertArrayEquals(b("a new piece"), all(r.open(r.find("web/hall.bin"))));
        assertEquals(1, asked.size());
    }

    @Test public void words() {
        assertEquals("Getting the voice filter, 26 MB, only this once", ResFiles.words("the voice filter", 26_230_000, null));
        assertEquals(Brand.BAD, Toasts.mood(ResFiles.words("the voice filter", 1, "no network")));
        assertEquals(Brand.MOOD_MINT, Toasts.mood(ResFiles.words("the voice filter", 1, null)));
    }
}
