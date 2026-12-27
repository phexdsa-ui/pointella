package com.phex.dotface;

import android.content.ContentProviderClient;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.util.Log;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * The way to Pointella Assets (android/store, docs/assets-app.md), the app that
 * keeps the big files once for all our apps. Each call finds it anew, so it may
 * be installed, updated or removed at any time.
 *
 * Always the unstable client: with the usual one Android ends this app too when
 * that one stops, and an update of it does stop it.
 */
final class SharedRes implements ResFiles.Shared {
    static final String APP = "com.phex.pointella.assets", AUTHORITY = APP + ".files";
    static final String HAS = "has", TAKE = "take", KEEP = "keep", LIST = "list", SIZE = "size", FILE = "file", OK = "ok";

    private final Context c;
    SharedRes(Context c) { this.c = c; }

    static Uri uri(String sha, long size) { return Uri.parse("content://" + AUTHORITY + "/" + sha + "?" + SIZE + "=" + size); }

    private interface Ask<T> { T of(ContentProviderClient p) throws Exception; }

    /** Asks it; IOException when it is not there, not ours, or stopped. */
    private <T> T ask(Ask<T> what) throws IOException {
        if (APP.equals(c.getPackageName()) || c.getPackageManager().checkSignatures(c.getPackageName(), APP) != PackageManager.SIGNATURE_MATCH) throw new IOException("no Pointella Assets");
        try (ContentProviderClient p = c.getContentResolver().acquireUnstableContentProviderClient(AUTHORITY)) {
            if (p == null) throw new IOException("Pointella Assets does not start");
            return what.of(p);
        } catch (IOException e) {
            throw e;
        } catch (Exception e) { // it stopped, or refused
            throw new IOException("Pointella Assets: " + e, e);
        }
    }

    @Override public Set<String> all() {
        try {
            String[] l = ask((p) -> { Bundle b = p.call(HAS, null, null); return b == null ? null : b.getStringArray(LIST); });
            return l == null ? null : new HashSet<>(Arrays.asList(l));
        } catch (IOException e) {
            Log.i(ResFiles.TAG, String.valueOf(e.getMessage()));
            return null;
        }
    }

    @Override public FileInputStream open(String sha, long size) throws IOException {
        ParcelFileDescriptor fd = ask((p) -> p.openFile(uri(sha, size), "r"));
        if (fd == null) throw new IOException("Pointella Assets gave no file");
        return new ParcelFileDescriptor.AutoCloseInputStream(fd);
    }

    @Override public boolean take(String sha, File file) {
        try (ParcelFileDescriptor fd = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)) {
            Bundle in = new Bundle();
            in.putParcelable(FILE, fd);
            in.putLong(SIZE, file.length());
            Bundle b = ask((p) -> p.call(TAKE, sha, in));
            return b != null && b.getBoolean(OK);
        } catch (IOException e) {
            Log.i(ResFiles.TAG, String.valueOf(e.getMessage()));
            return false;
        }
    }

    @Override public void keep(List<String> shas) {
        Bundle in = new Bundle();
        in.putStringArray(LIST, shas.toArray(new String[0]));
        try { ask((p) -> p.call(KEEP, null, in)); } catch (IOException e) { Log.i(ResFiles.TAG, String.valueOf(e.getMessage())); }
    }
}
