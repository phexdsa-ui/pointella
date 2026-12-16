package com.phex.dotface;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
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
 * its window.Android has close, openOutside and update. A newer build: the
 * page's update speech bubble (games/dice-update.js) says so, a tap updates
 * in the app (SelfUpdate: download, Android installs) and each step goes to
 * the page (diceUpdating) for the bubble's dots and the face's scan. three.js and
 * cannon-es come from the APK when bundled (WebAssets.vendorAsset), else
 * from jsdelivr. After the update the app opens again by itself
 * (SelfUpdate.Restarter); on Android 13+ the tap first asks to allow notes,
 * for the "updated, tap to open" note when Android keeps it from opening.
 */
public class DiceActivity extends Activity {
    private static final String TAG = "PointellaDice";

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean loaded;
    private String update; // the page's message once a newer build is found
    private String step; // the update's last step (SelfUpdate.step), or null
    private final SelfUpdate.Progress progress = this::onStep;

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
                tellStep();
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
        immersive();
        web.loadUrl(WebAssets.ROOT + getString(R.string.dice_page));
        SelfUpdate.listener = progress; // Android's answer (cancelled, failed) comes later
        SelfUpdate.clearNote(this); // opened after an update: its note has done its job
        checkUpdate();
    }

    private static final int ASK_NOTES = 41;

    /** The update itself: after Android's answer about notes when it asks (13+), else now. */
    private void startUpdate() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && !getSharedPreferences("self-update", MODE_PRIVATE).getBoolean("askedNotes", false)) {
            getSharedPreferences("self-update", MODE_PRIVATE).edit().putBoolean("askedNotes", true).apply();
            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, ASK_NOTES);
            return;
        }
        runUpdate();
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code == ASK_NOTES) runUpdate(); // allowed or not, the update goes on
    }

    private void runUpdate() {
        String tag = getString(R.string.dice_release), apk = getString(R.string.dice_apk);
        if (tag.isEmpty() || apk.isEmpty()) return;
        SelfUpdate.run(this, tag, apk, appName(), progress);
    }

    /**
     * R.bool.dice_immersive (Last Man Standing): the status and navigation bars
     * hide, a swipe from an edge shows them for a moment. Again whenever the
     * window gets the focus back (Android brings them back after a dialog).
     */
    private void immersive() {
        if (!getResources().getBoolean(R.bool.dice_immersive)) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    /** The dice app looks for a newer build of itself, quietly (no network: no answer). */
    private void checkUpdate() {
        String tag = getString(R.string.dice_release);
        if (tag.isEmpty()) return;
        new Thread(() -> {
            try {
                long latest = ReleaseCheck.latest(tag), mine = ReleaseCheck.versionCode(this);
                if (!ReleaseCheck.newer(latest, mine)) return;
                main.post(() -> { update = ReleaseCheck.message(latest, mine, appName()); tellUpdate(); });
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

    /** The app's own name (Pointella Dice, Pointella Tower), for the bubble's words. */
    private String appName() {
        CharSequence label = getApplicationInfo().loadLabel(getPackageManager());
        return label != null ? label.toString() : "Pointella Dice";
    }

    /** A step of the update, from any thread: to the page's bubble and face. */
    private void onStep(String json) {
        main.post(() -> { step = json; tellStep(); });
    }

    private void tellStep() {
        if (!loaded || step == null || web == null) return;
        web.evaluateJavascript("window.__diceUpdating=" + step + ";window.diceUpdating&&diceUpdating(window.__diceUpdating)", null);
    }

    @Override protected void onDestroy() {
        if (SelfUpdate.listener == progress) SelfUpdate.listener = null;
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface public void openOutside(String url) {
            main.post(() -> WebAssets.openOutside(DiceActivity.this, url));
        }

        @JavascriptInterface public void close() { main.post(DiceActivity.this::finish); }

        /** The update bubble's tap: the newer APK comes down in the app, Android installs it over this one. */
        @JavascriptInterface public void update() {
            main.post(DiceActivity.this::startUpdate);
        }
    }
}
