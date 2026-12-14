package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** ReleaseCheck: the build a release names, and when the dice app offers it. */
public class ReleaseCheckTest {
    @Test public void readsTheVersionFromTheNotes() {
        assertEquals(10123, ReleaseCheck.parse("{\"body\":\"Built from abc1234, versionCode 10123 (the dice app reads this)\"}"));
        assertEquals(-1, ReleaseCheck.parse("{\"body\":\"no number\"}"));
        assertEquals(-1, ReleaseCheck.parse(null));
        assertEquals(-1, ReleaseCheck.parse("versionCode 99999999999999999999999"));
    }

    @Test public void addresses() {
        assertEquals("https://api.github.com/repos/phexdsa-ui/pointella/releases/tags/dice", ReleaseCheck.releaseUrl("dice"));
        assertEquals("https://github.com/phexdsa-ui/pointella/releases/download/dice/pointella-dice.apk",
                ReleaseCheck.downloadUrl("dice", "pointella-dice.apk"));
    }

    @Test public void offersOnlyANewerKnownBuild() {
        assertTrue(ReleaseCheck.newer(10125, 10120));
        assertFalse(ReleaseCheck.newer(10120, 10120));
        assertFalse(ReleaseCheck.newer(10110, 10120));
        assertFalse(ReleaseCheck.newer(-1, 10120));
        assertFalse(ReleaseCheck.newer(10125, -1));
    }

    @Test public void pageMessage() {
        assertEquals("{\"latest\":10125,\"mine\":10120,\"build\":125}", ReleaseCheck.message(10125, 10120));
    }

    @Test public void pageMessageNamesTheApp() {
        // the update bubble says "A new Pointella Tower is out" (games/dice-update.js)
        assertEquals("{\"latest\":10125,\"mine\":10120,\"build\":125,\"name\":\"Pointella Tower\"}",
                ReleaseCheck.message(10125, 10120, "Pointella Tower"));
        assertEquals("{\"latest\":1,\"mine\":0,\"build\":-9999,\"name\":\"a \\\"b\\\"\"}", ReleaseCheck.message(1, 0, "a \"b\""));
    }
}
