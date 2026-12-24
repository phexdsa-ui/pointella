package com.phex.dotface;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * The singer: the whole Sing along page (tests/test-sing.html, bundled in
 * the app) on a full screen of its own. Singer in the floater's menu opens it;
 * the floater hides meanwhile and comes back when this closes (Back, or Back
 * to the floater in the page's menu).
 *
 * The page gets what a phone browser would give it: the front camera (asked
 * for here), song and picture files from the phone, and saving the split
 * voice to Downloads. The web (for Split voice's model) is reached as usual.
 * For the music library it also lists the phone's songs (asking for the
 * music permission first) and reads catalog songs from the web
 * (WebAssets /net/ and /phone/audio/).
 */
public class SingActivity extends Activity {
    static final String PAGE = WebAssets.ROOT + "tests/test-sing.html?app";
    /** Open with the music Library showing (the floater's Music item). */
    static final String EXTRA_LIBRARY = "library";
    private static final int ASK_CAMERA = 3;
    private static final int PICK_FILE = 4;
    private static final int ASK_SONGS = 5;

    private WebView web;
    private SongStore store;                      // the phone's songs, and what the page saves
    private final Handler main = new Handler(Looper.getMainLooper());
    private PermissionRequest waiting;            // the page's camera request, while Android asks
    private ValueCallback<Uri[]> picked;          // the page's file picker, while the phone's is open

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        store = new SongStore(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return WebAssets.respond(SingActivity.this, request);
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return WebAssets.openOutside(SingActivity.this, request); // links leave for the browser
            }
            /**
             * The page's process died (most often out of memory, as in a long
             * Split voice): instead of taking the whole app down, the singer
             * starts again on its Library.
             */
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                restartAfterCrash(view);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                main.post(() -> cameraFor(request));
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (waiting == request) waiting = null;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picked != null) picked.onReceiveValue(null);
                picked = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (ActivityNotFoundException e) {
                    picked = null;
                    Toasts.show(SingActivity.this, "No app to pick files with");
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidSing");
        setContentView(web);
        fullScreen();
        WebSet.pages.add(again);
        web.loadUrl(getIntent().getBooleanExtra(EXTRA_LIBRARY, false) ? PAGE + "&library" : PAGE);
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Already open: Music in the floater's menu shows the Library.
        if (web != null && intent.getBooleanExtra(EXTRA_LIBRARY, false)) {
            web.evaluateJavascript("window.dotfaceLibrary && dotfaceLibrary()", null);
        }
    }

    private void restartAfterCrash(WebView dead) {
        if (dead.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) dead.getParent()).removeView(dead);
        dead.destroy();
        if (web == dead) web = null;
        Toasts.show(this, "The singer ran out of memory and restarted");
        setIntent(getIntent().putExtra(EXTRA_LIBRARY, true));
        recreate();
    }

    /** Edge to edge with the bars hidden; a swipe from an edge shows them for a moment. */
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }

    // ---------- camera ----------

    /** Only the camera and the microphone (Sing with the mic) are given to the page,
     *  and only once Android allows them. */
    private void cameraFor(PermissionRequest request) {
        java.util.List<String> missing = new java.util.ArrayList<>();
        for (String r : request.getResources()) {
            String p = PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) ? Manifest.permission.CAMERA
                    : PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) ? Manifest.permission.RECORD_AUDIO : null;
            if (p == null) { request.deny(); return; }
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
        }
        if (missing.isEmpty()) {
            request.grant(request.getResources());
            return;
        }
        if (waiting != null) waiting.deny();
        waiting = request;
        requestPermissions(missing.toArray(new String[0]), ASK_CAMERA);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == ASK_SONGS) {
            // The library looks again (ui/library-panel.js listens for this).
            if (web != null) web.evaluateJavascript("dispatchEvent(new Event('android-songs'))", null);
            return;
        }
        if (code != ASK_CAMERA || waiting == null) return;
        PermissionRequest r = waiting;
        waiting = null;
        boolean all = results.length > 0;
        for (int result : results) all &= result == PackageManager.PERMISSION_GRANTED;
        if (all) r.grant(r.getResources());
        else r.deny();
    }

    // ---------- files from the phone ----------

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK_FILE || picked == null) return;
        picked.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        picked = null;
    }

    // ---------- leaving ----------

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { finish(); }

    @Override protected void onPause() {
        super.onPause();
        if (web != null) web.onPause(); // the song stops when the singer is not on screen
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    private final Runnable again = this::recreate; // another set of pages (WebSet)
    private boolean switching; // Over apps: the service shows the singer next, not the floater

    @Override protected void onDestroy() {
        WebSet.pages.remove(again);
        SongSplitJob.close(); // a split the page started goes with it
        if (web != null) {
            web.destroy();
            web = null;
        }
        store.drop();
        // The floater comes back (not while the singer only restarts: recreate(),
        // nor when it moved over the apps).
        if (OverlayService.running && !isChangingConfigurations() && !switching) {
            startService(new Intent(this, OverlayService.class).setAction(OverlayService.ACTION_SINGER_DONE));
        }
        super.onDestroy();
    }

    /** What the page may ask of the app (window.AndroidSing; see src/app/android.js). */
    private class Bridge {
        /** The monitor (ui/perf-hud.js): the app's CPU, memory, battery and thermal numbers (PerfStats). */
        @JavascriptInterface public String perfStats() { return PerfStats.json(SingActivity.this); }
        /** The phone's songs for the library, or "ask". */
        @JavascriptInterface public String songs() { return store.songs(); }
        /** The songs saved from the Library: listed even without the music permission. */
        @JavascriptInterface public String savedSongs() { return store.savedSongs(); }
        /** Asks Android for the music permission; the page hears 'android-songs' after. */
        @JavascriptInterface public void askSongs() {
            main.post(() -> requestPermissions(new String[] { SongStore.permission() }, ASK_SONGS));
        }
        /** Back to the floater. */
        @JavascriptInterface public void close() { main.post(SingActivity.this::finish); }
        /** Over apps in the page: the singer goes on in a see-through window over every app. */
        @JavascriptInterface public void overApps() {
            main.post(() -> {
                if (!OverlayService.running) return;
                switching = true;
                startService(new Intent(SingActivity.this, OverlayService.class).setAction(OverlayService.ACTION_SINGER_OVER_APPS));
                finish();
            });
        }
        // Split voice in the app (SongSplitJob): the page's own split ran out of memory.
        @JavascriptInterface public String splitStart() { return SongSplitJob.start(SingActivity.this); }
        @JavascriptInterface public void splitPush(String base64) { SongSplitJob.push(base64); }
        @JavascriptInterface public void splitEnd() { SongSplitJob.end(); }
        @JavascriptInterface public String splitState() { return SongSplitJob.state(); }
        @JavascriptInterface public String splitRead(int from, int n) { return SongSplitJob.read(from, n); }
        @JavascriptInterface public void splitClose() { SongSplitJob.close(); }
        @JavascriptInterface public void toast(String text) {
            main.post(() -> Toasts.show(SingActivity.this, text));
        }
        /** Like saveStart, for a Library song: it goes to Music/Pointella, where music apps and the Phone tab find it. */
        @JavascriptInterface public void saveMusicStart(String name, String mime) { store.start(name, mime, true); }
        // A file in pieces: saveStart, saveChunk (base64) as often as needed, saveEnd (where it went, "" if not kept).
        @JavascriptInterface public void saveStart(String name, String mime) { store.start(name, mime, false); }
        @JavascriptInterface public void saveChunk(String base64) { store.chunk(base64); }
        @JavascriptInterface public String saveEnd() { return store.end(); }
    }
}
