package com.phex.dotface;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;

import java.util.ArrayList;
import java.util.List;

/**
 * Shows what a picture step searches (Phex 2026-12-13): a dotted frame round
 * the saved square while teaching, and while switching a pill beside the face
 * with the picture ("🔍 looking for"), a frame on the place found just before
 * the tap, amber frames on two places that look alike. One see-through window
 * that takes no touches. The picture in the pill is drawn at twice its size
 * and the frames sit outside the square, so the search never finds itself.
 * Any thread may call it.
 */
final class SearchShow {
    private static final String TAG = "PointellaSearch";
    static final int FRAME_MS = 1500;

    private final Context ctx;
    private final Prefs prefs;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<int[]> frames = new ArrayList<>(); // l, t, r, b, colour
    private Bitmap thumb;
    private String text = "";
    private View view;
    private volatile boolean framed; // frames on the screen (read from the worker threads)
    private final Runnable clearFrames = () -> { frames.clear(); framed = false; redraw(); };

    SearchShow(Context ctx) {
        this.ctx = ctx;
        this.prefs = new Prefs(ctx);
    }

    /** Frames round pictures of side px at the given middles (x, y pairs), for ms. */
    void frames(int side, int colour, long ms, int... xy) {
        framed = true;
        main.post(() -> {
            frames.clear();
            int margin = Brand.dp(ctx, 6);
            for (int i = 0; i + 1 < xy.length; i += 2) {
                if (xy[i] < 0 || xy[i + 1] < 0) continue; // no such place
                int[] r = SearchMarks.frame(xy[i], xy[i + 1], side, margin);
                frames.add(new int[] { r[0], r[1], r[2], r[3], colour });
            }
            main.removeCallbacks(clearFrames);
            main.postDelayed(clearFrames, ms);
            redraw();
        });
    }

    /** The pill with the picture (grey, size x size) and a line of text; null picture = no pill. */
    void looking(byte[] grey, int size, String line) {
        main.post(() -> {
            int[] px = SearchMarks.thumb(grey, size);
            thumb = px == null ? null : Bitmap.createBitmap(px, size, size, Bitmap.Config.ARGB_8888);
            text = line == null ? "" : line;
            redraw();
        });
    }

    /** Takes the frames away now (before a picture is taken); true if there were any. */
    boolean clear() {
        if (!framed) return false;
        main.removeCallbacks(clearFrames);
        main.post(clearFrames);
        return true;
    }

    void done() {
        main.post(() -> { thumb = null; text = ""; redraw(); });
    }

    private void redraw() {
        boolean any = !frames.isEmpty() || thumb != null;
        if (!any) { remove(); return; }
        if (view == null) add();
        if (view != null) view.invalidate();
    }

    private void add() {
        try {
            view = new View(ctx) {
                final Paint dot = new Paint(Paint.ANTI_ALIAS_FLAG), bg = new Paint(Paint.ANTI_ALIAS_FLAG),
                        rim = new Paint(Paint.ANTI_ALIAS_FLAG), ink = new Paint(Paint.ANTI_ALIAS_FLAG),
                        img = new Paint();
                {
                    bg.setColor(Brand.glass(235));
                    rim.setColor(Brand.RIM);
                    rim.setStyle(Paint.Style.STROKE);
                    rim.setStrokeWidth(Brand.dp(ctx, 1));
                    ink.setColor(Brand.INK);
                    ink.setTypeface(Brand.text(ctx));
                    ink.setTextSize(Brand.dp(ctx, 14));
                    img.setFilterBitmap(false); // crisp pixels: it is the picture as the search sees it
                }
                @Override protected void onDraw(Canvas c) {
                    float r = Brand.dp(ctx, 2.5f), gap = Brand.dp(ctx, 9);
                    for (int[] f : frames) {
                        dot.setColor(f[4]);
                        float[] d = SearchMarks.dots(f, gap);
                        for (int i = 0; i + 1 < d.length; i += 2) c.drawCircle(d[i], d[i + 1], r, dot);
                    }
                    if (thumb == null) return;
                    int pad = Brand.dp(ctx, 8), side = SearchMarks.thumbSide(thumb.getWidth(), GameTools.SCALE);
                    float tw = ink.measureText(text);
                    int w = pad * 3 + side + Math.round(tw), h = side + pad * 2;
                    int fw = Brand.dp(ctx, QuickPlace.GAME_WIDTH_DP), fh = Math.round(fw * Prefs.ASPECT);
                    int[] at = SearchMarks.pill(prefs.gameX(), prefs.gameY(), fw, fh, getWidth(), getHeight(), w, h, Brand.dp(ctx, 8));
                    RectF box = new RectF(at[0], at[1], at[0] + w, at[1] + h);
                    float round = h / 2f;
                    c.drawRoundRect(box, round, round, bg);
                    c.drawRoundRect(box, round, round, rim);
                    int ix = at[0] + pad + Brand.dp(ctx, 4), iy = at[1] + pad;
                    c.drawBitmap(thumb, null, new Rect(ix, iy, ix + side, iy + side), img);
                    c.drawText(text, ix + side + pad, at[1] + h / 2f - (ink.descent() + ink.ascent()) / 2, ink);
                }
            };
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                            | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                            | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                            | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                    PixelFormat.TRANSLUCENT);
            lp.setTitle("Pointella search");
            ((WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE)).addView(view, lp);
        } catch (Exception e) {
            Log.w(TAG, "show", e);
            view = null;
        }
    }

    private void remove() {
        if (view == null) return;
        try { ((WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE)).removeView(view); }
        catch (Exception e) { Log.w(TAG, "hide", e); }
        view = null;
    }
}
