let audioCtx: AudioContext | null = null;
let muted = false;
let listenersBound = false;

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

  const state = audioCtx.state as string;
  if (state === "suspended" || state === "interrupted") {
    audioCtx.resume().catch(() => {});
  }

  try {
    const buffer = audioCtx.createBuffer(1, 1, 22050);
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.start(0);
  } catch {
    // Ignore unlock buffer errors
  }
}

function bindMobileUnlock(): void {
  if (typeof window === "undefined" || listenersBound) return;
  listenersBound = true;

  const handler = () => {
    if (!isSoundMuted()) {
      unlockAudio();
    }
  };

  window.addEventListener("touchstart", handler, { passive: true, capture: true });
  window.addEventListener("pointerdown", handler, { passive: true, capture: true });
  window.addEventListener("click", handler, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !isSoundMuted()) {
      unlockAudio();
    }
  });
}

if (typeof window !== "undefined") {
  bindMobileUnlock();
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

export async function playPresenceChord(): Promise<void> {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate([45, 30, 80]);
    } catch {
      // Ignore vibration errors
    }
  }

  if (isSoundMuted()) return;
  unlockAudio();
  if (!audioCtx) return;

  const state = audioCtx.state as string;
  if (state === "suspended" || state === "interrupted") {
    try {
      await audioCtx.resume();
    } catch {
      return;
    }
  }

  const ctx = audioCtx;
  const now = ctx.currentTime;
  const freqs = [220, 277.18, 329.63, 440, 659.25];

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx % 2 === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(f, now);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.18 / (idx * 0.3 + 1), now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 3.4);

    osc.connect(gain);
    gain.connect(ctx.destination);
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
