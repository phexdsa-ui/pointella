package com.phex.dotface;

import android.content.pm.PackageManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Pointella Assets' one page (games/assets.html): what is kept, for which app, and what can go. */
public class AssetsActivity extends DiceActivity {
    @Override protected void bridges(WebView web) { web.addJavascriptInterface(new Assets(), "Assets"); }

    private final class Assets {
        /** { all, spare, apps: [{ id, name, bytes }] }, sizes in bytes; apps that are gone are forgotten first. */
        @JavascriptInterface public String held() {
            AssetsProvider.clean(AssetsActivity.this, ResStore.REST);
            ResStore.Held h = AssetsProvider.store(AssetsActivity.this).held();
            try {
                JSONArray apps = new JSONArray();
                for (int i = 0; i < h.apps.size(); i++) apps.put(new JSONObject().put("id", h.apps.get(i)).put("name", name(h.apps.get(i))).put("bytes", h.bytes.get(i)));
                return new JSONObject().put("all", h.all).put("spare", h.spare).put("apps", apps).toString();
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        }

        /** Deletes what no app needs, now. */
        @JavascriptInterface public void clean() { AssetsProvider.clean(AssetsActivity.this, 0); }
    }

    private String name(String app) {
        PackageManager pm = getPackageManager();
        try { return String.valueOf(pm.getApplicationInfo(app, 0).loadLabel(pm)); } catch (PackageManager.NameNotFoundException e) { return app; }
    }
}
