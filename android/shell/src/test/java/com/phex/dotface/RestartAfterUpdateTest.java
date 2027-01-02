package com.phex.dotface;

import static org.junit.Assert.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.Test;

/**
 * Phex 2026-12-16: every APK restarts after its update, like Pointella does,
 * the same standard as the update check. Each app of android/settings.gradle.kts
 * must build on the shell, whose manifest brings SelfUpdate$Restarter into the
 * app; and the update through SelfUpdate must ask to come back. (Pointella's own
 * is checked in phexdsa-ui/pointella-floater.)
 */
public class RestartAfterUpdateTest {
    private static final Path ANDROID = Paths.get("..").toAbsolutePath().normalize();

    private static String read(String path) throws IOException {
        return new String(Files.readAllBytes(ANDROID.resolve(path)), "UTF-8");
    }

    private static List<String> apps() throws IOException {
        List<String> apps = new ArrayList<>();
        Matcher m = Pattern.compile("\":(\\w+)\"").matcher(read("settings.gradle.kts"));
        while (m.find()) {
            String mod = m.group(1);
            if (read(mod + "/build.gradle.kts").contains("id(\"com.android.application\")")) apps.add(mod);
        }
        return apps;
    }

    private static boolean restarterFor(String manifest, String receiver) {
        int at = manifest.indexOf("android:name=\"" + receiver + "\"");
        if (at < 0) return false;
        int end = manifest.indexOf("</receiver>", at);
        return end > 0 && manifest.substring(at, end).contains("android.intent.action.MY_PACKAGE_REPLACED");
    }

    @Test public void theShellBringsTheRestarterToEveryApp() throws IOException {
        assertTrue("shell manifest lists SelfUpdate$Restarter for MY_PACKAGE_REPLACED",
                restarterFor(read("shell/src/main/AndroidManifest.xml"), "com.phex.dotface.SelfUpdate$Restarter"));
    }

    @Test public void everyApkComesBackAfterItsUpdate() throws IOException {
        List<String> apps = apps();
        assertTrue("found the apps: " + apps, apps.containsAll(Arrays.asList("dice", "lms", "sim", "games", "store", "launcher")));
        for (String app : apps) {
            assertTrue(app + " restarts after its update (builds on the shell)", read(app + "/build.gradle.kts").contains("project(\":shell\")"));
        }
    }

    @Test public void theStandaloneUpdateAsksToComeBack() throws IOException {
        String src = read("shell/src/main/java/com/phex/dotface/SelfUpdate.java");
        assertTrue("SelfUpdate.run sets the flag just before Android installs",
                src.contains("() -> restartAfterUpdate(ctx, true)"));
    }
}
