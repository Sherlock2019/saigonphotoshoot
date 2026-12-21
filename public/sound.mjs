// The camera shutter sound, made in the browser: no audio file. "Ka" when the blades meet, "chick" just after.
export function shutterSound(ac, at = ac.currentTime, out = ac.destination) {
  const buf = ac.createBuffer(1, ac.sampleRate * .09, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const hit = (t, type, freq, loud, len) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = .8; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len); };
  hit(at, 'bandpass', 2400, .5, .035); hit(at, 'lowpass', 320, .6, .05); hit(at + .075, 'bandpass', 4200, .38, .03); hit(at + .08, 'bandpass', 1300, .25, .06);
}
