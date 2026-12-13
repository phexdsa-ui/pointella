package com.phex.dotface;

/**
 * How a taught account is switched to (Phex 2026-12-13: "look, don't
 * remember"). Which Google account Play Games has signed in gets fuzzy (game
 * crashes, switches by hand), so memory only decides what to try first:
 * a Facebook slot is its taps alone; a Google account whose Google account was
 * seen last tries the in-game taps first (short waits) and restarts and picks
 * in Play Games if they do not come; any other restarts first. Plain Java, so
 * a JVM unit test covers it (SwitchPlanTest).
 */
final class SwitchPlan {
    private SwitchPlan() { }

    /** The in-game taps alone, waiting the usual time per step. */
    static final int TAPS = 0;
    /** The in-game taps, short waits: if a step's screen does not come, the next try follows. */
    static final int TRY_TAPS = 1;
    /** Restart the game, pick the Google account in Play Games, then the taps. */
    static final int RESTART = 2;

    /** How long TRY_TAPS waits for each step's screen. */
    static final long TRY_WAIT_MS = 8_000;

    static int[] order(String google, String lastGoogle) {
        if (google == null || google.isEmpty()) return new int[] { TAPS };
        if (google.equalsIgnoreCase(lastGoogle == null ? "" : lastGoogle)) return new int[] { TRY_TAPS, RESTART };
        return new int[] { RESTART };
    }

    /** Who the game is on, from the portraits taught per account: matches[i] = account i's portrait is on screen. */
    static int who(boolean[] taught, boolean[] matches) {
        int found = -1;
        for (int i = 0; i < matches.length; i++) {
            if (!taught[i] || !matches[i]) continue;
            if (found >= 0) return -1; // two look alike: not sure
            found = i;
        }
        return found;
    }

    /** The message when a step's screen never came. */
    /** A 🔍 step whose picture kept matching two places about as well. */
    static String alike(int k, int n, double best, double second) {
        return "Step " + k + "/" + n + ": two places look the same (" + Math.round(best) + " vs " + Math.round(second)
                + "). Tap it yourself, or teach that step again on the name";
    }

    static String missing(int k, int n, String name, long waitedMs) {
        return "Step " + k + "/" + n + " did not show in " + (waitedMs / 1000) + " s (already on " + name
                + "? another screen open?). Do the rest yourself";
    }
}
