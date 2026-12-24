package com.phex.dotface;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Songs kept on the phone: names Android takes, and always an audio type. */
public class SongFileTest {
    @Test public void aNameWithoutForbiddenSigns() {
        assertEquals("AC_DC - What_ (CC0).mp3", SongFile.safe("AC/DC - What? (CC0).mp3", "x.mp3"));
        assertEquals("x.mp3", SongFile.safe("  ", "x.mp3"));
        assertEquals("x.mp3", SongFile.safe(null, "x.mp3"));
    }

    @Test public void aSongIsAlwaysAudio() {
        assertEquals("audio/mpeg", SongFile.audioType("a.mp3", "application/octet-stream"));
        assertEquals("audio/mpeg", SongFile.audioType("a.MP3", null));
        assertEquals("audio/ogg", SongFile.audioType("a.ogg", "application/ogg"));
        assertEquals("audio/x-wav", SongFile.audioType("a (voice).wav", "audio/wav"));
    }

    @Test public void anotherAudioTypeStays() {
        assertEquals("audio/flac", SongFile.audioType("a.flac", "audio/flac; x=1"));
        assertEquals("audio/mpeg", SongFile.audioType("a", "text/plain"));
    }
}
