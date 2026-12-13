package com.phex.dotface;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Split voice for a whole song in the app (SongSplit), with a fake network. */
public class SongSplitTest {
    /** A network that calls everything voice: what goes in comes out (below 11 kHz). */
    private static final VoiceSplitter.Model ALL_VOICE = (in, out) -> System.arraycopy(in, 0, out, 0, in.length);
    /** A network that hears no voice at all. */
    private static final VoiceSplitter.Model NO_VOICE = (in, out) -> java.util.Arrays.fill(out, 0f);

    private static short[] tone(int frames, double hz, double amp, double hzRight) {
        short[] s = new short[frames * 2];
        for (int i = 0; i < frames; i++) {
            s[2 * i] = (short) Math.round(amp * 32767 * Math.sin(2 * Math.PI * hz * i / SongSplit.RATE));
            s[2 * i + 1] = (short) Math.round(amp * 32767 * Math.sin(2 * Math.PI * hzRight * i / SongSplit.RATE));
        }
        return s;
    }

    private static SongSplit run(VoiceSplitter.Model model, short[] song, int frames, int block) {
        SongSplit split = new SongSplit(model);
        short[] part = new short[block * 2];
        for (int at = 0; at < frames; at += block) {
            int n = Math.min(block, frames - at);
            System.arraycopy(song, at * 2, part, 0, n * 2);
            split.push(part, n);
        }
        split.finish();
        return split;
    }

    @Test public void asLongAsTheSongAndInStep() {
        int frames = SongSplit.RATE * 3 + 777;
        short[] song = tone(frames, 440, 0.5, 440);
        SongSplit split = run(ALL_VOICE, song, frames, SongSplit.RATE / 2);
        assertEquals("as long as the song", frames, split.length());
        short[] v = split.voice(0, frames);
        // Away from the edges, the voice is the song (mono of two equal channels).
        double err = 0, sig = 0;
        for (int i = SongSplit.RATE / 2; i < frames - SongSplit.RATE / 2; i++) {
            double d = v[i] - song[2 * i];
            err += d * d;
            sig += (double) song[2 * i] * song[2 * i];
        }
        assertTrue("in step with the song: error " + Math.sqrt(err / sig), Math.sqrt(err / sig) < 0.05);
    }

    @Test public void blockSizeDoesNotMatter() {
        int frames = SongSplit.RATE * 2;
        short[] song = tone(frames, 300, 0.4, 500);
        short[] a = run(ALL_VOICE, song, frames, 1000).voice(0, frames);
        short[] b = run(ALL_VOICE, song, frames, 44100).voice(0, frames);
        assertEquals(a.length, b.length);
        for (int i = 0; i < a.length; i++) assertEquals("sample " + i, a[i], b[i], 1);
    }

    @Test public void noVoiceIsSilence() {
        int frames = SongSplit.RATE;
        short[] v = run(NO_VOICE, tone(frames, 440, 0.8, 440), frames, 4096).voice(0, frames);
        int loudest = 0;
        for (short s : v) loudest = Math.max(loudest, Math.abs(s));
        assertTrue("silent: " + loudest, loudest < 50);
    }

    @Test public void readInParts() {
        int frames = SongSplit.RATE;
        SongSplit split = run(ALL_VOICE, tone(frames, 440, 0.5, 440), frames, 5000);
        short[] all = split.voice(0, frames);
        short[] first = split.voice(0, 1000), rest = split.voice(1000, frames);
        assertEquals(1000, first.length);
        assertEquals(frames - 1000, rest.length);
        assertEquals(all[999], first[999]);
        assertEquals(all[1000], rest[0]);
        assertEquals("past the end: nothing", 0, split.voice(frames + 5, 100).length);
    }

    @Test public void longSongsGrowTheStore() {
        int frames = SongSplit.RATE * 40; // past the first 30 s store
        SongSplit split = run(ALL_VOICE, tone(frames, 220, 0.3, 220), frames, SongSplit.RATE);
        assertEquals(frames, split.length());
    }
}
