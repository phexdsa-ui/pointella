package com.phex.dotface;

/**
 * Where SearchShow draws (plain maths, JVM-tested). Phex 2026-12-13: "make
 * search show what it searches": the square a 🔍 / 👆🖼 step looks for, the
 * place it found, and a small pill with the picture while it looks.
 */
final class SearchMarks {
    private SearchMarks() { }

    /** The frame round a picture of side px centred at cx, cy, margin px outside it (so it is not in the picture the search reads). */
    static int[] frame(int cx, int cy, int side, int margin) {
        int h = side / 2 + margin;
        return new int[] { cx - h, cy - h, cx + h, cy + h };
    }

    /** Dots instead of lines (docs/brand.md): x, y pairs round a rect, one at every corner, about gap px apart. */
    static float[] dots(int[] r, float gap) {
        int w = r[2] - r[0], h = r[3] - r[1];
        int nx = Math.max(1, Math.round(w / gap)), ny = Math.max(1, Math.round(h / gap));
        float[] out = new float[(nx + ny) * 4];
        int k = 0;
        for (int i = 0; i < nx; i++) { // top left->right, bottom right->left
            out[k++] = r[0] + w * i / (float) nx; out[k++] = r[1];
            out[k++] = r[2] - w * i / (float) nx; out[k++] = r[3];
        }
        for (int j = 0; j < ny; j++) { // right top->bottom, left bottom->top
            out[k++] = r[2]; out[k++] = r[1] + h * j / (float) ny;
            out[k++] = r[0]; out[k++] = r[3] - h * j / (float) ny;
        }
        return out;
    }

    /** A step's grey picture as opaque ARGB pixels, or null when it is not size x size. */
    static int[] thumb(byte[] grey, int size) {
        if (grey == null || grey.length != size * size) return null;
        int[] px = new int[size * size];
        for (int i = 0; i < px.length; i++) { int v = grey[i] & 255; px[i] = 0xFF000000 | v << 16 | v << 8 | v; }
        return px;
    }

    /**
     * The picture's side in the pill: twice what it covers on screen (size grey
     * pixels x scale), so it is easy to see and never at the scale the search
     * looks at (it would find the pill itself).
     */
    static int thumbSide(int size, int scale) { return size * scale * 2; }

    /**
     * The "looking for" pill (w x h) beside the face (its window at fx, fy,
     * fw x fh; fx -1 = no spot yet: top middle), on the side with more room,
     * inside the screen.
     */
    static int[] pill(int fx, int fy, int fw, int fh, int sw, int sh, int w, int h, int gap) {
        int x, y;
        if (fx < 0) { x = (sw - w) / 2; y = gap * 4; }
        else {
            boolean right = sw - (fx + fw) >= fx;
            x = right ? fx + fw + gap : fx - gap - w;
            y = fy + (fh - h) / 2;
        }
        x = Math.max(gap, Math.min(x, sw - w - gap));
        y = Math.max(gap, Math.min(y, sh - h - gap));
        return new int[] { x, y };
    }
}
