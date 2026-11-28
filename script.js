(() => {
  'use strict';

  const scenes = window.SCENES_3D || [];
  if (scenes.length === 0) return;

  const isMobile = window.matchMedia('(max-width: 860px)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PARTICLE_COUNT = isMobile ? 11000 : 24000;

  /* DOM refs */
  const glCanvas = document.getElementById('gl-canvas');
  const fftCanvas = document.getElementById('fft-canvas');
  const fftCtx = fftCanvas ? fftCanvas.getContext('2d') : null;

  const hudEra = document.getElementById('hud-era');
  const hudChapter = document.getElementById('hud-chapter');
  const btnHome = document.getElementById('btn-home');
  const btnCruise = document.getElementById('btn-cruise');
  const cruiseLabel = document.getElementById('cruise-label');
  const btnCinema = document.getElementById('btn-cinema');
  const cinemaLabel = document.getElementById('cinema-label');
  const btnAudio = document.getElementById('btn-audio');
  const audioLabel = document.getElementById('audio-label');
  const audioVolume = document.getElementById('audio-volume');

  const storyCard = document.getElementById('story-card');
  const storyBadge = document.getElementById('story-badge');
  const storyEra = document.getElementById('story-era');
  const storyTitle = document.getElementById('story-title');
  const storyLead = document.getElementById('story-lead');
  const storyEvents = document.getElementById('story-events');
  const plainTitle = document.getElementById('plain-title');
  const plainText = document.getElementById('plain-text');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnNextLabel = document.getElementById('btn-next-label');

  const scrubberNodes = document.getElementById('scrubber-nodes');
  const scrubberTrack = document.getElementById('scrubber-track');
  const scrubberFill = document.getElementById('scrubber-fill');
  const perfTelemetry = document.getElementById('perf-telemetry');

  /* World & camera state */
  const maxProgress = scenes.length - 1;
  let targetProgress = 0;
  let currentProgress = 0;
  let displayedSceneIdx = -1;
  let isCruising = false;
  let isCinemaPure = false;
  let userTouchedAudio = false;

  const orbit = {
    yawOffset: 0,
    pitchOffset: 0,
    targetYawOffset: 0,
    targetPitchOffset: 0,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  /* =========================================================
     1. 5-Track Symphonic Web Audio Engine + Convolution Reverb + FFT
     ========================================================= */
  class SymphonicEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.fftData = null;
      this.reverb = null;
      this.delay = null;
      this.bassOsc = null;
      this.padOscs = [];
      this.playing = false;
      this.stepIdx = 0;
      this.stepTimer = null;
      this.volume = 0.72;
      this.music = scenes[0].music;
    }

    createHallImpulse(ctx, seconds = 2.4, decay = 2.6) {
      const rate = ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const impulse = ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const env = Math.pow(1 - i / length, decay);
          data[i] = (Math.random() * 2 - 1) * env * 0.55;
        }
      }
      return impulse;
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.fftData = new Uint8Array(this.analyser.frequencyBinCount);

      /* Master compressor to keep rich 5-track mix clean */
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;

      this.master.connect(comp);
      comp.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      /* Algorithmic concert hall reverb */
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.createHallImpulse(this.ctx, 2.5, 2.5);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.44;
      this.reverb.connect(revGain);
      revGain.connect(this.master);

      /* Ethereal delay bus */
      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.36;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.34;
      const dFilter = this.ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2100;
      this.delay.connect(dFilter);
      dFilter.connect(fb);
      fb.connect(this.delay);
      dFilter.connect(this.reverb);
      dFilter.connect(this.master);

      /* Track 1: Warm Sub-Bass Cello Drone */
      const bassFilter = this.ctx.createBiquadFilter();
      bassFilter.type = 'lowpass';
      bassFilter.frequency.value = 180;
      const bassGain = this.ctx.createGain();
      bassGain.gain.value = 0.28;
      this.bassOsc = this.ctx.createOscillator();
      this.bassOsc.type = 'triangle';
      this.bassOsc.frequency.value = this.music.bass;
      this.bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.master);
      this.bassOsc.start();

      /* Track 2: Lush Stereo Breathing Strings Pad (with LFO) */
      const padFilter = this.ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 720;
      padFilter.Q.value = 1.2;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start();

      const padGain = this.ctx.createGain();
      padGain.gain.value = 0.085;
      padFilter.connect(padGain);
      padGain.connect(this.reverb);
      padGain.connect(this.master);

      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = this.music.pad[i] || 220;
        osc.detune.value = (i - 1.5) * 6.5;
        osc.connect(padFilter);
        osc.start();
        this.padOscs.push(osc);
      }
    }

    setSceneMusic(musicObj) {
      this.music = musicObj;
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.bassOsc) {
        this.bassOsc.frequency.setTargetAtTime(musicObj.bass, now, 0.85);
      }
      this.padOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(musicObj.pad[i] || musicObj.pad[0], now, 0.9);
      });
    }

    playVoice(freq, dur, vol, type, useDelay) {
      if (!this.ctx || !this.playing || !freq) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(this.reverb);
      if (useDelay) g.connect(this.delay);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }

    playSubPulse(strength) {
      if (!this.ctx || !this.playing || strength <= 0.05) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14 * strength, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    playMorphSwell() {
      if (!this.ctx || !this.playing) return;
      const now = this.ctx.currentTime;
      const dur = 0.65;
      const bufLen = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 2.4;
      filt.frequency.setValueAtTime(320, now);
      filt.frequency.exponentialRampToValueAtTime(1600, now + dur * 0.6);
      filt.frequency.exponentialRampToValueAtTime(420, now + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.reverb);
      src.start(now);
    }

    tickSequencer() {
      if (!this.playing || !this.ctx) return;
      const m = this.music;
      /* Track 3: Arpeggiator */
      const arpFreq = m.arp[this.stepIdx % m.arp.length];
      this.playVoice(arpFreq, 0.72, 0.055, 'triangle', true);

      /* Track 4: Melodic Crystalline Lead every 2 steps */
      if (this.stepIdx % 2 === 0) {
        const melIdx = (this.stepIdx / 2) % m.melody.length;
        const melFreq = m.melody[melIdx];
        if (melFreq > 0) {
          this.playVoice(melFreq, 2.2, 0.095, 'sine', true);
          this.playVoice(melFreq * 2, 1.4, 0.022, 'sine', false);
        }
      }

      /* Track 5: Cinematic rhythmic sub-pulse on downbeats */
      if (this.stepIdx % 4 === 0) {
        this.playSubPulse(m.pulse);
      }

      this.stepIdx += 1;
      this.stepTimer = window.setTimeout(() => this.tickSequencer(), m.tempo);
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.ctx && this.playing) {
        this.master.gain.setTargetAtTime(0.55 * this.volume, this.ctx.currentTime, 0.12);
      }
    }

    getEnergy() {
      if (!this.analyser || !this.playing || !this.fftData) return 0;
      this.analyser.getByteFrequencyData(this.fftData);
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += this.fftData[i];
      return sum / (10 * 255);
    }

    toggle() {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      if (this.playing) {
        this.playing = false;
        window.clearTimeout(this.stepTimer);
        this.master.gain.setTargetAtTime(0.0001, now, 0.25);
      } else {
        this.playing = true;
        this.master.gain.setTargetAtTime(0.55 * this.volume, now, 0.45);
        this.setSceneMusic(scenes[Math.round(currentProgress)].music);
        this.tickSequencer();
      }
      return this.playing;
    }
  }

  const audio = new SymphonicEngine();

  const syncAudioUI = (on) => {
    btnAudio.classList.toggle('is-active', on);
    btnAudio.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? '原声：开' : '原声：关';
  };

  btnAudio.addEventListener('click', () => {
    userTouchedAudio = true;
    syncAudioUI(audio.toggle());
  });

  audioVolume.addEventListener('input', (e) => {
    audio.setVolume(Number(e.target.value) / 100);
  });

  const drawFFT = () => {
    if (!fftCtx) return;
    fftCtx.clearRect(0, 0, 36, 16);
    const bars = 6;
    const gap = 2;
    const bw = (36 - gap * (bars - 1)) / bars;
    for (let i = 0; i < bars; i++) {
      let val = 0.18;
      if (audio.playing && audio.fftData) {
        val = Math.max(0.18, (audio.fftData[i * 2 + 1] || 0) / 255);
      }
      const bh = val * 14;
      fftCtx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#c4b5fd';
      fftCtx.fillRect(i * (bw + gap), 16 - bh, bw, bh);
    }
  };

  /* =========================================================
     2. 8 Procedural 3D Mathematical Sculptures (24,000 pts each)
     ========================================================= */
  const generateShape = (type, N) => {
    const arr = new Float32Array(N * 3);
    const rand = (seed) => {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < N; i++) {
      const idx = i * 3;
      const u = i / N;
      const r1 = rand(i * 1.13 + 1);
      const r2 = rand(i * 2.37 + 7);
      const r3 = rand(i * 3.71 + 19);
      let x = 0;
      let y = 0;
      let z = 0;

      if (type === 'galaxy') {
        if (i < N * 0.72) {
          const arm = i % 3;
          const dist = Math.pow(r1, 0.72) * 2.35;
          const angle = dist * 2.4 + (arm * Math.PI * 2) / 3 + (r2 - 0.5) * 0.45;
          x = Math.cos(angle) * dist;
          z = Math.sin(angle) * dist;
          y = (r3 - 0.5) * 0.28 * (1 - dist / 2.6);
        } else {
          const a = r1 * Math.PI * 2;
          const ringR = 1.65 + (i % 2) * 0.65 + (r2 - 0.5) * 0.04;
          x = Math.cos(a) * ringR;
          y = Math.sin(a) * ringR * 0.42;
          z = Math.sin(a) * ringR * 0.9;
        }
      } else if (type === 'shakey') {
        if (i < N * 0.55) {
          /* 3D architectural maze grid floor */
          const gx = Math.floor(r1 * 12) - 5.5;
          const gz = Math.floor(r2 * 12) - 5.5;
          const wall = ((Math.abs(gx) % 2 < 0.6 && gz > -3 && gz < 3) || (Math.abs(gz) % 3 < 0.6 && gx > -2)) ? 1 : 0;
          x = (gx + (r3 - 0.5) * 0.9) * 0.34;
          z = (gz + (rand(i * 5.1) - 0.5) * 0.9) * 0.34;
          y = wall ? -0.9 + r3 * 0.75 : -0.92;
        } else if (i < N * 0.85) {
          /* Floating Perception-Planning-Action 3D Pyramid */
          const verts = [
            [0, 1.35, 0],
            [-1.1, -0.2, 0.95],
            [1.1, -0.2, 0.95],
            [0, -0.2, -1.2]
          ];
          const edges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
          const e = edges[i % edges.length];
          const t = r1;
          x = verts[e[0]][0] + (verts[e[1]][0] - verts[e[0]][0]) * t + (r2 - 0.5) * 0.06;
          y = verts[e[0]][1] + (verts[e[1]][1] - verts[e[0]][1]) * t + (r3 - 0.5) * 0.06;
          z = verts[e[0]][2] + (verts[e[1]][2] - verts[e[0]][2]) * t + (rand(i * 4.3) - 0.5) * 0.06;
        } else {
          /* Glowing A* zigzag path ribbon */
          const s = (u - 0.85) / 0.15;
          x = -1.7 + s * 3.4;
          z = Math.sin(s * Math.PI * 3) * 1.1;
          y = -0.65 + (r1 - 0.5) * 0.08;
        }
      } else if (type === 'alphago') {
        if (i < N * 0.52) {
          /* 19x19 Go board 3D lattice */
          const line = i % 19;
          const pos = (line / 18 - 0.5) * 3.2;
          const along = (r1 - 0.5) * 3.2;
          if (i % 2 === 0) {
            x = pos;
            z = along;
          } else {
            x = along;
            z = pos;
          }
          y = -0.65 + (r2 - 0.5) * 0.02;
        } else if (i < N * 0.82) {
          /* MCTS Probability Pillars rising from board (Move 37 tallest!) */
          const pillars = [
            { px: 0.45, pz: -0.35, h: 2.35, rad: 0.16 },
            { px: -0.75, pz: 0.55, h: 1.35, rad: 0.14 },
            { px: 0.95, pz: 0.65, h: 1.05, rad: 0.13 },
            { px: -0.55, pz: -0.85, h: 1.25, rad: 0.14 },
            { px: 0.1, pz: 0.9, h: 0.85, rad: 0.12 }
          ];
          const p = pillars[i % pillars.length];
          const a = r1 * Math.PI * 2;
          const rad = Math.sqrt(r2) * p.rad;
          x = p.px + Math.cos(a) * rad;
          z = p.pz + Math.sin(a) * rad;
          y = -0.65 + r3 * p.h;
        } else {
          /* Orbital MCTS search branches above Move 37 */
          const a = r1 * Math.PI * 2;
          const rad = 0.25 + r2 * 1.35;
          x = 0.45 + Math.cos(a) * rad;
          z = -0.35 + Math.sin(a) * rad;
          y = 1.65 - rad * 0.55 + (r3 - 0.5) * 0.12;
        }
      } else if (type === 'transformer') {
        if (i < N * 0.42) {
          /* Central Neural Heart Sphere */
          const phi = Math.acos(2 * r1 - 1);
          const theta = r2 * Math.PI * 2;
          const rad = 0.92 + (r3 - 0.5) * 0.14;
          x = rad * Math.sin(phi) * Math.cos(theta);
          y = rad * Math.cos(phi);
          z = rad * Math.sin(phi) * Math.sin(theta);
        } else if (i < N * 0.76) {
          /* Dual Interlocking 3D Attention Tori */
          const major = 1.65;
          const minor = 0.24;
          const a = r1 * Math.PI * 2;
          const b = r2 * Math.PI * 2;
          const tx = (major + minor * Math.cos(b)) * Math.cos(a);
          const ty = minor * Math.sin(b);
          const tz = (major + minor * Math.cos(b)) * Math.sin(a);
          if (i % 2 === 0) {
            x = tx;
            y = ty * 0.7 + tz * 0.5;
            z = tz * 0.85 - ty * 0.5;
          } else {
            x = tx * 0.7 - ty * 0.7;
            y = tz;
            z = tx * 0.7 + ty * 0.7;
          }
        } else {
          /* 3D Self-Attention Arcs spanning across the sphere */
          const arcId = i % 24;
          const a1 = (arcId / 24) * Math.PI * 2;
          const a2 = a1 + Math.PI * 0.78;
          const t = r1;
          const sx = Math.cos(a1) * 1.65;
          const sz = Math.sin(a1) * 1.65;
          const ex = Math.cos(a2) * 1.65;
          const ez = Math.sin(a2) * 1.65;
          x = sx + (ex - sx) * t;
          z = sz + (ez - sz) * t;
          y = Math.sin(t * Math.PI) * (arcId % 2 === 0 ? 1.15 : -1.15) + (r2 - 0.5) * 0.05;
        }
      } else if (type === 'react') {
        /* 3D Trefoil Knot Continuous Loop (Thought -> Action -> Observation) */
        const t = r1 * Math.PI * 2;
        const tubeA = r2 * Math.PI * 2;
        const tubeR = 0.22 + (r3 - 0.5) * 0.08;
        const cx = (Math.sin(t) + 2 * Math.sin(2 * t)) * 0.62;
        const cy = (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.62;
        const cz = -Math.sin(3 * t) * 0.72;
        x = cx + Math.cos(tubeA) * tubeR;
        y = cy + Math.sin(tubeA) * tubeR;
        z = cz + Math.sin(tubeA + t) * tubeR * 0.7;
      } else if (type === 'mcp') {
        if (i < N * 0.34) {
          /* Central MCP Precision Cube Core */
          const face = i % 6;
          const a = (r1 - 0.5) * 1.1;
          const b = (r2 - 0.5) * 1.1;
          const s = 0.55;
          if (face === 0) { x = s; y = a; z = b; }
          else if (face === 1) { x = -s; y = a; z = b; }
          else if (face === 2) { x = a; y = s; z = b; }
          else if (face === 3) { x = a; y = -s; z = b; }
          else if (face === 4) { x = a; y = b; z = s; }
          else { x = a; y = b; z = -s; }
        } else if (i < N * 0.74) {
          /* 6 Orbiting Tool Satellites */
          const sat = i % 6;
          const sa = (sat / 6) * Math.PI * 2;
          const sx = Math.cos(sa) * 1.95;
          const sz = Math.sin(sa) * 1.95;
          const sy = (sat % 2 === 0 ? 0.42 : -0.42);
          const phi = Math.acos(2 * r1 - 1);
          const theta = r2 * Math.PI * 2;
          const rad = 0.28 + (r3 - 0.5) * 0.05;
          x = sx + rad * Math.sin(phi) * Math.cos(theta);
          y = sy + rad * Math.cos(phi);
          z = sz + rad * Math.sin(phi) * Math.sin(theta);
        } else {
          /* Radial Bus Beams connecting Hub to Satellites */
          const sat = i % 6;
          const sa = (sat / 6) * Math.PI * 2;
          const t = 0.28 + r1 * 0.72;
          x = Math.cos(sa) * 1.95 * t + (r2 - 0.5) * 0.04;
          z = Math.sin(sa) * 1.95 * t + (r3 - 0.5) * 0.04;
          y = (sat % 2 === 0 ? 0.42 : -0.42) * t + (rand(i * 4.7) - 0.5) * 0.04;
        }
      } else if (type === 'city') {
        if (i < N * 0.65) {
          /* 5 Core Agent Infrastructure Towers + surrounding skyline */
          const towers = [
            { tx: 0, tz: 0, h: 2.25, w: 0.34 },
            { tx: -1.1, tz: -0.75, h: 1.55, w: 0.28 },
            { tx: 1.1, tz: -0.75, h: 1.65, w: 0.28 },
            { tx: -1.1, tz: 0.85, h: 1.45, w: 0.28 },
            { tx: 1.1, tz: 0.85, h: 1.75, w: 0.28 }
          ];
          const tw = towers[i % towers.length];
          const side = i % 4;
          const span = (r1 - 0.5) * tw.w * 2;
          const hh = -1.05 + r2 * tw.h;
          if (side === 0) { x = tw.tx + span; z = tw.tz + tw.w; }
          else if (side === 1) { x = tw.tx + span; z = tw.tz - tw.w; }
          else if (side === 2) { x = tw.tx + tw.w; z = tw.tz + span; }
          else { x = tw.tx - tw.w; z = tw.tz + span; }
          y = hh;
        } else {
          /* Floating Holographic Computer-Use Screen & Horizon Plane */
          x = (r1 - 0.5) * 3.6;
          z = (r2 - 0.5) * 3.6;
          y = -1.05 + (r3 > 0.85 ? 2.15 : 0);
        }
      } else if (type === 'snowflake') {
        /* 3D Precision Crystalline Snowflake Sanctuary for Yukino */
        if (i < N * 0.72) {
          const arm = i % 6;
          const baseA = (arm * Math.PI) / 3;
          const sub = i % 12;
          let lx = 0;
          let ly = 0;
          if (sub < 5) {
            /* Main crystal spine */
            ly = r1 * 1.95;
            lx = (r2 - 0.5) * 0.085 * (1 - ly / 2.2);
          } else if (sub < 9) {
            /* Outer 60-deg crystal branches */
            const dir = sub % 2 === 0 ? 1 : -1;
            const d = r1 * 0.68;
            lx = dir * d * 0.866;
            ly = 1.05 + d * 0.5;
          } else {
            /* Inner 60-deg crystal branches */
            const dir = sub % 2 === 0 ? 1 : -1;
            const d = r1 * 0.45;
            lx = dir * d * 0.866;
            ly = 0.55 + d * 0.5;
          }
          const cosA = Math.cos(baseA);
          const sinA = Math.sin(baseA);
          x = lx * cosA - ly * sinA;
          y = lx * sinA + ly * cosA;
          z = (r3 - 0.5) * 0.24 * (1 - Math.min(1, Math.hypot(x, y) / 2.1));
        } else if (i < N * 0.86) {
          /* 3D Hexagonal Bipyramid Gem Core */
          const seg = i % 6;
          const a1 = (seg * Math.PI) / 3;
          const a2 = ((seg + 1) * Math.PI) / 3;
          const t = r1;
          const rad = 0.48;
          x = (Math.cos(a1) * (1 - t) + Math.cos(a2) * t) * rad;
          y = (Math.sin(a1) * (1 - t) + Math.sin(a2) * t) * rad;
          z = (r2 - 0.5) * 0.45;
        } else {
          /* Outer Sanctuary Halo Ring */
          const a = r1 * Math.PI * 2;
          const ringR = 2.18 + (r2 - 0.5) * 0.08;
          x = Math.cos(a) * ringR;
          y = Math.sin(a) * ringR;
          z = (r3 - 0.5) * 0.14;
        }
      }

      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
    }
    return arr;
  };

  /* =========================================================
     3. Pure Native WebGL GPU 3D Shader Engine (with safe fallback)
     ========================================================= */
  const GL_PRECISION = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
  `;

  let gl = null;
  let bgProg = null;
  let ptProg = null;
  let quadBuf = null;
  let shapeBuffers = [];
  let seedBuf = null;
  let bgLoc = null;
  let ptLoc = null;
  let glReady = false;
  let fallbackCtx = null;
  let fallbackShapes = null;

  try {
    gl = glCanvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    }) || glCanvas.getContext('experimental-webgl');

    if (!gl) throw new Error('WebGL unavailable');

    const compileShader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
      }
      return sh;
    };

    const createProgram = (vsSrc, fsSrc) => {
      const prog = gl.createProgram();
      gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
      }
      return prog;
    };

    /* Pass 1: Volumetric Nebula Backdrop Shader */
    bgProg = createProgram(
      `
      ${GL_PRECISION}
      attribute vec2 aQuad;
      varying vec2 vUv;
      void main() {
        vUv = aQuad * 0.5 + 0.5;
        gl_Position = vec4(aQuad, 0.0, 1.0);
      }
      `,
      `
      ${GL_PRECISION}
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uEnergy;
      uniform float uCenterOffset;

      void main() {
        vec2 center = vec2(0.5 + uCenterOffset * 0.5, 0.5);
        vec2 p = vUv - center;
        float dist = length(p * vec2(1.35, 1.0));

        float wave = sin(p.x * 4.5 + uTime * 0.25) * cos(p.y * 4.0 - uTime * 0.2) * 0.5 + 0.5;
        vec3 nebula = mix(uColA, uColB, wave);

        float glow = exp(-dist * 2.4) * (0.28 + uEnergy * 0.24);
        float outer = exp(-dist * 1.1) * 0.1;
        vec3 col = vec3(0.015, 0.02, 0.038) + nebula * (glow + outer);

        float vig = smoothstep(1.35, 0.22, dist);
        col *= (0.48 + 0.52 * vig);
        gl_FragColor = vec4(col, 1.0);
      }
      `
    );

    /* Pass 2: 24,000-Particle 3D GPU Morphing & Bokeh Shader */
    ptProg = createProgram(
      `
      ${GL_PRECISION}
      attribute vec3 aPosA;
      attribute vec3 aPosB;
      attribute float aSeed;

      uniform float uMorph;
      uniform float uTime;
      uniform float uEnergy;
      uniform float uPixelRatio;
      uniform float uCenterOffset;
      uniform mat4 uMvp;

      varying float vSeed;
      varying float vDepth;
      varying float vBurst;

      void main() {
        float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
        vec3 pos = mix(aPosA, aPosB, m);

        /* Dramatic 3D swirl burst mid-transition between scenes */
        float burst = sin(m * 3.14159265);
        float swirlAngle = burst * (1.8 + aSeed * 1.4);
        float cs = cos(swirlAngle);
        float sn = sin(swirlAngle);
        vec2 rotXZ = vec2(pos.x * cs - pos.z * sn, pos.x * sn + pos.z * cs);
        pos.x = rotXZ.x;
        pos.z = rotXZ.y;
        pos += normalize(pos + vec3(0.0001)) * burst * (0.25 + aSeed * 0.55);

        /* Subtle living 3D drift & music reactivity */
        float phase = aSeed * 6.28318 + uTime * 0.85;
        pos.x += sin(phase + pos.y * 1.7) * (0.022 + uEnergy * 0.045);
        pos.y += cos(phase * 0.9 + pos.z * 1.7) * (0.022 + uEnergy * 0.045);
        pos.z += sin(phase * 1.1 + pos.x * 1.7) * 0.02;

        vec4 clip = uMvp * vec4(pos, 1.0);
        clip.x += uCenterOffset * clip.w;
        gl_Position = clip;

        float depth = max(1.2, clip.w);
        vDepth = depth;
        vSeed = aSeed;
        vBurst = burst;

        float baseSize = (12.0 + aSeed * 14.0 + uEnergy * 10.0) * uPixelRatio;
        gl_PointSize = clamp(baseSize / depth, 1.4, 24.0);
      }
      `,
      `
      ${GL_PRECISION}
      varying float vSeed;
      varying float vDepth;
      varying float vBurst;

      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uEnergy;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float core = smoothstep(0.5, 0.04, d);
        float hotspot = smoothstep(0.24, 0.0, d);

        vec3 col = mix(uColA, uColB, vSeed);
        col = mix(col, vec3(1.0), hotspot * (0.68 + uEnergy * 0.32 + vBurst * 0.25));

        float depthFade = clamp(1.5 - vDepth * 0.11, 0.32, 1.0);
        float alpha = core * depthFade * (0.66 + uEnergy * 0.25);
        gl_FragColor = vec4(col * alpha, alpha);
      }
      `
    );

    quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    shapeBuffers = scenes.map((sc) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, generateShape(sc.shape, PARTICLE_COUNT), gl.STATIC_DRAW);
      return buf;
    });

    const seeds = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      seeds[i] = ((i * 2654435761) % 10000) / 10000;
    }
    seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

    bgLoc = {
      aQuad: gl.getAttribLocation(bgProg, 'aQuad'),
      uTime: gl.getUniformLocation(bgProg, 'uTime'),
      uColA: gl.getUniformLocation(bgProg, 'uColA'),
      uColB: gl.getUniformLocation(bgProg, 'uColB'),
      uEnergy: gl.getUniformLocation(bgProg, 'uEnergy'),
      uCenterOffset: gl.getUniformLocation(bgProg, 'uCenterOffset')
    };

    ptLoc = {
      aPosA: gl.getAttribLocation(ptProg, 'aPosA'),
      aPosB: gl.getAttribLocation(ptProg, 'aPosB'),
      aSeed: gl.getAttribLocation(ptProg, 'aSeed'),
      uMorph: gl.getUniformLocation(ptProg, 'uMorph'),
      uTime: gl.getUniformLocation(ptProg, 'uTime'),
      uEnergy: gl.getUniformLocation(ptProg, 'uEnergy'),
      uPixelRatio: gl.getUniformLocation(ptProg, 'uPixelRatio'),
      uCenterOffset: gl.getUniformLocation(ptProg, 'uCenterOffset'),
      uMvp: gl.getUniformLocation(ptProg, 'uMvp'),
      uColA: gl.getUniformLocation(ptProg, 'uColA'),
      uColB: gl.getUniformLocation(ptProg, 'uColB')
    };

    glReady = true;
  } catch (err) {
    console.warn('WebGL fallback to 2D 3D-projection:', err);
    fallbackCtx = glCanvas.getContext('2d');
    fallbackShapes = scenes.map((sc) => generateShape(sc.shape, 2600));
  }

  /* Minimal 4x4 perspective & camera matrix math */
  const mat4Mul = (a, b) => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  };

  const makePerspective = (fovRad, aspect, near, far) => {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  };

  const makeCamera = (dist, yaw, pitch) => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const rotY = new Float32Array([
      cy, 0, -sy, 0,
      0, 1, 0, 0,
      sy, 0, cy, 0,
      0, 0, 0, 1
    ]);
    const rotX = new Float32Array([
      1, 0, 0, 0,
      0, cp, sp, 0,
      0, -sp, cp, 0,
      0, 0, 0, 1
    ]);
    const trans = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, -dist, 1
    ]);
    return mat4Mul(trans, mat4Mul(rotX, rotY));
  };

  let glW = 0;
  let glH = 0;
  let glDpr = 1;

  const resizeGL = () => {
    glDpr = Math.min(window.devicePixelRatio || 1, 2);
    glW = window.innerWidth;
    glH = window.innerHeight;
    glCanvas.width = Math.floor(glW * glDpr);
    glCanvas.height = Math.floor(glH * glDpr);
    if (glReady && gl) {
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    } else if (fallbackCtx) {
      fallbackCtx.setTransform(glDpr, 0, 0, glDpr, 0, 0);
    }
  };
  resizeGL();
  window.addEventListener('resize', resizeGL, { passive: true });

  /* =========================================================
     4. UI Narrative Card & Scrubber Binding
     ========================================================= */
  const pad2 = (n) => String(n).padStart(2, '0');

  const scrubberLabels = ['序幕', '1956', '1980年代', '2017', '2022', '2023', '2025', '2026.10.09'];
  scenes.forEach((sc, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'scrubber-btn';
    b.setAttribute('role', 'tab');
    b.innerHTML = `<span class="scrubber-era">${scrubberLabels[i] || sc.era}</span>`;
    b.title = `${sc.era} · ${sc.chapter}`;
    b.addEventListener('click', () => jumpToScene(i));
    scrubberNodes.appendChild(b);
  });

  const updateStoryCard = (idx) => {
    if (idx === displayedSceneIdx) return;
    displayedSceneIdx = idx;
    const sc = scenes[idx];

    if (audio.playing) {
      audio.setSceneMusic(sc.music);
      audio.playMorphSwell();
    }

    storyCard.classList.add('is-switching');
    window.setTimeout(() => {
      hudEra.textContent = sc.era;
      hudChapter.textContent = sc.chapter;
      storyBadge.textContent = `${pad2(idx + 1)} / ${pad2(scenes.length)}`;
      storyEra.textContent = sc.era;
      storyTitle.textContent = sc.title;
      storyLead.textContent = sc.lead;

      storyEvents.innerHTML = '';
      sc.events.forEach((ev) => {
        const li = document.createElement('li');
        li.className = 'story-event-item';
        li.innerHTML = `
          <div class="event-top">
            <span class="event-year">${ev.year}</span>
            <span class="event-name">${ev.name}</span>
          </div>
          <p class="event-desc">${ev.desc}</p>
        `;
        storyEvents.appendChild(li);
      });

      plainTitle.textContent = sc.plainTitle;
      plainText.textContent = sc.plainText;

      btnPrev.disabled = idx === 0;
      btnNext.disabled = false;
      btnNextLabel.textContent = idx === 0
        ? '进入 3D 旅程'
        : (idx === scenes.length - 1 ? '回到序幕 ↺' : '下一幕');

      Array.from(scrubberNodes.children).forEach((btn, i) => {
        btn.classList.toggle('is-active', i === idx);
        btn.setAttribute('aria-selected', String(i === idx));
      });

      storyCard.scrollTop = 0;
      storyCard.classList.remove('is-switching');
    }, 110);
  };

  const jumpToScene = (idx) => {
    const clamped = Math.max(0, Math.min(maxProgress, idx));
    if (!userTouchedAudio && !audio.playing && displayedSceneIdx === 0 && clamped > 0) {
      syncAudioUI(audio.toggle());
    }
    targetProgress = clamped;
  };

  btnHome.addEventListener('click', () => jumpToScene(0));
  btnPrev.addEventListener('click', () => jumpToScene(Math.round(targetProgress) - 1));
  btnNext.addEventListener('click', () => {
    const cur = Math.round(targetProgress);
    if (cur >= maxProgress) jumpToScene(0);
    else jumpToScene(cur + 1);
  });

  const toggleCruise = () => {
    isCruising = !isCruising;
    btnCruise.classList.toggle('is-active', isCruising);
    btnCruise.setAttribute('aria-pressed', String(isCruising));
    cruiseLabel.textContent = isCruising ? '暂停巡航' : '自动巡航';
    if (isCruising && !userTouchedAudio && !audio.playing) {
      syncAudioUI(audio.toggle());
    }
  };

  const toggleCinema = () => {
    isCinemaPure = !isCinemaPure;
    document.body.classList.toggle('cinema-pure', isCinemaPure);
    btnCinema.classList.toggle('is-active', isCinemaPure);
    btnCinema.setAttribute('aria-pressed', String(isCinemaPure));
    cinemaLabel.textContent = isCinemaPure ? '显示文案' : '纯净 3D';
  };

  btnCruise.addEventListener('click', toggleCruise);
  btnCinema.addEventListener('click', toggleCinema);

  scrubberTrack.addEventListener('click', (e) => {
    const r = scrubberTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    targetProgress = ratio * maxProgress;
  });

  /* Continuous smooth wheel travel across 3D timeline */
  window.addEventListener('wheel', (e) => {
    if (e.target instanceof Element && e.target.closest('.story-card')) {
      const card = e.target.closest('.story-card');
      const canScrollDown = card.scrollTop + card.clientHeight < card.scrollHeight - 2;
      const canScrollUp = card.scrollTop > 2;
      if ((e.deltaY > 0 && canScrollDown) || (e.deltaY < 0 && canScrollUp)) return;
    }
    if (isCruising) toggleCruise();
    targetProgress = Math.max(0, Math.min(maxProgress, targetProgress + e.deltaY * 0.0014));
  }, { passive: true });

  /* 360-degree pointer orbit dragging on the 3D canvas */
  glCanvas.addEventListener('pointerdown', (e) => {
    orbit.dragging = true;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    glCanvas.setPointerCapture?.(e.pointerId);
  });

  glCanvas.addEventListener('pointermove', (e) => {
    if (!orbit.dragging) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 0.36;
      const ny = (e.clientY / window.innerHeight - 0.5) * 0.22;
      orbit.targetYawOffset = nx;
      orbit.targetPitchOffset = ny;
      return;
    }
    const dx = e.clientX - orbit.lastX;
    const dy = e.clientY - orbit.lastY;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.targetYawOffset += dx * 0.007;
    orbit.targetPitchOffset = Math.max(-1.1, Math.min(1.1, orbit.targetPitchOffset + dy * 0.006));
  });

  const endDrag = () => { orbit.dragging = false; };
  glCanvas.addEventListener('pointerup', endDrag);
  glCanvas.addEventListener('pointercancel', endDrag);

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      jumpToScene(Math.round(targetProgress) + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      jumpToScene(Math.round(targetProgress) - 1);
    } else if (e.key === 'a' || e.key === 'A') {
      toggleCruise();
    } else if (e.key === 'h' || e.key === 'H') {
      toggleCinema();
    } else if (e.key === 'm' || e.key === 'M') {
      userTouchedAudio = true;
      syncAudioUI(audio.toggle());
    }
  });

  /* =========================================================
     5. High-FPS Main Render Loop
     ========================================================= */
  let centerShift = isMobile ? 0 : 0.27;
  let frames = 0;
  let lastFpsTime = performance.now();
  let lastFrameTime = performance.now();
  let rafId = 0;

  const lerp = (a, b, t) => a + (b - a) * t;

  const render = (now) => {
    const dt = Math.min(0.05, (now - lastFrameTime) * 0.001);
    lastFrameTime = now;
    const t = now * 0.001;

    if (isCruising) {
      targetProgress += dt * 0.14;
      if (targetProgress >= maxProgress) {
        targetProgress = maxProgress;
        toggleCruise();
      }
    }

    currentProgress += (targetProgress - currentProgress) * (reducedMotion ? 1 : 0.085);
    if (Math.abs(targetProgress - currentProgress) < 0.0004) currentProgress = targetProgress;

    const nearestIdx = Math.round(currentProgress);
    if (nearestIdx !== displayedSceneIdx) {
      updateStoryCard(nearestIdx);
    }

    scrubberFill.style.width = `${((currentProgress / maxProgress) * 100).toFixed(2)}%`;

    /* Smoothly center sculpture in pure 3D mode or mobile, offset right when card is visible */
    const desiredShift = (isCinemaPure || window.innerWidth <= 860) ? 0.0 : 0.27;
    centerShift += (desiredShift - centerShift) * 0.08;

    orbit.yawOffset += (orbit.targetYawOffset - orbit.yawOffset) * 0.07;
    orbit.pitchOffset += (orbit.targetPitchOffset - orbit.pitchOffset) * 0.07;

    const idxA = Math.min(maxProgress, Math.floor(currentProgress));
    const idxB = Math.min(maxProgress, idxA + 1);
    const morph = currentProgress - idxA;

    const scA = scenes[idxA];
    const scB = scenes[idxB];

    const colA = [
      lerp(scA.palette.a[0], scB.palette.a[0], morph),
      lerp(scA.palette.a[1], scB.palette.a[1], morph),
      lerp(scA.palette.a[2], scB.palette.a[2], morph)
    ];
    const colB = [
      lerp(scA.palette.b[0], scB.palette.b[0], morph),
      lerp(scA.palette.b[1], scB.palette.b[1], morph),
      lerp(scA.palette.b[2], scB.palette.b[2], morph)
    ];

    const audioEnergy = audio.getEnergy();
    drawFFT();

    const dist = lerp(scA.cam.dist, scB.cam.dist, morph) - audioEnergy * 0.18;
    const autoSpin = reducedMotion ? 0 : t * 0.18;
    const yaw = lerp(scA.cam.yaw, scB.cam.yaw, morph) + orbit.yawOffset + autoSpin;
    const pitch = lerp(scA.cam.pitch, scB.cam.pitch, morph) + orbit.pitchOffset;

    const proj = makePerspective((46 * Math.PI) / 180, glW / Math.max(1, glH), 0.1, 40.0);
    const view = makeCamera(dist, yaw, pitch);
    const mvp = mat4Mul(proj, view);

    if (glReady && gl) {
      /* Pass 1: Volumetric Nebula Background */
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      if (ptLoc.aPosA !== bgLoc.aQuad && ptLoc.aPosA >= 0) gl.disableVertexAttribArray(ptLoc.aPosA);
      if (ptLoc.aPosB !== bgLoc.aQuad && ptLoc.aPosB >= 0) gl.disableVertexAttribArray(ptLoc.aPosB);
      if (ptLoc.aSeed !== bgLoc.aQuad && ptLoc.aSeed >= 0) gl.disableVertexAttribArray(ptLoc.aSeed);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(bgLoc.aQuad);
      gl.vertexAttribPointer(bgLoc.aQuad, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(bgLoc.uTime, t);
      gl.uniform3fv(bgLoc.uColA, colA);
      gl.uniform3fv(bgLoc.uColB, colB);
      gl.uniform1f(bgLoc.uEnergy, audioEnergy);
      gl.uniform1f(bgLoc.uCenterOffset, centerShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      /* Pass 2: 24,000 GPU Morphing 3D Particles */
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(ptProg);

      gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuffers[idxA]);
      gl.enableVertexAttribArray(ptLoc.aPosA);
      gl.vertexAttribPointer(ptLoc.aPosA, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuffers[idxB]);
      gl.enableVertexAttribArray(ptLoc.aPosB);
      gl.vertexAttribPointer(ptLoc.aPosB, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
      gl.enableVertexAttribArray(ptLoc.aSeed);
      gl.vertexAttribPointer(ptLoc.aSeed, 1, gl.FLOAT, false, 0, 0);

      gl.uniform1f(ptLoc.uMorph, morph);
      gl.uniform1f(ptLoc.uTime, t);
      gl.uniform1f(ptLoc.uEnergy, audioEnergy);
      gl.uniform1f(ptLoc.uPixelRatio, glDpr);
      gl.uniform1f(ptLoc.uCenterOffset, centerShift);
      gl.uniformMatrix4fv(ptLoc.uMvp, false, mvp);
      gl.uniform3fv(ptLoc.uColA, colA);
      gl.uniform3fv(ptLoc.uColB, colB);

      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
    } else if (fallbackCtx && fallbackShapes) {
      /* Canvas 2D software 3D projection fallback */
      fallbackCtx.fillStyle = '#04060d';
      fallbackCtx.fillRect(0, 0, glW, glH);
      const arrA = fallbackShapes[idxA];
      const arrB = fallbackShapes[idxB];
      const m = morph * morph * (3 - 2 * morph);
      const count = arrA.length / 3;
      const sxCenter = glW * (0.5 + centerShift * 0.5);
      const syCenter = glH * 0.5;
      const scale = Math.min(glW, glH) * 0.72;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      for (let i = 0; i < count; i++) {
        const k = i * 3;
        const px = arrA[k] + (arrB[k] - arrA[k]) * m;
        const py = arrA[k + 1] + (arrB[k + 1] - arrA[k + 1]) * m;
        const pz = arrA[k + 2] + (arrB[k + 2] - arrA[k + 2]) * m;
        const rx = px * cy - pz * sy;
        const rz1 = px * sy + pz * cy;
        const ry = py * cp - rz1 * sp;
        const rz = py * sp + rz1 * cp + dist;
        if (rz <= 0.3) continue;
        const inv = scale / rz;
        fallbackCtx.fillStyle = i % 2 === 0 ? 'rgba(125,211,252,0.75)' : 'rgba(196,181,253,0.7)';
        fallbackCtx.fillRect(sxCenter + rx * inv, syCenter - ry * inv, 2, 2);
      }
    }

    /* Live FPS telemetry */
    frames += 1;
    if (now - lastFpsTime >= 750) {
      const fps = Math.round((frames * 1000) / (now - lastFpsTime));
      if (perfTelemetry) {
        perfTelemetry.textContent = glReady
          ? `WebGL GPU · ${PARTICLE_COUNT.toLocaleString()} PTS · ${fps} FPS`
          : `Canvas 3D · 2,600 PTS · ${fps} FPS`;
      }
      frames = 0;
      lastFpsTime = now;
    }

    rafId = window.requestAnimationFrame(render);
  };

  updateStoryCard(0);
  rafId = window.requestAnimationFrame(render);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && !rafId) {
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(render);
    }
  });
})();
