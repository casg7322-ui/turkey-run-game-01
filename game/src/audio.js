// All sound is synthesised with WebAudio: no audio files, no network. A tiny
// helper builds short tones and noise bursts; every effect is one function call.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ freq = 440, to = 0, type = 'sine', dur = 0.12, vol = 0.16, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (to > 0) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function noise({ dur = 0.15, vol = 0.2, delay = 0, low = 400 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = low;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(start);
    } catch {
      // Audio is decoration.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** The turkey's gobble: three quick low clucks. */
    gobble() {
      tone({ freq: 320, to: 180, type: 'square', dur: 0.07, vol: 0.1 });
      tone({ freq: 300, to: 170, type: 'square', dur: 0.07, vol: 0.1, delay: 0.09 });
      tone({ freq: 340, to: 190, type: 'square', dur: 0.09, vol: 0.11, delay: 0.18 });
    },
    jump() {
      tone({ freq: 280, to: 620, type: 'sine', dur: 0.16, vol: 0.12 });
    },
    dash() {
      noise({ dur: 0.18, vol: 0.12, low: 2400 });
      tone({ freq: 500, to: 900, type: 'triangle', dur: 0.14, vol: 0.08 });
    },
    pickup() {
      tone({ freq: 880, type: 'sine', dur: 0.09, vol: 0.14 });
      tone({ freq: 1320, type: 'sine', dur: 0.14, vol: 0.14, delay: 0.08 });
    },
    shield() {
      tone({ freq: 660, type: 'triangle', dur: 0.1, vol: 0.14 });
      tone({ freq: 990, type: 'triangle', dur: 0.1, vol: 0.14, delay: 0.09 });
      tone({ freq: 1320, type: 'triangle', dur: 0.18, vol: 0.14, delay: 0.18 });
    },
    hit() {
      noise({ dur: 0.22, vol: 0.22, low: 700 });
      tone({ freq: 160, to: 60, type: 'sawtooth', dur: 0.25, vol: 0.16 });
    },
    knife() {
      tone({ freq: 1400, to: 300, type: 'sawtooth', dur: 0.28, vol: 0.06 });
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, type: 'triangle', dur: 0.22, vol: 0.15, delay: i * 0.13 }));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => tone({ freq, type: 'sawtooth', dur: 0.24, vol: 0.12, delay: i * 0.15 }));
    },
  };
}
