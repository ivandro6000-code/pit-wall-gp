/* Web Audio engine and sound effects */

// ── Audio System (Web Audio API) ─────────────────────────────
const Audio = (() => {
  let ctx = null, master = null, engine = null, engineGain = null, noise = null;
  let started = false;

  function init() {
    if (started) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);

      // Engine: two oscillators + noise for roughness
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineGain.connect(master);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 80;
      const g1 = ctx.createGain();
      g1.gain.value = 0.4;
      osc1.connect(g1);
      g1.connect(engineGain);

      const osc2 = ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.value = 160;
      const g2 = ctx.createGain();
      g2.gain.value = 0.15;
      osc2.connect(g2);
      g2.connect(engineGain);

      // Noise for engine grit
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
      noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const ng = ctx.createGain();
      ng.gain.value = 0.08;
      noise.connect(ng);
      ng.connect(engineGain);

      osc1.start();
      osc2.start();
      noise.start();

      engine = { osc1, osc2, g1, g2, ng };
      started = true;
    } catch (e) { console.warn('Audio init failed', e); }
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function setEngine(speed, throttle, rpmBoost = 1) {
    if (!started || !engine) return;
    const rpm = Math.max(0.05, (speed / VT) * rpmBoost);
    const targetFreq = 70 + rpm * 380;
    engine.osc1.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.05);
    engine.osc2.frequency.setTargetAtTime(targetFreq * 2.05, ctx.currentTime, 0.05);
    const vol = Math.min(0.7, 0.08 + rpm * 0.55 + (throttle ? 0.12 : 0));
    engineGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.08);
  }

  function stopEngine() {
    if (!started) return;
    engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  }

  function sfx(type) {
    if (!started) return;
    resume();
    const now = ctx.currentTime;
    if (type === 'collision') {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(180, now);
      o.frequency.exponentialRampToValueAtTime(40, now + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.22);
    } else if (type === 'tyre') {
      // Dull rubbery thump + scuffing noise burst
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(110, now); o.frequency.exponentialRampToValueAtTime(32, now + 0.25);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.9, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      o.connect(g); g.connect(master); o.start(now); o.stop(now + 0.32);
      const len = Math.floor(ctx.sampleRate * 0.35), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
      const n = ctx.createBufferSource(); n.buffer = b;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const ng = ctx.createGain(); ng.gain.value = 0.6;
      n.connect(f); f.connect(ng); ng.connect(master); n.start(now);
    } else if (type === 'pit') {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(520, now);
      o.frequency.setValueAtTime(780, now + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.28);
    } else if (type === 'drs') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(900, now);
      o.frequency.linearRampToValueAtTime(1400, now + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.22);
    } else if (type === 'start') {
      for (let i = 0; i < 5; i++) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = 220 + i * 40;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now + i * 0.85);
        g.gain.linearRampToValueAtTime(0.3, now + i * 0.85 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.85 + 0.4);
        o.connect(g); g.connect(master);
        o.start(now + i * 0.85); o.stop(now + i * 0.85 + 0.45);
      }
    } else if (type === 'go') {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(300, now);
      o.frequency.exponentialRampToValueAtTime(900, now + 0.35);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.42);
    } else if (type === 'finish') {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now + i * 0.12);
        g.gain.linearRampToValueAtTime(0.22, now + i * 0.12 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.5);
        o.connect(g); g.connect(master);
        o.start(now + i * 0.12); o.stop(now + i * 0.12 + 0.55);
      });
    }
  }

  return { init, resume, setEngine, stopEngine, sfx };
})();
