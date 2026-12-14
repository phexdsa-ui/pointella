package com.phex.dotface;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Phex 2026-12-13: "make search show what it searches" (SearchShow's maths). */
public class SearchMarksTest {
    @Test public void frameSitsOutsideThePicture() {
        int[] r = SearchMarks.frame(500, 800, 96, 16);
        assertArrayEquals(new int[] { 436, 736, 564, 864 }, r);
        assertTrue("left of the square", r[0] < 500 - 48);
        assertTrue("below the square", r[3] > 800 + 48);
    }

    @Test public void dotsGoAllRoundWithEveryCorner() {
        int[] r = { 100, 200, 300, 300 };
        float[] d = SearchMarks.dots(r, 25);
        assertEquals(0, d.length % 2);
        boolean tl = false, tr = false, br = false, bl = false;
        for (int i = 0; i < d.length; i += 2) {
            float x = d[i], y = d[i + 1];
            assertTrue("on the rim", x == 100 || x == 300 || y == 200 || y == 300);
            tl |= x == 100 && y == 200; tr |= x == 300 && y == 200; br |= x == 300 && y == 300; bl |= x == 100 && y == 300;
        }
        assertTrue(tl && tr && br && bl);
        assertEquals("about every 25 px: 8 + 8 + 4 + 4", 24, d.length / 2);
    }

    @Test public void thumbIsTheGreyPictureOpaque() {
        int[] px = SearchMarks.thumb(new byte[] { 0, (byte) 128, (byte) 255, 10 }, 2);
        assertArrayEquals(new int[] { 0xFF000000, 0xFF808080, 0xFFFFFFFF, 0xFF0A0A0A }, px);
        assertNull("wrong size", SearchMarks.thumb(new byte[3], 2));
        assertNull(SearchMarks.thumb(null, 2));
    }

    /** The pill's picture must not be at the search's scale, or the search finds the pill. */
    @Test public void thumbIsTwiceWhatItCovers() {
        assertEquals(GameTools.PATCH * GameTools.SCALE * 2, SearchMarks.thumbSide(GameTools.PATCH, GameTools.SCALE));
    }

    @Test public void pillGoesBesideTheFaceOnTheRoomierSide() {
        // Face on the left: pill to its right, middle level with it.
        int[] a = SearchMarks.pill(50, 400, 250, 300, 1080, 2400, 400, 200, 20);
        assertArrayEquals(new int[] { 320, 450 }, a);
        // Face on the right: pill to its left.
        int[] b = SearchMarks.pill(800, 400, 250, 300, 1080, 2400, 400, 200, 20);
        assertEquals(800 - 20 - 400, b[0]);
        // No spot yet: top middle. Off screen: kept inside.
        int[] c = SearchMarks.pill(-1, -1, 250, 300, 1080, 2400, 400, 200, 20);
        assertEquals((1080 - 400) / 2, c[0]);
        int[] d = SearchMarks.pill(50, 2300, 250, 300, 1080, 2400, 400, 200, 20);
        assertEquals(2400 - 200 - 20, d[1]);
    }
}
