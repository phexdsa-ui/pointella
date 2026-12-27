package com.phex.dotface;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The way back from the Google sign-in page in the browser into the app: pointella-lms://signin/123456, the number the
 * page would otherwise ask to type (docs/lms/google.md). Any page can open such a link, so only six digits get through,
 * and the server takes them only from the player who began the sign-in.
 */
final class SignInLink {
    static final String TRY = "pointella-lms://signin/000000";
    private static final Pattern LINK = Pattern.compile("pointella-lms://signin/([0-9]{6})");

    private SignInLink() {}

    /** What the page is told (games/lms/ui.js, lmsSignIn), or null when the link is not one of ours. */
    static String script(String link) {
        Matcher m = link == null ? null : LINK.matcher(link);
        return m == null || !m.matches() ? null : "window.__lmsSignIn='" + m.group(1) + "';window.lmsSignIn&&lmsSignIn()";
    }
}
