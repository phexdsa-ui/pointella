package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

/** Packs.java: what the app accepts from a pack's zip and the catalog, and where it serves it. */
public class PacksTest {
    private static final String SHA = "ab".repeat(32);

    @Test public void ids() {
        assertTrue(Packs.validId("herd"));
        assertTrue(Packs.validId("pool-2"));
        assertFalse(Packs.validId("Herd"));
        assertFalse(Packs.validId("../x"));
        assertFalse(Packs.validId(""));
        assertFalse(Packs.validId(null));
        assertFalse(Packs.validId(".hidden"));
    }

    @Test public void zipEntriesStayInside() {
        assertEquals("herd-guard.js", Packs.safeEntry("herd-guard.js"));
        assertEquals("art/cow.png", Packs.safeEntry("art/cow.png"));
        assertEquals("art/", Packs.safeEntry("art/"));
        assertNull(Packs.safeEntry("../evil.js"));
        assertNull(Packs.safeEntry("art/../../evil.js"));
        assertNull(Packs.safeEntry("/etc/passwd"));
        assertNull(Packs.safeEntry("a\\..\\b.js"));
        assertNull(Packs.safeEntry("./a.js"));
        assertNull(Packs.safeEntry(".sha256")); // the app's own note can't be faked
        assertNull(Packs.safeEntry(""));
    }

    @Test public void servedWhereTheRepoHasThem() {
        assertEquals("herd/herd-guard.js", Packs.packPath("web/packs/herd/herd-guard.js"));
        assertEquals("herd/art/cow.png", Packs.packPath("web/packs/herd/art/cow.png"));
        assertNull(Packs.packPath("web/packs/list.js")); // the repo's own list, from the APK
        assertNull(Packs.packPath("web/games/kit.js"));
        assertNull(Packs.packPath("web/packs/herd/../../games/kit.js"));
        assertNull(Packs.packPath("web/packs/herd/.sha256"));
        assertNull(Packs.packPath("web/packs/Herd/x.js"));
        assertNull(Packs.packPath(null));
    }

    @Test public void catalogKeepsOnlyWellFormedPacks() throws Exception {
        String json = "{\"packs\":["
                + "{\"id\":\"herd\",\"file\":\"herd.zip\",\"sha256\":\"" + SHA + "\",\"bridge\":1},"
                + "{\"id\":\"bad id\",\"file\":\"x.zip\",\"sha256\":\"" + SHA + "\"},"
                + "{\"id\":\"nosha\",\"file\":\"x.zip\"},"
                + "{\"id\":\"away\",\"file\":\"../x.zip\",\"sha256\":\"" + SHA + "\"},"
                + "{\"id\":\"future\",\"file\":\"future.zip\",\"sha256\":\"" + SHA + "\",\"bridge\":99}]}";
        JSONArray c = Packs.parseCatalog(json);
        assertEquals(2, c.length());
        assertEquals("herd", c.getJSONObject(0).getString("id"));
        assertTrue(Packs.fits(c.getJSONObject(0)));
        assertFalse(Packs.fits(c.getJSONObject(1))); // needs a newer app
        assertTrue(Packs.fits(new JSONObject("{}")));
    }

    @Test public void sha256AndAddress() {
        assertEquals("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", Packs.sha256(new byte[0]));
        assertEquals("https://github.com/phexdsa-ui/pointella/releases/download/packs/herd.zip", Packs.url("herd.zip"));
    }

    @Test public void unzipsAPack() throws Exception {
        File dir = Files.createTempDirectory("pack").toFile();
        File into = new File(dir, "herd");
        Packs.unzip(zip("pack.json", "{\"id\":\"herd\"}", "art/cow.txt", "moo"), into);
        assertEquals("{\"id\":\"herd\"}", Packs.read(new File(into, "pack.json")));
        assertEquals("moo", Packs.read(new File(into, "art/cow.txt")));
        Packs.deleteAll(dir);
        assertFalse(dir.exists());
    }

    @Test public void refusesAZipThatClimbsOut() throws Exception {
        File dir = Files.createTempDirectory("pack").toFile();
        File into = new File(dir, "herd");
        try {
            Packs.unzip(zip("pack.json", "{}", "../outside.txt", "x"), into);
            fail("unpacked a file outside the pack");
        } catch (IOException e) {
            assertFalse(new File(dir, "outside.txt").exists());
        } finally {
            Packs.deleteAll(dir);
        }
    }

    private static byte[] zip(String... nameText) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        try (ZipOutputStream z = new ZipOutputStream(b)) {
            for (int i = 0; i < nameText.length; i += 2) {
                z.putNextEntry(new ZipEntry(nameText[i]));
                z.write(nameText[i + 1].getBytes(StandardCharsets.UTF_8));
                z.closeEntry();
            }
        }
        return b.toByteArray();
    }

    /** The steps the floater's update bubble shows while a pack comes down (Phex 2026-12-14). */
    @Test public void progressSteps() throws Exception {
        JSONObject o = new JSONObject(Packs.step("download", "herd", "Herd Guard", 42, null));
        assertEquals("download", o.getString("stage"));
        assertEquals("herd", o.getString("pack"));
        assertEquals("Herd Guard", o.getString("title"));
        assertEquals(42, o.getInt("pct"));
        assertFalse(o.has("text"));
        JSONObject f = new JSONObject(Packs.step("fail", "herd", null, -1, "HTTP 404 \"x\""));
        assertEquals("herd", f.getString("title"));
        assertEquals("HTTP 404 \"x\"", f.getString("text"));
        assertEquals(-1, Packs.percent(10, -1));
        assertEquals(0, Packs.percent(0, 200));
        assertEquals(50, Packs.percent(100, 200));
        assertEquals(100, Packs.percent(300, 200));
    }

    /** A bad id says so and tells nothing: no bubble for a pack that is not one. */
    @Test public void installRefusesBadIdQuietly() {
        StringBuilder told = new StringBuilder();
        assertEquals("No such pack", Packs.install(null, "../x", told::append));
        assertEquals("", told.toString());
    }
}
