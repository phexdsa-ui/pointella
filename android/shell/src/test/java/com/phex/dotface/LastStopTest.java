package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** LastStop: which stops are told, and what of a freeze's trace. */
public class LastStopTest {
    @Test public void tellsFreezesAndCrashesOnly() {
        assertEquals("The app froze", LastStop.why(6, true));
        assertNotNull(LastStop.why(4, true));
        assertNotNull(LastStop.why(5, false));
        assertNotNull(LastStop.why(3, true));
        assertNull("put away in the background", LastStop.why(3, false));
        assertNull("closed by hand", LastStop.why(10, true));
        assertNull("left by itself", LastStop.why(1, true));
    }

    @Test public void mainThreadFirstThenDrawing() {
        String s = LastStop.threads("----- pid 1 -----\nCmd line: x\n\n\"Signal Catcher\" daemon\n  at a\n\n\"Chrome_InProcGpuThread\" prio=5\n  native: glLinkProgram\n\n"
                + "\"main\" prio=5 tid=1 Native\n  at android.view.View.draw\n\n\"worker\" x\n  - waiting to lock <0x1>\n");
        assertTrue(s.startsWith("\"main\""));
        assertTrue(s.indexOf("glLinkProgram") > s.indexOf("View.draw"));
        assertTrue(s.contains("waiting to lock"));
        assertFalse(s.contains("Signal Catcher"));
    }

    @Test public void keepsToAndroidsSizes() {
        assertEquals(128, LastStop.summary("x".repeat(500)).length);
        assertEquals("View b1", new String(LastStop.summary("View b1")));
        assertTrue(LastStop.cut("y".repeat(30000), LastStop.MOST).length() < LastStop.MOST + 10);
    }

    @Test public void aTraceItCannotReadIsStillTold() { assertEquals("odd", LastStop.threads("odd")); }
}
