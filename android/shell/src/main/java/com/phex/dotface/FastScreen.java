package com.phex.dotface;

/** Which of a screen's modes shows the most pictures a second without changing how sharp it is (ToolActivity, for a film). */
final class FastScreen {
    private FastScreen() {}

    /** sizes: [width, height] of each mode, rates: its pictures a second; the place of the fastest one of this size, or -1. */
    static int pick(int[][] sizes, float[] rates, int width, int height) {
        int best = -1;
        for (int i = 0; i < sizes.length; i++) {
            if (sizes[i][0] != width || sizes[i][1] != height) continue;
            if (best < 0 || rates[i] > rates[best]) best = i;
        }
        return best;
    }
}
