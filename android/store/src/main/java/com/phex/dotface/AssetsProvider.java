package com.phex.dotface;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Binder;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.os.Process;
import android.util.Log;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.Arrays;

/**
 * Where our other apps get the big files from (their side: SharedRes in
 * android/shell). Only apps signed with our key are answered.
 *
 *   openFile  content://com.phex.pointella.assets.files/<hash>?size=<bytes>   the file, downloaded first when it is not here
 *   call has  -> list: the hashes that are here
 *   call take <hash>, size, file   takes over a file the app had -> ok
 *   call keep list   what the app needs from now on
 */
public class AssetsProvider extends ContentProvider {
    private static ResStore store;

    static synchronized ResStore store(Context c) {
        if (store == null) store = new ResStore(c.getFilesDir(), ResFiles::web);
        return store;
    }

    /** Deletes what no installed app needs, once it has rested; rest 0: now. */
    static long clean(Context c, long rest) {
        return store(c).clean(System.currentTimeMillis(), rest, (app) -> {
            try { c.getPackageManager().getApplicationInfo(app, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
        });
    }

    @Override public boolean onCreate() { return true; }

    private void ours() {
        if (getContext().getPackageManager().checkSignatures(Binder.getCallingUid(), Process.myUid()) != PackageManager.SIGNATURE_MATCH) throw new SecurityException("only for Pointella's apps");
    }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        ours();
        if (!"r".equals(mode)) throw new FileNotFoundException("only to read");
        try {
            String size = uri.getQueryParameter(SharedRes.SIZE);
            File f = store(getContext()).need(uri.getLastPathSegment(), size == null ? -1 : Long.parseLong(size));
            return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (IOException | NumberFormatException e) {
            Log.i(ResFiles.TAG, "not given: " + e.getMessage());
            throw new FileNotFoundException(e.getMessage());
        }
    }

    @Override public Bundle call(String method, String arg, Bundle in) {
        ours();
        Bundle out = new Bundle();
        try {
            switch (method) {
                case SharedRes.HAS:
                    out.putStringArray(SharedRes.LIST, store(getContext()).all().toArray(new String[0]));
                    break;
                case SharedRes.TAKE:
                    try (ParcelFileDescriptor fd = in.getParcelable(SharedRes.FILE)) {
                        if (fd == null) throw new IOException("no file");
                        store(getContext()).take(arg, in.getLong(SharedRes.SIZE, -1), new ParcelFileDescriptor.AutoCloseInputStream(fd));
                    }
                    out.putBoolean(SharedRes.OK, true);
                    break;
                case SharedRes.KEEP:
                    String[] list = in.getStringArray(SharedRes.LIST);
                    store(getContext()).keep(getCallingPackage(), Arrays.asList(list == null ? new String[0] : list));
                    clean(getContext(), ResStore.REST);
                    out.putBoolean(SharedRes.OK, true);
                    break;
                default: return null;
            }
        } catch (IOException e) {
            Log.i(ResFiles.TAG, method + ": " + e.getMessage());
            out.putBoolean(SharedRes.OK, false);
        }
        return out;
    }

    @Override public String getType(Uri uri) { return "application/octet-stream"; }
    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) { return null; }
    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
