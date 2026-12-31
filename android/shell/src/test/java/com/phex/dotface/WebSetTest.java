package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.Base64;
import java.util.zip.GZIPOutputStream;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

/** WebSet.java: pages and scripts come as one signed set, all or nothing, with a way back. */
public class WebSetTest {
    private File root;
    private byte[] bundle;

    @Before public void setUp() throws Exception { root = new File(Files.createTempDirectory("sets").toFile(), "web"); }
    @After public void tearDown() { Packs.deleteAll(root.getParentFile()); }

    private static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    private static String read(File f) throws IOException { return Packs.read(f); }

    private static JSONObject apk() throws Exception {
        return new JSONObject().put("app", "app").put("native", "n1").put("tag", "app").put("stay", new JSONObject().put("song.mp3", "s1"));
    }

    /** A set's list; its files (path, content, ...) go into bundle. */
    private JSONObject list(long build, String... pathContent) throws Exception {
        JSONArray files = new JSONArray();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (GZIPOutputStream gz = new GZIPOutputStream(out)) {
            for (int i = 0; i < pathContent.length; i += 2) {
                byte[] c = b(pathContent[i + 1]);
                gz.write(c);
                files.put(new JSONObject().put("path", pathContent[i]).put("sha", Packs.sha256(c)).put("size", c.length));
            }
        }
        bundle = out.toByteArray();
        files.put(new JSONObject().put("path", "song.mp3").put("sha", "s1").put("size", 5_000_000).put("stay", true));
        return new JSONObject().put("v", 1).put("app", "app").put("build", build).put("native", "n1").put("files", files)
                .put("bundle", new JSONObject().put("sha", Packs.sha256(bundle)).put("size", bundle.length));
    }

    private void put(WebSet.Store st, JSONObject list) throws Exception {
        st.put(new WebSet.Set(list.toString()), list.toString(), new ByteArrayInputStream(bundle));
    }

    @Test public void onlyAListSignedWithTheKeyCounts() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(256);
        KeyPair ours = g.generateKeyPair(), other = g.generateKeyPair();
        byte[] list = b("{\"v\":1}");
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(ours.getPrivate());
        s.update(list);
        String sig = Base64.getEncoder().encodeToString(s.sign());
        String key = Base64.getEncoder().encodeToString(ours.getPublic().getEncoded());
        assertTrue(WebSet.signed(list, sig + "\n", WebSet.key(key)));
        assertFalse("changed", WebSet.signed(b("{\"v\":2}"), sig, WebSet.key(key)));
        assertFalse("another key", WebSet.signed(list, sig, other.getPublic()));
        assertFalse("rubbish", WebSet.signed(list, "<html>", ours.getPublic()));
        assertFalse("none", WebSet.signed(list, "", ours.getPublic()));
        assertNotNull("the app's own key can be read", WebSet.key(WebSet.KEY));

        byte[] packs = b("{\"packs\":[]}");
        try { Packs.signedCatalog(packs, sig, key); fail("a catalog with another list's signature"); } catch (IOException e) { /* right */ }
        s.initSign(ours.getPrivate());
        s.update(packs);
        assertEquals(0, Packs.signedCatalog(packs, Base64.getEncoder().encodeToString(s.sign()), key).length());
    }

    @Test public void aSetMustFitTheApk() throws Exception {
        assertNull(WebSet.why(new WebSet.Set(list(20, "a.js", "1").toString()), apk(), 10));
        assertEquals("not newer", WebSet.why(new WebSet.Set(list(10, "a.js", "1").toString()), apk(), 10));
        assertEquals("for another app", WebSet.why(new WebSet.Set(list(20).put("app", "lms").toString()), apk(), 10));
        assertEquals("needs the new app", WebSet.why(new WebSet.Set(list(20).put("native", "n2").toString()), apk(), 10));
        assertEquals("a big file the APK does not have", "needs the new app's song.mp3",
                WebSet.why(new WebSet.Set(list(20).toString()), apk().put("stay", new JSONObject().put("song.mp3", "s0")), 10));
    }

    @Test public void aPreviewTakesItsOwnBuildsFirst() {
        assertEquals("main is newer still", "preview-x", WebSet.pick("app", 926, "preview-x", 924, 914).tag);
        assertEquals("nothing newer of its own: main's", 926, WebSet.pick("app", 926, "preview-x", 924, 924).version);
        assertEquals("a regular app", "app", WebSet.pick("app", 926, null, -1, 924).tag);
    }

    @Test public void noFileLeavesTheSetsFolder() throws Exception {
        for (String bad : new String[] { "../a.js", "/a.js", "x/../../a.js", ".list", "a\\b.js" }) {
            try { new WebSet.Set(list(20, bad, "1").toString()); fail(bad); } catch (org.json.JSONException e) { /* right */ }
        }
    }

    @Test public void aWholeSetIsUsedAndStays() throws Exception {
        WebSet.Store st = new WebSet.Store(root);
        assertNull("the APK's own pages first", st.open(10, apk()));
        put(st, list(20, "overlay.html", "new page", "src/a.js", "new script", "empty.js", ""));
        WebSet.Set s = new WebSet.Store(root).open(10, apk()); // after a restart too
        assertEquals("new page", read(s.file("web/overlay.html")));
        assertEquals("new script", read(s.file("web/src/a.js")));
        assertEquals("", read(s.file("web/empty.js")));
        assertTrue(s.find("web/song.mp3").stay);
        assertNull("not in the set: not there", s.find("web/old.js"));
    }

    @Test public void aBrokenSetChangesNothing() throws Exception {
        WebSet.Store st = new WebSet.Store(root);
        put(st, list(20, "a.js", "good"));
        JSONObject wrong = list(30, "a.js", "newer", "b.js", "x");
        wrong.getJSONArray("files").getJSONObject(1).put("sha", Packs.sha256(b("y")));
        try { put(st, wrong); fail("a wrong file"); } catch (IOException e) { assertTrue(e.getMessage().contains("b.js")); }
        JSONObject cut = list(30, "a.js", "newer");
        bundle = java.util.Arrays.copyOf(bundle, bundle.length / 2);
        try { put(st, cut); fail("cut off"); } catch (IOException e) { /* right */ }
        JSONObject more = list(30, "a.js", "newer");
        list(30, "a.js", "newer", "c.js", "extra");
        try { put(st, more); fail("more than the list says"); } catch (IOException e) { /* right */ }
        WebSet.Set s = new WebSet.Store(root).open(10, apk());
        assertEquals(20, s.build);
        assertEquals("good", read(s.file("web/a.js")));
        assertFalse(new File(root, "30").exists());
        assertFalse(new File(root, ".new").exists());
    }

    @Test public void theApkWinsOnceItIsAsNewOrHasAnotherAndroidPart() throws Exception {
        put(new WebSet.Store(root), list(20, "a.js", "1"));
        WebSet.Store st = new WebSet.Store(root);
        assertNull(st.open(20, apk()));
        assertNull("gone for good", new WebSet.Store(root).open(10, apk()));
        st.clean();
        assertFalse("and off the phone", new File(root, "20").exists());
        put(st, list(30, "a.js", "1"));
        assertNull(new WebSet.Store(root).open(10, apk().put("native", "n2")));
    }

    @Test public void aSetThatNeverStartsIsDropped() throws Exception {
        put(new WebSet.Store(root), list(20, "a.js", "1"));
        for (int i = 0; i < WebSet.MAX_TRIES; i++) assertTrue("try " + i, new WebSet.Store(root).loading(20));
        WebSet.Store st = new WebSet.Store(root);
        assertFalse(st.loading(20));
        assertNull("back on the APK's pages", new WebSet.Store(root).open(10, apk()));
        assertEquals("and that build is remembered", 20, new WebSet.Store(root).bad);
    }

    @Test public void aStartedSetIsNeverDroppedAndClosingEarlyIsNoFailure() throws Exception {
        put(new WebSet.Store(root), list(20, "a.js", "1"));
        for (int i = 0; i < 9; i++) { WebSet.Store st = new WebSet.Store(root); assertTrue(st.loading(20)); st.closed(20); }
        assertTrue(new WebSet.Store(root).trying());
        new WebSet.Store(root).started(20);
        assertFalse(new WebSet.Store(root).trying());
        for (int i = 0; i < 9; i++) assertTrue(new WebSet.Store(root).loading(20));
    }

    @Test public void aBranchIsTriedAndLeftAgain() throws Exception {
        assertTrue(WebSet.isPreview("preview-project-thread-0zveqt"));
        for (String t : new String[] { null, "", "films", "preview-", "preview-a/../films", "preview-a b", "xpreview-a" }) assertFalse(String.valueOf(t), WebSet.isPreview(t));
        WebSet.Store st = new WebSet.Store(root);
        JSONObject l = list(30, "a.js", "branch");
        st.put(new WebSet.Set(l.toString()), l.toString(), new ByteArrayInputStream(bundle), "preview-x");
        st = new WebSet.Store(root); // after a restart too
        assertEquals("preview-x", st.from);
        assertEquals(30, st.open(10, apk()).build);
        assertTrue(st.leave());
        st = new WebSet.Store(root);
        assertNull("the app's own pages", st.open(10, apk()));
        assertEquals("nothing is held against it", 0, st.bad);
        assertEquals("", st.from);
        put(st, list(20, "a.js", "main")); // main's own, though it is older than the branch's
        assertEquals("", new WebSet.Store(root).from);
        assertFalse("nothing to leave", new WebSet.Store(root).leave());
        assertEquals(20, new WebSet.Store(root).open(10, apk()).build);
    }

    @Test public void anOldPageSaysNothingAboutANewerSet() throws Exception {
        WebSet.Store st = new WebSet.Store(root);
        put(st, list(20, "a.js", "1"));
        put(st, list(30, "a.js", "2"));
        st.started(20);
        assertTrue(st.trying());
        st.back(20);
        assertEquals(30, st.open(10, apk()).build);
        st.clean();
        assertFalse(new File(root, "20").exists());
        assertTrue(new File(root, "30").exists());
    }
}
