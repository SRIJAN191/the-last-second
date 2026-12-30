// Read-only observation of buffer starts, stops, and dry PCM in the built page.
export function monitor() {
  const proto = AudioBufferSourceNode.prototype;
  const start = proto.start,
    stop = proto.stop;
  window.takes = [];
  window.musicLog = [];
  proto.start = function (...args) {
    if (!this.loop && args.length === 3 && this.buffer.duration > 75) {
      const entry = { duration: args[2], offset: args[1], rate: this.buffer.sampleRate };
      window.musicLog.push(entry);
      this.take = entry;
    }
    if (!this.loop && args.length === 2) {
      const analyzer = this.context.createAnalyser();
      analyzer.fftSize = 32768;
      this.connect(analyzer);
      const take = { duration: this.buffer.duration, start: args[0], offset: args[1], peak: 0 };
      // Keep a second, silent tap for PCM blocks queued during GPU readback.
      const meter = this.context.createScriptProcessor(16384, 1, 1);
      this.connect(meter).connect(this.context.destination);
      meter.onaudioprocess = (e) => {
        for (const v of e.inputBuffer.getChannelData(0))
          take.peak = Math.max(take.peak, Math.abs(v));
      };
      window.takes.push(take);
      this.take = take;
      const data = new Float32Array(analyzer.fftSize);
      const timer = setInterval(() => {
        analyzer.getFloatTimeDomainData(data);
        for (const x of data) take.peak = Math.max(take.peak, Math.abs(x));
      }, 40);
      this.addEventListener('ended', () => {
        take.ended = true;
        clearInterval(timer);
        meter.disconnect();
        meter.onaudioprocess = null;
      });
      window.observedAudio = this.context;
      window.position = () => this.context.currentTime - args[0] + args[1];
    }
    return start.apply(this, args);
  };
  proto.stop = function (...args) {
    if (this.take) this.take.stopped = true;
    return stop.apply(this, args);
  };
}
