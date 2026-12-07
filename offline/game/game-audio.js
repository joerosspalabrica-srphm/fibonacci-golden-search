/* ============================================================
   Game Mode Procedural Web Audio Engine (100% Offline, 0 Assets)
   Synthesizes method-specific BGM loops + tactile game SFX
   ============================================================ */

const GameAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let bgmTimer = 0;
  let bgmStep = 0;
  let bgmMethod = 'fib';
  let bgmRunning = false;
  let bgmEnabled = true;
  let sfxEnabled = true;

  // Gentle puzzle-lab melodies (MIDI note numbers; null = rest)
  // Prof. Gemino (Fibonacci): crisp C-major / A-minor logic arpeggio
  const FIB_LEAD = [72, null, 76, 79, 84, null, 79, 76, 74, null, 77, 81, 79, null, 76, null];
  const FIB_BASS = [48, null, null, null, 55, null, null, null, 53, null, null, null, 55, null, 52, null];

  // Prof. Ferrariz (Golden Section): warm D-Lydian flowing cadence
  const GSS_LEAD = [74, null, 78, 81, 86, null, 85, 81, 80, null, 81, 78, 76, null, 78, null];
  const GSS_BASS = [50, null, null, null, 57, null, null, null, 54, null, null, null, 52, null, 57, null];

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!ctx) {
      ctx = new AudioCtor();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNote(freq, dur, type, volume, delay = 0, cutoff = 2400) {
    const c = ensureContext();
    if (!c || !masterGain) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const env = c.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  function playWhoosh(dur = 0.28, volume = 0.06, delay = 0) {
    const c = ensureContext();
    if (!c || !masterGain) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

      const src = c.createBufferSource();
      src.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      const now = c.currentTime + delay;
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(1900, now + dur * 0.55);
      filter.frequency.exponentialRampToValueAtTime(650, now + dur);
      filter.Q.value = 1.8;

      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(volume, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(env);
      env.connect(masterGain);
      src.start(now);
      src.stop(now + dur + 0.02);
    } catch (_) {}
  }

  function tickBgm() {
    if (!bgmRunning || !bgmEnabled || document.hidden) return;
    const isGss = bgmMethod === 'gss';
    const lead = isGss ? GSS_LEAD : FIB_LEAD;
    const bass = isGss ? GSS_BASS : FIB_BASS;
    const idx = bgmStep % lead.length;

    if (lead[idx] !== null) {
      playNote(midiToHz(lead[idx]), 0.22, 'triangle', 0.028, 0, 1600);
    }
    if (bass[idx] !== null) {
      playNote(midiToHz(bass[idx]), 0.42, 'sine', 0.036, 0, 700);
    }
    bgmStep++;
  }

  function startBgm(method) {
    bgmMethod = method === 'gss' ? 'gss' : 'fib';
    if (!bgmEnabled) {
      stopBgm();
      return;
    }
    ensureContext();
    clearInterval(bgmTimer);
    bgmRunning = true;
    const stepMs = bgmMethod === 'gss' ? 285 : 265;
    bgmTimer = setInterval(tickBgm, stepMs);
  }

  function stopBgm() {
    bgmRunning = false;
    clearInterval(bgmTimer);
    bgmTimer = 0;
  }

  function setBgmMethod(method) {
    const next = method === 'gss' ? 'gss' : 'fib';
    if (bgmMethod === next) return;
    bgmMethod = next;
    bgmStep = 0;
    if (bgmRunning && bgmEnabled) startBgm(next);
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    if (bgmEnabled) startBgm(bgmMethod);
    else stopBgm();
    return bgmEnabled;
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    if (sfxEnabled) sfx.blip();
    return sfxEnabled;
  }

  const sfx = {
    blip() {
      if (!sfxEnabled) return;
      playNote(560, 0.055, 'sine', 0.05, 0, 2200);
    },
    transition() {
      if (!sfxEnabled) return;
      playWhoosh(0.32, 0.055, 0);
      playNote(392, 0.14, 'triangle', 0.06, 0.06);
      playNote(523.25, 0.16, 'triangle', 0.065, 0.14);
      playNote(659.25, 0.22, 'triangle', 0.07, 0.22);
    },
    place() {
      if (!sfxEnabled) return;
      playNote(440, 0.08, 'triangle', 0.06, 0);
      playNote(587.33, 0.1, 'triangle', 0.065, 0.08);
    },
    winSlice() {
      if (!sfxEnabled) return;
      playWhoosh(0.2, 0.05, 0);
      playNote(523.25, 0.09, 'triangle', 0.075, 0.02);
      playNote(659.25, 0.11, 'triangle', 0.08, 0.09);
      playNote(783.99, 0.16, 'triangle', 0.085, 0.16);
    },
    reuseCombo() {
      if (!sfxEnabled) return;
      playNote(659.25, 0.08, 'sine', 0.065, 0);
      playNote(783.99, 0.08, 'sine', 0.07, 0.06);
      playNote(1046.5, 0.16, 'triangle', 0.075, 0.12);
    },
    wrong() {
      if (!sfxEnabled) return;
      playNote(220, 0.11, 'sawtooth', 0.04, 0, 900);
      playNote(185, 0.16, 'sawtooth', 0.04, 0.09, 800);
    },
    victory() {
      if (!sfxEnabled) return;
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((hz, i) => {
        playNote(hz, i === 4 ? 0.36 : 0.14, 'triangle', 0.085, i * 0.085);
      });
    },
    methodSwitch(method) {
      if (!sfxEnabled) return;
      playWhoosh(0.24, 0.045, 0);
      const notes = method === 'gss'
        ? [587.33, 739.99, 880, 1108.73]
        : [523.25, 659.25, 783.99];
      notes.forEach((hz, i) => {
        playNote(hz, i === notes.length - 1 ? 0.22 : 0.11, 'triangle', 0.06, i * 0.055);
      });
    },
    fibTick(index) {
      if (!sfxEnabled) return;
      const semitones = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
      const semi = semitones[index % semitones.length];
      const hz = 392 * Math.pow(2, semi / 12);
      playNote(hz, 0.11, 'triangle', 0.065, 0);
    },
    goldenLock() {
      if (!sfxEnabled) return;
      [440, 554.37, 659.25, 880].forEach((hz, i) => {
        playNote(hz, 0.26, 'sine', 0.06, i * 0.045);
      });
    },
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    } else if (!document.hidden && bgmRunning && bgmEnabled && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });

  return {
    startBgm,
    stopBgm,
    setBgmMethod,
    toggleBgm,
    toggleSfx,
    isBgmEnabled: () => bgmEnabled,
    isSfxEnabled: () => sfxEnabled,
    sfx,
  };
})();
