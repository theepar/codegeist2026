const CLEAN_VOICE = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, voiceIsolation: true, channelCount: 1 };
const LOUDNESS = 7;

export async function openMicrophone() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: CLEAN_VOICE });
  const context = new AudioContext();
  const analyser = Object.assign(context.createAnalyser(), { fftSize: 512 });
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  return {
    track: stream.getAudioTracks()[0],
    level: () => {
      analyser.getFloatTimeDomainData(samples);
      return Math.min(1, Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length) * LOUDNESS);
    },
    close: () => {
      stream.getTracks().forEach(track => track.stop());
      context.close();
    },
  };
}
