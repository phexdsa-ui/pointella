package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** SignInLink: only six digits reach the page. */
public class SignInLinkTest {
    @Test public void handsTheNumberToThePage() {
        assertEquals("window.__lmsSignIn='048213';window.lmsSignIn&&lmsSignIn()", SignInLink.script("pointella-lms://signin/048213"));
        assertNotNull(SignInLink.script(SignInLink.TRY));
    }

    @Test public void nothingElseGetsThrough() {
        for (String link : new String[] {null, "", "https://signin/048213", "pointella-lms://signin/12345", "pointella-lms://signin/1234567",
                "pointella-lms://signin/123456'", "pointella-lms://signin/123456\n", "pointella-lms://signin/123456?x=1", "pointella-lms://signin/١٢٣٤٥٦",
                "pointella-lms://signin/';alert(1)//", "xpointella-lms://signin/123456"}) assertNull(link, SignInLink.script(link));
    }
}
