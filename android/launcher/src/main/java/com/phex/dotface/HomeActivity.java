package com.phex.dotface;

import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Pointella Launcher's start screen (games/ipad.html, the iPad's too; docs/launcher.md). The page asks with window.Core.ask(n, json) and
 * gets its answer in window.coreAnswer(n, answer, error); news come in window.coreSays. What each question means stands at the page's top.
 *
 * The page and the list are the launcher's own set of pages (WebSet): a newer one comes by itself and shows when nobody looks. Only
 * when the Android part changed does the page offer the new app.
 */
public class HomeActivity extends DiceActivity {
    private static final Map<String, Long> newer = new ConcurrentHashMap<>();
    private static final AtomicInteger getting = new AtomicInteger();
    private static final ExecutorService work = Executors.newCachedThreadPool();
    private static volatile long app;      // a newer launcher that has to be installed
    private static volatile String pages;  // the release with newer pages for it, or null

    @Override protected void bridges(WebView web) { web.addJavascriptInterface(new Core(), "Core"); }
    @Override protected void checkUpdate() { } // the page asks (check)

    @Override protected void onStop() {
        super.onStop();
        String tag = pages;
        if (tag == null || getting.get() > 0) return;
        pages = null;
        work.execute(() -> WebSet.update(getApplicationContext(), tag, (json) -> { }));
    }

    @Override protected void onResume() { super.onResume(); say("{\"refresh\":true}"); } // back from a game: it may have brought files

    private final class Core {
        @JavascriptInterface public void ask(int n, String json) {
            work.execute(() -> {
                String answer = "null", error = "null";
                try { answer = answerTo(new JSONObject(json)); }
                catch (Exception e) { Log.i("PointellaLauncher", json, e); error = SelfUpdate.quote(words(e)); }
                run("window.coreAnswer&&coreAnswer(" + n + "," + answer + "," + error + ")");
            });
        }
    }

    static String words(Exception e) {
        if (e instanceof FileNotFoundException) return "It is not there right now. Try again in a few minutes.";
        if (e instanceof java.net.UnknownHostException) return "There is no internet right now.";
        if (e instanceof java.net.SocketException || e instanceof java.net.SocketTimeoutException || e instanceof javax.net.ssl.SSLException) return "The connection dropped. Try again.";
        return String.valueOf(e.getMessage());
    }

    private void run(String script) { runOnUiThread(() -> { if (page() != null && !isDestroyed()) page().evaluateJavascript(script, null); }); }
    private void say(String json) { run("window.coreSays&&coreSays(" + json + ")"); }

    private String answerTo(JSONObject m) throws IOException, JSONException {
        PackStore store = Launcher.store(this);
        String id = m.optString("id");
        switch (m.getString("do")) {
            case "state": return state();
            case "check": check(); return state();
            case "outside": WebAssets.openOutside(this, m.optString("url")); return "true";
            case "update": runOnUiThread(this::startUpdate); return "true";
            case "get": get(Launcher.pack(this, id)); return state();
            case "open":
                Launcher.pack(this, id).page(m.optString("item")); // it has such a page
                runOnUiThread(() -> PackActivity.show(this, id, m.optString("item")));
                return "true";
            case "remove":
                store.remove(Launcher.pack(this, id).id); newer.remove(id); store.tidy(Launcher.packs(this));
                return state();
            default: throw new IOException("no such thing");
        }
    }

    /** What the list says goes to the page as it is, with what this phone has of it. */
    private String state() throws IOException, JSONException {
        JSONObject all = Launcher.list(this);
        JSONArray packs = new JSONArray();
        for (PackStore.Pack p : PackStore.read(all)) {
            PackStore.Open at = Launcher.store(this).look(p);
            Long n = newer.get(p.id);
            packs.put(p.said.put("build", at == null ? 0 : at.build).put("bytes", at == null ? 0 : at.bytes()).put("newer", at == null || n == null ? 0 : n).put("fits", true));
        }
        long mine = ReleaseCheck.build(version());
        String why = Launcher.problem;
        Launcher.problem = null;
        return all.put("packs", packs).put("build", mine).put("core", Math.max(mine, app)).put("problem", why == null ? "" : why).toString();
    }

    private long version() {
        try { return ReleaseCheck.versionCode(this); } catch (android.content.pm.PackageManager.NameNotFoundException e) { return 0; }
    }

    private void check() throws IOException, JSONException {
        for (PackStore.Pack p : Launcher.packs(this)) {
            if (Launcher.store(this).state(p.id).build <= 0) continue;
            try { long n = Launcher.store(this).newer(p); if (n > 0) newer.put(p.id, n); else newer.remove(p.id); }
            catch (FileNotFoundException e) { /* its release is being made anew: it stops no other */ }
        }
        WebSet.Newest n = WebSet.newest(this, getString(com.phex.pointella.shell.R.string.dice_release));
        if (n.version <= WebSet.known(this, version())) return;
        if (WebSet.fits(this, n.tag)) pages = n.tag; else app = ReleaseCheck.build(n.version);
    }

    private void get(PackStore.Pack p) throws IOException, JSONException {
        getting.incrementAndGet();
        try {
            int[] last = { -1 };
            Launcher.store(this).install(p, (stage, pct) -> {
                int now = (stage.equals("download") ? 0 : stage.equals("unpack") ? 1000 : 2000) + Math.max(0, pct);
                if (now == last[0]) return;
                last[0] = now;
                say("{\"id\":" + SelfUpdate.quote(p.id) + ",\"stage\":\"" + stage + "\",\"pct\":" + Math.max(0, pct) + "}");
            });
            newer.remove(p.id);
        } finally { getting.decrementAndGet(); }
        Launcher.store(this).tidy(Launcher.packs(this));
    }
}
