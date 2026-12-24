package com.phex.dotface;

import android.Manifest;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/**
 * The phone's songs and saving files, for both singers: full screen
 * (SingActivity) and over apps (SingerOverlay). A Library song goes to
 * Music/Pointella in the phone's music library, where music apps and the
 * Library's Phone tab find it; anything else to Downloads.
 */
final class SongStore {
    static final String FOLDER = "/Pointella";

    private final Context context;
    private OutputStream saving; // a file the page is saving
    private Uri savingUri;
    private String savingName;

    SongStore(Context context) { this.context = context; }

    // ---------- the list ----------

    static String permission() {
        return Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_AUDIO : Manifest.permission.READ_EXTERNAL_STORAGE;
    }

    private boolean allowed() {
        return context.checkSelfPermission(permission()) == PackageManager.PERMISSION_GRANTED;
    }

    /** The phone's songs as JSON [{ id, title, artist, duration (ms) }], or "ask" without the permission. */
    String songs() { return allowed() ? list() : "ask"; }

    /** Without the permission: the songs Pointella saved itself (Android 10 on shows an app its own files). */
    String savedSongs() { return Build.VERSION.SDK_INT >= 29 ? list() : "[]"; }

    private String list() {
        JSONArray out = new JSONArray();
        String[] cols = { MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST, MediaStore.Audio.Media.DURATION };
        String which = MediaStore.Audio.Media.IS_MUSIC + " != 0";
        String[] args = null;
        if (Build.VERSION.SDK_INT >= 29) { // what was saved here counts, whatever Android takes it for
            which += " OR " + MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?";
            args = new String[] { Environment.DIRECTORY_MUSIC + FOLDER + "/%" };
        }
        try (Cursor c = context.getContentResolver().query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, cols,
                which, args, MediaStore.Audio.Media.TITLE + " COLLATE NOCASE")) {
            while (c != null && c.moveToNext() && out.length() < 2000) {
                JSONObject s = new JSONObject();
                s.put("id", c.getLong(0));
                s.put("title", c.getString(1));
                s.put("artist", c.getString(2));
                s.put("duration", c.getLong(3));
                out.put(s);
            }
        } catch (JSONException | RuntimeException e) {
            return "[]";
        }
        return out.toString();
    }

    // ---------- saving: start, chunk (base64) as often as needed, end ----------

    /** music: into the phone's Music/Pointella folder, else Downloads. */
    synchronized void start(String name, String mime, boolean music) {
        try {
            open(name, mime, music);
        } catch (IOException | RuntimeException e) {
            failed(e);
        }
    }

    synchronized void chunk(String base64) {
        if (saving == null) return;
        try {
            saving.write(Base64.decode(base64, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            failed(e);
        }
    }

    /** Where the file went, or "" when it was not kept. */
    synchronized String end() {
        String where = null;
        try {
            where = close(true);
        } catch (RuntimeException e) {
            failed(e);
        }
        if (where != null) Toasts.show(context, "Saved: " + where);
        return where == null ? "" : where;
    }

    /** The singer closes: a file only half there goes. */
    synchronized void drop() {
        try { close(false); } catch (RuntimeException ignored) { }
    }

    private void failed(Exception e) {
        drop();
        Toasts.show(context, "Not saved: " + e.getMessage());
    }

    private void open(String name, String mime, boolean music) throws IOException {
        drop();
        String safe = SongFile.safe(name, music ? "pointella-song.mp3" : "pointella-file");
        String type = music ? SongFile.audioType(safe, mime) : mime == null ? "application/octet-stream" : mime;
        savingName = (music ? Environment.DIRECTORY_MUSIC + FOLDER + "/" : "Downloads/") + safe;
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
            v.put(MediaStore.MediaColumns.MIME_TYPE, type);
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            if (music) v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MUSIC + FOLDER);
            savingUri = context.getContentResolver().insert(music ? MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (savingUri == null) throw new IOException(music ? "Music is not available" : "Downloads is not available");
            saving = context.getContentResolver().openOutputStream(savingUri);
            if (saving == null) throw new IOException("the file did not open");
        } else {
            // Before Android 10, without asking for storage: the app's own folder.
            File dir = context.getExternalFilesDir(music ? Environment.DIRECTORY_MUSIC : Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) throw new IOException("no storage");
            savingUri = Uri.fromFile(new File(dir, safe));
            saving = new FileOutputStream(new File(dir, safe));
        }
    }

    /** Ends the file being saved; keep=false throws it away. Says where it went. */
    private String close(boolean keep) {
        Uri uri = savingUri;
        savingUri = null;
        if (saving != null) {
            try { saving.close(); } catch (IOException e) { keep = false; } // the last bytes did not fit
            saving = null;
        } else {
            keep = false; // it never opened
        }
        if (uri == null) return null;
        if (Build.VERSION.SDK_INT >= 29) {
            if (!keep) {
                context.getContentResolver().delete(uri, null, null);
                return null;
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0); // from now on every app sees it
            return context.getContentResolver().update(uri, v, null, null) > 0 ? savingName : null;
        }
        File f = new File(uri.getPath());
        if (keep) return f.getAbsolutePath();
        f.delete();
        return null;
    }
}
