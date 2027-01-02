package com.phex.dotface;

import android.content.Context;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/** What the launcher's two screens share: the store, and the list of what there is. */
final class Launcher {
    static final String LIST = "web/packs.json";
    private static PackStore store;
    /** What went wrong in a pack, for the start screen to say once. */
    static volatile String problem;

    private Launcher() { }

    static synchronized PackStore store(Context c) {
        if (store != null) return store;
        Context app = c.getApplicationContext();
        try {
            return store = new PackStore(new File(app.getFilesDir(), "launcher"), new File(app.getFilesDir(), "res"), Launcher::open, WebSet.key(WebSet.KEY),
                    new SharedRes(app), (title, bytes, why) -> Toasts.show(app, ResFiles.words(title, bytes, why)));
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    /** The list (ios/packs.json, the iPad's too) comes with the start screen's own pages, which are signed. */
    static JSONObject list(Context c) throws IOException, JSONException {
        try (InputStream in = WebAssets.own(c, LIST)) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        }
    }

    static List<PackStore.Pack> packs(Context c) throws IOException, JSONException { return PackStore.read(list(c)); }

    static PackStore.Pack pack(Context c, String id) throws IOException, JSONException {
        for (PackStore.Pack p : packs(c)) if (p.id.equals(id)) return p;
        throw new IOException("There is no such game.");
    }

    private static InputStream open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "Pointella-launcher");
        int code = c.getResponseCode();
        if (code / 100 == 2) return c.getInputStream();
        c.disconnect();
        if (code == 404) throw new FileNotFoundException("HTTP 404");
        throw new IOException("HTTP " + code);
    }
}
