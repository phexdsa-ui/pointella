package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.Random;
import org.junit.Test;

/** Account recipes: a taught step's picture found again on the screen (ScreenMatch). */
public class ScreenMatchTest {
    private static final int W = 120, H = 200, SCALE = 4, SIZE = 16;

    /** A grey "screen" of noise with a drawn square somewhere. */
    private static byte[] noise(long seed) {
        Random r = new Random(seed);
        byte[] px = new byte[W * H];
        for (int i = 0; i < px.length; i++) px[i] = (byte) (40 + r.nextInt(30));
        return px;
    }

    /** A little picture (a "card" with a face) at its top left in grey pixels. */
    private static void card(byte[] px, int x0, int y0, int kind) {
        for (int y = 0; y < SIZE; y++)
            for (int x = 0; x < SIZE; x++) {
                int v = (x + y * kind) % 7 < 3 ? 230 : 120 + kind * 20;
                if (Math.hypot(x - 8, y - 8) < 3 + kind) v = 10;
                px[(y0 + y) * W + x0 + x] = (byte) v;
            }
    }

    private static ScreenMatch.Grey grey(byte[] px) { return new ScreenMatch.Grey(W, H, SCALE, px); }

    @Test public void parsesTheShellsBytes() {
        byte[] raw = new byte[8 + 6];
        raw[3] = 3; raw[7] = 2; raw[8] = (byte) 200;
        ScreenMatch.Grey g = ScreenMatch.parse(raw, 4);
        assertEquals(3, g.w);
        assertEquals(2, g.h);
        assertEquals(200, g.at(0, 0));
        assertNull("cut short", ScreenMatch.parse(new byte[10], 4));
        assertNull(ScreenMatch.parse(new byte[0], 4));
    }

    @Test public void theSameScreenMatchesAtTheSpot() {
        byte[] px = noise(1);
        card(px, 40, 60, 1);
        ScreenMatch.Grey g = grey(px);
        int sx = (40 + 8) * SCALE, sy = (60 + 8) * SCALE; // the tap, in screen pixels
        byte[] p = ScreenMatch.patch(g, sx, sy, SIZE);
        assertEquals(0, ScreenMatch.at(g, p, SIZE, sx, sy), 0.001);
        byte[] loading = noise(2); // the game still loading: other pixels there
        assertTrue(ScreenMatch.at(grey(loading), p, SIZE, sx, sy) > ScreenMatch.SAME);
    }

    @Test public void aPictureThatMovedIsFoundWhereItIsNow() {
        byte[] taught = noise(3);
        card(taught, 10, 20, 2);
        byte[] p = ScreenMatch.patch(grey(taught), (10 + 8) * SCALE, (20 + 8) * SCALE, SIZE);
        byte[] now = noise(4);
        card(now, 90, 150, 2); // the slots swapped places
        card(now, 10, 20, 1); // another account's card where it was
        ScreenMatch.Found f = ScreenMatch.find(grey(now), p, SIZE);
        assertTrue("found: " + f.best, f.same());
        assertFalse(f.alike());
        assertEquals((90 + 8) * SCALE, f.x);
        assertEquals((150 + 8) * SCALE, f.y);
    }

    @Test public void twoPlacesTooAlikeAreNotGuessed() {
        byte[] taught = noise(5);
        card(taught, 10, 20, 2);
        byte[] p = ScreenMatch.patch(grey(taught), (10 + 8) * SCALE, (20 + 8) * SCALE, SIZE);
        byte[] now = noise(6);
        card(now, 20, 40, 2);
        card(now, 80, 140, 2);
        ScreenMatch.Found f = ScreenMatch.find(grey(now), p, SIZE);
        assertTrue(f.same());
        assertTrue("both look the same", f.alike());
    }

    @Test public void notOnScreenIsNotFound() {
        byte[] taught = noise(7);
        card(taught, 10, 20, 3);
        byte[] p = ScreenMatch.patch(grey(taught), (10 + 8) * SCALE, (20 + 8) * SCALE, SIZE);
        assertFalse(ScreenMatch.find(grey(noise(8)), p, SIZE).same());
    }

    @Test public void aTapAtTheEdgeKeepsThePictureOnScreen() {
        byte[] px = noise(9);
        ScreenMatch.Grey g = grey(px);
        byte[] p = ScreenMatch.patch(g, 0, H * SCALE + 50, SIZE);
        assertEquals(SIZE * SIZE, p.length);
        assertEquals(0, ScreenMatch.at(g, p, SIZE, 0, H * SCALE + 50), 0.001);
    }

    @Test public void restartOnlyWhenTheGoogleAccountChanges() {
        assertTrue(ScreenMatch.needsRestart("a@gmail.com", "b@gmail.com"));
        assertTrue(ScreenMatch.needsRestart("a@gmail.com", ""));
        assertFalse("already active: only the in-game taps", ScreenMatch.needsRestart("a@gmail.com", "A@gmail.com"));
        assertFalse("a Facebook slot never restarts", ScreenMatch.needsRestart("", "b@gmail.com"));
        assertFalse(ScreenMatch.needsRestart(null, null));
    }

    /** Phex 2026-12-13: the right account row was "alike" (rows differ only by the name) and the switch restarted. */
    @Test public void aRowAheadByALittleLeadsButAFullTieDoesNot() {
        ScreenMatch.Found ahead = new ScreenMatch.Found(500, 800, 6, 9);
        assertTrue("alike", ahead.alike());
        assertTrue("but leads", ahead.leads());
        ScreenMatch.Found tie = new ScreenMatch.Found(500, 800, 6, 6.5);
        assertTrue(tie.alike());
        assertFalse("a tie never leads", tie.leads());
        assertFalse("no match never leads", new ScreenMatch.Found(0, 0, 60, 90).leads());
        assertTrue("same place", ahead.near(new ScreenMatch.Found(520, 790, 6, 9), 48));
        assertFalse("moved", ahead.near(new ScreenMatch.Found(500, 1000, 6, 9), 48));
        assertFalse(ahead.near(null, 48));
        assertTrue("a few looks, not one", ScreenMatch.LOOKS >= 2);
    }

    /** SearchShow frames both places that look alike: find says where the second one is. */
    @Test public void findSaysWhereTheSecondPlaceIs() {
        int w = 60, h = 60;
        byte[] px = new byte[w * h];
        java.util.Random r = new java.util.Random(7);
        byte[] mark = new byte[8 * 8];
        for (int i = 0; i < mark.length; i++) mark[i] = (byte) r.nextInt(256);
        for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) {
            px[(10 + j) * w + 10 + i] = mark[j * 8 + i];          // here (exact)
            px[(40 + j) * w + 40 + i] = (byte) ((mark[j * 8 + i] & 255) ^ 1); // and almost here
        }
        ScreenMatch.Found f = ScreenMatch.find(new ScreenMatch.Grey(w, h, 4, px), mark, 8);
        assertEquals((10 + 4) * 4, f.x);
        assertTrue("second near the other copy", Math.abs(f.sx - (40 + 4) * 4) <= 8 && Math.abs(f.sy - (40 + 4) * 4) <= 8);
        assertTrue(f.alike());
    }
}
