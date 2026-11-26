export type BeepKind = "new" | "ready" | "alert";

const KEY = "dineflow:sound";
const CHANGE_EVENT = "dineflow:sound-change";
const TONES: Record<BeepKind, number[]> = {
  new: [880, 1175],
  ready: [660, 880],
  alert: [440, 330],
};
let soundOverride: boolean | undefined;

export function soundEnabled(): boolean {
  if (soundOverride !== undefined) return soundOverride;
  try {
    return window.localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function subscribeSoundEnabled(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = () => {
    soundOverride = undefined;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function setSoundEnabled(on: boolean): void {
  soundOverride = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage can be blocked: sound just stays off */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

let audio: AudioContext | null = null;

/** Short beep. Browsers only allow audio after the user clicked something, hence the toggle button. */
export function playBeep(kind: BeepKind = "new", force = false): void {
  if (!force && !soundEnabled()) return;
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = (audio ??= new Ctx());
    void ctx.resume();
    const start = ctx.currentTime;
    TONES[kind].forEach((frequency, i) => {
      const at = start + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.21);
    });
  } catch {
    /* sound is a nice-to-have */
  }
}
