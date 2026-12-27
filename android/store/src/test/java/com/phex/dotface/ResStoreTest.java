package com.phex.dotface;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

/** ResStore.java: Pointella Assets keeps each file once, for as long as one of our apps needs it. */
public class ResStoreTest {
    private static final String BRAWL = "com.phex.pointella.brawl", RELIC = "com.phex.pointella.relic";
    private File root;
    private ResStore store;
    private final Map<String, byte[]> web = new HashMap<>();
    private final List<String> asked = Collections.synchronizedList(new ArrayList<>());

    @Before public void setUp() throws Exception {
        root = Files.createTempDirectory("store").toFile();
        store = new ResStore(root, (sha) -> { asked.add(sha); if (!web.containsKey(sha)) throw new IOException("no network"); return new ByteArrayInputStream(web.get(sha)); });
    }
    @After public void tearDown() { Packs.deleteAll(root); }

    private static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    private String put(String s) { String sha = Packs.sha256(b(s)); web.put(sha, b(s)); return sha; }
    private void refused(String sha, long size) { try { store.need(sha, size); fail("gave " + sha); } catch (IOException e) { /* right */ } }

    @Test public void onceForAll() throws Exception {
        String a = put("AAAA");
        List<Thread> ts = new ArrayList<>();
        for (int i = 0; i < 6; i++) { Thread t = new Thread(() -> { try { store.need(a, 4); } catch (IOException e) { asked.add("failed"); } }); ts.add(t); t.start(); }
        for (Thread t : ts) t.join();
        assertEquals(List.of(a), asked);
        assertEquals(Set.of(a), store.all());
        assertArrayEquals(b("AAAA"), Files.readAllBytes(store.need(a, 4).toPath()));
    }

    @Test public void onlyOurFilesAndTheRightBytes() {
        String a = put("AAAA");
        refused("../../evil", 4);
        refused(null, 4);
        refused(a, -1);
        refused(a, 3);
        web.put(a, b("AAAB"));
        refused(a, 4);
        assertTrue(store.all().isEmpty());
    }

    @Test public void takesOverWhatAnAppHad() throws Exception {
        String a = Packs.sha256(b("AAAA"));
        try { store.take(a, 4, new ByteArrayInputStream(b("AAAB"))); fail("took the wrong bytes"); } catch (IOException e) { /* right */ }
        store.take(a, 4, new ByteArrayInputStream(b("AAAA")));
        store.take(a, 4, new ByteArrayInputStream(b("AAAA"))); // a second app has it too
        assertEquals(Set.of(a), store.all());
        assertTrue("without a download", asked.isEmpty());
    }

    @Test public void keepsWhatAnAppNeeds() throws Exception {
        String both = put("both"), brawl = put("brawl's"), relic = put("relic"), old = put("old one");
        for (String s : List.of(both, brawl, relic, old)) store.need(s, web.get(s).length);
        store.keep(BRAWL, List.of(both, brawl, "nonsense"));
        store.keep(RELIC, List.of(both, relic));
        ResStore.Held h = store.held();
        assertEquals(List.of(BRAWL, RELIC), h.apps);
        assertEquals(List.of(11L, 9L), h.bytes);
        assertEquals(23, h.all);
        assertEquals("nobody needs the old one", 7, h.spare);
        long now = System.currentTimeMillis();
        assertEquals("it rests a week first", 0, store.clean(now, ResStore.REST, (p) -> true));
        assertEquals(7, store.clean(now + ResStore.REST + 5000, ResStore.REST, (p) -> true));
        assertEquals(Set.of(both, brawl, relic), store.all());
        assertEquals("Brawl is gone: only its own files go", 7, store.clean(now + 5000, 0, (p) -> !p.equals(BRAWL)));
        assertEquals(Set.of(both, relic), store.all());
        assertEquals(List.of(RELIC), store.held().apps);
    }

    @Test public void aListHasAnAppsName() throws Exception {
        for (String bad : new String[] { null, "", "../x", "a/b.c" }) try { store.keep(bad, List.of()); fail("took " + bad); } catch (IOException e) { /* right */ }
        assertFalse(new File(root, "needs").exists());
    }

    @Test public void aRunningDownloadIsLeftAlone() throws Exception {
        store.need(put("AAAA"), 4);
        File part = new File(root, "res/x.part");
        Files.write(part.toPath(), b("half"));
        store.clean(System.currentTimeMillis() + 60_000, 0, (p) -> true);
        assertTrue(part.exists());
        store.clean(System.currentTimeMillis() + 2 * 3600_000L, 0, (p) -> true);
        assertFalse(part.exists());
    }
}
