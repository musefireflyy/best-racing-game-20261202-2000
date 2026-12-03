// Small sounds, all made in the browser with WebAudio: countdown beeps, the GO beep,
// a lap chime, a finish fanfare, a low engine hum that follows the car's speed, a
// drift screech while the tail is out, and a whoosh when the boost lights. No audio
// files, nothing loaded over the network. M silences it all.
export function createSfx() {
  let ctx = null;
  let humOsc = null;
  let humGain = null;
  let screechOsc = null;
  let screechGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      humOsc = ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 55;
      humGain = ctx.createGain();
      humGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      humOsc.connect(filter);
      filter.connect(humGain);
      humGain.connect(ctx.destination);
      humOsc.start();
      screechOsc = ctx.createOscillator();
      screechOsc.type = 'square';
      screechOsc.frequency.value = 1250;
      screechGain = ctx.createGain();
      screechGain.gain.value = 0;
      const hiss = ctx.createBiquadFilter();
      hiss.type = 'bandpass';
      hiss.frequency.value = 1400;
      hiss.Q.value = 2.5;
      screechOsc.connect(hiss);
      hiss.connect(screechGain);
      screechGain.connect(ctx.destination);
      screechOsc.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function beep(freq, seconds, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ac.currentTime + when;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.05);
    } catch {
      // Sound is garnish: a failure here never stops the race.
    }
  }

  return {
    unlock() {
      ensure();
    },
    count(final) {
      beep(final ? 880 : 440, 0.16);
    },
    lap() {
      beep(660, 0.12);
      beep(880, 0.18, 0.12);
    },
    finish() {
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, i * 0.13));
    },
    boost() {
      // A rising whoosh: one quick sweep up through the midrange.
      if (muted) return;
      const ac = ensure();
      if (!ac) return;
      try {
        if (ac.state === 'suspended') void ac.resume();
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        const t0 = ac.currentTime;
        osc.frequency.setValueAtTime(220, t0);
        osc.frequency.exponentialRampToValueAtTime(1320, t0 + 0.35);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.2, t0 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      } catch {
        // Sound is garnish.
      }
    },
    engine(speedFrac, racing) {
      if (muted || !ctx || !humGain || !humOsc) return;
      try {
        humOsc.frequency.value = 52 + speedFrac * 130;
        humGain.gain.value = racing ? 0.02 + speedFrac * 0.035 : 0;
      } catch {
        // Ignore.
      }
    },
    drift(active) {
      if (muted || !ctx || !screechGain || !screechOsc) return;
      try {
        screechGain.gain.value = active ? 0.012 : 0;
        screechOsc.frequency.value = active ? 1250 + Math.random() * 120 : 1250;
      } catch {
        // Ignore.
      }
    },
    toggleMute() {
      muted = !muted;
      if (humGain) {
        try {
          humGain.gain.value = 0;
        } catch {
          // Ignore.
        }
      }
      if (screechGain) {
        try {
          screechGain.gain.value = 0;
        } catch {
          // Ignore.
        }
      }
      return muted;
    },
  };
}
