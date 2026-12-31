package com.phex.dotface;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class FastScreenTest {
    private static final int[][] SIZES = { { 1440, 3120 }, { 1080, 2340 }, { 1080, 2340 }, { 1080, 2340 }, { 720, 1560 } };

    @Test public void takesTheFastestOfThisSize() {
        assertEquals(2, FastScreen.pick(SIZES, new float[] { 144, 60, 120, 90, 144 }, 1080, 2340));
    }

    @Test public void aScreenWithOneModeKeepsIt() {
        assertEquals(0, FastScreen.pick(new int[][] { { 1080, 2340 } }, new float[] { 60 }, 1080, 2340));
    }

    @Test public void noneOfThisSizeMeansAndroidDecides() {
        assertEquals(-1, FastScreen.pick(SIZES, new float[] { 60, 60, 60, 60, 60 }, 1200, 2000));
        assertEquals(-1, FastScreen.pick(new int[0][], new float[0], 1080, 2340));
    }
}
