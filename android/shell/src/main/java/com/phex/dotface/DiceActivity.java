package com.phex.dotface;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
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
 * Pictures and links (Last Man Standing's frame, Phex: the frame's discs did
 * nothing in the app): a page's file field opens Android's picker
 * (onShowFileChooser), Android.takePhoto() the camera (its small picture goes
 * back to window.__lmsPhoto as a data URL), Android.share(title, url) the share sheet.
 */
public class DiceActivity extends Activity {
    private static final String TAG = "PointellaDice";

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean loaded;
    private String update; // the page's message once a newer build is found
    private String step; // the update's last step (SelfUpdate.step), or null
    private final SelfUpdate.Progress progress = this::onStep;
    private static long goneAt; // when the page's process ended the last time
    private final Runnable again = this::recreate; // another set of pages (WebSet)

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        String start = startUrl();
        if (start == null) { finish(); return; }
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
                return answer(request);
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return WebAssets.openOutside(DiceActivity.this, request, Uri.parse(start).getHost());
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                loaded = true;
                pageLoaded();
                tellHole();
                tellUpdate();
                tellStep();
                tellSignIn();
            }
            // without this Android closes the whole app when the page's process ends
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                LastStop.pageGone(DiceActivity.this, detail.didCrash());
                long now = android.os.SystemClock.elapsedRealtime();
                boolean soon = goneAt > 0 && now - goneAt < 30000; // twice in a row: a page that can't start must not go round for ever
                goneAt = now;
                if (soon) finish(); else recreate();
                return true;
            }
        });
        if (saved == null) takeLink(getIntent());
        web.addJavascriptInterface(ownPages() ? new UpdateBridge() : new Bridge(), "Android");
        bridges(web);
        // a file field (<input type=file>): Android's own picker; without this the field does nothing in a WebView
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picked != null) picked.onReceiveValue(null);
                picked = callback;
                try { startActivityForResult(params.createIntent(), ASK_FILE); }
                catch (ActivityNotFoundException e) { picked = null; return false; }
                return true;
            }
        });
        // Android 15 draws apps edge to edge: keep the page clear of the status
        // and navigation bars (the header sat under the clock).
        boolean full = getResources().getBoolean(R.bool.dice_immersive);
        if (full && Build.VERSION.SDK_INT >= 28) { // before Android 15 a window on its side stays off the camera hole unless asked
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(5, 7, 15));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int l = insets.getSystemWindowInsetLeft(), t = insets.getSystemWindowInsetTop(),
                    r = insets.getSystemWindowInsetRight(), b = insets.getSystemWindowInsetBottom();
            DisplayCutout c = full && Build.VERSION.SDK_INT >= 28 ? insets.getDisplayCutout() : null;
            if (c == null) {
                v.setPadding(l, t, r, b);
                hole = full ? Cutout.script(0, 0, 0, 0, 1) : null;
            } else { // full screen: under the camera hole too, the page keeps its buttons clear of it
                int cl = c.getSafeInsetLeft(), ct = c.getSafeInsetTop(), cr = c.getSafeInsetRight(), cb = c.getSafeInsetBottom();
                v.setPadding(Cutout.pad(l, cl), Cutout.pad(t, ct), Cutout.pad(r, cr), Cutout.pad(b, cb));
                hole = Cutout.script(Cutout.clear(l, cl), Cutout.clear(t, ct), Cutout.clear(r, cr), Cutout.clear(b, cb),
                        getResources().getDisplayMetrics().density);
            }
            tellHole();
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        immersive();
        web.clearCache(true); // another set of pages may have come in (WebSet): nothing of the old one
        web.loadUrl(start);
        if (!ownPages()) return;
        WebSet.watch(this, web);
        WebSet.pages.add(again);
        SelfUpdate.listener = progress; // Android's answer (cancelled, failed) comes later
        SelfUpdate.clearNote(this); // opened after an update: its note has done its job
        checkUpdate();
        ResFiles.tidy(this); // the big files kept out of the APK: old ones go, changed ones come
    }

    // What Pointella Launcher does in another way (android/launcher: PackActivity, HomeActivity)

    /** The page to open; null: there is none, and the screen closes again. */
    protected String startUrl() { return WebAssets.ROOT + getString(R.string.dice_page); }
    /** One of the page's files. Any thread. */
    protected WebResourceResponse answer(WebResourceRequest request) { return WebAssets.respond(this, request); }
    /** Are these the app's own pages, which it updates and watches itself? A pack is not. */
    protected boolean ownPages() { return true; }
    protected void pageLoaded() { }
    protected final WebView page() { return web; }

    /** What an app on this page adds for its own page (AssetsActivity). */
    protected void bridges(WebView web) {
        String name = getString(R.string.page_bridge); // by name: the shell does not know the app's classes
        if (name.isEmpty()) return;
        try {
            Class<?> c = Class.forName(name);
            web.addJavascriptInterface(c.getConstructor(android.app.Activity.class, WebView.class).newInstance(this, web), c.getSimpleName());
        } catch (ReflectiveOperationException | LinkageError e) { Log.w(TAG, "no " + name, e); }
    }

    private static final int ASK_NOTES = 41, ASK_FILE = 42, ASK_PHOTO = 43;
    private ValueCallback<Uri[]> picked; // the file field waiting for Android's picker

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == ASK_FILE && picked != null) {
            picked.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            picked = null;
        } else if (code == ASK_PHOTO && result == RESULT_OK && data != null && data.getExtras() != null) {
            // no output file asked for: the camera app gives back a small picture, enough for a 192 px frame
            Object o = data.getExtras().get("data");
            if (!(o instanceof Bitmap)) return;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ((Bitmap) o).compress(Bitmap.CompressFormat.JPEG, 90, out);
            String url = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            if (web != null) web.evaluateJavascript("window.__lmsPhoto && window.__lmsPhoto('" + url + "')", null);
        }
    }

    /** The update itself: after Android's answer about notes when it asks (13+), else now. */
    protected final void startUpdate() {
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

    /** The pages of a branch, to try them before they are merged (the Films app); the steps go to the page as an update's do. */
    protected void tryBranch(String tag) { SelfUpdate.runBranch(this, tag, progress); }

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
    protected void checkUpdate() {
        String tag = getString(R.string.dice_release);
        if (tag.isEmpty()) return;
        new Thread(() -> {
            try {
                long latest = WebSet.newest(this, tag).version, mine = WebSet.known(this, ReleaseCheck.versionCode(this));
                if (!ReleaseCheck.newer(latest, mine)) return;
                main.post(() -> { update = ReleaseCheck.message(latest, mine, appName()); tellUpdate(); });
            } catch (Exception e) {
                Log.i(TAG, "update check: " + e);
            }
        }, "dice-update").start();
    }

    private String hole; // the camera hole's strips for the page (Cutout.script), full screen apps only

    private void tellHole() {
        if (!loaded || hole == null || web == null) return;
        web.evaluateJavascript(hole, null);
    }

    private String signIn; // the number the sign-in page sent along (SignInLink), as a script for the page

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeLink(intent);
    }

    private void takeLink(Intent intent) {
        String script = SignInLink.script(intent == null ? null : intent.getDataString());
        if (script == null) return;
        signIn = script;
        tellSignIn();
    }

    private void tellSignIn() {
        if (!loaded || signIn == null || web == null) return;
        web.evaluateJavascript(signIn, null);
        signIn = null;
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
        WebSet.pages.remove(again);
        WebSet.unwatch(web);
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface public void openOutside(String url) {
            main.post(() -> WebAssets.openOutside(DiceActivity.this, url));
        }

        /** Can the sign-in page in the browser open this app again (SignInLink)? Only an app whose manifest takes the link. */
        @JavascriptInterface public boolean signInLink() {
            return new Intent(Intent.ACTION_VIEW, Uri.parse(SignInLink.TRY)).addCategory(Intent.CATEGORY_BROWSABLE)
                    .setPackage(getPackageName()).resolveActivity(getPackageManager()) != null;
        }

        /** Why the app stopped the last time (LastStop): "" when nothing is new. */
        @JavascriptInterface public String lastStop() { return LastStop.report(DiceActivity.this); }
        @JavascriptInterface public void lastStopSeen() { LastStop.seen(DiceActivity.this); }
        /** What the page is at now, for that report. */
        @JavascriptInterface public void doing(String what) { LastStop.doing(DiceActivity.this, what); }

        @JavascriptInterface public void close() { main.post(DiceActivity.this::finish); }

        /** A photo for the frame: the phone's camera app; the picture comes back to window.__lmsPhoto. */
        @JavascriptInterface public void takePhoto() {
            main.post(() -> {
                try { startActivityForResult(new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE), ASK_PHOTO); }
                catch (ActivityNotFoundException e) { Log.w(TAG, "no camera app", e); }
            });
        }

        /** The share sheet with a link (a WebView has no navigator.share). */
        @JavascriptInterface public void share(String title, String url) {
            main.post(() -> {
                Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, url);
                try { startActivity(Intent.createChooser(send, title)); }
                catch (ActivityNotFoundException e) { Log.w(TAG, "nothing to share with", e); }
            });
        }

    }

    private final class UpdateBridge extends Bridge {
        /** The update bubble's tap: the newer APK comes down in the app, Android installs it over this one. */
        @JavascriptInterface public void update() {
            main.post(DiceActivity.this::startUpdate);
        }
    }
}
