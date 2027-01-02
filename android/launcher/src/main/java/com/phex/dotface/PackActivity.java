package com.phex.dotface;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONException;

/**
 * A pack on the whole screen (docs/launcher.md): the same screen that the game's own app has, with the files of the pack. Back leads to
 * the start screen. Each pack has an address of its own, so what it keeps is its own.
 */
public class PackActivity extends ToolActivity {
    static final String ID = "id", ITEM = "item";
    private static final int LOOK_MS = 1000, START_S = 40, SLOW_S = 120; // START_S from when the page is there, SLOW_S in all
    private final Handler main = new Handler(Looper.getMainLooper());
    private PackStore.Open pack;
    private String page;
    private volatile boolean there;
    private boolean shown, over;
    private int looks, waits;

    static void show(Activity from, String id, String item) {
        from.startActivity(new Intent(from, PackActivity.class).putExtra(ID, id).putExtra(ITEM, item));
    }

    /** Last Man Standing's server knows only the address its own app has (server/lms/main.js, ORIGINS). */
    static String host(String id) { return "lms".equals(id) ? WebAssets.HOST : id + "." + WebAssets.HOST; }

    @Override protected void onCreate(Bundle saved) {
        String id = getIntent().getStringExtra(ID);
        if (id != null) try {
            pack = Launcher.store(this).open(Launcher.pack(this, id));
            page = pack.pack.page(getIntent().getStringExtra(ITEM));
        } catch (IOException | JSONException e) {
            pack = null;
            Launcher.problem = e.getMessage();
        }
        super.onCreate(saved);
        if (pack != null) main.postDelayed(this::look, LOOK_MS);
    }

    @Override protected boolean ownPages() { return false; }
    @Override protected String startUrl() { return pack == null ? null : "https://" + host(pack.pack.id) + "/assets/web/" + page; }
    @Override protected void pageLoaded() { there = true; }
    @Override protected void tryBranch(String tag) { Toasts.show(this, "Films on a branch play only in the films' own app"); }

    @Override protected WebResourceResponse answer(WebResourceRequest request) {
        Uri url = request.getUrl();
        String library = WebAssets.vendorAsset(url.getHost(), url.getPath()), path = url.getPath(), root = "/assets/web/";
        if (library != null) { // the pack brings its own three.js
            try { InputStream in = pack.open(library.substring(4)); return WebAssets.library(library, in); } catch (IOException e) { return null; }
        }
        if (!host(pack.pack.id).equals(url.getHost())) return null;
        return WebAssets.serve(path != null && path.startsWith(root) ? path.substring(root.length()) : "", WebAssets.rangeOf(request), pack);
    }

    @Override protected void onStart() { super.onStart(); shown = true; }
    @Override protected void onStop() { super.onStop(); shown = false; }

    /** Does its page run? One that never says so gives way to the build before. */
    private void look() {
        WebView web = page();
        if (over || web == null) return;
        if (shown) { waits++; if (there) looks++; }
        web.evaluateJavascript("!!window.__started", (v) -> {
            if (over) return;
            if ("true".equals(v)) { over = true; Launcher.store(this).started(pack.pack.id, pack.build); return; }
            if (looks < START_S && waits < SLOW_S) { main.postDelayed(this::look, LOOK_MS); return; }
            over = true;
            if (Launcher.store(this).state(pack.pack.id).ok) return; // it has started before: a slow moment, not a broken build
            Launcher.problem = Launcher.store(this).drop(pack.pack.id, pack.build).build > 0
                    ? "The new build did not start, so you are back on the one before." : "It did not start. Get it again in a while.";
            finish();
        });
    }

    @Override protected void onDestroy() {
        if (pack != null && !over) { over = true; Launcher.store(this).closed(pack.pack.id, pack.build); }
        super.onDestroy();
    }
}
