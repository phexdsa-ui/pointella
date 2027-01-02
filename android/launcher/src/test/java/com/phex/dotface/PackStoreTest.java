package com.phex.dotface;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPOutputStream;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** The launcher's packs without a phone: the signature, all or nothing, big files, a build that does not start, and the real list. */
public class PackStoreTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final Map<String, byte[]> web = Collections.synchronizedMap(new HashMap<>());
    private final List<String> asked = Collections.synchronizedList(new ArrayList<>());
    private KeyPair keys;
    private PackStore store;
    private File res;
    private static final String PAGE = "games/a.html", RAW = "https://raw.githubusercontent.com/phexdsa-ui/pointella/";

    private static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    private static byte[] all(InputStream in) throws IOException { try (InputStream i = in) { return i.readAllBytes(); } }

    @Before public void begin() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(256);
        keys = g.generateKeyPair();
        res = new File(tmp.getRoot(), "res");
        store = new PackStore(new File(tmp.getRoot(), "launcher"), res, (url) -> {
            asked.add(url);
            byte[] d = web.get(url);
            if (d == null) throw new FileNotFoundException(url);
            return new ByteArrayInputStream(d);
        }, keys.getPublic(), null, null);
    }

    private static PackStore.Pack pack(String id) throws Exception {
        return new PackStore.Pack(new JSONObject().put("id", id).put("app", id).put("release", id).put("branch", "main").put("page", PAGE)
                .put("items", new JSONArray().put(new JSONObject().put("id", "two").put("page", "games/a.html?watch=two"))));
    }

    /** Puts a build on the web: its page, a file over 1 MB that stays outside (voice), and a big one (model). */
    private void publish(String id, long build, String page, byte[] voice, byte[] model) throws Exception {
        Map<String, byte[]> in = new java.util.TreeMap<>();
        in.put(PAGE, b(page));
        String list = new JSONObject().put("bundles", new JSONObject().put("m", new JSONObject().put("title", ""))).put("files", new JSONObject()
                .put("src/m.glb", new JSONObject().put("sha", Packs.sha256(model)).put("size", model.length).put("bundle", "m"))).toString();
        in.put("res-list.json", b(list));
        JSONArray files = new JSONArray();
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        for (Map.Entry<String, byte[]> f : in.entrySet()) { files.put(new JSONObject().put("path", f.getKey()).put("sha", Packs.sha256(f.getValue())).put("size", f.getValue().length)); body.write(f.getValue()); }
        files.put(new JSONObject().put("path", "src/v.ogg").put("sha", Packs.sha256(voice)).put("size", voice.length).put("stay", true));
        ByteArrayOutputStream gz = new ByteArrayOutputStream();
        try (GZIPOutputStream z = new GZIPOutputStream(gz)) { z.write(body.toByteArray()); }
        byte[] said = b(new JSONObject().put("v", 1).put("app", id).put("build", build).put("native", "n").put("files", files)
                .put("bundle", new JSONObject().put("sha", Packs.sha256(gz.toByteArray())).put("size", gz.size())).toString());
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(keys.getPrivate());
        s.update(said);
        String at = ReleaseCheck.downloadUrl(id, "web-" + id);
        web.put(at + ".json", said);
        web.put(at + ".json.sig", b(Base64.getEncoder().encodeToString(s.sign())));
        web.put(at + ".bin", gz.toByteArray());
        web.put(RAW + "main/src/v.ogg", voice);
        web.put(ReleaseCheck.downloadUrl("res-2", Packs.sha256(model)), model);
    }

    private String refused(PackStore.Pack p) { try { store.install(p, (s, n) -> { }); fail("taken"); return null; } catch (IOException e) { return e.getMessage(); } }

    @Test public void aPackComesIsReadAndGoes() throws Exception {
        publish("a", 7, "hello", b("voice"), b("model"));
        PackStore.Pack p = pack("a");
        assertNull(store.look(p));
        List<String> stages = new ArrayList<>();
        store.install(p, (s, n) -> { if (!stages.contains(s)) stages.add(s); });
        assertEquals(Arrays.asList("download", "unpack", "models"), stages);
        PackStore.Open o = store.open(p);
        assertEquals("hello", new String(all(o.open(PAGE)), StandardCharsets.UTF_8));
        assertEquals(5, o.length(PAGE));
        asked.clear();
        assertArrayEquals(b("voice"), all(o.open("src/v.ogg")));
        assertTrue("the voice came with the pack", asked.isEmpty());
        long before = o.bytes();
        assertArrayEquals(b("model"), all(o.open("src/m.glb")));
        assertEquals("the big one only when it is wanted", before + 5, store.look(p).bytes());
        for (String no : new String[] { "", "nothing", "../state.json", "src" }) try { o.open(no).close(); fail(no); } catch (IOException e) { /* right */ }
        assertEquals(-1, o.length("nothing"));
        assertEquals("games/a.html?watch=two", p.page("two"));
        store.remove("a");
        store.tidy(Collections.singletonList(p));
        assertNull(store.look(p));
        assertEquals("its big files go with it", 0, Arrays.stream(res.list()).filter((n) -> n.length() == 64).count());
    }

    @Test public void nothingThatIsNotOursIsTaken() throws Exception {
        PackStore.Pack p = pack("a");
        publish("a", 7, "hello", b("voice"), b("model"));
        String at = ReleaseCheck.downloadUrl("a", "web-a");
        byte[] good = web.get(at + ".json"), bin = web.get(at + ".bin");
        web.put(at + ".json", b(new String(good, StandardCharsets.UTF_8).replace("\"build\":7", "\"build\":8")));
        assertTrue(refused(p).contains("signature"));
        web.put(at + ".json", good);
        web.put(at + ".bin", Arrays.copyOf(bin, bin.length - 1));
        assertTrue(refused(p).contains("check"));
        web.put(at + ".bin", bin);
        web.put(RAW + "main/src/v.ogg", b("other"));
        refused(p);
        assertNull("all of it or nothing", store.look(p));
        web.put("https://phexdsa-ui.github.io/pointella/src/v.ogg", b("voice")); // the second place has the right bytes
        store.install(p, (s, n) -> { });
        assertNotNull(store.look(p));
        publish("b", 9, "b", b("voice"), b("model"));
        web.put(at + ".json", web.get(ReleaseCheck.downloadUrl("b", "web-b.json")));
        web.put(at + ".json.sig", web.get(ReleaseCheck.downloadUrl("b", "web-b.json.sig")));
        assertTrue("another game's pack, signed by us", refused(p).contains("another game"));
    }

    @Test public void aBuildThatDoesNotStartGivesWay() throws Exception {
        PackStore.Pack p = pack("a");
        publish("a", 7, "seven", b("voice"), b("model"));
        store.install(p, (s, n) -> { });
        store.open(p);
        store.started("a", 7);
        publish("a", 8, "eight", b("voice"), b("model"));
        assertEquals(8, store.newer(p));
        store.install(p, (s, n) -> { });
        for (int i = 0; i < 5; i++) { assertEquals(8, store.open(p).build); store.closed("a", 8); } // closed early: no failed start
        for (int i = 0; i < PackStore.MAX_TRIES; i++) assertEquals(8, store.open(p).build);
        assertEquals("the one before", 7, store.open(p).build);
        assertEquals("and it is not offered again", 0, store.newer(p));
        store.drop("a", 7);
        assertEquals("one that has started stays", 7, store.state("a").build);
        publish("a", 9, "nine", b("voice"), b("model"));
        store.install(p, (s, n) -> { });
        assertEquals(7, store.drop("a", 9).build);
    }

    @Test public void twoPacksShareTheirBigFiles() throws Exception {
        publish("a", 1, "a", b("voice"), b("model"));
        publish("b", 1, "b", b("voice"), b("model"));
        PackStore.Pack a = pack("a"), c = pack("b");
        store.install(a, (s, n) -> { });
        all(store.open(a).open("src/m.glb"));
        asked.clear();
        store.install(c, (s, n) -> { });
        assertArrayEquals(b("model"), all(store.open(c).open("src/m.glb")));
        assertFalse(asked.stream().anyMatch((u) -> u.contains("v.ogg") || u.contains("/res")));
        store.remove("a");
        store.tidy(Arrays.asList(a, c));
        asked.clear();
        all(store.open(c).open("src/m.glb"));
        all(store.open(c).open("src/v.ogg"));
        assertTrue("what the other still needs stays", asked.isEmpty());
    }

    @Test public void theRealListIsRead() throws Exception {
        List<PackStore.Pack> all = PackStore.read(new JSONObject(new String(Files.readAllBytes(new File("../../ios/packs.json").toPath()), StandardCharsets.UTF_8)));
        assertTrue(all.size() >= 14);
        for (PackStore.Pack p : all) {
            assertTrue(p.id, PackActivity.host(p.id).endsWith("appassets.androidplatform.net"));
            JSONArray items = p.said.optJSONArray("items");
            for (int i = 0; items != null && i < items.length(); i++) p.page(items.getJSONObject(i).getString("id"));
        }
        for (String bad : new String[] { "../a", "A", "" }) try { pack(bad); fail(bad); } catch (org.json.JSONException e) { /* right */ }
    }

    @Test public void whereAFileOutsideThePackComesFrom() throws Exception {
        assertArrayEquals(new String[] { "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js" }, PackStore.addresses(pack("a"), "vendor/npm/three@0.170.0/build/three.module.js"));
        assertEquals(RAW + "main/src/v.ogg", PackStore.addresses(pack("a"), "src/v.ogg")[0]);
    }
}
