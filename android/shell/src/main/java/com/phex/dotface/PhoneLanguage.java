package com.phex.dotface;

import java.util.Locale;

/** A language as a page or a phone writes it ("de-AT", "zh_Hant", "nb", "iw") in the short form ML Kit's translator knows. */
final class PhoneLanguage {
    private PhoneLanguage() { }

    static String of(String tag) {
        String l = tag == null ? "" : tag.toLowerCase(Locale.ROOT).split("[-_]", 2)[0];
        switch (l) {
            case "nb": case "nn": return "no";
            case "iw": return "he";
            case "in": return "id";
            case "fil": return "tl";
            default: return l;
        }
    }
}
