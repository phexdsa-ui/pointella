package com.phex.dotface;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/**
 * Dice games (games/dice.html), opened from the floater's Games ring › Dice.
 * A plain full-screen page: its window.Android has close and openOutside.
 * three.js and cannon-es come from jsdelivr, so it needs the network once
 * (the WebView caches them after that).
 */
public class DiceActivity extends Activity {
    static final String PAGE = WebAssets.ROOT + "games/dice.html";

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());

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
        web.loadUrl(PAGE);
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
    }
}
