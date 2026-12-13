package com.phex.dotface;

/**
 * Split voice for a whole song, in the app: the song goes through the same
 * small network as Listen along's AI filter (VoiceSplitter, Spleeter's vocals
 * model, 26 MB) a second at a time, so memory stays small. The page's own
 * split (Demucs, 172 MB, the whole song at once) ran the phone out of memory
 * (Phex). Plain Java, no Android: SongSplitTest runs it with a fake model.
 *
 * push() takes 16-bit stereo (left, right, left, ...) at 44.1 kHz; finish()
 * lets the last frames out; voice() is the singing voice, 16-bit mono, as
 * long as the song and in step with it. length() and voice() may be read
 * from another thread while it runs (the singer follows the song as it plays).
 */
final class SongSplit {
    static final int RATE = VoiceSplitter.RATE;
    /** The splitter's first frame starts this many samples before the song. */
    static final int LEAD = VoiceSplitter.N - VoiceSplitter.HOP;

    private final VoiceSplitter splitter;
    private short[] out = new short[RATE * 30];
    private long made;   // voice samples made so far (with the lead)
    private volatile long taken;  // song samples pushed
    private float[] l = new float[0], r = new float[0];
    private boolean finished;

    SongSplit(VoiceSplitter.Model model) {
        splitter = new VoiceSplitter(model, this::voice);
    }

    /** frames of interleaved stereo 16-bit sound. */
    void push(short[] stereo, int frames) {
        if (finished) throw new IllegalStateException("finished");
        if (l.length < frames) { l = new float[frames]; r = new float[frames]; }
        for (int i = 0; i < frames; i++) {
            l[i] = stereo[2 * i] / 32768f;
            r[i] = stereo[2 * i + 1] / 32768f;
        }
        splitter.push(l, r, frames);
        taken += frames;
    }

    /** Silence after the song, so every frame of it comes out. */
    void finish() {
        if (finished) return;
        int tail = VoiceSplitter.N + (VoiceSplitter.LOOK + VoiceSplitter.STEP + 1) * VoiceSplitter.HOP;
        float[] zero = new float[tail];
        splitter.push(zero, zero, tail);
        finished = true;
    }

    long pushed() { return taken; }

    /** The voice made so far, mono 16-bit, from the song's first sample (at most the song's length). */
    synchronized int length() { return (int) Math.max(0, Math.min(taken, made - LEAD)); }

    /** Samples from..from+n of the voice (n is cut to what there is). */
    synchronized short[] voice(int from, int n) {
        int len = length();
        int a = Math.max(0, Math.min(from, len)), b = Math.max(a, Math.min(len, from + n));
        short[] part = new short[b - a];
        System.arraycopy(out, a, part, 0, b - a);
        return part;
    }

    String timing() { return splitter.timing(); }

    private synchronized void voice(float[] left, float[] right, int n) {
        for (int i = 0; i < n; i++, made++) {
            long at = made - LEAD;
            if (at < 0) continue;
            if (at >= out.length) {
                short[] bigger = new short[(int) Math.min(Integer.MAX_VALUE - 8, out.length * 2L)];
                System.arraycopy(out, 0, bigger, 0, out.length);
                out = bigger;
            }
            float v = (left[i] + right[i]) / 2;
            out[(int) at] = (short) Math.round(Math.max(-1f, Math.min(1f, v)) * 32767f);
        }
    }
}
