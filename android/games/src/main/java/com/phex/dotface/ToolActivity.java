package com.phex.dotface;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.view.Display;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.phex.pointella.shell.R;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * A tool as an app of its own (docs/game-apps.md, "The tools"): the shell's full screen page, and what a page can't do by
 * itself in an app: put a file into the phone's downloads, and use what was copied. The page's side is toolApp in
 * games/game-app.js; a file is opened with Android's own picker (DiceActivity).
 */
public class ToolActivity extends DiceActivity {
    private static final int ASK_WHERE = 61;
    private WebView page;
    private String waiting; // the text that waits for Android's answer where to put it (before Android 10)

    @Override protected void bridges(WebView web) {
        page = web;
        web.addJavascriptInterface(new Tool(), "Tool");
    }

    /** Back from another page of the app (the Galaxy designer opens a system), or from what a page has opened over itself
     *  (a film in the Films page: its address ends with #open), goes to the one before, else out of the app. */
    @Override public void onBackPressed() {
        String at = page == null ? null : page.getUrl(), first = WebAssets.ROOT + getString(R.string.dice_page);
        if (at != null && (at.endsWith("#open") || !at.split("[?#]")[0].equals(first)) && page.canGoBack()) page.goBack();
        else super.onBackPressed();
    }

    /**
     * A film is on (games/films.html): the screen lies on its side, never goes dark, and draws as many pictures a second as it
     * can (many phones keep an app at 60 unless it asks). Over, all of it is as before.
     */
    private void watching(boolean on) {
        setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.preferredDisplayModeId = on ? fastest() : 0;
        getWindow().setAttributes(lp);
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @SuppressWarnings("deprecation") // getDefaultDisplay: Android 8 to 10 have nothing newer
    private int fastest() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode now = d.getMode();
        Display.Mode[] all = d.getSupportedModes();
        int[][] sizes = new int[all.length][];
        float[] rates = new float[all.length];
        for (int i = 0; i < all.length; i++) {
            sizes[i] = new int[] { all[i].getPhysicalWidth(), all[i].getPhysicalHeight() };
            rates[i] = all[i].getRefreshRate();
        }
        int i = FastScreen.pick(sizes, rates, now.getPhysicalWidth(), now.getPhysicalHeight());
        return i < 0 ? 0 : all[i].getModeId();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != ASK_WHERE) return;
        String text = waiting;
        waiting = null;
        if (text == null || result != Activity.RESULT_OK || data == null || data.getData() == null) return;
        try { write(data.getData(), text); }
        catch (IOException | SecurityException e) { Toasts.show(this, "The file was not saved: " + e.getMessage()); }
    }

    private void write(Uri to, String text) throws IOException {
        try (OutputStream out = getContentResolver().openOutputStream(to)) {
            if (out == null) throw new FileNotFoundException("no place for it");
            out.write(text.getBytes(StandardCharsets.UTF_8));
        }
    }

    private final class Tool {
        /** Puts a file into the phone's downloads. Before Android 10 an app has to ask where. */
        @JavascriptInterface public void save(String name, String text) {
            if (Build.VERSION.SDK_INT < 29) {
                runOnUiThread(() -> {
                    waiting = text;
                    Intent ask = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                    try { startActivityForResult(ask, ASK_WHERE); }
                    catch (ActivityNotFoundException e) { waiting = null; Toasts.show(ToolActivity.this, "No app to save files with"); }
                });
                return;
            }
            ContentValues about = new ContentValues();
            about.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            about.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            Uri to = null;
            try {
                to = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, about);
                if (to == null) throw new FileNotFoundException("no place for it");
                write(to, text);
            } catch (IOException | RuntimeException e) {
                if (to != null) getContentResolver().delete(to, null, null);
                Toasts.show(ToolActivity.this, "The file was not saved: " + e.getMessage());
            }
        }

        /** A film starts or is over. */
        @JavascriptInterface public void watching(boolean on) { runOnUiThread(() -> ToolActivity.this.watching(on)); }

        /** A film that is still on a branch: its signed pages from the branch's preview release (docs/films.md). */
        @JavascriptInterface public void branch(String tag) { runOnUiThread(() -> tryBranch(tag)); }

        /** The preview release whose pages show, or empty. */
        @JavascriptInterface public String trial() { return WebSet.trial(ToolActivity.this); }

        /** Back to the regular pages. */
        @JavascriptInterface public void leave() { WebSet.leave(ToolActivity.this); }

        @JavascriptInterface public void copy(String text) {
            clipboard().setPrimaryClip(ClipData.newPlainText(getString(R.string.dice_release), text));
        }

        /** What was copied last, as text; empty when there is nothing. */
        @JavascriptInterface public String pasted() {
            ClipData clip = clipboard().getPrimaryClip();
            CharSequence text = clip == null || clip.getItemCount() == 0 ? null : clip.getItemAt(0).coerceToText(ToolActivity.this);
            return text == null ? "" : text.toString();
        }

        private ClipboardManager clipboard() { return (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE); }
    }
}
