(() => {
  'use strict';

  const chapters = window.CHAPTERS_60 || [];
  if (chapters.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const maxPos = chapters.length - 1;

  /* DOM refs */
  const rayCanvas = document.getElementById('ray-canvas');
  const fftCanvas = document.getElementById('fft-meter');
  const fftCtx = fftCanvas ? fftCanvas.getContext('2d') : null;

  const chronoAct = document.getElementById('chrono-act');
  const btnOrigin = document.getElementById('btn-origin');
  const btnCruise = document.getElementById('btn-cruise');
  const cruiseText = document.getElementById('cruise-text');
  const btnPure = document.getElementById('btn-pure');
  const pureText = document.getElementById('pure-text');
  const btnIndex = document.getElementById('btn-index');
  const btnIndexClose = document.getElementById('btn-index-close');
  const blueprintModal = document.getElementById('blueprint-modal');
  const blueprintGrid = document.getElementById('blueprint-grid');

  const btnSound = document.getElementById('btn-sound');
  const soundText = document.getElementById('sound-text');
  const soundVol = document.getElementById('sound-vol');

  const corridorSpace = document.getElementById('corridor-space');
  const actTabsEl = document.getElementById('act-tabs');
  const rulerTrack = document.getElementById('ruler-track');
  const rulerFill = document.getElementById('ruler-fill');
  const rulerCursor = document.getElementById('ruler-cursor');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const footCounter = document.getElementById('foot-counter');
  const footEngine = document.getElementById('foot-engine');

  /* Spatial Z-Axis Navigation State */
  let targetPos = 0;
  let smoothPos = 0;
  let activeIdx = -1;
  let activeAct = -1;
  let isCruising = false;
  let isPureMode = false;
  let userTouchedSound = false;

  const camDrag = {
    down: false,
    lx: 0,
    ly: 0,
    yaw: 0,
    pitch: 0,
    tyaw: 0,
    tpitch: 0
  };

  /* =========================================================
     1. 6-Movement Concert Hall Symphonic Web Audio Engine
     ========================================================= */
  const MOVEMENTS = [
    { bass: 65.41, pad: [130.81, 196.0, 246.94, 293.66], arp: [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63], mel: [523.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 0], tempo: 420, pulse: 0.16 },
    { bass: 55.0, pad: [110.0, 164.81, 220.0, 261.63], arp: [220.0, 261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 261.63], mel: [440.0, 523.25, 0, 659.25, 587.33, 0, 523.25, 0], tempo: 380, pulse: 0.24 },
    { bass: 73.42, pad: [146.83, 220.0, 293.66, 369.99], arp: [293.66, 369.99, 440.0, 587.33, 659.25, 587.33, 440.0, 369.99], mel: [587.33, 659.25, 739.99, 0, 880.0, 739.99, 659.25, 0], tempo: 270, pulse: 0.55 },
    { bass: 46.25, pad: [92.5, 138.59, 146.83, 196.0], arp: [185.0, 196.0, 233.08, 277.18, 293.66, 277.18, 233.08, 196.0], mel: [369.99, 392.0, 0, 466.16, 392.0, 369.99, 0, 293.66], tempo: 240, pulse: 0.8 },
    { bass: 82.41, pad: [164.81, 246.94, 311.13, 369.99], arp: [329.63, 369.99, 466.16, 493.88, 622.25, 493.88, 466.16, 369.99], mel: [659.25, 0, 739.99, 932.33, 987.77, 0, 739.99, 0], tempo: 340, pulse: 0.3 },
    { bass: 49.0, pad: [98.0, 146.83, 174.61, 233.08], arp: [196.0, 233.08, 293.66, 349.23, 392.0, 466.16, 392.0, 293.66], mel: [587.33, 523.25, 466.16, 0, 587.33, 698.46, 783.99, 0], tempo: 215, pulse: 0.85 },
    { bass: 65.41, pad: [130.81, 196.0, 246.94, 329.63], arp: [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 587.33, 493.88], mel: [783.99, 0, 659.25, 587.33, 523.25, 0, 659.25, 783.99], tempo: 400, pulse: 0.2 }
  ];

  class HallSymphony {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.fft = null;
      this.reverb = null;
      this.delay = null;
      this.bass = null;
      this.pads = [];
      this.playing = false;
      this.step = 0;
      this.timer = null;
      this.vol = 0.72;
      this.mov = MOVEMENTS[0];
    }

    buildImpulse(ctx) {
      const len = Math.floor(ctx.sampleRate * 2.6);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5) * 0.55;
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

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.fft = new Uint8Array(this.analyser.frequencyBinCount);

      this.master.connect(comp);
      comp.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.buildImpulse(this.ctx);
      const rg = this.ctx.createGain();
      rg.gain.value = 0.45;
      this.reverb.connect(rg);
      rg.connect(this.master);

      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.34;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.35;
      const df = this.ctx.createBiquadFilter();
      df.type = 'lowpass';
      df.frequency.value = 2000;
      this.delay.connect(df);
      df.connect(fb);
      fb.connect(this.delay);
      df.connect(this.reverb);
      df.connect(this.master);

      const bf = this.ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.value = 170;
      const bg = this.ctx.createGain();
      bg.gain.value = 0.28;
      this.bass = this.ctx.createOscillator();
      this.bass.type = 'triangle';
      this.bass.frequency.value = this.mov.bass;
      this.bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.master);
      this.bass.start();

      const pf = this.ctx.createBiquadFilter();
      pf.type = 'lowpass';
      pf.frequency.value = 680;
      const lfo = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lfo.frequency.value = 0.13;
      lg.gain.value = 240;
      lfo.connect(lg);
      lg.connect(pf.frequency);
      lfo.start();

      const pg = this.ctx.createGain();
      pg.gain.value = 0.085;
      pf.connect(pg);
      pg.connect(this.reverb);
      pg.connect(this.master);

      for (let i = 0; i < 4; i++) {
        const o = this.ctx.createOscillator();
        o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = this.mov.pad[i] || 220;
        o.detune.value = (i - 1.5) * 6;
        o.connect(pf);
        o.start();
        this.pads.push(o);
      }
    }

    setMovement(actIdx) {
      this.mov = MOVEMENTS[actIdx] || MOVEMENTS[0];
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.bass) this.bass.frequency.setTargetAtTime(this.mov.bass, now, 0.75);
      this.pads.forEach((o, i) => o.frequency.setTargetAtTime(this.mov.pad[i] || 220, now, 0.85));
    }

    note(freq, dur, vol, type, echo) {
      if (!this.ctx || !this.playing || !freq) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(this.reverb);
      if (echo) g.connect(this.delay);
      g.connect(this.master);
      o.start(now);
      o.stop(now + dur + 0.05);
    }

    pulse(str) {
      if (!this.ctx || !this.playing || str < 0.05) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(88, now);
      o.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.15 * str, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.26);
    }

    tick() {
      if (!this.playing || !this.ctx) return;
      const m = this.mov;
      this.note(m.arp[this.step % m.arp.length], 0.65, 0.052, 'triangle', true);
      if (this.step % 2 === 0) {
        const mf = m.mel[(this.step / 2) % m.mel.length];
        if (mf > 0) {
          this.note(mf, 2.2, 0.095, 'sine', true);
          this.note(mf * 2, 1.2, 0.02, 'sine', false);
        }
      }
      if (this.step % 4 === 0) this.pulse(m.pulse);
      this.step += 1;
      this.timer = window.setTimeout(() => this.tick(), m.tempo);
    }

    setVolume(v) {
      this.vol = Math.max(0, Math.min(1, v));
      if (this.ctx && this.playing) {
        this.master.gain.setTargetAtTime(0.55 * this.vol, this.ctx.currentTime, 0.1);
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
        this.master.gain.setTargetAtTime(0.55 * this.vol, now, 0.45);
        this.setMovement(Math.max(0, activeAct));
        this.tick();
      }
      return this.playing;
    }
  }

  const symphony = new HallSymphony();

  const syncSoundUI = (on) => {
    btnSound.classList.toggle('is-active', on);
    btnSound.setAttribute('aria-pressed', String(on));
    soundText.textContent = on ? '配乐：开' : '配乐：关';
  };

  btnSound.addEventListener('click', () => {
    userTouchedSound = true;
    syncSoundUI(symphony.toggle());
  });

  soundVol.addEventListener('input', (e) => {
    symphony.setVolume(Number(e.target.value) / 100);
  });

  const drawMeter = () => {
    if (!fftCtx) return;
    fftCtx.clearRect(0, 0, 32, 14);
    const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#f2b866';
    for (let i = 0; i < 5; i++) {
      const val = symphony.playing && symphony.fft ? Math.max(0.2, (symphony.fft[i * 2 + 1] || 0) / 255) : 0.2;
      const h = val * 12;
      fftCtx.fillStyle = accent;
      fftCtx.fillRect(i * 6 + 1, 14 - h, 4, h);
    }
  };

  /* =========================================================
     2. Brand-New Rendering Engine: Pure Pixel-Level GLSL SDF
        Real-Time 3D Raymarching Solid Architecture & Lighting
     ========================================================= */
  const GL_PREC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
  `;

  let gl = null;
  let rayProg = null;
  let quadBuf = null;
  let rayLoc = null;
  let rayReady = false;
  let fbCtx = null;

  try {
    gl = rayCanvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    }) || rayCanvas.getContext('experimental-webgl');

    if (!gl) throw new Error('WebGL unavailable');

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'Shader error');
      }
      return sh;
    };

    const vsSrc = `
      ${GL_PREC}
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSrc = `
      ${GL_PREC}
      varying vec2 vUv;

      uniform vec2 uRes;
      uniform float uTime;
      uniform float uAct;
      uniform float uTravel;
      uniform float uYaw;
      uniform float uPitch;
      uniform float uEnergy;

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

      float sdOctahedron(vec3 p, float s) {
        p = abs(p);
        return (p.x + p.y + p.z - s) * 0.57735027;
      }

      /* 7 Distinct Real 3D Raymarched Architectural Worlds */
      float sceneSDF(vec3 p, float actId) {
        float t = uTime;

        if (actId < 0.5) {
          /* Act 0: 2001 Obsidian Monolith + Orbiting Bronze Ring + Infinite Mirror Floor */
          vec3 q = p;
          q.xz *= rot(t * 0.22);
          float mono = sdBox(q - vec3(0.0, 0.2, 0.0), vec3(0.42, 1.55, 0.14)) - 0.025;
          vec3 rq = p;
          rq.xy *= rot(0.55 + t * 0.18);
          rq.yz *= rot(0.45);
          float ring = sdTorus(rq, vec2(1.95, 0.055));
          float floorD = p.y + 1.85;
          return min(floorD, min(mono, ring));
        } else if (actId < 1.5) {
          /* Act 1: Mechanical Dawn — Precision Astrolabe & Carved Octahedron */
          vec3 q = p;
          q.xz *= rot(t * 0.3);
          q.xy *= rot(t * 0.18);
          float core = sdOctahedron(q, 1.15);
          vec3 r1 = p; r1.yz *= rot(t * 0.35);
          vec3 r2 = p; r2.xy *= rot(-t * 0.28);
          float rings = min(sdTorus(r1, vec2(1.85, 0.05)), sdTorus(r2, vec2(2.35, 0.04)));
          return min(core, rings);
        } else if (actId < 2.5) {
          /* Act 2: Cambrian Explosion — Liquid Chrome Metaballs (SDF Smooth Union) */
          float d = length(p) - (0.72 + uEnergy * 0.22);
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            float ang = t * (0.55 + fi * 0.12) + fi * 1.256;
            vec3 c = vec3(cos(ang) * 1.35, sin(ang * 1.3 + fi) * 0.85, sin(ang) * 1.35);
            d = smin(d, length(p - c) - 0.48, 0.55);
          }
          return d;
        } else if (actId < 3.5) {
          /* Act 3: 2026 Swarm Breach — Infinite Brutalist Pillar Megastructure */
          vec3 q = p;
          q.z += uTravel * 2.4 + t * 1.1;
          vec3 cell = q;
          cell.x = mod(q.x + 2.2, 4.4) - 2.2;
          cell.z = mod(q.z + 2.2, 4.4) - 2.2;
          float pillar = sdBox(cell, vec3(0.42, 6.0, 0.42)) - 0.03;
          float beam = sdBox(vec3(cell.x, mod(q.y + 1.8, 3.6) - 1.8, cell.z), vec3(2.2, 0.12, 0.18));
          /* Keep camera corridor clear in center X */
          float clearCorridor = -(abs(p.x) - 1.25);
          return max(min(pillar, beam), clearCorridor);
        } else if (actId < 4.5) {
          /* Act 4: Scientific Grail — Mathematical Gyroid Minimal Surface Cathedral */
          vec3 q = p;
          q.z += uTravel * 1.5 + t * 0.45;
          q.xy *= rot(q.z * 0.08);
          float gy = (abs(dot(sin(q * 1.45), cos(q.zxy * 1.45))) - 0.16) / 1.45;
          float bound = -(length(p.xy) - 1.45);
          return max(gy, bound * 0.55);
        } else if (actId < 5.5) {
          /* Act 5: Recursive Takeoff — Twisted Hyper-Speed Tunnel */
          vec3 q = p;
          q.z += uTravel * 3.2 + t * 2.4;
          q.xy *= rot(q.z * 0.22);
          float tube = -(length(q.xy) - 2.35);
          vec3 rq = vec3(q.x, q.y, mod(q.z + 0.9, 1.8) - 0.9);
          float rib = sdTorus(rq.xzy, vec2(2.15, 0.14));
          return min(tube, rib);
        } else {
          /* Act 6: Cosmos Awakens — Celestial Dyson Sphere Megastructure */
          float sun = length(p) - (0.62 + uEnergy * 0.25);
          vec3 a1 = p; a1.xy *= rot(t * 0.22); a1.yz *= rot(0.45);
          vec3 a2 = p; a2.xz *= rot(-t * 0.28); a2.xy *= rot(1.1);
          vec3 a3 = p; a3.yz *= rot(t * 0.16); a3.xz *= rot(0.8);
          float r1 = sdTorus(a1, vec2(1.45, 0.065));
          float r2 = sdTorus(a2, vec2(2.05, 0.055));
          float r3 = sdTorus(a3, vec2(2.65, 0.045));
          return min(sun, min(r1, min(r2, r3)));
        }
      }

      float map(vec3 p) {
        float a0 = floor(uAct);
        float a1 = min(6.0, a0 + 1.0);
        float f = smoothstep(0.0, 1.0, fract(uAct));
        if (f < 0.001) return sceneSDF(p, a0);
        if (f > 0.999) return sceneSDF(p, a1);
        return mix(sceneSDF(p, a0), sceneSDF(p, a1), f);
      }

      vec3 calcNormal(vec3 p) {
        const float e = 0.0025;
        vec2 k = vec2(1.0, -1.0);
        return normalize(
          k.xyy * map(p + k.xyy * e) +
          k.yyx * map(p + k.yyx * e) +
          k.yxy * map(p + k.yxy * e) +
          k.xxx * map(p + k.xxx * e)
        );
      }

      vec3 actAccent(float a) {
        if (a < 0.5) return vec3(0.95, 0.72, 0.40);
        if (a < 1.5) return vec3(0.91, 0.76, 0.57);
        if (a < 2.5) return vec3(0.48, 0.91, 1.00);
        if (a < 3.5) return vec3(1.00, 0.24, 0.38);
        if (a < 4.5) return vec3(0.32, 0.95, 0.73);
        if (a < 5.5) return vec3(1.00, 0.54, 0.30);
        return vec3(1.00, 0.93, 0.78);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);

        float a0 = floor(uAct);
        float a1 = min(6.0, a0 + 1.0);
        float af = smoothstep(0.0, 1.0, fract(uAct));
        vec3 accent = mix(actAccent(a0), actAccent(a1), af);

        /* 3D Camera Setup */
        vec3 ro = vec3(0.0, 0.15, 5.1);
        vec3 rd = normalize(vec3(uv, -1.45));

        rd.yz *= rot(uPitch);
        rd.xz *= rot(uYaw);
        ro.yz *= rot(uPitch);
        ro.xz *= rot(uYaw);

        /* Raymarch 64 steps */
        float dist = 0.0;
        float glow = 0.0;
        bool hit = false;
        vec3 p = ro;

        for (int i = 0; i < 64; i++) {
          p = ro + rd * dist;
          float d = map(p);
          glow += exp(-abs(d) * 7.5) * 0.022;
          if (d < 0.0025) {
            hit = true;
            break;
          }
          dist += d * 0.85;
          if (dist > 26.0) break;
        }

        vec3 bgCol = vec3(0.025, 0.024, 0.028) + accent * (0.04 + glow * (0.55 + uEnergy * 0.55));
        vec3 col = bgCol;

        if (hit) {
          vec3 n = calcNormal(p);
          vec3 l1 = normalize(vec3(2.5, 3.8, 3.2));
          vec3 l2 = normalize(vec3(-3.0, -1.5, 2.0));
          vec3 v = -rd;

          float diff1 = max(dot(n, l1), 0.0);
          float diff2 = max(dot(n, l2), 0.0);
          float spec = pow(max(dot(reflect(-l1, n), v), 0.0), 36.0);
          float fres = pow(1.0 - max(dot(n, v), 0.0), 3.2);

          /* Fast 3-tap Ambient Occlusion */
          float ao = clamp(
            (map(p + n * 0.12) / 0.12 + map(p + n * 0.35) / 0.35) * 0.5,
            0.18,
            1.0
          );

          vec3 baseMat = mix(vec3(0.09, 0.09, 0.11), accent * 0.38, 0.25);
          col = baseMat * (0.28 + diff1 * 1.15) * ao;
          col += accent * diff2 * 0.45 * ao;
          col += mix(vec3(1.0), accent, 0.45) * spec * 1.1;
          col += accent * fres * (0.85 + uEnergy * 0.6);

          float fog = exp(-0.0055 * dist * dist);
          col = mix(bgCol, col, fog);
        }

        /* Film ACES-like tone curve & subtle vignette */
        col = col / (col + vec3(0.85));
        col = pow(max(col, 0.0), vec3(0.88));
        float vig = 1.0 - dot(uv * 0.55, uv * 0.55);
        col *= clamp(vig, 0.45, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    rayProg = gl.createProgram();
    gl.attachShader(rayProg, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(rayProg, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(rayProg);
    if (!gl.getProgramParameter(rayProg, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(rayProg) || 'Link error');
    }

    quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    rayLoc = {
      aPos: gl.getAttribLocation(rayProg, 'aPos'),
      uRes: gl.getUniformLocation(rayProg, 'uRes'),
      uTime: gl.getUniformLocation(rayProg, 'uTime'),
      uAct: gl.getUniformLocation(rayProg, 'uAct'),
      uTravel: gl.getUniformLocation(rayProg, 'uTravel'),
      uYaw: gl.getUniformLocation(rayProg, 'uYaw'),
      uPitch: gl.getUniformLocation(rayProg, 'uPitch'),
      uEnergy: gl.getUniformLocation(rayProg, 'uEnergy')
    };

    rayReady = true;
  } catch (err) {
    console.warn('Raymarching fallback:', err);
    fbCtx = rayCanvas.getContext('2d');
  }

  let rw = 0;
  let rh = 0;
  const resizeRay = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 1.15);
    rw = Math.max(320, Math.floor(window.innerWidth * scale));
    rh = Math.max(240, Math.floor(window.innerHeight * scale));
    rayCanvas.width = rw;
    rayCanvas.height = rh;
    if (rayReady && gl) gl.viewport(0, 0, rw, rh);
  };
  resizeRay();
  window.addEventListener('resize', resizeRay, { passive: true });

  /* =========================================================
     3. 3D Z-Axis Spatial Depth Corridor for All 60 Chapters
     ========================================================= */
  const pad2 = (n) => String(n).padStart(2, '0');
  const plateCache = new Map();

  const buildPlateEl = (ch) => {
    const el = document.createElement('article');
    el.className = 'spatial-plate';

    const blocksHtml = ch.blocks.length
      ? `<div class="plate-blocks">${ch.blocks.map((b) => `
          <div class="plate-block">
            ${b.tag ? `<span class="block-tag">${b.tag}</span>` : ''}
            ${b.title ? `<h3 class="block-title">${b.title}</h3>` : ''}
            ${b.body ? `<p class="block-body">${b.body}</p>` : ''}
          </div>
        `).join('')}</div>`
      : '';

    const plainHtml = ch.plain
      ? `<div class="plate-plain"><strong>大众解读</strong>${ch.plain.replace(/^说人话：/, '')}</div>`
      : '';

    el.innerHTML = `
      <div class="plate-shell">
        <div class="plate-top-meta">
          <span class="plate-num">SCENE ${pad2(ch.num)} / 60</span>
          <span>${ch.actName}</span>
        </div>
        <div class="plate-scroll">
          <p class="plate-kicker">${ch.kicker}</p>
          <h1 class="plate-headline">${ch.headline}</h1>
          ${ch.lead ? `<p class="plate-lead">${ch.lead}</p>` : ''}
          ${blocksHtml}
          ${plainHtml}
        </div>
      </div>
    `;
    return el;
  };

  /* Keep only visible depth window [idx-1 .. idx+2] mounted in DOM for 60fps smoothness */
  const syncCorridorPlates = (pos) => {
    const center = Math.round(pos);
    const keepMin = Math.max(0, center - 1);
    const keepMax = Math.min(maxPos, center + 2);

    for (const [k, el] of plateCache.entries()) {
      if (k < keepMin || k > keepMax) {
        el.remove();
        plateCache.delete(k);
      }
    }

    for (let i = keepMin; i <= keepMax; i++) {
      let el = plateCache.get(i);
      if (!el) {
        el = buildPlateEl(chapters[i]);
        corridorSpace.appendChild(el);
        plateCache.set(i, el);
      }

      const delta = i - pos;
      let tz = 0;
      let ty = 0;
      let opacity = 1;
      let scale = 1;

      if (delta >= 0) {
        /* Ahead in the 3D spatial tunnel */
        tz = -delta * 760;
        ty = delta * 18;
        opacity = Math.max(0, 1 - delta * 0.48);
        scale = Math.max(0.7, 1 - delta * 0.08);
      } else {
        /* Passing past the viewer behind the camera */
        tz = -delta * 540;
        ty = delta * 16;
        opacity = Math.max(0, 1 + delta * 1.45);
        scale = 1 - delta * 0.14;
      }

      el.style.transform = `translate3d(-50%, calc(-50% + ${ty.toFixed(1)}px), ${tz.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(100 - Math.round(Math.abs(delta) * 10));
      el.classList.toggle('is-focus', Math.abs(delta) < 0.35);
    }
  };

  /* Build 7 Act Tabs & 60-Scene Blueprint Modal */
  const actStarts = [];
  chapters.forEach((ch, idx) => {
    if (actStarts[ch.act] === undefined) {
      actStarts[ch.act] = { idx, name: ch.actName };
    }

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'bp-cell';
    cell.innerHTML = `
      <span class="bp-meta"><span>${pad2(ch.num)}</span><span>${ch.actName.split('·')[0].trim()}</span></span>
      <span class="bp-title">${ch.navTitle}</span>
    `;
    cell.addEventListener('click', () => {
      closeBlueprint();
      flyTo(idx);
    });
    blueprintGrid.appendChild(cell);
  });

  actStarts.forEach((info, actNum) => {
    if (!info) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'act-tab';
    btn.setAttribute('role', 'tab');
    btn.textContent = info.name;
    btn.addEventListener('click', () => flyTo(info.idx));
    actTabsEl.appendChild(btn);
  });

  const openBlueprint = () => {
    blueprintModal.hidden = false;
    btnIndex.setAttribute('aria-expanded', 'true');
  };

  const closeBlueprint = () => {
    blueprintModal.hidden = true;
    btnIndex.setAttribute('aria-expanded', 'false');
  };

  const flyTo = (idx) => {
    const next = Math.max(0, Math.min(maxPos, idx));
    if (!userTouchedSound && !symphony.playing && activeIdx === 0 && next > 0) {
      syncSoundUI(symphony.toggle());
    }
    targetPos = next;
  };

  const toggleCruise = () => {
    isCruising = !isCruising;
    btnCruise.classList.toggle('is-active', isCruising);
    btnCruise.setAttribute('aria-pressed', String(isCruising));
    cruiseText.textContent = isCruising ? '暂停穿行' : '自动穿行';
    if (isCruising && !userTouchedSound && !symphony.playing) {
      syncSoundUI(symphony.toggle());
    }
  };

  const togglePure = () => {
    isPureMode = !isPureMode;
    document.body.classList.toggle('pure-mode', isPureMode);
    btnPure.classList.toggle('is-active', isPureMode);
    btnPure.setAttribute('aria-pressed', String(isPureMode));
    pureText.textContent = isPureMode ? '恢复文字' : '纯享实体 3D';
  };

  btnOrigin.addEventListener('click', () => flyTo(0));
  btnPrev.addEventListener('click', () => flyTo(Math.round(targetPos) - 1));
  btnNext.addEventListener('click', () => flyTo(Math.round(targetPos) + 1));
  btnCruise.addEventListener('click', toggleCruise);
  btnPure.addEventListener('click', togglePure);
  btnIndex.addEventListener('click', () => (blueprintModal.hidden ? openBlueprint() : closeBlueprint()));
  btnIndexClose.addEventListener('click', closeBlueprint);

  rulerTrack.addEventListener('click', (e) => {
    const r = rulerTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    flyTo(Math.round(ratio * maxPos));
  });

  /* Wheel drives smooth Z-axis spatial travel (respects inner plate scrolling) */
  let wheelAcc = 0;
  window.addEventListener('wheel', (e) => {
    if (!blueprintModal.hidden) return;
    if (!isPureMode && e.target instanceof Element) {
      const scroller = e.target.closest('.plate-scroll');
      if (scroller) {
        const down = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2;
        const up = scroller.scrollTop > 2;
        if ((e.deltaY > 0 && down) || (e.deltaY < 0 && up)) return;
      }
    }
    if (isCruising) toggleCruise();
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) >= 65) {
      const step = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0;
      flyTo(Math.round(targetPos) + step);
    }
  }, { passive: true });

  /* Drag background canvas to orbit 3D raymarched world */
  rayCanvas.addEventListener('pointerdown', (e) => {
    camDrag.down = true;
    camDrag.lx = e.clientX;
    camDrag.ly = e.clientY;
    rayCanvas.setPointerCapture?.(e.pointerId);
  });

  rayCanvas.addEventListener('pointermove', (e) => {
    if (!camDrag.down) {
      camDrag.tyaw = (e.clientX / window.innerWidth - 0.5) * 0.32;
      camDrag.tpitch = (e.clientY / window.innerHeight - 0.5) * 0.22;
      return;
    }
    camDrag.tyaw += (e.clientX - camDrag.lx) * 0.006;
    camDrag.tpitch = Math.max(-0.85, Math.min(0.85, camDrag.tpitch + (e.clientY - camDrag.ly) * 0.005));
    camDrag.lx = e.clientX;
    camDrag.ly = e.clientY;
  });

  const endOrbit = () => { camDrag.down = false; };
  rayCanvas.addEventListener('pointerup', endOrbit);
  rayCanvas.addEventListener('pointercancel', endOrbit);

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !blueprintModal.hidden) { closeBlueprint(); return; }
    if (e.key === 'g' || e.key === 'G') { blueprintModal.hidden ? openBlueprint() : closeBlueprint(); return; }
    if (!blueprintModal.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') {
      if (e.target.tagName !== 'BUTTON') { e.preventDefault(); flyTo(Math.round(targetPos) + 1); }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      flyTo(Math.round(targetPos) - 1);
    } else if (e.key === 'a' || e.key === 'A') {
      toggleCruise();
    } else if (e.key === 'h' || e.key === 'H') {
      togglePure();
    } else if (e.key === 'm' || e.key === 'M') {
      userTouchedSound = true;
      syncSoundUI(symphony.toggle());
    }
  });

  /* Touch swipe on viewport */
  let touchX = 0;
  let touchY = 0;
  window.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (e.changedTouches.length !== 1 || !blueprintModal.hidden) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      flyTo(Math.round(targetPos) + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* =========================================================
     4. Real-Time Render Loop (Raymarching + 3D Corridor + FFT)
     ========================================================= */
  let smoothAct = 0;
  let lastFrame = performance.now();
  let fpsCount = 0;
  let lastFps = performance.now();
  let rafId = 0;

  const updateMeta = (idx) => {
    if (idx === activeIdx) return;
    activeIdx = idx;
    const ch = chapters[idx];
    footCounter.textContent = `${pad2(ch.num)} / 60 · ${ch.navTitle}`;
    rulerTrack.setAttribute('aria-valuenow', String(ch.num));

    if (ch.act !== activeAct) {
      activeAct = ch.act;
      document.body.dataset.act = String(activeAct);
      chronoAct.textContent = ch.actName;
      if (symphony.playing) symphony.setMovement(activeAct);
      Array.from(actTabsEl.children).forEach((b, i) => {
        b.classList.toggle('is-active', i === activeAct);
        b.setAttribute('aria-selected', String(i === activeAct));
      });
    }

    Array.from(blueprintGrid.children).forEach((c, i) => {
      c.classList.toggle('is-current', i === idx);
    });
  };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - lastFrame) * 0.001);
    lastFrame = now;
    const t = now * 0.001;

    if (isCruising) {
      targetPos += dt * 0.16;
      if (targetPos >= maxPos) {
        targetPos = maxPos;
        toggleCruise();
      }
    }

    smoothPos += (targetPos - smoothPos) * (reducedMotion ? 1 : 0.1);
    if (Math.abs(targetPos - smoothPos) < 0.0005) smoothPos = targetPos;

    const nearest = Math.round(smoothPos);
    updateMeta(nearest);
    syncCorridorPlates(smoothPos);

    const pct = (smoothPos / maxPos) * 100;
    rulerFill.style.width = `${pct.toFixed(2)}%`;
    rulerCursor.style.left = `${pct.toFixed(2)}%`;

    const targetAct = chapters[nearest].act;
    smoothAct += (targetAct - smoothAct) * 0.06;

    camDrag.yaw += (camDrag.tyaw - camDrag.yaw) * 0.08;
    camDrag.pitch += (camDrag.tpitch - camDrag.pitch) * 0.08;

    const energy = symphony.getEnergy();
    drawMeter();

    if (rayReady && gl) {
      gl.useProgram(rayProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(rayLoc.aPos);
      gl.vertexAttribPointer(rayLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(rayLoc.uRes, rw, rh);
      gl.uniform1f(rayLoc.uTime, reducedMotion ? 0 : t);
      gl.uniform1f(rayLoc.uAct, smoothAct);
      gl.uniform1f(rayLoc.uTravel, smoothPos);
      gl.uniform1f(rayLoc.uYaw, camDrag.yaw);
      gl.uniform1f(rayLoc.uPitch, camDrag.pitch);
      gl.uniform1f(rayLoc.uEnergy, energy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (fbCtx) {
      fbCtx.fillStyle = '#0c0b0a';
      fbCtx.fillRect(0, 0, rw, rh);
    }

    fpsCount += 1;
    if (now - lastFps >= 750) {
      const fps = Math.round((fpsCount * 1000) / (now - lastFps));
      if (footEngine) {
        footEngine.textContent = rayReady
          ? `GLSL SDF RAYMARCHING · ${fps} FPS`
          : `FALLBACK 2D · ${fps} FPS`;
      }
      fpsCount = 0;
      lastFps = now;
    }

    rafId = window.requestAnimationFrame(frame);
  };

  updateMeta(0);
  syncCorridorPlates(0);
  rafId = window.requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && !rafId) {
      lastFrame = performance.now();
      rafId = window.requestAnimationFrame(frame);
    }
  });
})();
