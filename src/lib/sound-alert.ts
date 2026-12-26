let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

export function playOrderChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, dur: 0.25 },
      { freq: 1174.66, start: 0.2, dur: 0.45 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(1.0, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }
  } catch {
    // ignore
  }
}

function pickFemaleThaiVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const thaiVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('th'));
  if (thaiVoices.length === 0) return null;

  const femaleKeywords = ['premwadee', 'kanya', 'narisa', 'female', 'woman', 'th-th-x-thf', 'girl'];
  const preferred = thaiVoices.find((v) =>
    femaleKeywords.some((kw) => `${v.name} ${v.voiceURI}`.toLowerCase().includes(kw))
  );
  return preferred || thaiVoices[0];
}

let currentAudio: HTMLAudioElement | null = null;

export function speakThaiLoud(text: string) {
  if (typeof window === 'undefined') return;
  try {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    const audio = new Audio(`/api/tts?text=${encodeURIComponent(text)}`);
    audio.volume = 1.0;
    currentAudio = audio;
    audio.play().catch(() => {
      // Fallback to browser speechSynthesis if audio playback fails
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'th-TH';
      const voice = pickFemaleThaiVoice();
      if (voice) utter.voice = voice;
      utter.volume = 1.0;
      utter.rate = 1.05;
      utter.pitch = 1.25;
      window.speechSynthesis.speak(utter);
    });
  } catch {
    // ignore
  }
}

export function alertNewOrder(queueNumber: number, tableLabel: string) {
  playOrderChime();
  setTimeout(() => {
    speakThaiLoud(`มีออเดอร์ใหม่ คิวที่ ${queueNumber} ${tableLabel}`);
  }, 550);
}

export function syncAppBadge(pendingCount: number) {
  if (typeof navigator === 'undefined') return;
  try {
    const nav = navigator as Navigator & {
      setAppBadge?: (contents?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (pendingCount > 0 && typeof nav.setAppBadge === 'function') {
      nav.setAppBadge(pendingCount).catch(() => {});
    } else if (pendingCount === 0 && typeof nav.clearAppBadge === 'function') {
      nav.clearAppBadge().catch(() => {});
    }
  } catch {
    // ignore
  }
}
