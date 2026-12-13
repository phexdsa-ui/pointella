package com.phex.dotface;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Pinching the small singer face: the window's side follows the fingers within its limits. */
public class FloatSizeTest {
    @Test public void followsTheFingers() {
        assertEquals(600, FloatSize.side(400, 1.5f, 300, 970));
        assertEquals(300, FloatSize.side(400, 0.75f, 300, 970));
    }

    @Test public void staysWithinItsLimits() {
        assertEquals("not past the screen", 970, FloatSize.side(400, 5f, 300, 970));
        assertEquals("not too small to hold", 300, FloatSize.side(400, 0.1f, 300, 970));
    }

    @Test public void aBrokenSpreadKeepsTheSize() {
        assertEquals(400, FloatSize.side(400, 0f, 300, 970));
        assertEquals(400, FloatSize.side(400, Float.NaN, 300, 970));
        assertEquals(400, FloatSize.side(400, Float.POSITIVE_INFINITY, 300, 970));
    }
}
