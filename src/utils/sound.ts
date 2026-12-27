// Lightweight synthesized Web Audio SFX (zero external audio files)
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  tap(enabled: boolean) {
    if (!enabled) return;
    playTone(540, 0.055, 'triangle', 0.05);
  },
  lockIn(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.08, 'sine', 0.06, 0);
    playTone(880, 0.12, 'sine', 0.06, 0.06);
  },
  dramaticReveal(enabled: boolean) {
    if (!enabled) return;
    // Suspenseful two-note drop for Beat 1 (Real Question reveal)
    playTone(220, 0.22, 'triangle', 0.07, 0);
    playTone(329.63, 0.26, 'triangle', 0.06, 0.14);
    playTone(440, 0.34, 'sine', 0.07, 0.28);
  },
  answersPop(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.1, 'triangle', 0.05, 0);
    playTone(659.25, 0.12, 'triangle', 0.05, 0.07);
    playTone(783.99, 0.18, 'sine', 0.06, 0.14);
  },
  tick(enabled: boolean) {
    if (!enabled) return;
    playTone(900, 0.04, 'sine', 0.035);
  },
  roundStart(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.1, 'triangle', 0.06, 0);
    playTone(554.37, 0.1, 'triangle', 0.06, 0.08);
    playTone(659.25, 0.2, 'triangle', 0.07, 0.16);
  },
  victory(enabled: boolean, civiliansWon: boolean) {
    if (!enabled) return;
    if (civiliansWon) {
      playTone(523.25, 0.14, 'triangle', 0.07, 0);
      playTone(659.25, 0.14, 'triangle', 0.07, 0.1);
      playTone(783.99, 0.14, 'triangle', 0.07, 0.2);
      playTone(1046.5, 0.36, 'sine', 0.08, 0.3);
    } else {
      playTone(311.13, 0.18, 'sawtooth', 0.04, 0);
      playTone(293.66, 0.18, 'sawtooth', 0.04, 0.14);
      playTone(246.94, 0.38, 'triangle', 0.07, 0.28);
    }
  },
};
