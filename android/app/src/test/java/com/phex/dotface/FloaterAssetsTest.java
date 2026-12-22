package com.phex.dotface;

import static org.junit.Assert.assertTrue;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.Test;

/**
 * Every WebView's asset handler serves installed packs (WebAssets.packFile).
 * The floater has its own handler (OverlayService.asset, also the ghost face's):
 * it only opened the APK's assets, so Herd Guard, installed as a pack, "did not
 * load" there (Phex 2026-12-14). The handlers need a phone to run, so this reads
 * their source: the floater's asks for a pack first.
 */
public class FloaterAssetsTest {
    private static String source(String name) throws Exception {
        File f = new File("src/main/java/com/phex/dotface/" + name);
        if (!f.isFile()) f = new File("android/app/src/main/java/com/phex/dotface/" + name);
        return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
    }

    @Test public void floaterServesPacks() throws Exception {
        String s = source("OverlayService.java");
        int at = s.indexOf("private WebResourceResponse asset(String path)");
        assertTrue("OverlayService.asset is there", at >= 0);
        int end = s.indexOf("WebAssets.open(this, path)", at); // the APK's file or a big one downloaded once (ResFiles)
        assertTrue("it opens the app's files through WebAssets.open", end > at);
        assertTrue("it asks WebAssets.packFile before the APK's assets",
                s.substring(at, end).contains("WebAssets.packFile(this, path)"));
    }

    @Test public void everyHandlerServesPacks() throws Exception {
        File dir = new File("src/main/java/com/phex/dotface");
        if (!dir.isDirectory()) dir = new File("android/app/src/main/java/com/phex/dotface");
        for (File f : dir.listFiles()) {
            String s = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
            if (!s.contains("shouldInterceptRequest(")) continue;
            boolean ok = s.contains("WebAssets.respond(") || s.contains("this::asset") || s.contains("::asset)")
                    || s.contains("loader.shouldInterceptRequest");
            assertTrue(f.getName() + ": its assets come through WebAssets.respond or the floater's asset()", ok);
        }
    }
}
