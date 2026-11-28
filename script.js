(() => {
  'use strict';

  const chapters = window.CHAPTERS_60 || [];
  if (chapters.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const maxPos = chapters.length - 1;

  /* DOM refs */
  const worldCanvas = document.getElementById('world-gl');
  const wiresSvg = document.getElementById('spatial-wires');
  const spatialHero = document.getElementById('spatial-hero');
  const heroKicker = document.getElementById('hero-kicker');
  const heroHeadline = document.getElementById('hero-headline');
  const heroLead = document.getElementById('hero-lead');
  const heroPlain = document.getElementById('hero-plain');
  const spatialPins = document.getElementById('spatial-pins');

  const pinFocusCard = document.getElementById('pin-focus-card');
  const focusTag = document.getElementById('focus-tag');
  const focusTitle = document.getElementById('focus-title');
  const focusBody = document.getElementById('focus-body');
  const btnFocusClose = document.getElementById('btn-focus-close');

  const btnHome = document.getElementById('btn-home');
  const hudActLabel = document.getElementById('hud-act-label');
  const hudSceneTag = document.getElementById('hud-scene-tag');
  const btnCruise = document.getElementById('btn-cruise');
  const cruiseLabel = document.getElementById('cruise-label');
  const btnPure = document.getElementById('btn-pure');
  const pureLabel = document.getElementById('pure-label');
  const btnReader = document.getElementById('btn-reader');
  const readerDrawer = document.getElementById('reader-drawer');
  const readerTitle = document.getElementById('reader-title');
  const readerBody = document.getElementById('reader-body');
  const btnReaderClose = document.getElementById('btn-reader-close');
  const btnAtlas = document.getElementById('btn-atlas');
  const atlasModal = document.getElementById('atlas-modal');
  const atlasGrid = document.getElementById('atlas-grid');
  const btnAtlasClose = document.getElementById('btn-atlas-close');

  const btnAudio = document.getElementById('btn-audio');
  const audioLabel = document.getElementById('audio-label');
  const audioVol = document.getElementById('audio-vol');
  const fftCanvas = document.getElementById('fft-scope');
  const fftCtx = fftCanvas ? fftCanvas.getContext('2d') : null;

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const scrubberBar = document.getElementById('scrubber-bar');
  const scrubberFill = document.getElementById('scrubber-fill');
  const scrubberKnob = document.getElementById('scrubber-knob');
  const dockIndex = document.getElementById('dock-index');
  const gpuStat = document.getElementById('gpu-stat');

  /* =========================================================
     1. 60 Unique Procedural 3D World Genes (One Per Scene!)
     ========================================================= */
  const WORLD_TYPES = [
    'MONOLITH', 'ASTROLABE', 'METABALL', 'BOARD', 'BRUTALIST',
    'GYROID', 'FRACTAL', 'HELIX', 'HYPERTUNNEL', 'DYSON'
  ];

  const ACT_BASE_PALETTES = [
    [[0.95, 0.72, 0.40], [0.46, 0.78, 0.96]],
    [[0.92, 0.76, 0.52], [0.35, 0.85, 0.88]],
    [[0.36, 0.88, 1.00], [0.98, 0.56, 0.34]],
    [[1.00, 0.24, 0.38], [1.00, 0.66, 0.24]],
    [[0.30, 0.96, 0.74], [0.42, 0.74, 1.00]],
    [[1.00, 0.48, 0.28], [0.80, 0.42, 1.00]],
    [[1.00, 0.94, 0.78], [0.52, 0.86, 1.00]]
  ];

  /* Curated per-scene archetype sequence so EVERY SINGLE ONE of the 60 scenes is distinct */
  const SCENE_ARCHETYPES = [
    0, 1, 7, 9, 1, 7, 1, 4, 3, 2,   /* 01-10: Prologue & Act I */
    5, 6, 2, 7, 2, 8, 1, 3, 8, 4,   /* 11-20: Act I tail & Act II */
    2, 4, 6, 0, 7, 6, 4, 4, 4, 6,   /* 21-30: Act III anomalies & 2026 swarm */
    8, 6, 4, 8, 0, 4, 1, 6, 4, 3,   /* 31-40: Swarm documentary & tension */
    5, 5, 7, 2, 6, 7, 5, 6, 8, 7,   /* 41-50: Act IV Science/Riemann & Act V */
    8, 4, 2, 9, 4, 3, 9, 6, 0, 9    /* 51-60: Takeoff, Fork, Cosmos & Finale */
  ];

  const hsvShift = (rgb, shift) => {
    const a = shift * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [
      Math.max(0.12, Math.min(1, rgb[0] * (0.85 + 0.15 * c) + rgb[1] * 0.12 * s)),
      Math.max(0.12, Math.min(1, rgb[1] * (0.85 + 0.15 * c) + rgb[2] * 0.12 * s)),
      Math.max(0.12, Math.min(1, rgb[2] * (0.85 + 0.15 * c) + rgb[0] * 0.12 * s))
    ];
  };

  const WORLD_GENES = chapters.map((ch, i) => {
    const type = SCENE_ARCHETYPES[i] ?? (i % 10);
    const phase = (i * 1.6180339887) % 1;
    const basePal = ACT_BASE_PALETTES[ch.act] || ACT_BASE_PALETTES[0];
    const hueDelta = ((i % 7) - 3) * 0.045;
    const col1 = hsvShift(basePal[0], hueDelta);
    const col2 = hsvShift(basePal[1], -hueDelta);

    return {
      type,
      typeName: WORLD_TYPES[type],
      /* 4D geometry gene vector: [twist, fold, scale, morphDetail] */
      gene: [
        ((i % 5) - 2) * 0.34 + (type === 8 ? 0.55 : 0),
        0.25 + ((i * 37) % 100) / 130,
        0.82 + ((i * 23) % 100) / 210,
        0.15 + phase * 0.85
      ],
      cam: {
        dist: 4.5 + ((i * 19) % 10) * 0.16,
        yaw: ((i % 9) - 4) * 0.24,
        pitch: ((i % 5) - 2) * 0.14
      },
      col1,
      col2,
      cssAccent: `rgb(${Math.round(col1[0] * 255)}, ${Math.round(col1[1] * 255)}, ${Math.round(col1[2] * 255)})`,
      cssAccent2: `rgb(${Math.round(col2[0] * 255)}, ${Math.round(col2[1] * 255)}, ${Math.round(col2[2] * 255)})`
    };
  });

  /* =========================================================
     2. Brand-New Music Engine: Karplus-Strong Physical Plucked
        Strings + 2-Op FM CS-80 Brass/Bells + 4-Bar Chord
        Progressions + Cinematic Percussion + Hall Reverb
     ========================================================= */
  const MIDI = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* Rich 4-bar chord progressions per act (MIDI note arrays) */
  const PROGRESSIONS = [
    { tempo: 340, beat: 0.2, bars: [[48, 55, 59, 62, 67], [47, 55, 59, 62, 64], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]] },
    { tempo: 310, beat: 0.35, bars: [[45, 52, 57, 60, 67], [41, 48, 53, 57, 64], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62]] },
    { tempo: 245, beat: 0.65, bars: [[50, 57, 62, 66, 69], [45, 52, 57, 61, 64], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62]] },
    { tempo: 215, beat: 0.88, bars: [[42, 49, 54, 57, 61], [43, 50, 55, 59, 62], [40, 47, 52, 55, 59], [38, 45, 50, 54, 57]] },
    { tempo: 295, beat: 0.38, bars: [[52, 59, 64, 68, 70], [54, 61, 66, 68, 73], [49, 56, 61, 64, 68], [47, 54, 59, 63, 66]] },
    { tempo: 195, beat: 0.92, bars: [[43, 50, 55, 58, 62], [39, 46, 51, 55, 58], [41, 48, 53, 57, 60], [38, 45, 50, 54, 57]] },
    { tempo: 330, beat: 0.25, bars: [[48, 55, 60, 64, 67], [50, 57, 62, 66, 69], [52, 59, 64, 67, 71], [48, 55, 60, 64, 72]] }
  ];

  class PhysicalFMSymphony {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.fft = null;
      this.reverb = null;
      this.playing = false;
      this.volume = 0.75;
      this.act = 0;
      this.step = 0;
      this.bar = 0;
      this.timer = null;
    }

    buildCathedralIR(ctx) {
      const len = Math.floor(ctx.sampleRate * 3.1);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.3) * (1 - Math.exp(-i / 600));
          d[i] = (Math.random() * 2 - 1) * env * 0.5;
        }
      }
      return buf;
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      /* Subtle analog warmth waveshaper */
      const shaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 1.45);
      }
      shaper.curve = curve;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3.5;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.fft = new Uint8Array(this.analyser.frequencyBinCount);

      this.master.connect(shaper);
      shaper.connect(comp);
      comp.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.buildCathedralIR(this.ctx);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.52;
      this.reverb.connect(revGain);
      revGain.connect(this.master);
    }

    /* Karplus-Strong physical plucked string synthesis */
    playPluck(freq, vol, panVal) {
      if (!this.ctx || !this.playing) return;
      const sr = this.ctx.sampleRate;
      const dur = 2.0;
      const len = Math.floor(sr * dur);
      const period = Math.max(16, Math.round(sr / freq));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);

      for (let i = 0; i < period; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.7;
      }
      const damp = 0.994;
      for (let i = period; i < len; i++) {
        data[i] = damp * 0.5 * (data[i - period] + data[i - period + 1]);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = Math.min(4800, freq * 5.2);

      src.connect(filt);
      filt.connect(gain);

      if (typeof this.ctx.createStereoPanner === 'function') {
        const pan = this.ctx.createStereoPanner();
        pan.pan.value = panVal;
        gain.connect(pan);
        pan.connect(this.reverb);
        pan.connect(this.master);
      } else {
        gain.connect(this.reverb);
        gain.connect(this.master);
      }
      src.start();
    }

    /* 2-Operator FM Analog Brass Swell / Crystalline Bell */
    playFM(freq, dur, vol, ratio, modDepth, isBrass) {
      if (!this.ctx || !this.playing) return;
      const now = this.ctx.currentTime;
      const carrier = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const outGain = this.ctx.createGain();

      carrier.type = isBrass ? 'sawtooth' : 'sine';
      mod.type = 'sine';
      carrier.frequency.setValueAtTime(freq, now);
      mod.frequency.setValueAtTime(freq * ratio, now);

      modGain.gain.setValueAtTime(modDepth, now);
      modGain.gain.exponentialRampToValueAtTime(Math.max(1, modDepth * 0.12), now + dur);

      outGain.gain.setValueAtTime(0.0001, now);
      if (isBrass) {
        outGain.gain.linearRampToValueAtTime(vol, now + dur * 0.35);
        outGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      } else {
        outGain.gain.linearRampToValueAtTime(vol, now + 0.015);
        outGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      }

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isBrass ? 420 : 3200, now);
      if (isBrass) {
        filt.frequency.linearRampToValueAtTime(1650, now + dur * 0.45);
        filt.frequency.exponentialRampToValueAtTime(380, now + dur);
      }

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filt);
      filt.connect(outGain);
      outGain.connect(this.reverb);
      outGain.connect(this.master);

      carrier.start(now);
      mod.start(now);
      carrier.stop(now + dur + 0.06);
      mod.stop(now + dur + 0.06);
    }

    /* Cinematic percussion (Sub-kick + filtered shaker) */
    playPerc(isKick, strength) {
      if (!this.ctx || !this.playing || strength <= 0.05) return;
      const now = this.ctx.currentTime;
      if (isKick) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(110, now);
        o.frequency.exponentialRampToValueAtTime(34, now + 0.15);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22 * strength, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        o.connect(g);
        g.connect(this.master);
        o.start(now);
        o.stop(now + 0.3);
      } else {
        const len = Math.floor(this.ctx.sampleRate * 0.045);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5400;
        const g = this.ctx.createGain();
        g.gain.value = 0.045 * strength;
        src.connect(hp);
        hp.connect(g);
        g.connect(this.reverb);
        src.start(now);
      }
    }

    tick() {
      if (!this.playing || !this.ctx) return;
      const prog = PROGRESSIONS[this.act] || PROGRESSIONS[0];
      const chord = prog.bars[this.bar % prog.bars.length];
      const stepInBar = this.step % 8;

      /* Downbeat: CS-80 FM Analog Brass Chord Swell + Sub Bass */
      if (stepInBar === 0) {
        const durSec = (prog.tempo * 8) / 1000;
        this.playFM(MIDI(chord[0] - 12), durSec * 1.05, 0.12, 1.0, 18, true);
        this.playFM(MIDI(chord[1]), durSec * 0.95, 0.055, 2.0, 42, true);
        this.playFM(MIDI(chord[2]), durSec * 0.95, 0.048, 2.0, 36, true);
      }

      /* Karplus-Strong physical plucked harp arpeggio */
      const noteIdx = [0, 2, 3, 4, 2, 3, 1, 4][stepInBar];
      const pluckMidi = chord[noteIdx % chord.length] + (stepInBar === 3 || stepInBar === 7 ? 12 : 0);
      this.playPluck(MIDI(pluckMidi), 0.16, ((stepInBar % 4) - 1.5) * 0.32);

      /* FM Crystalline Bell Motif on melodic accents */
      if (stepInBar === 2 || stepInBar === 5) {
        const bellMidi = chord[(stepInBar + this.bar) % chord.length] + 12;
        this.playFM(MIDI(bellMidi), 2.1, 0.06, 3.5, 160, false);
      }

      /* Dynamic cinematic percussion */
      if (stepInBar === 0 || (prog.beat > 0.5 && stepInBar === 4)) {
        this.playPerc(true, prog.beat);
      }
      if (prog.beat > 0.3 && stepInBar % 2 === 1) {
        this.playPerc(false, prog.beat);
      }

      this.step += 1;
      if (this.step % 8 === 0) this.bar += 1;
      this.timer = window.setTimeout(() => this.tick(), prog.tempo);
    }

    setAct(a) {
      this.act = Math.max(0, Math.min(PROGRESSIONS.length - 1, a));
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.ctx && this.playing) {
        this.master.gain.setTargetAtTime(0.62 * this.volume, this.ctx.currentTime, 0.1);
      }
    }

    getEnergy() {
      if (!this.analyser || !this.playing || !this.fft) return 0;
      this.analyser.getByteFrequencyData(this.fft);
      let s = 0;
      for (let i = 0; i < 10; i++) s += this.fft[i];
      return s / (10 * 255);
    }

    toggle() {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      if (this.playing) {
        this.playing = false;
        window.clearTimeout(this.timer);
        this.master.gain.setTargetAtTime(0.0001, now, 0.25);
      } else {
        this.playing = true;
        this.master.gain.setTargetAtTime(0.62 * this.volume, now, 0.4);
        this.tick();
      }
      return this.playing;
    }
  }

  const symphony = new PhysicalFMSymphony();

  const syncAudioUI = (on) => {
    btnAudio.classList.toggle('is-active', on);
    btnAudio.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? '交响引擎：开' : '交响引擎：关';
  };

  btnAudio.addEventListener('click', () => {
    userTouchedAudio = true;
    syncAudioUI(symphony.toggle());
  });

  audioVol.addEventListener('input', (e) => {
    symphony.setVolume(Number(e.target.value) / 100);
  });

  const drawScope = (accentCss) => {
    if (!fftCtx) return;
    fftCtx.clearRect(0, 0, 38, 14);
    for (let i = 0; i < 6; i++) {
      const v = symphony.playing && symphony.fft ? Math.max(0.18, (symphony.fft[i * 2 + 1] || 0) / 255) : 0.18;
      const h = v * 12;
      fftCtx.fillStyle = accentCss;
      fftCtx.fillRect(i * 6 + 1, 14 - h, 4, h);
    }
  };

  /* =========================================================
     3. 60-World Parametric GLSL SDF Raymarching Engine
        (10 Archetypes x 60 Unique Gene Vectors, Seamless Morph)
     ========================================================= */
  const GL_PREC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
  `;

  let gl = null;
  let prog = null;
  let qBuf = null;
  let loc = null;
  let glOk = false;
  let fbCtx = null;

  try {
    gl = worldCanvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    }) || worldCanvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL unavailable');

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'GLSL compile error');
      }
      return sh;
    };

    const vsSrc = `
      ${GL_PREC}
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSrc = `
      ${GL_PREC}
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uTypeA;
      uniform float uTypeB;
      uniform float uMorph;
      uniform vec4 uGeneA;
      uniform vec4 uGeneB;
      uniform vec3 uCol1;
      uniform vec3 uCol2;
      uniform float uCamDist;
      uniform float uYaw;
      uniform float uPitch;
      uniform float uEnergy;
      uniform float uTravel;

      mat2 rot(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      float sdBox(vec3 p, vec3 b) {
        vec3 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
      }

      float sdTorus(vec3 p, vec2 t) {
        vec2 q = vec2(length(p.xz) - t.x, p.y);
        return length(q) - t.y;
      }

      float sdOcta(vec3 p, float s) {
        p = abs(p);
        return (p.x + p.y + p.z - s) * 0.57735027;
      }

      /* Parametric 10-Archetype SDF Evaluator (produces 60 distinct worlds) */
      float evalWorld(vec3 p, float typeId, vec4 g) {
        float t = uTime;
        float twist = g.x;
        float fold = g.y;
        float sc = g.z;
        float det = g.w;

        vec3 q = p / sc;
        q.xz *= rot(q.y * twist * 0.45);

        if (typeId < 0.5) {
          /* 0: Monolith & Orbiting Architectural Halo */
          vec3 m = q;
          m.xz *= rot(t * 0.25 + det);
          float slab = sdBox(m, vec3(0.36 + det * 0.14, 1.55, 0.14 + fold * 0.08)) - 0.025;
          vec3 r = q;
          r.xy *= rot(0.4 + t * 0.22);
          r.yz *= rot(0.5 + fold);
          float ring = sdTorus(r, vec2(1.75 + det * 0.3, 0.055));
          return min(slab, ring) * sc;
        } else if (typeId < 1.5) {
          /* 1: Astrolabe Octahedron & Dual Gimbal Rings */
          vec3 c = q;
          c.xz *= rot(t * 0.3);
          c.xy *= rot(t * 0.22);
          float oct = sdOcta(c, 1.0 + det * 0.35);
          vec3 r1 = q; r1.yz *= rot(t * 0.35 + fold);
          vec3 r2 = q; r2.xy *= rot(-t * 0.28 + det);
          float rings = min(sdTorus(r1, vec2(1.7, 0.05)), sdTorus(r2, vec2(2.15, 0.04)));
          return min(oct, rings) * sc;
        } else if (typeId < 2.5) {
          /* 2: Liquid Chrome Metaball Morphing Cluster */
          float d = length(q) - (0.65 + uEnergy * 0.24);
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            float a = t * (0.5 + fi * 0.12) + fi * 1.256 + det * 3.14;
            vec3 off = vec3(cos(a) * (1.1 + fold * 0.4), sin(a * 1.3 + fi) * 0.85, sin(a) * 1.15);
            d = smin(d, length(q - off) - (0.38 + det * 0.14), 0.48 + fold * 0.2);
          }
          return d * sc;
        } else if (typeId < 3.5) {
          /* 3: Sculpted Data Wave Board & Rising Monolith Columns */
          float wave = sin(q.x * (2.2 + fold * 2.0) + t) * cos(q.z * 2.2 - t) * 0.16;
          float board = sdBox(q - vec3(0.0, -0.7 + wave, 0.0), vec3(2.2, 0.08, 2.2));
          vec3 c = q;
          c.xz = mod(c.xz + 0.85, 1.7) - 0.85;
          float col = sdBox(c - vec3(0.0, 0.25, 0.0), vec3(0.14, 0.95 + det * 0.65, 0.14)) - 0.02;
          float bound = length(q.xz) - 2.15;
          return min(board, max(col, bound)) * sc;
        } else if (typeId < 4.5) {
          /* 4: Infinite Brutalist Megastructure Corridor */
          vec3 m = q;
          m.z += uTravel * 1.6 + t * 0.85;
          vec3 cell = m;
          float sp = 3.2 + fold * 1.2;
          cell.x = mod(m.x + sp * 0.5, sp) - sp * 0.5;
          cell.z = mod(m.z + sp * 0.5, sp) - sp * 0.5;
          float pillar = sdBox(cell, vec3(0.36 + det * 0.1, 5.5, 0.36 + det * 0.1)) - 0.03;
          float lintel = sdBox(vec3(cell.x, mod(m.y + 1.6, 3.2) - 1.6, cell.z), vec3(sp * 0.5, 0.11, 0.16));
          float tunnel = -(abs(p.x) - 1.25);
          return max(min(pillar, lintel), tunnel) * sc;
        } else if (typeId < 5.5) {
          /* 5: Mathematical Gyroid Minimal Surface Cathedral */
          vec3 m = q;
          m.z += uTravel * 0.9 + t * 0.35;
          float freq = 1.35 + fold * 0.65;
          float gy = (abs(dot(sin(m * freq), cos(m.zxy * freq))) - (0.14 + det * 0.06)) / freq;
          float hollow = -(length(p.xy) - 1.35);
          return max(gy, hollow * 0.5) * sc;
        } else if (typeId < 6.5) {
          /* 6: Kaleidoscopic Folded Fractal Temple (Doctor Strange Mirror Dimension!) */
          vec3 m = q;
          m.xz *= rot(t * 0.18);
          m.xy *= rot(t * 0.12);
          float s = 1.0;
          for (int i = 0; i < 4; i++) {
            m = abs(m) - vec3(0.68 + fold * 0.22, 0.58 + det * 0.25, 0.64);
            m.xy *= rot(0.45 + fold * 0.45);
            m.yz *= rot(0.32 + det * 0.35);
            m *= 1.38;
            s *= 1.38;
          }
          return (sdBox(m, vec3(0.48)) - 0.04) / s * sc;
        } else if (typeId < 7.5) {
          /* 7: Double Helix / Riemann Spiral Ribbons */
          vec3 m = q;
          m.y += t * 0.4;
          float ang = m.y * (1.8 + fold * 1.4);
          vec2 h1 = vec2(cos(ang), sin(ang)) * (1.05 + det * 0.25);
          vec2 h2 = -h1;
          float d1 = length(m.xz - h1) - 0.18;
          float d2 = length(m.xz - h2) - 0.18;
          vec3 rung = vec3(m.x, mod(m.y + 0.35, 0.7) - 0.35, m.z);
          rung.xz *= rot(-ang);
          float bar = sdBox(rung, vec3(1.05 + det * 0.25, 0.05, 0.05));
          return smin(min(d1, d2), bar, 0.12) * sc;
        } else if (typeId < 8.5) {
          /* 8: Twisted Hyper-Speed Toroidal Tunnel */
          vec3 m = q;
          m.z += uTravel * 2.4 + t * 2.1;
          m.xy *= rot(m.z * (0.18 + fold * 0.14));
          float wall = -(length(m.xy) - (2.15 + det * 0.3));
          vec3 rq = vec3(m.x, m.y, mod(m.z + 0.85, 1.7) - 0.85);
          float rib = sdTorus(rq.xzy, vec2(1.95 + det * 0.25, 0.13));
          return min(wall, rib) * sc;
        } else {
          /* 9: Celestial Dyson Megastructure & Radiant Singularity Core */
          float core = length(q) - (0.58 + uEnergy * 0.28 + det * 0.14);
          vec3 a1 = q; a1.xy *= rot(t * 0.24 + fold); a1.yz *= rot(0.45);
          vec3 a2 = q; a2.xz *= rot(-t * 0.3); a2.xy *= rot(1.05 + det);
          vec3 a3 = q; a3.yz *= rot(t * 0.18); a3.xz *= rot(0.8);
          float rings = min(sdTorus(a1, vec2(1.4, 0.06)), min(sdTorus(a2, vec2(1.95, 0.05)), sdTorus(a3, vec2(2.5, 0.04))));
          return min(core, rings) * sc;
        }
      }

      float map(vec3 p) {
        if (uMorph < 0.002) return evalWorld(p, uTypeA, uGeneA);
        if (uMorph > 0.998) return evalWorld(p, uTypeB, uGeneB);
        float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
        return mix(evalWorld(p, uTypeA, uGeneA), evalWorld(p, uTypeB, uGeneB), m);
      }

      vec3 getNormal(vec3 p) {
        const float e = 0.003;
        vec2 k = vec2(1.0, -1.0);
        return normalize(
          k.xyy * map(p + k.xyy * e) +
          k.yyx * map(p + k.yyx * e) +
          k.yxy * map(p + k.yxy * e) +
          k.xxx * map(p + k.xxx * e)
        );
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
        vec3 ro = vec3(0.0, 0.08, uCamDist);
        vec3 rd = normalize(vec3(uv, -1.45));

        rd.yz *= rot(uPitch);
        rd.xz *= rot(uYaw);
        ro.yz *= rot(uPitch);
        ro.xz *= rot(uYaw);

        float dist = 0.0;
        float glow = 0.0;
        bool hit = false;
        vec3 p = ro;

        for (int i = 0; i < 56; i++) {
          p = ro + rd * dist;
          float d = map(p);
          glow += exp(-abs(d) * 7.2) * 0.024;
          if (d < 0.003) {
            hit = true;
            break;
          }
          dist += d * 0.88;
          if (dist > 24.0) break;
        }

        vec3 skyGrad = mix(uCol1, uCol2, clamp(uv.y * 0.6 + 0.5, 0.0, 1.0));
        vec3 bg = vec3(0.02, 0.022, 0.03) + skyGrad * (0.045 + glow * (0.58 + uEnergy * 0.65));
        vec3 col = bg;

        if (hit) {
          vec3 n = getNormal(p);
          vec3 l1 = normalize(vec3(2.8, 3.6, 3.0));
          vec3 l2 = normalize(vec3(-3.2, -1.2, 2.2));
          vec3 v = -rd;

          float d1 = max(dot(n, l1), 0.0);
          float d2 = max(dot(n, l2), 0.0);
          float sp = pow(max(dot(reflect(-l1, n), v), 0.0), 42.0);
          float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          float ao = clamp((map(p + n * 0.14) / 0.14 + map(p + n * 0.36) / 0.36) * 0.5, 0.2, 1.0);

          vec3 mat = mix(vec3(0.08, 0.085, 0.105), uCol1 * 0.38, 0.28);
          col = mat * (0.28 + d1 * 1.15) * ao;
          col += uCol2 * d2 * 0.48 * ao;
          col += mix(vec3(1.0), uCol1, 0.4) * sp * 1.25;
          col += mix(uCol1, uCol2, 0.5) * fr * (0.9 + uEnergy * 0.65);

          float fog = exp(-0.0055 * dist * dist);
          col = mix(bg, col, fog);
        }

        col = col / (col + vec3(0.84));
        col = pow(max(col, 0.0), vec3(0.88));
        float vig = 1.0 - dot(uv * 0.52, uv * 0.52);
        col *= clamp(vig, 0.48, 1.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Link error');
    }

    qBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      uRes: gl.getUniformLocation(prog, 'uRes'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uTypeA: gl.getUniformLocation(prog, 'uTypeA'),
      uTypeB: gl.getUniformLocation(prog, 'uTypeB'),
      uMorph: gl.getUniformLocation(prog, 'uMorph'),
      uGeneA: gl.getUniformLocation(prog, 'uGeneA'),
      uGeneB: gl.getUniformLocation(prog, 'uGeneB'),
      uCol1: gl.getUniformLocation(prog, 'uCol1'),
      uCol2: gl.getUniformLocation(prog, 'uCol2'),
      uCamDist: gl.getUniformLocation(prog, 'uCamDist'),
      uYaw: gl.getUniformLocation(prog, 'uYaw'),
      uPitch: gl.getUniformLocation(prog, 'uPitch'),
      uEnergy: gl.getUniformLocation(prog, 'uEnergy'),
      uTravel: gl.getUniformLocation(prog, 'uTravel')
    };

    glOk = true;
  } catch (err) {
    console.warn('Raymarching fallback:', err);
    fbCtx = worldCanvas.getContext('2d');
  }

  let rw = 0;
  let rh = 0;
  let vw = window.innerWidth;
  let vh = window.innerHeight;

  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.15);
    rw = Math.max(320, Math.floor(vw * scale));
    rh = Math.max(240, Math.floor(vh * scale));
    worldCanvas.width = rw;
    worldCanvas.height = rh;
    wiresSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    if (glOk && gl) gl.viewport(0, 0, rw, rh);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* =========================================================
     4. World-Space 3D Anchored Typography & SVG Leader Wires
        (Exact Same Camera Math as the GLSL Raymarcher!)
     ========================================================= */
  const pad2 = (n) => String(n).padStart(2, '0');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* Exact mirror of GLSL camera projection so pins stick directly to 3D objects */
  const project3D = (wx, wy, wz, camDist, yaw, pitch) => {
    /* Inverse of GLSL camera rotation: rd.yz *= rot(pitch); rd.xz *= rot(yaw) */
    const cy = Math.cos(-yaw);
    const sy = Math.sin(-yaw);
    const x1 = wx * cy - wz * sy;
    const z1 = wx * sy + wz * cy;

    const cp = Math.cos(-pitch);
    const sp = Math.sin(-pitch);
    const y2 = wy * cp - z1 * sp;
    const z2 = wy * sp + z1 * cp;

    const cz = camDist - z2;
    if (cz <= 0.35) return null;

    const minDim = Math.min(vw, vh);
    const f = 1.45 * minDim;
    const sx = vw * 0.5 + (x1 / cz) * f;
    const syScreen = vh * 0.5 - (y2 / cz) * f;
    return { x: sx, y: syScreen, depth: cz };
  };

  /* Deterministic 3D anchor coordinates around the 3D sculpture (favoring right/lower space) */
  const PIN_SLOTS_3D = [
    { ax: 0.95, ay: 0.65, az: 0.45, lx: 1.95, ly: 0.95, lz: 0.55 },
    { ax: 1.15, ay: -0.35, az: -0.35, lx: 2.1, ly: -0.45, lz: -0.25 },
    { ax: -0.85, ay: -0.75, az: 0.65, lx: -1.65, ly: -1.05, lz: 0.75 },
    { ax: 0.35, ay: -0.95, az: 0.85, lx: 0.95, ly: -1.35, lz: 0.95 },
    { ax: -0.2, ay: 1.05, az: -0.65, lx: 0.65, ly: 1.45, lz: -0.55 },
    { ax: 1.05, ay: 0.15, az: -0.95, lx: 1.85, ly: 0.25, lz: -0.95 }
  ];

  let activePins = [];
  let selectedPinIdx = -1;

  const closePinFocus = () => {
    selectedPinIdx = -1;
    pinFocusCard.hidden = true;
    activePins.forEach((p) => p.el.classList.remove('is-selected'));
    cam.focusYaw = 0;
    cam.focusPitch = 0;
    cam.focusZoom = 0;
  };

  btnFocusClose.addEventListener('click', closePinFocus);

  const selectPin = (idx) => {
    const p = activePins[idx];
    if (!p) return;
    if (selectedPinIdx === idx) {
      closePinFocus();
      return;
    }
    selectedPinIdx = idx;
    activePins.forEach((item, i) => item.el.classList.toggle('is-selected', i === idx));

    focusTag.textContent = p.block.tag || `NODE 0${idx + 1}`;
    focusTitle.textContent = p.block.title || p.block.tag || '空间注记';
    focusBody.textContent = p.block.body || p.block.title;
    pinFocusCard.hidden = false;

    /* Smoothly steer 3D camera toward the selected 3D spatial anchor */
    cam.focusYaw = Math.atan2(p.slot.ax, 2.5) * 0.55;
    cam.focusPitch = -p.slot.ay * 0.18;
    cam.focusZoom = -0.55;
  };

  const mountSceneTypography = (idx) => {
    const ch = chapters[idx];
    const gene = WORLD_GENES[idx];

    document.documentElement.style.setProperty('--accent', gene.cssAccent);
    document.documentElement.style.setProperty('--accent2', gene.cssAccent2);

    hudActLabel.textContent = ch.actName;
    hudSceneTag.textContent = `${pad2(ch.num)} · ${gene.typeName}`;
    dockIndex.textContent = `${pad2(ch.num)} / 60 · ${ch.navTitle}`;
    scrubberBar.setAttribute('aria-valuenow', String(ch.num));

    spatialHero.classList.add('is-shifting');
    window.setTimeout(() => {
      heroKicker.textContent = ch.kicker;
      heroHeadline.textContent = ch.headline;
      heroLead.textContent = ch.lead || '';

      if (ch.plain) {
        heroPlain.hidden = false;
        heroPlain.innerHTML = `<strong>通俗解读</strong>${ch.plain.replace(/^说人话：/, '')}`;
      } else {
        heroPlain.hidden = true;
      }
      spatialHero.classList.remove('is-shifting');
    }, 90);

    /* Rebuild 3D-anchored interactive pins & wires */
    closePinFocus();
    spatialPins.innerHTML = '';
    wiresSvg.innerHTML = '';
    activePins = [];

    const visibleBlocks = ch.blocks.slice(0, 5);
    visibleBlocks.forEach((b, i) => {
      const slot = PIN_SLOTS_3D[(i + idx) % PIN_SLOTS_3D.length];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-pin';

      const shortTitle = (b.title || b.body || '').slice(0, 34);
      btn.innerHTML = `
        <span class="pin-beacon"></span>
        <span class="pin-label">
          <span class="pin-tag">${b.tag || `NODE 0${i + 1}`}</span>
          <span class="pin-title">${shortTitle}${(b.title || b.body || '').length > 34 ? '…' : ''}</span>
        </span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectPin(i);
      });
      spatialPins.appendChild(btn);

      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('stroke', gene.cssAccent);
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-opacity', '0.52');
      line.setAttribute('stroke-dasharray', '3 3');
      wiresSvg.appendChild(line);

      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('r', '2.5');
      dot.setAttribute('fill', gene.cssAccent);
      wiresSvg.appendChild(dot);

      activePins.push({ el: btn, line, dot, slot, block: b });
    });

    /* Sync Full Reader Drawer content */
    readerTitle.textContent = `${pad2(ch.num)} / 60 · ${ch.headline}`;
    readerBody.innerHTML = '';
    if (ch.lead) {
      const p = document.createElement('p');
      p.style.fontSize = '14.5px';
      p.style.lineHeight = '1.7';
      p.style.color = 'rgba(247,244,238,0.88)';
      p.textContent = ch.lead;
      readerBody.appendChild(p);
    }
    ch.blocks.forEach((b) => {
      const item = document.createElement('div');
      item.className = 'reader-item';
      item.innerHTML = `
        ${b.title || b.tag ? `<h3>${b.tag ? `[${b.tag}] ` : ''}${b.title || ''}</h3>` : ''}
        ${b.body ? `<p>${b.body}</p>` : ''}
      `;
      readerBody.appendChild(item);
    });
    if (ch.plain) {
      const plain = document.createElement('div');
      plain.className = 'reader-item';
      plain.innerHTML = `<h3>通俗解读</h3><p>${ch.plain.replace(/^说人话：/, '')}</p>`;
      readerBody.appendChild(plain);
    }

    Array.from(atlasGrid.children).forEach((cell, i) => {
      cell.classList.toggle('is-current', i === idx);
    });

    symphony.setAct(ch.act);
  };

  /* Build 60-World Atlas Modal */
  chapters.forEach((ch, i) => {
    const g = WORLD_GENES[i];
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'atlas-cell';
    cell.innerHTML = `
      <span class="atlas-top"><span>${pad2(ch.num)} · ${g.typeName}</span><span>ACT ${ch.act}</span></span>
      <span class="atlas-name">${ch.navTitle}</span>
    `;
    cell.addEventListener('click', () => {
      atlasModal.hidden = true;
      btnAtlas.setAttribute('aria-expanded', 'false');
      travelTo(i);
    });
    atlasGrid.appendChild(cell);
  });

  /* =========================================================
     5. Navigation, Drag Orbit & Main Render Loop
     ========================================================= */
  let targetPos = 0;
  let smoothPos = 0;
  let shownIdx = -1;
  let isCruising = false;
  let isPure = false;
  let userTouchedAudio = false;

  const cam = {
    dragging: false,
    lx: 0,
    ly: 0,
    yaw: 0,
    pitch: 0,
    tyaw: 0,
    tpitch: 0,
    focusYaw: 0,
    focusPitch: 0,
    focusZoom: 0
  };

  const travelTo = (idx) => {
    const next = Math.max(0, Math.min(maxPos, idx));
    if (!userTouchedAudio && !symphony.playing && shownIdx === 0 && next > 0) {
      syncAudioUI(symphony.toggle());
    }
    targetPos = next;
  };

  const toggleCruise = () => {
    isCruising = !isCruising;
    btnCruise.classList.toggle('is-active', isCruising);
    btnCruise.setAttribute('aria-pressed', String(isCruising));
    cruiseLabel.textContent = isCruising ? '暂停穿梭' : '自动穿梭';
    if (isCruising && !userTouchedAudio && !symphony.playing) {
      syncAudioUI(symphony.toggle());
    }
  };

  const togglePure = () => {
    isPure = !isPure;
    document.body.classList.toggle('pure-view', isPure);
    btnPure.classList.toggle('is-active', isPure);
    btnPure.setAttribute('aria-pressed', String(isPure));
    pureLabel.textContent = isPure ? '恢复文字' : '纯净视界';
  };

  btnHome.addEventListener('click', () => travelTo(0));
  btnPrev.addEventListener('click', () => travelTo(Math.round(targetPos) - 1));
  btnNext.addEventListener('click', () => travelTo(Math.round(targetPos) + 1));
  btnCruise.addEventListener('click', toggleCruise);
  btnPure.addEventListener('click', togglePure);

  btnReader.addEventListener('click', () => {
    readerDrawer.hidden = !readerDrawer.hidden;
    btnReader.setAttribute('aria-expanded', String(!readerDrawer.hidden));
  });
  btnReaderClose.addEventListener('click', () => {
    readerDrawer.hidden = true;
    btnReader.setAttribute('aria-expanded', 'false');
  });

  btnAtlas.addEventListener('click', () => {
    atlasModal.hidden = !atlasModal.hidden;
    btnAtlas.setAttribute('aria-expanded', String(!atlasModal.hidden));
  });
  btnAtlasClose.addEventListener('click', () => {
    atlasModal.hidden = true;
    btnAtlas.setAttribute('aria-expanded', 'false');
  });

  scrubberBar.addEventListener('click', (e) => {
    const r = scrubberBar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    travelTo(Math.round(ratio * maxPos));
  });

  /* Continuous smooth morphing wheel travel across all 60 worlds */
  window.addEventListener('wheel', (e) => {
    if (!atlasModal.hidden) return;
    if (!readerDrawer.hidden && e.target instanceof Element && e.target.closest('.reader-drawer')) return;
    if (!pinFocusCard.hidden && e.target instanceof Element && e.target.closest('.pin-focus-card')) return;
    if (isCruising) toggleCruise();
    targetPos = Math.max(0, Math.min(maxPos, targetPos + e.deltaY * 0.0022));
  }, { passive: true });

  /* 360-degree pointer orbit */
  worldCanvas.addEventListener('pointerdown', (e) => {
    cam.dragging = true;
    cam.lx = e.clientX;
    cam.ly = e.clientY;
    worldCanvas.setPointerCapture?.(e.pointerId);
  });

  worldCanvas.addEventListener('pointermove', (e) => {
    if (!cam.dragging) {
      cam.tyaw = (e.clientX / vw - 0.5) * 0.36;
      cam.tpitch = (e.clientY / vh - 0.5) * 0.24;
      return;
    }
    cam.tyaw += (e.clientX - cam.lx) * 0.0065;
    cam.tpitch = Math.max(-0.95, Math.min(0.95, cam.tpitch + (e.clientY - cam.ly) * 0.0055));
    cam.lx = e.clientX;
    cam.ly = e.clientY;
  });

  const endDrag = () => { cam.dragging = false; };
  worldCanvas.addEventListener('pointerup', endDrag);
  worldCanvas.addEventListener('pointercancel', endDrag);

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!atlasModal.hidden) { atlasModal.hidden = true; btnAtlas.setAttribute('aria-expanded', 'false'); return; }
      if (!readerDrawer.hidden) { readerDrawer.hidden = true; btnReader.setAttribute('aria-expanded', 'false'); return; }
      closePinFocus();
      return;
    }
    if (e.key === 'g' || e.key === 'G') { btnAtlas.click(); return; }
    if (e.key === 'r' || e.key === 'R') { btnReader.click(); return; }
    if (!atlasModal.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      if (e.target.tagName !== 'BUTTON') { e.preventDefault(); travelTo(Math.round(targetPos) + 1); }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      travelTo(Math.round(targetPos) - 1);
    } else if (e.key === 'a' || e.key === 'A') {
      toggleCruise();
    } else if (e.key === 'h' || e.key === 'H') {
      togglePure();
    } else if (e.key === 'm' || e.key === 'M') {
      userTouchedAudio = true;
      syncAudioUI(symphony.toggle());
    }
  });

  const lerp = (a, b, t) => a + (b - a) * t;
  let lastT = performance.now();
  let fpsFrames = 0;
  let lastFps = performance.now();
  let rafId = 0;

  const render = (now) => {
    const dt = Math.min(0.05, (now - lastT) * 0.001);
    lastT = now;
    const t = now * 0.001;

    if (isCruising) {
      targetPos += dt * 0.2;
      if (targetPos >= maxPos) {
        targetPos = maxPos;
        toggleCruise();
      }
    }

    smoothPos += (targetPos - smoothPos) * (reducedMotion ? 1 : 0.09);
    if (Math.abs(targetPos - smoothPos) < 0.0004) smoothPos = targetPos;

    const nearest = Math.round(smoothPos);
    if (nearest !== shownIdx) {
      shownIdx = nearest;
      mountSceneTypography(nearest);
    }

    const pct = (smoothPos / maxPos) * 100;
    scrubberFill.style.width = `${pct.toFixed(2)}%`;
    scrubberKnob.style.left = `${pct.toFixed(2)}%`;

    const idxA = Math.min(maxPos, Math.floor(smoothPos));
    const idxB = Math.min(maxPos, idxA + 1);
    const morph = smoothPos - idxA;
    const gA = WORLD_GENES[idxA];
    const gB = WORLD_GENES[idxB];

    const col1 = [lerp(gA.col1[0], gB.col1[0], morph), lerp(gA.col1[1], gB.col1[1], morph), lerp(gA.col1[2], gB.col1[2], morph)];
    const col2 = [lerp(gA.col2[0], gB.col2[0], morph), lerp(gA.col2[1], gB.col2[1], morph), lerp(gA.col2[2], gB.col2[2], morph)];

    cam.yaw += ((cam.tyaw + cam.focusYaw) - cam.yaw) * 0.075;
    cam.pitch += ((cam.tpitch + cam.focusPitch) - cam.pitch) * 0.075;

    const energy = symphony.getEnergy();
    const camDist = lerp(gA.cam.dist, gB.cam.dist, morph) + cam.focusZoom - energy * 0.16;
    const finalYaw = lerp(gA.cam.yaw, gB.cam.yaw, morph) + cam.yaw + (reducedMotion ? 0 : Math.sin(t * 0.22) * 0.08);
    const finalPitch = lerp(gA.cam.pitch, gB.cam.pitch, morph) + cam.pitch;

    drawScope(gA.cssAccent);

    /* Subtle 3D parallax sway on the frameless hero typography */
    spatialHero.style.transform = `translate3d(${(-cam.yaw * 24).toFixed(1)}px, ${(-cam.pitch * 18).toFixed(1)}px, 0)`;

    /* Project all 3D world-space interactive pins & SVG leader lines to live screen coords */
    const morphFade = 1 - Math.sin(morph * Math.PI) * 0.65;
    const projected = activePins.map((pin, i) => {
      const floatY = Math.sin(t * 1.4 + i * 1.2) * 0.08;
      const anchor = project3D(pin.slot.ax, pin.slot.ay + floatY, pin.slot.az, camDist, finalYaw, finalPitch);
      const labelPt = project3D(pin.slot.lx, pin.slot.ly + floatY, pin.slot.lz, camDist, finalYaw, finalPitch);
      if (!anchor || !labelPt) return { pin, i, visible: false };
      return {
        pin,
        i,
        visible: true,
        ax: anchor.x,
        ay: anchor.y,
        x: Math.max(24, Math.min(vw - 265, labelPt.x)),
        y: Math.max(82, Math.min(vh - 125, labelPt.y)),
        depth: labelPt.depth
      };
    });

    /* Lightweight 2D anti-overlap relaxation so 3D labels never collide at any orbit angle */
    const vis = projected.filter((p) => p.visible).sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 3; pass++) {
      for (let a = 0; a < vis.length; a++) {
        for (let b = a + 1; b < vis.length; b++) {
          const p1 = vis[a];
          const p2 = vis[b];
          const dx = Math.abs(p1.x - p2.x);
          const dy = p2.y - p1.y;
          if (dx < 252 && dy < 72) {
            const push = (72 - dy) * 0.55;
            p1.y = Math.max(76, p1.y - push * 0.45);
            p2.y = Math.min(vh - 118, p2.y + push * 0.85);
          }
        }
      }
    }

    projected.forEach((item) => {
      const { pin, i, visible } = item;
      if (!visible) {
        pin.el.style.opacity = '0';
        pin.line.setAttribute('stroke-opacity', '0');
        pin.dot.setAttribute('opacity', '0');
        return;
      }

      const depthScale = Math.max(0.84, Math.min(1.08, 4.6 / item.depth));
      pin.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) scale(${depthScale.toFixed(3)})`;
      pin.el.style.opacity = (morphFade * (selectedPinIdx >= 0 && selectedPinIdx !== i ? 0.35 : 0.96)).toFixed(2);

      pin.line.setAttribute('x1', item.ax.toFixed(1));
      pin.line.setAttribute('y1', item.ay.toFixed(1));
      pin.line.setAttribute('x2', (item.x + 5).toFixed(1));
      pin.line.setAttribute('y2', (item.y + 14).toFixed(1));
      pin.line.setAttribute('stroke-opacity', (0.5 * morphFade).toFixed(2));

      pin.dot.setAttribute('cx', item.ax.toFixed(1));
      pin.dot.setAttribute('cy', item.ay.toFixed(1));
      pin.dot.setAttribute('opacity', morphFade.toFixed(2));
    });

    /* Render 60-World Parametric GLSL Raymarching Frame */
    if (glOk && gl) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(loc.uRes, rw, rh);
      gl.uniform1f(loc.uTime, reducedMotion ? 0 : t);
      gl.uniform1f(loc.uTypeA, gA.type);
      gl.uniform1f(loc.uTypeB, gB.type);
      gl.uniform1f(loc.uMorph, morph);
      gl.uniform4fv(loc.uGeneA, gA.gene);
      gl.uniform4fv(loc.uGeneB, gB.gene);
      gl.uniform3fv(loc.uCol1, col1);
      gl.uniform3fv(loc.uCol2, col2);
      gl.uniform1f(loc.uCamDist, camDist);
      gl.uniform1f(loc.uYaw, finalYaw);
      gl.uniform1f(loc.uPitch, finalPitch);
      gl.uniform1f(loc.uEnergy, energy);
      gl.uniform1f(loc.uTravel, smoothPos);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (fbCtx) {
      fbCtx.fillStyle = '#07080c';
      fbCtx.fillRect(0, 0, rw, rh);
    }

    fpsFrames += 1;
    if (now - lastFps >= 750) {
      const fps = Math.round((fpsFrames * 1000) / (now - lastFps));
      if (gpuStat) gpuStat.textContent = glOk ? `60-WORLD SDF · ${fps} FPS` : `FALLBACK · ${fps} FPS`;
      fpsFrames = 0;
      lastFps = now;
    }

    rafId = window.requestAnimationFrame(render);
  };

  mountSceneTypography(0);
  rafId = window.requestAnimationFrame(render);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && !rafId) {
      lastT = performance.now();
      rafId = window.requestAnimationFrame(render);
    }
  });
})();
