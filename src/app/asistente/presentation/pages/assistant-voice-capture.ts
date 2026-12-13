export async function captureVoicePcm(
  signal: AbortSignal,
  listening: () => void
): Promise<Blob> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microfono no disponible");
  }

  const ctx = new AudioContext();
  let stream: MediaStream | undefined;
  let node: AudioWorkletNode | undefined;

  const stop = () => {
    node?.disconnect();
    stream?.getTracks().forEach(track => track.stop());
    if (ctx.state !== "closed") void ctx.close().catch(() => undefined);
  };

  signal.addEventListener("abort", stop, {once: true});

  try {
    await ctx.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    if (signal.aborted) throw new Error("Cancelado");

    await ctx.audioWorklet.addModule("/asistente/pcm-capture.js");
    if (signal.aborted) throw new Error("Cancelado");

    const rate = ctx.sampleRate;
    node = new AudioWorkletNode(ctx, "siga-pcm-capture", {
      channelCount: 1,
      channelCountMode: "explicit",
      processorOptions: {frames: Math.round(rate * 6)}
    });

    const raw = await new Promise<Float32Array>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(new Error("Cancelado"));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", abort);
        reject(new Error("Captura incompleta"));
      }, 15000);
      signal.addEventListener("abort", abort, {once: true});
      node!.port.onmessage = event => {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        resolve(event.data);
      };
      listening();
      ctx.createMediaStreamSource(stream!).connect(node!);
      node!.connect(ctx.destination);
    });

    stop();
    if (signal.aborted) throw new Error("Cancelado");

    const offline = new OfflineAudioContext(1, 96000, 16000);
    const buffer = offline.createBuffer(1, raw.length, rate);
    buffer.copyToChannel(new Float32Array(raw), 0);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();

    const samples = (await offline.startRendering()).getChannelData(0);
    const pcm = new ArrayBuffer(samples.length * 2);
    const view = new DataView(pcm);

    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(i * 2, Math.round(s * (s < 0 ? 32768 : 32767)), true);
    }

    if (signal.aborted) throw new Error("Cancelado");
    return new Blob([pcm], {type: "application/octet-stream"});
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
