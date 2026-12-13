package com.phex.dotface;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** How a taught account is switched to (SwitchPlan). */
public class SwitchPlanTest {
    @Test public void aFacebookSlotIsItsTapsAlone() {
        assertArrayEquals(new int[] { SwitchPlan.TAPS }, SwitchPlan.order("", "a@gmail.com"));
    }

    // Phex 2026-12-13: the signed-in Google account gets fuzzy, so the taps are
    // tried first and a restart follows when they do not come.
    @Test public void sameGoogleSeenLastTriesTheTapsThenRestarts() {
        assertArrayEquals(new int[] { SwitchPlan.TRY_TAPS, SwitchPlan.RESTART }, SwitchPlan.order("a@gmail.com", "A@gmail.com"));
    }

    @Test public void anotherOrUnknownGoogleRestartsFirst() {
        assertArrayEquals(new int[] { SwitchPlan.RESTART }, SwitchPlan.order("a@gmail.com", "b@gmail.com"));
        assertArrayEquals(new int[] { SwitchPlan.RESTART }, SwitchPlan.order("a@gmail.com", ""));
    }

    @Test public void whoIsTheOnePortraitOnScreen() {
        assertEquals(1, SwitchPlan.who(new boolean[] { true, true, true }, new boolean[] { false, true, false }));
        assertEquals("none on screen", -1, SwitchPlan.who(new boolean[] { true, true }, new boolean[] { false, false }));
        assertEquals("two alike: not sure", -1, SwitchPlan.who(new boolean[] { true, true }, new boolean[] { true, true }));
        assertEquals("no portrait taught does not count", -1, SwitchPlan.who(new boolean[] { false }, new boolean[] { true }));
    }

    @Test public void aMissingStepSaysWhichAndWhy() {
        String m = SwitchPlan.missing(3, 4, "Evilz", 30_000);
        assertTrue(m, m.startsWith("Step 3/4 did not show in 30 s (already on Evilz?"));
    }

    @Test public void alikeSaysTheStepAndTheNumbers() {
        String m = SwitchPlan.alike(3, 4, 6.2, 7.1);
        assertTrue(m, m.startsWith("Step 3/4"));
        assertTrue(m, m.contains("6 vs 7"));
    }
}
