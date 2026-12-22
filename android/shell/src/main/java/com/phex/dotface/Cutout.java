package com.phex.dotface;

import java.util.Locale;

/**
 * A full screen page (R.bool.dice_immersive) goes under the camera hole: the
 * window's insets still count the hole, and padding by them left a black strip
 * beside the page. The page gets the hole's strip instead (--cut-* in
 * games/lms/hud.css) and keeps its buttons and text clear of it.
 */
final class Cutout {
    private Cutout() {}

    /** The padding left on one side: none for the hole, still the bar's or the keyboard's when that reaches further. */
    static int pad(int inset, int hole) {
        return inset > hole ? inset : 0;
    }

    /** The strip the page keeps clear on one side: the hole, unless the padding already covers it. */
    static int clear(int inset, int hole) {
        return pad(inset, hole) > 0 ? 0 : hole;
    }

    /** Tells the page its strips, in CSS px (physical px over the density), and has it place its parts again. */
    static String script(int left, int top, int right, int bottom, float density) {
        return "(function(s){" + set("l", left, density) + set("t", top, density) + set("r", right, density) + set("b", bottom, density)
                + "})(document.documentElement.style);window.dispatchEvent(new Event('resize'))";
    }

    private static String set(String side, int px, float density) {
        return String.format(Locale.ROOT, "s.setProperty('--cut-%s','%.1fpx');", side, px / density);
    }
}
