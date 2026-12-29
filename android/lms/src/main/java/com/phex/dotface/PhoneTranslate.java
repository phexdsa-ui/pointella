package com.phex.dotface;

import android.app.Activity;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.nl.languageid.LanguageIdentification;
import com.google.mlkit.nl.languageid.LanguageIdentifier;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Chat lines translated on the phone itself (docs/lms/translate.md): the page asks here when the game's server can't
 * (games/lms/translate.js, window.PhoneTranslate). Google's ML Kit; the texts stay on the phone. A language is fetched
 * the first time it is needed, about 30 MB, only over Wi-Fi. DiceActivity makes one (R.string.page_bridge).
 */
public final class PhoneTranslate {
    private static final String TAG = "PhoneTranslate";
    private final Activity activity;
    private final WebView web;
    private LanguageIdentifier which;
    private final Map<String, Translator> made = new HashMap<>(); // only on the main thread

    public PhoneTranslate(Activity activity, WebView web) { this.activity = activity; this.web = web; }

    /** The answer goes to window.__lmsTranslated({ n, text, from } | { n, same } | { n, no }). */
    @JavascriptInterface public void ask(int n, String text, String to) {
        activity.runOnUiThread(() -> {
            String target = TranslateLanguage.fromLanguageTag(PhoneLanguage.of(to));
            if (target == null || text == null) { say(n, "no", true); return; }
            if (which == null) which = LanguageIdentification.getClient();
            which.identifyLanguage(text).addOnFailureListener(e -> fail(n, e)).addOnSuccessListener(tag -> {
                String from = TranslateLanguage.fromLanguageTag(PhoneLanguage.of(tag));
                if (from == null) { say(n, "no", true); return; }
                if (from.equals(target)) { say(n, "same", true); return; }
                Translator t = made.get(from);
                if (t == null) made.put(from, t = Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(from).setTargetLanguage(target).build()));
                Translator tr = t;
                tr.downloadModelIfNeeded(new DownloadConditions.Builder().requireWifi().build()).addOnFailureListener(e -> fail(n, e))
                        .addOnSuccessListener(v -> tr.translate(text).addOnFailureListener(e -> fail(n, e)).addOnSuccessListener(said -> {
                            try { send(new JSONObject().put("n", n).put("text", said).put("from", from)); } catch (Exception e) { fail(n, e); }
                        }));
            });
        });
    }

    private void fail(int n, Exception e) { Log.w(TAG, "not translated", e); say(n, "no", true); }

    private void say(int n, String key, boolean v) {
        try { send(new JSONObject().put("n", n).put(key, v)); } catch (Exception e) { Log.w(TAG, "no answer", e); }
    }

    private void send(JSONObject o) {
        if (!activity.isDestroyed()) web.evaluateJavascript("window.__lmsTranslated && window.__lmsTranslated(" + o + ")", null);
    }
}
