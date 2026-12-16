package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.json.JSONObject;
import org.junit.Test;

/**
 * SelfUpdate: the steps' JSON the update bubble reads (Pointella's floater
 * and the standalone apps), the download's percent, and Android's answer.
 */
public class SelfUpdateTest {
    @Test public void stepsAreJsonForTheBubble() throws Exception {
        assertEquals("{\"stage\":\"download\",\"build\":72,\"pct\":42}", SelfUpdate.step("download", 72, 42, null));
        assertEquals("{\"stage\":\"check\",\"build\":0,\"pct\":-1}", SelfUpdate.step("check", -3, -1, null));
        JSONObject fail = new JSONObject(SelfUpdate.step("fail", 72, -1, "HTTP 404 \"x\"\nnext"));
        assertEquals("fail", fail.getString("stage"));
        assertEquals("HTTP 404 \"x\"\nnext", fail.getString("text"));
    }

    @Test public void quoteKeepsTheJsSafe() {
        assertEquals("\"a\\\\b\\u2028c\\u0001\"", SelfUpdate.quote("a\\b c\u0001"));
    }

    @Test public void percentOfTheDownload() {
        assertEquals(0, SelfUpdate.percent(0, 1000));
        assertEquals(42, SelfUpdate.percent(420, 1000));
        assertEquals("never past 100", 100, SelfUpdate.percent(2000, 1000));
        assertEquals("size not known", -1, SelfUpdate.percent(500, -1));
        assertEquals("big files do not overflow", 50, SelfUpdate.percent(3_000_000_000L, 6_000_000_000L));
    }

    @Test public void theAskNamesTheApp() {
        assertEquals("Allow Pointella Tower to install apps, then tap here again", SelfUpdate.allowText("Pointella Tower"));
    }

    @Test public void androidsAnswerForTheBubble() {
        // PackageInstaller: STATUS_SUCCESS 0, STATUS_PENDING_USER_ACTION -1, STATUS_FAILURE 1, STATUS_FAILURE_ABORTED 3
        assertNull("installed: nothing to say (the app restarts)", SelfUpdate.answer(0, null));
        assertNull("Android asks the person: nothing to say yet", SelfUpdate.answer(-1, null));
        assertEquals("{\"stage\":\"fail\",\"build\":0,\"pct\":-1,\"text\":\"cancelled\"}", SelfUpdate.answer(3, "whatever"));
        assertEquals("{\"stage\":\"fail\",\"build\":0,\"pct\":-1,\"text\":\"not installed: conflict\"}", SelfUpdate.answer(1, "conflict"));
        assertEquals("{\"stage\":\"fail\",\"build\":0,\"pct\":-1,\"text\":\"not installed\"}", SelfUpdate.answer(1, null));
    }

    @Test public void comesBackOnlyAfterItsOwnUpdate() {
        String replaced = "android.intent.action.MY_PACKAGE_REPLACED";
        assertTrue("its own update asked: it opens again", SelfUpdate.restartNow(replaced, true));
        assertFalse("updated some other way (a browser download, adb): it stays closed", SelfUpdate.restartNow(replaced, false));
        assertFalse("another broadcast", SelfUpdate.restartNow("android.intent.action.BOOT_COMPLETED", true));
        assertFalse(SelfUpdate.restartNow(null, true));
    }

    @Test public void theNoteNamesTheAppAndBuild() {
        assertEquals("Pointella Tower is updated to build 212. Tap to open it.", SelfUpdate.updatedText("Pointella Tower", 212));
        assertEquals("Last Man Standing is updated. Tap to open it.", SelfUpdate.updatedText("Last Man Standing", 0));
    }
}
