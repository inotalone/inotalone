let audioCtx: AudioContext | null = null;
let muted = false;

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("inotalone_muted") === "1" || muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
  if (typeof window !== "undefined") {
    localStorage.setItem("inotalone_muted", next ? "1" : "0");
  }
  if (!next) {
    unlockAudio();
  }
}

export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

export function playTickSound(isFinalTen = false): void {
  if (isSoundMuted()) return;
  unlockAudio();
  if (!audioCtx || audioCtx.state !== "running") return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(isFinalTen ? 520 : 360, now);
  osc.frequency.exponentialRampToValueAtTime(isFinalTen ? 180 : 120, now + 0.09);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(isFinalTen ? 0.34 : 0.22, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playPresenceChord(): void {
  if (isSoundMuted()) return;
  unlockAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const freqs = [220, 277.18, 329.63, 440, 659.25];

  freqs.forEach((f, idx) => {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = idx % 2 === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(f, now);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.14 / (idx * 0.3 + 1), now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 3.4);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 3.5);
  });
}

export const soundManager = {
  get enabled(): boolean {
    return !isSoundMuted();
  },
  set enabled(val: boolean) {
    setSoundMuted(!val);
  },
  setEnabled(val: boolean): void {
    setSoundMuted(!val);
  },
  toggle(): boolean {
    const next = isSoundMuted();
    setSoundMuted(!next);
    return next;
  },
  isMuted: isSoundMuted,
  setMuted: setSoundMuted,
  unlock: unlockAudio,
  tick: playTickSound,
  playTick: playTickSound,
  chord: playPresenceChord,
  playChord: playPresenceChord,
  playSuccess: playPresenceChord,
};
