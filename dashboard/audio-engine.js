// ============================================================================
// SmartWaste 3D Procedural Web Audio Synthesizer
// Pure Web Audio API (zero external audio files), lazy AudioContext unlock on
// user interaction, mute state persisted in localStorage (`sw_audio_enabled`).
// ============================================================================
(function () {
  "use strict";

  const STORAGE_KEY = "sw_audio_enabled";
  const MASTER_LEVEL = 0.34;

  function loadEnabled() {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "false";
    } catch (e) {
      return true;
    }
  }

  function saveEnabled(val) {
    try {
      localStorage.setItem(STORAGE_KEY, String(Boolean(val)));
    } catch (e) {}
  }

  let enabled = loadEnabled();
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let hasGesture = false;
  let lastServoDeg = 90;
  let lastAlertAt = 0;

  function hasUserInteracted() {
    if (hasGesture) return true;
    try {
      if (typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.hasBeenActive) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function getNoiseBuffer(audioCtx) {
    if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) return noiseBuffer;
    const len = Math.floor(audioCtx.sampleRate * 0.65);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function createContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(enabled ? MASTER_LEVEL : 0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);
      return true;
    } catch (e) {
      ctx = null;
      masterGain = null;
      return false;
    }
  }

  function unlockFromGesture() {
    hasGesture = true;
    if (!enabled) return;
    if (!ctx) createContext();
    if (ctx && ctx.state === "suspended") {
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (e) {}
    }
  }

  ["pointerdown", "touchstart", "keydown", "click"].forEach(ev => {
    window.addEventListener(ev, unlockFromGesture, { capture: true, passive: true });
  });

  function withAudio(fn) {
    if (!enabled) return;
    if (!ctx) {
      if (!hasUserInteracted()) return;
      if (!createContext()) return;
    }
    if (!ctx || !masterGain) return;

    if (ctx.state === "running") {
      try { fn(ctx, masterGain); } catch (e) {}
      return;
    }

    if (ctx.state === "suspended" && hasUserInteracted()) {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (enabled && ctx && masterGain && ctx.state === "running") {
              try { fn(ctx, masterGain); } catch (e) {}
            }
          }).catch(() => {});
        }
      } catch (e) {}
    }
  }

  function syncHudAudio() {
    if (window.SmartWasteHUD && typeof window.SmartWasteHUD.update === "function") {
      window.SmartWasteHUD.update({ audioOn: enabled });
    }
  }

  function isEnabled() {
    return Boolean(enabled);
  }

  function setEnabled(bool) {
    enabled = Boolean(bool);
    saveEnabled(enabled);
    if (ctx && masterGain) {
      try {
        const now = ctx.currentTime;
        const cur = Math.max(0.0001, masterGain.gain.value || 0.0001);
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(cur, now);
        masterGain.gain.linearRampToValueAtTime(enabled ? MASTER_LEVEL : 0.0001, now + 0.025);
        if (enabled && ctx.state === "suspended" && hasUserInteracted()) {
          const p = ctx.resume();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch (e) {}
    } else if (enabled && hasUserInteracted()) {
      createContext();
    }
    syncHudAudio();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  // 1. Crisp futuristic dual-tone AI laser scan beep (~180ms, zero clicks)
  function playLaserScan() {
    withAudio((c, dest) => {
      const t0 = c.currentTime + 0.004;

      // Tone 1: rising optical lock chirp (0ms -> 86ms)
      const osc1 = c.createOscillator();
      const g1 = c.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(1240, t0);
      osc1.frequency.exponentialRampToValueAtTime(1680, t0 + 0.075);
      g1.gain.setValueAtTime(0.0001, t0);
      g1.gain.linearRampToValueAtTime(0.24, t0 + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.088);
      osc1.connect(g1).connect(dest);
      osc1.start(t0);
      osc1.stop(t0 + 0.095);

      // Tone 2: high precision AI confirmation chirp (68ms -> 180ms)
      const t1 = t0 + 0.068;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3800, t1);

      const osc2 = c.createOscillator();
      const g2 = c.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(1860, t1);
      osc2.frequency.exponentialRampToValueAtTime(2240, t1 + 0.098);
      g2.gain.setValueAtTime(0.0001, t1);
      g2.gain.linearRampToValueAtTime(0.22, t1 + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.112);
      osc2.connect(lp).connect(g2).connect(dest);
      osc2.start(t1);
      osc2.stop(t1 + 0.12);

      // Soft upper shimmer harmonic for holographic scan clarity
      const shim = c.createOscillator();
      const gShim = c.createGain();
      shim.type = "sine";
      shim.frequency.setValueAtTime(2790, t1);
      shim.frequency.exponentialRampToValueAtTime(3136, t1 + 0.095);
      gShim.gain.setValueAtTime(0.0001, t1);
      gShim.gain.linearRampToValueAtTime(0.07, t1 + 0.01);
      gShim.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.108);
      shim.connect(gShim).connect(dest);
      shim.start(t1);
      shim.stop(t1 + 0.118);
    });
  }

  // 2. Subtle mechanical servo whirr mapped to 0° / 90° / 180° (~400ms)
  function playServoMove(deg) {
    const raw = Number(deg);
    const targetDeg = Number.isFinite(raw) ? Math.max(0, Math.min(180, raw)) : 90;
    const prevNorm = lastServoDeg / 180;
    const nextNorm = targetDeg / 180;
    lastServoDeg = targetDeg;

    withAudio((c, dest) => {
      const t0 = c.currentTime + 0.004;
      const dur = 0.40;

      // Map 0° -> 210 Hz, 90° -> 305 Hz, 180° -> 400 Hz
      const endFreq = 210 + nextNorm * 190;
      let startFreq = 210 + prevNorm * 190;
      if (Math.abs(endFreq - startFreq) < 18) {
        startFreq = Math.max(155, endFreq * 0.85);
      }

      // Layer A: filtered motor core oscillator
      const motorOsc = c.createOscillator();
      const motorLp = c.createBiquadFilter();
      const motorGain = c.createGain();
      motorOsc.type = "sawtooth";
      motorOsc.frequency.setValueAtTime(startFreq, t0);
      motorOsc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 0.31);
      motorOsc.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq * 0.94), t0 + dur);

      motorLp.type = "lowpass";
      motorLp.frequency.setValueAtTime(760 + prevNorm * 360, t0);
      motorLp.frequency.linearRampToValueAtTime(840 + nextNorm * 420, t0 + 0.32);
      motorLp.Q.setValueAtTime(1.4, t0);

      motorGain.gain.setValueAtTime(0.0001, t0);
      motorGain.gain.linearRampToValueAtTime(0.135, t0 + 0.036);
      motorGain.gain.linearRampToValueAtTime(0.095, t0 + 0.30);
      motorGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      motorOsc.connect(motorLp).connect(motorGain).connect(dest);
      motorOsc.start(t0);
      motorOsc.stop(t0 + dur + 0.02);

      // Layer B: subtle 2x harmonic gear whine
      const gearOsc = c.createOscillator();
      const gearGain = c.createGain();
      gearOsc.type = "triangle";
      gearOsc.frequency.setValueAtTime(startFreq * 2.02, t0);
      gearOsc.frequency.exponentialRampToValueAtTime(endFreq * 2.02, t0 + 0.31);
      gearGain.gain.setValueAtTime(0.0001, t0);
      gearGain.gain.linearRampToValueAtTime(0.052, t0 + 0.04);
      gearGain.gain.linearRampToValueAtTime(0.036, t0 + 0.30);
      gearGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      gearOsc.connect(gearGain).connect(dest);
      gearOsc.start(t0);
      gearOsc.stop(t0 + dur + 0.02);

      // Layer C: bandpass-filtered white noise mechanical whirr
      const noiseSrc = c.createBufferSource();
      noiseSrc.buffer = getNoiseBuffer(c);
      noiseSrc.loop = true;

      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(3.2, t0);
      bp.frequency.setValueAtTime(700 + prevNorm * 620, t0);
      bp.frequency.exponentialRampToValueAtTime(780 + nextNorm * 760, t0 + 0.34);

      const nGain = c.createGain();
      nGain.gain.setValueAtTime(0.0001, t0);
      nGain.gain.linearRampToValueAtTime(0.15, t0 + 0.042);
      nGain.gain.linearRampToValueAtTime(0.105, t0 + 0.31);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      noiseSrc.connect(bp).connect(nGain).connect(dest);
      noiseSrc.start(t0);
      noiseSrc.stop(t0 + dur + 0.02);
    });
  }

  // 3. Short urgent two-tone attention pulse when a compartment enters 'Angkut'
  function playUrgencyAlert() {
    withAudio((c, dest) => {
      const nowMs = Date.now();
      if (nowMs - lastAlertAt < 380) return;
      lastAlertAt = nowMs;

      const t0 = c.currentTime + 0.004;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2800, t0);
      lp.connect(dest);

      const pulses = [
        { start: t0, dur: 0.125, freq: 880, peak: 0.24 },
        { start: t0 + 0.165, dur: 0.16, freq: 1174.66, peak: 0.26 }
      ];

      pulses.forEach(p => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(p.freq, p.start);
        g.gain.setValueAtTime(0.0001, p.start);
        g.gain.linearRampToValueAtTime(p.peak, p.start + 0.01);
        g.gain.linearRampToValueAtTime(p.peak * 0.78, p.start + p.dur * 0.68);
        g.gain.exponentialRampToValueAtTime(0.0001, p.start + p.dur);
        osc.connect(g).connect(lp);
        osc.start(p.start);
        osc.stop(p.start + p.dur + 0.015);

        const over = c.createOscillator();
        const og = c.createGain();
        over.type = "sine";
        over.frequency.setValueAtTime(p.freq * 2, p.start);
        og.gain.setValueAtTime(0.0001, p.start);
        og.gain.linearRampToValueAtTime(p.peak * 0.22, p.start + 0.01);
        og.gain.exponentialRampToValueAtTime(0.0001, p.start + p.dur * 0.92);
        over.connect(og).connect(lp);
        over.start(p.start);
        over.stop(p.start + p.dur + 0.015);
      });
    });
  }

  // 4. Sleek CAD mechanical toggle sweep (EXPLODE / X-RAY)
  function playToggleMode(active) {
    const isOn = Boolean(active);
    withAudio((c, dest) => {
      const t0 = c.currentTime + 0.004;
      const dur = isOn ? 0.22 : 0.20;

      const fStart = isOn ? 290 : 740;
      const fEnd = isOn ? 780 : 270;

      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur * 0.9);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.20, t0 + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.015);

      // Subtle detuned harmonic layer for precision CAD feel
      const osc2 = c.createOscillator();
      const g2 = c.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(fStart * 1.5, t0);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.5, t0 + dur * 0.88);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(0.065, t0 + 0.018);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.95);
      osc2.connect(g2).connect(dest);
      osc2.start(t0);
      osc2.stop(t0 + dur + 0.015);

      // Filtered pneumatic/CAD air sweep
      const noiseSrc = c.createBufferSource();
      noiseSrc.buffer = getNoiseBuffer(c);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(2.8, t0);
      bp.frequency.setValueAtTime(isOn ? 900 : 2300, t0);
      bp.frequency.exponentialRampToValueAtTime(isOn ? 2400 : 850, t0 + dur * 0.85);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(0.11, t0 + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.92);
      noiseSrc.connect(bp).connect(ng).connect(dest);
      noiseSrc.start(t0);
      noiseSrc.stop(t0 + dur + 0.015);
    });
  }

  // 5. Clean subtle tactile micro-switch click (~40ms)
  function playButtonClick() {
    withAudio((c, dest) => {
      const t0 = c.currentTime + 0.002;

      // Crisp pitched switch snap
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1150, t0);
      osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.032);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.21, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.045);

      // Micro-switch mechanical contact transient
      const noiseSrc = c.createBufferSource();
      noiseSrc.buffer = getNoiseBuffer(c);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2600, t0);
      bp.Q.setValueAtTime(2.0, t0);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(0.17, t0 + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.018);
      noiseSrc.connect(bp).connect(ng).connect(dest);
      noiseSrc.start(t0);
      noiseSrc.stop(t0 + 0.025);
    });
  }

  // 6. Soft tactile CAD/iOS switch toggle tick (~34ms)
  function playUiSwitch(active) {
    const isOn = active !== false;
    withAudio((c, dest) => {
      const t0 = c.currentTime + 0.002;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isOn ? 620 : 520, t0);
      osc.frequency.exponentialRampToValueAtTime(isOn ? 940 : 340, t0 + 0.028);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.034);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.04);
    });
  }

  window.SmartWasteAudio = {
    isEnabled,
    setEnabled,
    toggle,
    playLaserScan,
    playServoMove,
    playUrgencyAlert,
    playToggleMode,
    playButtonClick,
    playUiSwitch
  };
})();
