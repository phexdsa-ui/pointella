package com.phex.dotface;

import android.content.Context;
import android.util.Base64;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Split voice in the app, for the singer's pages (window.AndroidSing in
 * SingActivity and SingerOverlay): one song at a time, worked through on its
 * own thread (SongSplit), so the page stays free and the WebView's memory
 * stays small. The page sends the song a second at a time and reads the
 * voice back in parts (src/audio/split.js):
 *
 *   splitStart()        "ok", or why not ("no model": a build without it)
 *   splitPush(base64)   16-bit stereo, little-endian, 44.1 kHz
 *   splitEnd()          the song is all there
 *   splitState()        {"queued":n,"pushed":samples,"length":samples,"done":bool,"error":text}
 *   splitRead(from, n)  base64 of the voice, 16-bit mono, little-endian; also
 *                       while it runs (up to length), so a song can be followed as it plays
 *   splitClose()        drop it (also when the page stops a split)
 */
final class SongSplitJob {
    private static SongSplitJob current;

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicInteger queued = new AtomicInteger();
    private volatile VoiceModel model;
    private volatile SongSplit split;
    private volatile boolean done;
    private volatile String error = "";

    static synchronized String start(Context context) {
        close();
        if (!VoiceModel.bundled(context)) return "no model";
        SongSplitJob job = new SongSplitJob();
        Context app = context.getApplicationContext();
        job.run(() -> {
            job.model = new VoiceModel(app);
            job.split = new SongSplit(job.model);
        });
        current = job;
        return "ok";
    }

    static synchronized void push(String base64) {
        SongSplitJob job = current;
        if (job == null) return;
        byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
        short[] stereo = new short[bytes.length / 2];
        for (int i = 0; i < stereo.length; i++) stereo[i] = (short) ((bytes[2 * i] & 0xff) | (bytes[2 * i + 1] << 8));
        job.run(() -> job.split.push(stereo, stereo.length / 2));
    }

    static synchronized void end() {
        SongSplitJob job = current;
        if (job == null) return;
        job.run(() -> {
            job.split.finish();
            job.done = true;
            android.util.Log.i("Pointella", "Split voice in the app: " + job.split.timing());
        });
    }

    static synchronized String state() {
        SongSplitJob job = current;
        if (job == null) return "{\"queued\":0,\"pushed\":0,\"length\":0,\"done\":false,\"error\":\"no split\"}";
        SongSplit s = job.split;
        return "{\"queued\":" + job.queued.get() + ",\"pushed\":" + (s == null ? 0 : s.pushed())
                + ",\"length\":" + (s == null ? 0 : s.length()) + ",\"done\":" + job.done
                + ",\"error\":" + PageCall.quote(job.error) + "}";
    }

    static synchronized String read(int from, int n) {
        SongSplitJob job = current;
        SongSplit s = job == null ? null : job.split;
        if (s == null) return "";
        short[] part = s.voice(from, n);
        byte[] bytes = new byte[part.length * 2];
        for (int i = 0; i < part.length; i++) { bytes[2 * i] = (byte) part[i]; bytes[2 * i + 1] = (byte) (part[i] >> 8); }
        return Base64.encodeToString(bytes, Base64.NO_WRAP);
    }

    static synchronized void close() {
        SongSplitJob job = current;
        current = null;
        if (job == null) return;
        job.worker.execute(() -> { if (job.model != null) job.model.close(); job.split = null; });
        job.worker.shutdown();
    }

    private interface Step { void run() throws Exception; }

    private void run(Step step) {
        queued.incrementAndGet();
        try {
            worker.execute(() -> {
                try {
                    if (error.isEmpty() && current == this) step.run();
                } catch (Throwable e) { // out of memory too: the page hears it and stops
                    error = String.valueOf(e.getMessage() != null ? e.getMessage() : e);
                } finally {
                    queued.decrementAndGet();
                }
            });
        } catch (java.util.concurrent.RejectedExecutionException e) {
            queued.decrementAndGet();
        }
    }
}
