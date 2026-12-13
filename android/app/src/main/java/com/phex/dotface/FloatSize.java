package com.phex.dotface;

/** The small singer face, pinched: its window's side. Plain maths, no Android: FloatSizeTest. */
final class FloatSize {
    static final int MIN_DP = 110;        // smallest side (dp)
    static final float MAX_SHARE = 0.9f;  // largest side: this share of the screen's short side

    /** The side for a pinch that spread the fingers by k from a window of side from, kept within min..max (px). */
    static int side(int from, float k, float min, float max) {
        if (!(k > 0) || Float.isInfinite(k)) return from;
        return Math.round(Math.max(min, Math.min(max, from * k)));
    }
}
