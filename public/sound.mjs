// The camera shutter sound: a real SLR, recorded by Smial (Wikimedia Commons, CC0), cut to one "ka-chick".
let clip = null;
export const loadSound = ac => clip ||= fetch('/shutter.wav').then(r => { if (!r.ok) throw new Error('shutter.wav'); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(() => { clip = null; });
export async function shutterSound(ac, out = ac.destination) {
  const b = await loadSound(ac); if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(out); s.start();
}
