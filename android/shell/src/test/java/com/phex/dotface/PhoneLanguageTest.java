package com.phex.dotface;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class PhoneLanguageTest {
    @Test public void shortForms() {
        assertEquals("de", PhoneLanguage.of("de-AT"));
        assertEquals("zh", PhoneLanguage.of("zh_Hant"));
        assertEquals("no", PhoneLanguage.of("nb"));
        assertEquals("he", PhoneLanguage.of("iw"));
        assertEquals("tl", PhoneLanguage.of("fil-PH"));
    }

    @Test public void nothingStaysNothing() {
        assertEquals("", PhoneLanguage.of(null));
        assertEquals("und", PhoneLanguage.of("und"));
    }
}
