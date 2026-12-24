package com.phex.dotface;

import java.util.Locale;

/** A file the singer keeps on the phone: its safe name and its type. Plain Java, no Android: SongFileTest. */
final class SongFile {
    private SongFile() { }

    /** The name without what a file name may not hold. */
    static String safe(String name, String fallback) {
        String s = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        return s.isEmpty() ? fallback : s;
    }

    /**
     * The type for the phone's music list, which takes only audio: a site often
     * calls an mp3 "application/octet-stream", and Android then refuses the song.
     */
    static String audioType(String name, String mime) {
        String m = mime == null ? "" : mime.split(";")[0].trim().toLowerCase(Locale.ROOT);
        String n = name == null ? "" : name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".ogg")) return "audio/ogg";
        if (n.endsWith(".wav")) return "audio/x-wav";
        return m.startsWith("audio/") ? m : "audio/mpeg";
    }
}
