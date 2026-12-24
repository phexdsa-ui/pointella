package com.phex.dotface;

import static org.junit.Assert.assertEquals;

import android.view.WindowManager;

import org.junit.Test;

/** The singer over apps takes the focus only to type: the other flags stay as they are. */
public class WindowFocusTest {
    private static final int OTHER = WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;

    @Test public void typingTakesTheFocus() {
        assertEquals(OTHER, WindowFocus.flags(OTHER | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, true));
        assertEquals("already there", OTHER, WindowFocus.flags(OTHER, true));
    }

    @Test public void elseTheAppBelowKeepsIt() {
        assertEquals(OTHER | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, WindowFocus.flags(OTHER, false));
    }
}
