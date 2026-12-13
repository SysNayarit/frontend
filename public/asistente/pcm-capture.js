class SigaPcmCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.buffer = new Float32Array(options.processorOptions.frames);
    this.offset = 0;
    this.done = false;
  }

  process(inputs) {
    if (this.done) return false;
    const input = inputs[0]?.[0];
    if (!input) return true;

    const count = Math.min(input.length, this.buffer.length - this.offset);
    this.buffer.set(input.subarray(0, count), this.offset);
    this.offset += count;

    if (this.offset === this.buffer.length) {
      this.done = true;
      this.port.postMessage(this.buffer, [this.buffer.buffer]);
      return false;
    }

    return true;
  }
}

registerProcessor("siga-pcm-capture", SigaPcmCapture);
