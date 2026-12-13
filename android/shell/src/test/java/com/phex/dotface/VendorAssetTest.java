package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** WebAssets.vendorAsset: which CDN addresses the APK answers itself (dice table offline). */
public class VendorAssetTest {
    @Test public void threeAndCannonComeFromTheApk() {
        assertEquals("web/vendor/npm/three@0.170.0/build/three.module.js",
                WebAssets.vendorAsset("cdn.jsdelivr.net", "/npm/three@0.170.0/build/three.module.js"));
        assertEquals("web/vendor/npm/three@0.170.0/examples/jsm/geometries/ConvexGeometry.js",
                WebAssets.vendorAsset("cdn.jsdelivr.net", "/npm/three@0.170.0/examples/jsm/geometries/ConvexGeometry.js"));
        assertEquals("web/vendor/npm/cannon-es@0.20.0/dist/cannon-es.js",
                WebAssets.vendorAsset("CDN.jsdelivr.net", "/npm/cannon-es@0.20.0/dist/cannon-es.js"));
    }

    @Test public void otherHostsAndPathsGoToTheWeb() {
        assertNull(WebAssets.vendorAsset("unpkg.com", "/npm/three@0.170.0/build/three.module.js"));
        assertNull(WebAssets.vendorAsset("cdn.jsdelivr.net", "/gh/x/y.js"));
        assertNull(WebAssets.vendorAsset(null, "/npm/a.js"));
        assertNull(WebAssets.vendorAsset("cdn.jsdelivr.net", null));
    }

    @Test public void noClimbingOutOfVendor() {
        assertNull(WebAssets.vendorAsset("cdn.jsdelivr.net", "/npm/../../games/dice.html"));
        assertNull(WebAssets.vendorAsset("cdn.jsdelivr.net", "/npm//etc/x"));
        assertNull(WebAssets.vendorAsset("cdn.jsdelivr.net", "/npm/a\\..\\b.js"));
    }
}
