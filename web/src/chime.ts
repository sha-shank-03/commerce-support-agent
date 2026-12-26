/* A soft bell, made of five fading notes. It only ever plays when the visitor rings it. */
const NOTES: [pitch: number, loudness: number, seconds: number][] = [
  [392, 1, 3.4],
  [784, 0.6, 2.6],
  [932, 0.34, 1.8],
  [1175, 0.26, 1.4],
  [1568, 0.18, 0.9],
];
const VOLUME = 0.12;
const SILENCE = 0.001;

let sound: AudioContext | null = null;
export function chime() {
  if (!window.AudioContext) return;
  sound ??= new AudioContext();
  const audio = sound;
  const out = audio.createGain();
  out.gain.value = VOLUME;
  out.connect(audio.destination);
  NOTES.forEach(([pitch, loudness, seconds]) => {
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    const end = audio.currentTime + seconds;
    tone.frequency.value = pitch;
    fade.gain.setValueAtTime(loudness, audio.currentTime);
    fade.gain.exponentialRampToValueAtTime(SILENCE, end);
    tone.connect(fade).connect(out);
    tone.start();
    tone.stop(end);
  });
}
