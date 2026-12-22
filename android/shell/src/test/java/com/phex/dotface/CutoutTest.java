package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.Locale;
import org.junit.Test;

/** Cutout: what is padded and what the page keeps clear itself, with a camera hole. */
public class CutoutTest {
    @Test public void theHoleAloneIsNotPadded() {
        assertEquals(0, Cutout.pad(75, 75));
        assertEquals(75, Cutout.clear(75, 75));
        assertEquals(0, Cutout.pad(0, 0));
        assertEquals(0, Cutout.clear(0, 0));
    }

    @Test public void theKeyboardStillIs() {
        assertEquals(600, Cutout.pad(600, 0));
        assertEquals(600, Cutout.pad(600, 75));
        assertEquals(0, Cutout.clear(600, 75)); // the padding covers the hole
    }

    @Test public void thePageGetsCssPixels() {
        Locale was = Locale.getDefault();
        try {
            Locale.setDefault(Locale.GERMANY); // a comma in the number would break the style
            String js = Cutout.script(75, 0, 0, 0, 2.5f);
            assertTrue(js, js.contains("s.setProperty('--cut-l','30.0px')"));
            assertTrue(js, js.contains("s.setProperty('--cut-r','0.0px')"));
            assertTrue(js, js.contains("new Event('resize')"));
        } finally {
            Locale.setDefault(was);
        }
    }
}
