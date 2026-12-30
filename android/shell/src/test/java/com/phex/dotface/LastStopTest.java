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

    @Test public void staysShort() {
        assertTrue(LastStop.cut("y".repeat(30000), LastStop.MOST).length() < LastStop.MOST + 10);
    }

    /** As in the first real report: "main" stands under a heading in the same block, and was left out. */
    @Test public void findsTheMainThreadUnderItsHeading() {
        String s = LastStop.threads("suspend all histogram: 1\nDALVIK THREADS (60):\n\"main\" prio=5 tid=1 Native\n  | group=\"main\" sCount=1\n"
                + "  native: #00 pc 1  /data/app/~~zp==/com.google.android.webview-Sz==/base.apk (offset da4000) (???) (BuildId: e06b)\n  at android.view.ThreadedRenderer.draw\n\n\"RenderThread\" x\n  b\n");
        assertTrue(s, s.startsWith("\"main\" prio=5"));
        assertTrue(s, s.contains("base.apk (offset da4000) (???)\n  at android.view.ThreadedRenderer.draw"));
        assertFalse(s, s.contains("BuildId") || s.contains("group="));
        assertTrue(s, s.indexOf("RenderThread\" x") > 0);
    }

    @Test public void aTraceItCannotReadIsStillTold() { assertEquals("odd", LastStop.threads("odd")); }
}
