package com.phex.dotface;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import com.phex.pointella.shell.R;

/**
 * Dice games (games/dice.html): in Pointella opened from the floater's
 * Games ring › Dice, and the whole of the dice app (android/dice), which
 * sets its own page (R.string.dice_page: starts on one game) and release
 * (R.string.dice_release: offers a newer build). A plain full-screen page:
 * its window.Android has close, openOutside and update. three.js and
 * cannon-es come from the APK when bundled (WebAssets.vendorAsset), else
 * from jsdelivr.
 */
public class DiceActivity extends Activity {
    private static final String TAG = "PointellaDice";

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean loaded;
    private String update; // the page's message once a newer build is found

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(5, 7, 15));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // dice clacks after the first tap
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return WebAssets.respond(DiceActivity.this, request);
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return WebAssets.openOutside(DiceActivity.this, request);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                loaded = true;
                tellUpdate();
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        // Android 15 draws apps edge to edge: keep the page clear of the status
        // and navigation bars (the header sat under the clock).
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(5, 7, 15));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        web.loadUrl(WebAssets.ROOT + getString(R.string.dice_page));
        checkUpdate();
    }

    /** The dice app looks for a newer build of itself, quietly (no network: no answer). */
    private void checkUpdate() {
        String tag = getString(R.string.dice_release);
        if (tag.isEmpty()) return;
        new Thread(() -> {
            try {
                long latest = ReleaseCheck.latest(tag), mine = ReleaseCheck.versionCode(this);
                if (!ReleaseCheck.newer(latest, mine)) return;
                main.post(() -> { update = ReleaseCheck.message(latest, mine); tellUpdate(); });
            } catch (Exception e) {
                Log.i(TAG, "update check: " + e);
            }
        }, "dice-update").start();
    }

    /** The page shows its update pill (games/dice.html, diceUpdate) once both are there. */
    private void tellUpdate() {
        if (!loaded || update == null || web == null) return;
        web.evaluateJavascript("window.__diceUpdate=" + update + ";window.diceUpdate&&diceUpdate(window.__diceUpdate)", null);
    }

    @Override protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface public void openOutside(String url) {
            main.post(() -> WebAssets.openOutside(DiceActivity.this, url));
        }

        @JavascriptInterface public void close() { main.post(DiceActivity.this::finish); }

        /** The update pill: the newer APK downloads in the browser, Android then offers to install it. */
        @JavascriptInterface public void update() {
            String tag = getString(R.string.dice_release), apk = getString(R.string.dice_apk);
            if (tag.isEmpty() || apk.isEmpty()) return;
            main.post(() -> WebAssets.openOutside(DiceActivity.this, ReleaseCheck.downloadUrl(tag, apk)));
        }
    }
}
