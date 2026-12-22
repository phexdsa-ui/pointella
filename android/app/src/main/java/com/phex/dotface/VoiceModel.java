package com.phex.dotface;

import android.content.Context;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.FloatBuffer;
import java.util.Collections;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtException;
import ai.onnxruntime.OrtSession;

/**
 * The AI voice split's network: Spleeter's 2-stem vocals model (Deezer, MIT),
 * as ONNX with 8-bit weights from sherpa-onnx (Apache-2.0), run with ONNX
 * Runtime. The build fetches it (.github/workflows/android-overlay.yml) and
 * makes its frame count free, so it takes VoiceSplitter.WINDOW frames instead
 * of the 512 it was exported with. In: x [2, 1, frames, 1024] magnitudes of
 * left and right; out: y, the voice's magnitudes, same shape.
 */
final class VoiceModel implements VoiceSplitter.Model, AutoCloseable {
    static final String ASSET = "web/models/vocals.onnx";

    private final OrtEnvironment env = OrtEnvironment.getEnvironment();
    private final OrtSession session;
    private final long[] shape = { 2, 1, VoiceSplitter.WINDOW, VoiceSplitter.BINS };

    VoiceModel(Context context) throws IOException, OrtException {
        byte[] bytes;
        try (InputStream in = WebAssets.open(context, ASSET)) { // not in the APK: downloads once (ResFiles.java)
            ByteArrayOutputStream all = new ByteArrayOutputStream(1 << 25);
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0; ) all.write(buf, 0, n);
            bytes = all.toByteArray();
        }
        OrtSession.SessionOptions options = new OrtSession.SessionOptions();
        options.setIntraOpNumThreads(2); // leave the other cores to the face and the music
        options.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT);
        session = env.createSession(bytes, options);
    }

    /** True if this build has the model, in the APK or to download once (builds without it still work, without the AI split). */
    static boolean bundled(Context context) {
        return WebAssets.has(context, ASSET);
    }

    /** True if it is on the phone already (else making one downloads it first). */
    static boolean here(Context context) { return WebAssets.here(context, ASSET); }

    @Override public void run(float[] in, float[] out) {
        try (OnnxTensor x = OnnxTensor.createTensor(env, FloatBuffer.wrap(in), shape);
             OrtSession.Result result = session.run(Collections.singletonMap("x", x))) {
            FloatBuffer y = ((OnnxTensor) result.get(0)).getFloatBuffer();
            y.get(out, 0, Math.min(out.length, y.remaining()));
        } catch (OrtException e) {
            throw new IllegalStateException(e);
        }
    }

    @Override public void close() {
        try { session.close(); } catch (OrtException ignored) { }
    }
}
