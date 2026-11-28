/** Session-wide audio unlock (TikTok-like). */

const KEY = "afrivoix_audio_unlocked";
export const FORCE_SOUND_EVENT = "afrivoix-force-sound";

type Listener = () => void;
const listeners = new Set<Listener>();
let ctxUnlocked = false;

export function isAudioUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
  if (!ctxUnlocked) {
    ctxUnlocked = true;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        if (ctx.state === "suspended") void ctx.resume();
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        void ctx.close();
      }
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

/** Unlock + ask active cards to play with sound (same gesture stack). */
export function unlockAudioWithSound(): void {
  unlockAudio();
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(FORCE_SOUND_EVENT));
}

export function subscribeAudioUnlock(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
