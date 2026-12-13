// Splits the singing voice out of a song, in the browser, with Demucs
// (htdemucs, MIT) run by ONNX Runtime Web. Lip sync then follows the clean
// voice while the full song plays.
//
//   const { vocals, seconds } = await splitVocals(file, { onProgress });
//   // vocals: a WAV Blob, mono, same length as the song
//
// Nothing is bundled. On first use this loads, from their own hosts:
//   onnxruntime-web    (MIT)  cdn.jsdelivr.net
//   demucs-web         (MIT)  cdn.jsdelivr.net
//   htdemucs model     (MIT)  huggingface.co, about 172 MB
// The model is kept in the browser's Cache Storage, so later splits start
// at once. It is slow on phones: expect about as long as the song, or more.
//
// onProgress({ stage, progress }) with stage 'download', 'decode', 'split'
// or 'encode', and progress 0..1.
//
// In the Android app the split runs in the app instead (useAppSplitter):
// a small network (Spleeter's vocals model, 26 MB, already in the app for
// Listen along) a second at a time, on its own thread. Demucs in the WebView
// ran the phone out of memory (Phex). The page sends the song a second at a
// time and reads the voice back; nothing big is kept in the page.
//
// followInApp(element, song): the same network follows a song as it plays,
// a few seconds ahead of the element, so lip sync gets the AI voice without a
// split first (the live light filter, src/audio/centre.js, is fooled by mono
// and busy mixes). follower.spectrum() is the voice's spectrum at the
// element's time, as lip sync reads it, or null where the voice is not there
// yet; follower.stop() ends it. canFollow() says if the app is there and free.

import { fft } from './centre.js';

export const SPLIT = {
  ortVersion: '1.31.1',
  demucsVersion: '1.0.2',
  model: 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx',
  cacheName: 'dotface-models',
  rate: 44100, // what the model expects
};

const ortBase = () => `https://cdn.jsdelivr.net/npm/onnxruntime-web@${SPLIT.ortVersion}/dist/`;
const demucsUrl = () => `https://cdn.jsdelivr.net/npm/demucs-web@${SPLIT.demucsVersion}/src/index.js`;

let loaded = null; // { ort, processor } once the model is ready

// Fetches the model once and keeps it in Cache Storage where there is one.
async function fetchModel(url, onProgress) {
  const cache = globalThis.caches ? await caches.open(SPLIT.cacheName).catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return hit.arrayBuffer();

  const response = await fetch(url);
  if (!response.ok) throw new Error(`model download failed (${response.status})`);
  const total = Number(response.headers.get('Content-Length')) || 172e6;
  const reader = response.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress({ stage: 'download', progress: Math.min(1, got / total) });
  }
  const blob = new Blob(chunks);
  await cache?.put(url, new Response(blob)).catch(() => {}); // full storage: just don't keep it
  return blob.arrayBuffer();
}

export async function loadSplitter({ onProgress = () => {}, onLog = () => {} } = {}) {
  if (loaded) return loaded;
  const ort = await import(`${ortBase()}ort.all.min.mjs`);
  ort.env.wasm.wasmPaths = ortBase();
  // Threads need cross-origin isolation, which a plain local server lacks.
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const { DemucsProcessor } = await import(demucsUrl());
  const processor = new DemucsProcessor({
    ort,
    onLog,
    onProgress: (p) => onProgress({ stage: 'split', progress: p.progress }),
  });
  const model = await fetchModel(SPLIT.model, onProgress);
  const webgpu = !!navigator.gpu;
  processor.sessionOptions = { executionProviders: webgpu ? ['webgpu', 'wasm'] : ['wasm'] };
  await processor.loadModel(model);
  loaded = { ort, processor };
  return loaded;
}

// Any audio the browser can play -> two Float32Arrays at 44.1 kHz.
export async function decodeStereo(data) {
  const bytes = data instanceof Blob ? await data.arrayBuffer() : data;
  const probe = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
  const decoded = await probe.decodeAudioData(bytes.slice(0));
  probe.close?.();
  const length = Math.ceil(decoded.duration * SPLIT.rate);
  const offline = new OfflineAudioContext(2, length, SPLIT.rate);
  const source = offline.createBufferSource();
  source.buffer = decoded; // a mono song is spread to both channels
  source.connect(offline.destination);
  source.start();
  const out = await offline.startRendering();
  return { left: out.getChannelData(0), right: out.getChannelData(1), seconds: decoded.duration };
}

// 16-bit mono WAV. Lip sync needs no stereo, and this halves the size.
export function encodeWav(samples, rate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

// The app's bridge (window.AndroidSing) with splitStart and friends, or null.
let appSplitter = null;
let appBusy = false; // a whole-song split owns the app's splitter
export function useAppSplitter(app) { appSplitter = app?.splitStart ? app : null; }

const CHUNK = SPLIT.rate; // a second of song per call into the app
const toBase64 = (bytes) => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(text);
};
const fromBase64 = (b64) => {
  const text = atob(b64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
};
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

// The split in the app (see the top). Throws if the app says no or fails.
async function splitInApp(app, data, { onProgress, signal }) {
  const stopped = () => Object.assign(new Error('stopped'), { name: 'AbortError' });
  appBusy = true; // before splitStart, so a follower never pushes into this split
  const said = app.splitStart();
  if (said !== 'ok') appBusy = false;
  if (said !== 'ok') throw new Error(`the app cannot split: ${said}`);
  const state = () => JSON.parse(app.splitState());
  try {
    onProgress({ stage: 'decode', progress: 0 });
    const { left, right, seconds } = await decodeStereo(data);
    const total = left.length;
    const pcm = new Int16Array(CHUNK * 2);
    const bytes = new Uint8Array(pcm.buffer);
    for (let at = 0; at < total; at += CHUNK) {
      if (signal?.aborted) throw stopped();
      const n = Math.min(CHUNK, total - at);
      for (let i = 0; i < n; i++) {
        pcm[2 * i] = Math.max(-1, Math.min(1, left[at + i])) * 0x7fff;
        pcm[2 * i + 1] = Math.max(-1, Math.min(1, right[at + i])) * 0x7fff;
      }
      app.splitPush(toBase64(bytes.subarray(0, n * 4)));
      // Not too far ahead of the app: a few seconds queued at most.
      for (let s = state(); s.queued > 3 && !s.error; s = state()) {
        onProgress({ stage: 'split', progress: s.pushed / total });
        if (signal?.aborted) throw stopped();
        await pause(60);
      }
    }
    app.splitEnd();
    let s = state();
    while (!s.done && !s.error) {
      if (signal?.aborted) throw stopped();
      onProgress({ stage: 'split', progress: s.pushed / total });
      await pause(80);
      s = state();
    }
    if (s.error) throw new Error(`the split in the app failed: ${s.error}`);
    onProgress({ stage: 'encode', progress: 0 });
    const mono = new Float32Array(s.length);
    for (let at = 0; at < s.length; at += CHUNK) {
      const part = new Int16Array(fromBase64(app.splitRead(at, CHUNK)).buffer);
      for (let i = 0; i < part.length; i++) mono[at + i] = part[i] / 0x8000;
    }
    onProgress({ stage: 'encode', progress: 1 });
    return { vocals: encodeWav(mono, SPLIT.rate), seconds };
  } finally {
    app.splitClose();
    appBusy = false;
  }
}


export const canFollow = () => !!appSplitter && !appBusy;

export function followInApp(element, song, { ahead = 6, size = 2048, app = appSplitter } = {}) {
  const rate = SPLIT.rate;
  let stopped = false;
  let voice = null;      // Int16Array, the voice for the whole song as it comes
  let base = 0;          // song sample the app's split started at
  let pos = 0;           // song samples sent
  let got = 0;           // song samples of voice read back
  let ended = false;
  let restartAt = -1;
  const follower = {
    state: 'loading', error: '',
    stop() {
      if (stopped) return;
      stopped = true;
      element.removeEventListener('seeked', onSeek);
      if (!appBusy) app.splitClose();
      voice = null;
      follower.state = 'stopped';
    },
    spectrum,
    ready: () => ({ from: base, to: got, rate }),
  };
  const onSeek = () => {
    const at = Math.floor(element.currentTime * rate);
    if (at < base || at > got + rate) restartAt = at;
  };
  element.addEventListener('seeked', onSeek);

  const win = new Float32Array(size);
  for (let i = 0; i < size; i++) { // Blackman, as AnalyserNode
    const x = (2 * Math.PI * i) / size;
    win[i] = 0.42 - 0.5 * Math.cos(x) + 0.08 * Math.cos(2 * x);
  }
  const re = new Float32Array(size), im = new Float32Array(size);
  const smooth = new Float32Array(size / 2), out = new Float32Array(size / 2);
  function spectrum() {
    if (!voice) return null;
    const end = Math.floor(element.currentTime * rate);
    if (end - size < base || end > got) return null;
    for (let i = 0; i < size; i++) { re[i] = (voice[end - size + i] / 0x8000) * win[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < size / 2; k++) {
      smooth[k] = 0.2 * smooth[k] + 0.8 * (Math.hypot(re[k], im[k]) / size); // smoothing 0.2, as lip sync's analyser
      out[k] = smooth[k] > 0 ? 20 * Math.log10(smooth[k]) : -200;
    }
    return { mid: out, side: null, binHz: rate / size, clean: true };
  }

  const fail = (why) => {
    follower.error = String(why?.message ?? why);
    follower.stop();
    follower.state = 'failed';
  };
  (async () => {
    const data = typeof song === 'string' ? await (await fetch(song)).arrayBuffer()
      : song instanceof Blob ? await song.arrayBuffer() : song;
    if (stopped) return;
    let { left, right } = await decodeStereo(data);
    if (stopped) return;
    const total = left.length;
    voice = new Int16Array(total);
    const pcm = new Int16Array(CHUNK * 2);
    const bytes = new Uint8Array(pcm.buffer);
    const restart = (at) => {
      // From a little before the spot: lip sync's window reaches back from it.
      base = pos = got = Math.max(0, Math.min(total, at - Math.round(rate / 4)));
      ended = false;
      const said = app.splitStart();
      if (said !== 'ok') throw new Error(`the app cannot split: ${said}`);
    };
    restart(Math.floor(element.currentTime * rate));
    follower.state = 'following';
    while (!stopped) {
      if (appBusy) { follower.stop(); return; } // a whole-song split took over: it closes the app's job
      if (restartAt >= 0) { restart(restartAt); restartAt = -1; }
      let s = JSON.parse(app.splitState());
      if (s.error) throw new Error(s.error);
      const now = Math.floor(element.currentTime * rate);
      while (!ended && pos < Math.min(total, now + ahead * rate) && s.queued <= 2) {
        const n = Math.min(CHUNK, total - pos);
        for (let i = 0; i < n; i++) {
          pcm[2 * i] = Math.max(-1, Math.min(1, left[pos + i])) * 0x7fff;
          pcm[2 * i + 1] = Math.max(-1, Math.min(1, right[pos + i])) * 0x7fff;
        }
        app.splitPush(toBase64(bytes.subarray(0, n * 4)));
        pos += n;
        s = JSON.parse(app.splitState());
      }
      if (!ended && pos >= total) { app.splitEnd(); ended = true; }
      const have = base + JSON.parse(app.splitState()).length;
      while (got < have) {
        const part = new Int16Array(fromBase64(app.splitRead(got - base, Math.min(CHUNK, have - got))).buffer);
        if (!part.length) break;
        voice.set(part, got);
        got += part.length;
      }
      await pause(100);
    }
  })().catch(fail);
  return follower;
}

export async function splitVocals(data, { onProgress = () => {}, onLog = () => {}, signal = null } = {}) {
  if (appSplitter) return splitInApp(appSplitter, data, { onProgress, signal });
  const { processor } = await loadSplitter({ onProgress, onLog });
  onProgress({ stage: 'decode', progress: 0 });
  const { left, right, seconds } = await decodeStereo(data);
  onProgress({ stage: 'split', progress: 0 });
  const { vocals } = await processor.separate(left, right);
  onProgress({ stage: 'encode', progress: 0 });
  const mono = new Float32Array(vocals.left.length);
  for (let i = 0; i < mono.length; i++) mono[i] = (vocals.left[i] + vocals.right[i]) / 2;
  onProgress({ stage: 'encode', progress: 1 });
  return { vocals: encodeWav(mono, SPLIT.rate), seconds };
}
