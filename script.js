(() => {
  'use strict';

  const slides = window.DECK_SLIDES || [];
  if (slides.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* DOM refs */
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  const slideStage = document.getElementById('slide-stage');
  const deckViewport = document.getElementById('deck-viewport');

  const topAct = document.getElementById('top-act');
  const topEra = document.getElementById('top-era');
  const dockCounter = document.getElementById('dock-counter');
  const progressRail = document.getElementById('progress-rail');
  const progressFill = document.getElementById('progress-fill');

  const btnHome = document.getElementById('btn-home');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnNextText = document.getElementById('btn-next-text');
  const edgePrev = document.getElementById('edge-prev');
  const edgeNext = document.getElementById('edge-next');

  const btnAutoplay = document.getElementById('btn-autoplay');
  const autoplayLabel = document.getElementById('autoplay-label');
  const btnAudio = document.getElementById('btn-audio');
  const audioLabel = document.getElementById('audio-label');
  const btnGrid = document.getElementById('btn-grid');
  const btnGridClose = document.getElementById('btn-grid-close');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const overviewModal = document.getElementById('overview-modal');
  const overviewGrid = document.getElementById('overview-grid');

  let current = 0;
  let autoplayTimer = null;
  let isAutoplaying = false;
  let activeInteractiveCleanup = null;
  let userTouchedAudio = false;

  const drawRoundRect = (c, x, y, w, h, r) => {
    const rad = Math.min(r, w / 2, h / 2);
    if (typeof c.roundRect === 'function') {
      c.roundRect(x, y, w, h, rad);
      return;
    }
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  };

  /* =========================================================
     1. Web Audio API Cinematic Score + Soft Keynote Whoosh
     ========================================================= */
  const ACT_CHORDS = [
    [261.63, 329.63, 392.0, 493.88, 587.33],
    [220.0, 261.63, 329.63, 392.0, 493.88],
    [246.94, 293.66, 369.99, 440.0, 587.33],
    [293.66, 349.23, 440.0, 523.25, 659.25],
    [196.0, 261.63, 329.63, 392.0, 523.25],
    [261.63, 329.63, 392.0, 493.88, 587.33, 783.99]
  ];

  const getActIndex = (slideIdx) => {
    if (slideIdx < 5) return 0;
    if (slideIdx < 16) return 1;
    if (slideIdx < 25) return 2;
    if (slideIdx < 34) return 3;
    if (slideIdx < 43) return 4;
    return 5;
  };

  class KeynoteAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.padOscs = [];
      this.delay = null;
      this.playing = false;
      this.timer = null;
      this.chord = ACT_CHORDS[0];
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(this.ctx.destination);

      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.4;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.35;
      const df = this.ctx.createBiquadFilter();
      df.type = 'lowpass';
      df.frequency.value = 1750;
      this.delay.connect(df);
      df.connect(fb);
      fb.connect(this.delay);
      df.connect(this.master);

      const pf = this.ctx.createBiquadFilter();
      pf.type = 'lowpass';
      pf.frequency.value = 640;
      const pg = this.ctx.createGain();
      pg.gain.value = 0.14;
      pf.connect(pg);
      pg.connect(this.master);

      for (let i = 0; i < 3; i++) {
        const o = this.ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = this.chord[i] * 0.5;
        o.detune.value = (i - 1) * 4;
        o.connect(pf);
        o.start();
        this.padOscs.push(o);
      }
    }

    setAct(actIdx) {
      this.chord = ACT_CHORDS[actIdx] || ACT_CHORDS[0];
      if (!this.ctx || !this.padOscs.length) return;
      const now = this.ctx.currentTime;
      this.padOscs.forEach((o, i) => {
        o.frequency.setTargetAtTime((this.chord[i] || this.chord[0]) * 0.5, now, 0.8);
      });
    }

    tickNote() {
      if (!this.playing || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = this.chord[Math.floor(Math.random() * this.chord.length)] * (Math.random() > 0.45 ? 2 : 1);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.07, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);
      o.connect(g);
      g.connect(this.master);
      g.connect(this.delay);
      o.start(now);
      o.stop(now + 2.8);
      this.timer = window.setTimeout(() => this.tickNote(), 1450 + Math.random() * 1900);
    }

    playTransition() {
      if (!this.playing || !this.ctx) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(220, now);
      o.frequency.exponentialRampToValueAtTime(440, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.2);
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
        this.master.gain.setTargetAtTime(0.42, now, 0.45);
        this.setAct(getActIndex(current));
        this.tickNote();
      }
      return this.playing;
    }
  }

  const audio = new KeynoteAudio();

  const syncAudioUI = (on) => {
    btnAudio.classList.toggle('is-active', on);
    btnAudio.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? '原声：开' : '原声';
  };

  btnAudio.addEventListener('click', () => {
    userTouchedAudio = true;
    syncAudioUI(audio.toggle());
  });

  /* =========================================================
     2. Global Seamless Morphing Background Canvas
     ========================================================= */
  let bgW = 0;
  let bgH = 0;
  let bgDarkBlend = 1;
  const BG_COUNT = window.innerWidth < 768 ? 38 : 72;
  const bgNodes = Array.from({ length: BG_COUNT }, (_, i) => ({
    angle: (i / BG_COUNT) * Math.PI * 2,
    radius: 0.18 + ((i * 37) % 100) / 145,
    speed: (0.0008 + ((i * 19) % 10) * 0.00014) * (i % 2 === 0 ? 1 : -1),
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    cx: 0,
    cy: 0,
    init: false,
    size: 1.2 + (i % 3) * 0.6,
    phase: i * 0.45
  }));

  const drawSnowflake = (c, cx, cy, r, rot, alpha = 1) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.globalAlpha = alpha;
    const g = c.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#7dd3fc');
    g.addColorStop(0.5, '#a5b4fc');
    g.addColorStop(1, '#c4b5fd');
    c.strokeStyle = g;
    c.fillStyle = g;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.lineWidth = Math.max(1.4, r * 0.02);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -r);
      c.stroke();

      const b1 = r * 0.44;
      const b2 = r * 0.7;
      c.lineWidth = Math.max(1.1, r * 0.016);
      c.beginPath();
      c.moveTo(-r * 0.14, -b1 + r * 0.1);
      c.lineTo(0, -b1);
      c.lineTo(r * 0.14, -b1 + r * 0.1);
      c.moveTo(-r * 0.18, -b2 + r * 0.13);
      c.lineTo(0, -b2);
      c.lineTo(r * 0.18, -b2 + r * 0.13);
      c.stroke();
      c.restore();
    }

    c.lineWidth = Math.max(1.1, r * 0.015);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = Math.cos(a) * r * 0.25;
      const y = Math.sin(a) * r * 0.25;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.stroke();
    c.restore();
  };

  const resizeBg = () => {
    if (!bgCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgW = window.innerWidth;
    bgH = window.innerHeight;
    bgCanvas.width = Math.floor(bgW * dpr);
    bgCanvas.height = Math.floor(bgH * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const renderBg = (time) => {
    if (!bgCtx) return;
    const t = time * 0.001;
    const s = slides[current];
    const mode = s.visual;
    const targetDark = s.theme === 'dark' ? 1 : 0;
    bgDarkBlend += (targetDark - bgDarkBlend) * 0.08;

    bgCtx.clearRect(0, 0, bgW, bgH);
    const cx = bgW * 0.5;
    const cy = bgH * 0.5;
    const minD = Math.min(bgW, bgH);

    /* Ambient center glow */
    if (bgDarkBlend > 0.04) {
      const glow = bgCtx.createRadialGradient(cx, cy, 0, cx, cy, minD * 0.62);
      glow.addColorStop(0, `rgba(125,211,252,${(0.1 * bgDarkBlend).toFixed(4)})`);
      glow.addColorStop(0.48, `rgba(196,181,253,${(0.05 * bgDarkBlend).toFixed(4)})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = glow;
      bgCtx.fillRect(0, 0, bgW, bgH);
    }

    /* Mode-specific monumental geometry */
    if (mode === 'cover' || mode === 'finale') {
      const rScale = mode === 'finale' ? 0.34 : 0.28;
      for (let k = 1; k <= 3; k++) {
        bgCtx.beginPath();
        bgCtx.arc(cx, cy, minD * (rScale * 0.65 + k * 0.095), 0, Math.PI * 2);
        bgCtx.strokeStyle = k % 2 === 0 ? 'rgba(196,181,253,0.14)' : 'rgba(125,211,252,0.16)';
        bgCtx.lineWidth = 1;
        bgCtx.stroke();
      }
      drawSnowflake(bgCtx, cx, cy, minD * rScale, t * (Math.PI * 2 / 60), mode === 'finale' ? 0.26 : 0.18);
    } else if (mode === 'eliza-wave') {
      bgCtx.lineWidth = 1.4;
      for (let w = 0; w < 3; w++) {
        bgCtx.beginPath();
        for (let x = 0; x <= bgW; x += 18) {
          const y = cy + Math.sin(x * 0.012 + t * (1.8 + w * 0.4) + w) * (36 + w * 18) * Math.sin((x / bgW) * Math.PI);
          if (x === 0) bgCtx.moveTo(x, y);
          else bgCtx.lineTo(x, y);
        }
        bgCtx.strokeStyle = w === 0 ? 'rgba(125,211,252,0.28)' : 'rgba(196,181,253,0.16)';
        bgCtx.stroke();
      }
    } else if (mode === 'attention-arcs') {
      bgCtx.lineWidth = 1.1;
      for (let a = 0; a < 9; a++) {
        const sx = bgW * (0.1 + (a / 8) * 0.8);
        const ex = bgW * (0.1 + (((a * 3 + 2) % 9) / 8) * 0.8);
        const my = cy + Math.sin(t + a) * minD * 0.24;
        bgCtx.beginPath();
        bgCtx.moveTo(sx, bgH * 0.88);
        bgCtx.quadraticCurveTo((sx + ex) * 0.5, my, ex, bgH * 0.14);
        bgCtx.strokeStyle = a % 2 === 0 ? 'rgba(125,211,252,0.16)' : 'rgba(196,181,253,0.13)';
        bgCtx.stroke();
      }
    } else if (mode === 'blueprint' || mode === 'grid-rigid' || mode === 'chess-grid') {
      const gap = mode === 'chess-grid' ? 68 : 54;
      bgCtx.strokeStyle = bgDarkBlend > 0.5 ? 'rgba(125,211,252,0.06)' : 'rgba(29,29,31,0.06)';
      bgCtx.lineWidth = 1;
      for (let x = (t * 8) % gap; x < bgW; x += gap) {
        bgCtx.beginPath();
        bgCtx.moveTo(x, 0);
        bgCtx.lineTo(x, bgH);
        bgCtx.stroke();
      }
      for (let y = (t * 8) % gap; y < bgH; y += gap) {
        bgCtx.beginPath();
        bgCtx.moveTo(0, y);
        bgCtx.lineTo(bgW, y);
        bgCtx.stroke();
      }
    } else if (mode === 'horizon-cols') {
      bgCtx.lineWidth = 1;
      for (let c = 1; c < 12; c++) {
        const lx = (bgW / 12) * c;
        bgCtx.beginPath();
        bgCtx.moveTo(lx, 0);
        bgCtx.lineTo(lx, bgH);
        bgCtx.strokeStyle = `rgba(125,211,252,${(0.05 + Math.sin(t + c) * 0.02).toFixed(4)})`;
        bgCtx.stroke();
      }
    }

    /* Smooth morphing starfield / node cloud */
    const pts = [];
    for (let i = 0; i < bgNodes.length; i++) {
      const n = bgNodes[i];
      n.angle += n.speed;
      let tx;
      let ty;

      if (mode === 'finale' || mode === 'converge' || mode === 'pulse-core') {
        const pull = mode === 'finale' ? 0.52 : 0.68;
        const r = minD * n.radius * (pull + Math.sin(t + n.phase) * 0.06);
        tx = cx + Math.cos(n.angle * 1.6) * r;
        ty = cy + Math.sin(n.angle * 1.6) * r;
      } else if (mode === 'orbit-burst' || mode === 'react-ring') {
        const r = minD * (0.2 + n.radius * 0.62);
        tx = cx + Math.cos(n.angle * 2.1) * r * 1.3;
        ty = cy + Math.sin(n.angle * 2.1) * r * 0.8;
      } else if (mode === 'horizon-cols') {
        tx = ((i % 11) + 1) * (bgW / 12);
        ty = ((n.y + t * 0.02) % 1) * bgH;
      } else {
        tx = ((n.x + Math.sin(t * 0.15 + n.phase) * 0.03 + 1) % 1) * bgW;
        ty = ((n.y + Math.cos(t * 0.13 + n.phase) * 0.03 + 1) % 1) * bgH;
      }

      if (!n.init) {
        n.cx = tx;
        n.cy = ty;
        n.init = true;
      } else {
        n.cx += (tx - n.cx) * 0.055;
        n.cy += (ty - n.cy) * 0.055;
      }
      pts.push({ x: n.cx, y: n.cy, size: n.size, phase: n.phase });
    }

    const maxD = 128;
    bgCtx.lineWidth = 0.85;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const p2 = pts[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxD * maxD) {
          const a = (1 - Math.sqrt(d2) / maxD) * (bgDarkBlend > 0.5 ? 0.18 : 0.09);
          bgCtx.beginPath();
          bgCtx.moveTo(p1.x, p1.y);
          bgCtx.lineTo(p2.x, p2.y);
          bgCtx.strokeStyle = i % 2 === 0
            ? `rgba(125,211,252,${a.toFixed(3)})`
            : `rgba(196,181,253,${a.toFixed(3)})`;
          bgCtx.stroke();
        }
      }
    }

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const pulse = 0.5 + Math.sin(t * 2 + p.phase) * 0.45;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      bgCtx.fillStyle = bgDarkBlend > 0.5
        ? `rgba(125,211,252,${(pulse * 0.65).toFixed(3)})`
        : `rgba(41,151,255,${(pulse * 0.32).toFixed(3)})`;
      bgCtx.fill();
    }
  };

  /* =========================================================
     3. Interactive Live Demo Canvas Mount (7 Playable Slides)
     ========================================================= */
  const mountInteractiveDemo = (type, canvas, controlsEl) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    let w = 0;
    let h = 0;
    let raf = 0;

    const resize = () => {
      const r = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(260, r.width);
      h = Math.max(220, r.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const addBtn = (label, active, cb) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `demo-btn${active ? ' is-active' : ''}`;
      b.textContent = label;
      b.addEventListener('click', cb);
      controlsEl.appendChild(b);
    };

    /* Per-demo local state */
    const st = {
      /* Shakey */
      cols: 12, rows: 7, start: { c: 1, r: 5 }, goal: { c: 10, r: 1 },
      walls: new Set(['4,1', '4,2', '4,3', '4,4', '7,2', '7,3', '7,4', '7,5']),
      path: [], bot: 0,
      /* AlphaGo */
      gSize: 9,
      stones: [{ c: 2, r: 2, color: 'b' }, { c: 6, r: 2, color: 'w' }, { c: 6, r: 6, color: 'b' }, { c: 2, r: 6, color: 'w' }, { c: 4, r: 4, color: 'b' }, { c: 5, r: 3, color: 'w' }],
      nextColor: 'b',
      /* Transformer */
      tokens: ['七十年', '引擎', '读懂', '一句话', '让', '它', '完成'],
      activeTok: 5, autoTok: true,
      weights: [
        [0.44, 0.24, 0.1, 0.08, 0.04, 0.04, 0.06],
        [0.18, 0.44, 0.14, 0.08, 0.04, 0.08, 0.04],
        [0.05, 0.22, 0.3, 0.28, 0.05, 0.05, 0.05],
        [0.04, 0.1, 0.34, 0.35, 0.05, 0.06, 0.06],
        [0.05, 0.14, 0.12, 0.18, 0.22, 0.16, 0.13],
        [0.08, 0.46, 0.1, 0.08, 0.05, 0.15, 0.08],
        [0.06, 0.2, 0.15, 0.24, 0.08, 0.15, 0.12]
      ],
      /* ReAct */
      reactStep: 0, reactAuto: true,
      /* Functions */
      toolIdx: 0,
      tools: [
        { intent: '查证资料', fn: 'search()', json: '{ "tool": "search", "query": "MCP" }' },
        { intent: '整理日程', fn: 'calendar()', json: '{ "tool": "calendar", "action": "align" }' },
        { intent: '修改页面', fn: 'editFile()', json: '{ "tool": "edit", "file": "index.html" }' },
        { intent: '推送部署', fn: 'deploy()', json: '{ "tool": "git_push", "branch": "main" }' }
      ],
      /* MCP */
      mcpOn: true, mcpMorph: 1,
      /* Computer Use */
      curX: 0.25, curY: 0.3,
      /* Anatomy */
      organ: 0,
      organs: [
        { name: '推理大脑', desc: '理解隐含意图与逻辑推演', x: 0.5, y: 0.48 },
        { name: '分层记忆', desc: '长期偏好与跨日上下文延续', x: 0.2, y: 0.26 },
        { name: '规划中枢', desc: '拆解子步骤并动态追踪闭环', x: 0.8, y: 0.26 },
        { name: '标准工具', desc: '检索、编码、操作与部署之手', x: 0.2, y: 0.72 },
        { name: '克制边界', desc: '隐私专属，未知直说，做完即停', x: 0.8, y: 0.72 }
      ]
    };

    const solveAStar = () => {
      const key = (c, r) => `${c},${r}`;
      const open = [{ c: st.start.c, r: st.start.r, f: 0 }];
      const came = new Map();
      const g = new Map([[key(st.start.c, st.start.r), 0]]);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const cur = open.shift();
        if (cur.c === st.goal.c && cur.r === st.goal.r) {
          const p = [];
          let n = cur;
          while (n) {
            p.unshift({ c: n.c, r: n.r });
            n = came.get(key(n.c, n.r));
          }
          st.path = p;
          return;
        }
        for (const [dc, dr] of dirs) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          const nk = key(nc, nr);
          if (nc < 0 || nc >= st.cols || nr < 0 || nr >= st.rows || st.walls.has(nk)) continue;
          const ng = (g.get(key(cur.c, cur.r)) ?? Infinity) + 1;
          if (ng < (g.get(nk) ?? Infinity)) {
            came.set(nk, cur);
            g.set(nk, ng);
            open.push({ c: nc, r: nr, f: ng + Math.abs(nc - st.goal.c) + Math.abs(nr - st.goal.r) });
          }
        }
      }
      st.path = [];
    };

    if (type === 'shakey') solveAStar();

    const rebuildControls = () => {
      controlsEl.innerHTML = '';
      if (type === 'shakey') {
        addBtn('重置障碍', false, () => {
          st.walls = new Set(['4,1', '4,2', '4,3', '4,4', '7,2', '7,3', '7,4', '7,5']);
          solveAStar();
        });
        addBtn('清空障碍', false, () => {
          st.walls.clear();
          solveAStar();
        });
      } else if (type === 'alphago') {
        addBtn('重置棋盘', false, () => {
          st.stones = st.stones.slice(0, 6);
          st.nextColor = 'b';
        });
      } else if (type === 'react') {
        addBtn('手动步进', false, () => {
          st.reactAuto = false;
          st.reactStep = (st.reactStep + 1) % 3;
          rebuildControls();
        });
        addBtn(st.reactAuto ? '自动循环中' : '恢复自动', st.reactAuto, () => {
          st.reactAuto = true;
          rebuildControls();
        });
      } else if (type === 'functions') {
        st.tools.forEach((tool, i) => {
          addBtn(tool.intent, i === st.toolIdx, () => {
            st.toolIdx = i;
            rebuildControls();
          });
        });
      } else if (type === 'mcp') {
        addBtn('协议前：M×N 蛛网', !st.mcpOn, () => { st.mcpOn = false; rebuildControls(); });
        addBtn('MCP 后：通用总线', st.mcpOn, () => { st.mcpOn = true; rebuildControls(); });
      } else if (type === 'anatomy') {
        st.organs.forEach((o, i) => {
          addBtn(o.name, i === st.organ, () => { st.organ = i; rebuildControls(); });
        });
      }
    };
    rebuildControls();

    const onMove = (e) => {
      if (type !== 'transformer') return;
      const r = canvas.getBoundingClientRect();
      const padX = Math.max(48, w * 0.1);
      const gap = (w - padX * 2) / (st.tokens.length - 1);
      st.autoTok = false;
      st.activeTok = Math.max(0, Math.min(st.tokens.length - 1, Math.round((e.clientX - r.left - padX) / gap)));
    };
    const onLeave = () => { if (type === 'transformer') st.autoTok = true; };

    const onClick = (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;

      if (type === 'shakey') {
        const cell = Math.min((w - 64) / st.cols, (h - 66) / st.rows);
        const ox = (w - cell * st.cols) * 0.5;
        const oy = (h - cell * st.rows) * 0.5 - 8;
        const c = Math.floor((mx - ox) / cell);
        const row = Math.floor((my - oy) / cell);
        if (c >= 0 && c < st.cols && row >= 0 && row < st.rows) {
          if ((c === st.start.c && row === st.start.r) || (c === st.goal.c && row === st.goal.r)) return;
          const k = `${c},${row}`;
          if (st.walls.has(k)) st.walls.delete(k);
          else st.walls.add(k);
          solveAStar();
        }
      } else if (type === 'alphago') {
        const size = Math.min(w, h) - 68;
        const step = size / (st.gSize - 1);
        const ox = (w - size) * 0.5;
        const oy = (h - size) * 0.5 - 6;
        const c = Math.round((mx - ox) / step);
        const row = Math.round((my - oy) / step);
        if (c >= 0 && c < st.gSize && row >= 0 && row < st.gSize) {
          if (!st.stones.some((s) => s.c === c && s.r === row)) {
            st.stones.push({ c, r: row, color: st.nextColor });
            st.nextColor = st.nextColor === 'b' ? 'w' : 'b';
          }
        }
      } else if (type === 'anatomy') {
        st.organs.forEach((o, i) => {
          const dx = mx - o.x * w;
          const dy = my - o.y * h;
          if (dx * dx + dy * dy < 42 * 42) {
            st.organ = i;
            rebuildControls();
          }
        });
      }
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);
    window.addEventListener('resize', resize);

    const draw = (time) => {
      const t = time * 0.001;
      ctx.clearRect(0, 0, w, h);

      if (type === 'shakey') {
        const cell = Math.min((w - 64) / st.cols, (h - 66) / st.rows);
        const ox = (w - cell * st.cols) * 0.5;
        const oy = (h - cell * st.rows) * 0.5 - 8;

        for (let r = 0; r < st.rows; r++) {
          for (let c = 0; c < st.cols; c++) {
            const x = ox + c * cell;
            const y = oy + r * cell;
            const wall = st.walls.has(`${c},${r}`);
            ctx.fillStyle = wall ? 'rgba(196,181,253,0.28)' : 'rgba(255,255,255,0.035)';
            ctx.strokeStyle = wall ? 'rgba(196,181,253,0.68)' : 'rgba(255,255,255,0.09)';
            ctx.beginPath();
            drawRoundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 6);
            ctx.fill();
            ctx.stroke();
          }
        }
        if (st.path.length > 1) {
          ctx.beginPath();
          st.path.forEach((p, i) => {
            const px = ox + (p.c + 0.5) * cell;
            const py = oy + (p.r + 0.5) * cell;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 3;
          ctx.stroke();

          st.bot = (st.bot + 0.03) % (st.path.length - 1);
          const seg = Math.floor(st.bot);
          const f = st.bot - seg;
          const p1 = st.path[seg];
          const p2 = st.path[seg + 1] || p1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ox + (p1.c + (p2.c - p1.c) * f + 0.5) * cell, oy + (p1.r + (p2.r - p1.r) * f + 0.5) * cell, cell * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(ox + (st.start.c + 0.5) * cell, oy + (st.start.r + 0.5) * cell, cell * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ox + (st.goal.c + 0.5) * cell, oy + (st.goal.r + 0.5) * cell, cell * 0.28 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(245,245,247,0.72)';
        ctx.font = '600 12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.path.length ? `最优规划步数：${st.path.length - 1} 步` : '通路被封堵，请点击障碍移除', w * 0.5, h - 14);
      } else if (type === 'alphago') {
        const size = Math.min(w, h) - 68;
        const step = size / (st.gSize - 1);
        const ox = (w - size) * 0.5;
        const oy = (h - size) * 0.5 - 6;

        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1;
        for (let i = 0; i < st.gSize; i++) {
          ctx.beginPath();
          ctx.moveTo(ox + i * step, oy);
          ctx.lineTo(ox + i * step, oy + size);
          ctx.moveTo(ox, oy + i * step);
          ctx.lineTo(ox + size, oy + i * step);
          ctx.stroke();
        }
        [{ c: 4, r: 2, p: 0.9 }, { c: 3, r: 5, p: 0.72 }, { c: 7, r: 4, p: 0.6 }].forEach((cand, i) => {
          if (st.stones.some((s) => s.c === cand.c && s.r === cand.r)) return;
          const hx = ox + cand.c * step;
          const hy = oy + cand.r * step;
          const rad = step * (0.5 + Math.sin(t * 2.5 + i) * 0.1);
          const g = ctx.createRadialGradient(hx, hy, 2, hx, hy, rad);
          g.addColorStop(0, `rgba(125,211,252,${(cand.p * 0.68).toFixed(2)})`);
          g.addColorStop(1, 'rgba(196,181,253,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(hx, hy, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        st.stones.forEach((s, i) => {
          ctx.beginPath();
          ctx.arc(ox + s.c * step, oy + s.r * step, step * 0.36, 0, Math.PI * 2);
          ctx.fillStyle = s.color === 'b' ? '#161822' : '#eef2fa';
          ctx.fill();
          ctx.strokeStyle = i === st.stones.length - 1 ? '#7dd3fc' : 'rgba(255,255,255,0.38)';
          ctx.lineWidth = i === st.stones.length - 1 ? 2.2 : 1.2;
          ctx.stroke();
        });
      } else if (type === 'transformer') {
        if (st.autoTok) st.activeTok = Math.floor(t * 0.65) % st.tokens.length;
        const n = st.tokens.length;
        const topY = h * 0.25;
        const botY = h * 0.75;
        const padX = Math.max(48, w * 0.1);
        const gap = (w - padX * 2) / (n - 1);
        const sx = padX + st.activeTok * gap;
        const wts = st.weights[st.activeTok];

        for (let j = 0; j < n; j++) {
          const dx = padX + j * gap;
          const wt = wts[j];
          const g = ctx.createLinearGradient(sx, topY, dx, botY);
          g.addColorStop(0, `rgba(125,211,252,${Math.min(1, wt * 2.3).toFixed(2)})`);
          g.addColorStop(1, `rgba(196,181,253,${Math.min(1, wt * 2.1).toFixed(2)})`);
          ctx.beginPath();
          ctx.moveTo(sx, topY + 18);
          ctx.bezierCurveTo(sx, h * 0.5, dx, h * 0.5, dx, botY - 18);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.2 + wt * 11;
          ctx.stroke();
        }
        st.tokens.forEach((tok, idx) => {
          const x = padX + idx * gap;
          [topY, botY].forEach((y, row) => {
            const hl = row === 0 ? idx === st.activeTok : wts[idx] > 0.2;
            ctx.fillStyle = hl ? 'rgba(41,151,255,0.24)' : 'rgba(255,255,255,0.06)';
            ctx.strokeStyle = hl ? '#7dd3fc' : 'rgba(255,255,255,0.16)';
            ctx.lineWidth = hl ? 1.8 : 1;
            ctx.beginPath();
            drawRoundRect(ctx, x - 32, y - 15, 64, 30, 15);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = hl ? '#ffffff' : 'rgba(245,245,247,0.75)';
            ctx.font = '600 13px -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tok, x, y);
          });
        });
        ctx.textBaseline = 'alphabetic';
      } else if (type === 'react') {
        if (st.reactAuto) st.reactStep = Math.floor(t * 0.55) % 3;
        const cx = w * 0.5;
        const cy = h * 0.46;
        const R = Math.min(w, h) * 0.28;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, R, t * 1.4, t * 1.4 + 1.3);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        const labels = ['Thought 思考', 'Action 行动', 'Observation 观察'];
        [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6].forEach((a, i) => {
          const nx = cx + Math.cos(a) * R;
          const ny = cy + Math.sin(a) * R;
          const act = i === st.reactStep;
          ctx.fillStyle = act ? '#122640' : '#0c101a';
          ctx.strokeStyle = act ? '#7dd3fc' : 'rgba(255,255,255,0.24)';
          ctx.lineWidth = act ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.arc(nx, ny, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = act ? '#ffffff' : 'rgba(245,245,247,0.72)';
          ctx.font = '700 13px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(['思考', '行动', '观察'][i], nx, ny);
        });
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '600 14px -apple-system, sans-serif';
        ctx.fillText(labels[st.reactStep], cx, h - 18);
      } else if (type === 'functions') {
        const lx = w * 0.18;
        const mx = w * 0.46;
        const rx = w * 0.8;
        const cy = h * 0.46;
        const cur = st.tools[st.toolIdx];

        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        drawRoundRect(ctx, lx - 54, cy - 22, 108, 44, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(41,151,255,0.2)';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, cy, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(lx + 54, cy);
        ctx.lineTo(mx - 36, cy);
        ctx.strokeStyle = '#7dd3fc';
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.fillText(cur.intent, lx, cy);
        ctx.fillText('JSON 核', mx, cy);

        st.tools.forEach((tool, i) => {
          const ty = h * (0.18 + i * 0.19);
          const act = i === st.toolIdx;
          ctx.beginPath();
          ctx.moveTo(mx + 36, cy);
          ctx.bezierCurveTo(mx + 90, cy, rx - 100, ty, rx - 58, ty);
          ctx.strokeStyle = act ? '#7dd3fc' : 'rgba(255,255,255,0.14)';
          ctx.lineWidth = act ? 2.8 : 1;
          ctx.stroke();

          ctx.fillStyle = act ? 'rgba(125,211,252,0.2)' : 'rgba(255,255,255,0.05)';
          ctx.strokeStyle = act ? '#c4b5fd' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = act ? 1.8 : 1;
          ctx.beginPath();
          drawRoundRect(ctx, rx - 58, ty - 16, 116, 32, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = act ? '#ffffff' : 'rgba(245,245,247,0.68)';
          ctx.font = '600 12.5px monospace';
          ctx.fillText(tool.fn, rx, ty);
        });
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '600 13px monospace';
        ctx.fillText(cur.json, w * 0.5, h - 16);
      } else if (type === 'mcp') {
        st.mcpMorph += ((st.mcpOn ? 1 : 0) - st.mcpMorph) * 0.08;
        const lx = w * 0.16;
        const rx = w * 0.84;
        const mx = w * 0.5;
        const cy = h * 0.48;
        const lPts = [0, 1, 2, 3].map((i) => ({ x: lx, y: h * (0.2 + i * 0.19) }));
        const rPts = [0, 1, 2, 3, 4].map((i) => ({ x: rx, y: h * (0.15 + i * 0.165) }));

        if (st.mcpMorph < 0.98) {
          ctx.strokeStyle = `rgba(255,130,150,${((1 - st.mcpMorph) * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          lPts.forEach((lp) => rPts.forEach((rp) => {
            ctx.beginPath();
            ctx.moveTo(lp.x + 32, lp.y);
            ctx.lineTo(rp.x - 32, rp.y);
            ctx.stroke();
          }));
        }
        if (st.mcpMorph > 0.02) {
          ctx.strokeStyle = `rgba(125,211,252,${(st.mcpMorph * 0.8).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          lPts.forEach((lp) => {
            ctx.beginPath();
            ctx.moveTo(lp.x + 32, lp.y);
            ctx.quadraticCurveTo(mx - 60, lp.y, mx - 42, cy);
            ctx.stroke();
          });
          ctx.strokeStyle = `rgba(196,181,253,${(st.mcpMorph * 0.8).toFixed(3)})`;
          rPts.forEach((rp) => {
            ctx.beginPath();
            ctx.moveTo(mx + 42, cy);
            ctx.quadraticCurveTo(mx + 60, rp.y, rp.x - 32, rp.y);
            ctx.stroke();
          });
          ctx.fillStyle = `rgba(14,24,42,${st.mcpMorph.toFixed(2)})`;
          ctx.strokeStyle = `rgba(125,211,252,${st.mcpMorph.toFixed(2)})`;
          ctx.beginPath();
          drawRoundRect(ctx, mx - 42, cy - 26, 84, 52, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${st.mcpMorph.toFixed(2)})`;
          ctx.font = '700 15px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('MCP', mx, cy);
        }
        ctx.font = '600 12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ['助手 A', '助手 B', '助手 C', '助手 D'].forEach((lbl, i) => {
          const p = lPts[i];
          ctx.fillStyle = 'rgba(255,255,255,0.07)';
          ctx.strokeStyle = 'rgba(125,211,252,0.5)';
          ctx.beginPath();
          drawRoundRect(ctx, p.x - 32, p.y - 14, 64, 28, 14);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lbl, p.x, p.y);
        });
        ['代码库', '浏览器', '日历', '文档', '终端'].forEach((lbl, i) => {
          const p = rPts[i];
          ctx.fillStyle = 'rgba(255,255,255,0.07)';
          ctx.strokeStyle = 'rgba(196,181,253,0.5)';
          ctx.beginPath();
          drawRoundRect(ctx, p.x - 32, p.y - 14, 64, 28, 14);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lbl, p.x, p.y);
        });
        ctx.textBaseline = 'alphabetic';
      } else if (type === 'computer') {
        const winW = Math.min(w * 0.72, 620);
        const winH = h * 0.68;
        const wx = (w - winW) * 0.5;
        const wy = (h - winH) * 0.5 - 8;
        ctx.fillStyle = '#0e1320';
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        drawRoundRect(ctx, wx, wy, winW, winH, 16);
        ctx.fill();
        ctx.stroke();

        const boxes = [
          { x: wx + 24, y: wy + 38, bw: winW - 48, bh: 34, label: '视觉定位：搜索输入框' },
          { x: wx + 24, y: wy + 88, bw: winW * 0.46, bh: 62, label: '读取界面：提取关键内容' },
          { x: wx + winW - 122, y: wy + winH - 52, bw: 98, bh: 32, label: '点击确认：交付结果' }
        ];
        const step = Math.floor(t * 0.55) % boxes.length;
        const active = boxes[step];

        boxes.forEach((b, i) => {
          ctx.fillStyle = i === step ? 'rgba(41,151,255,0.2)' : 'rgba(255,255,255,0.04)';
          ctx.strokeStyle = i === step ? '#7dd3fc' : 'rgba(255,255,255,0.12)';
          ctx.lineWidth = i === step ? 2 : 1;
          ctx.beginPath();
          drawRoundRect(ctx, b.x, b.y, b.bw, b.bh, 9);
          ctx.fill();
          ctx.stroke();
        });

        st.curX += ((active.x + active.bw * 0.5) / w - st.curX) * 0.08;
        st.curY += ((active.y + active.bh * 0.5) / h - st.curY) * 0.08;
        const px = st.curX * w;
        const py = st.curY * h;

        const scanY = wy + 24 + ((t * 64) % (winH - 34));
        ctx.strokeStyle = 'rgba(125,211,252,0.28)';
        ctx.beginPath();
        ctx.moveTo(wx + 8, scanY);
        ctx.lineTo(wx + winW - 8, scanY);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 14, py + 10);
        ctx.lineTo(px + 6, py + 12);
        ctx.lineTo(px + 3, py + 18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#7dd3fc';
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(active.label, w * 0.5, h - 14);
      } else if (type === 'anatomy') {
        const pts = st.organs.map((o) => ({ ...o, px: o.x * w, py: o.y * h }));
        const c = pts[0];
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i];
          const hl = st.organ === 0 || st.organ === i;
          ctx.strokeStyle = hl ? 'rgba(125,211,252,0.72)' : 'rgba(255,255,255,0.14)';
          ctx.lineWidth = hl ? 2.4 : 1;
          ctx.beginPath();
          ctx.moveTo(c.px, c.py);
          ctx.lineTo(p.px, p.py);
          ctx.stroke();
        }
        pts.forEach((p, i) => {
          const sel = i === st.organ;
          const rad = i === 0 ? 40 : 34;
          ctx.fillStyle = sel ? 'rgba(41,151,255,0.26)' : '#0f1422';
          ctx.strokeStyle = sel ? '#7dd3fc' : 'rgba(255,255,255,0.24)';
          ctx.lineWidth = sel ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.arc(p.px, p.py, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 13px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.name, p.px, p.py);
        });
        ctx.textBaseline = 'alphabetic';
        const cur = st.organs[st.organ];
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.fillText(`${cur.name}：${cur.desc}`, w * 0.5, h - 14);
      }

      if (!reducedMotion) raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
    };
  };

  /* =========================================================
     4. Slide Renderer + Seamless Transitions + 50-Slide Grid
     ========================================================= */
  const pad2 = (n) => String(n).padStart(2, '0');

  const createSlideDOM = (s) => {
    const frame = document.createElement('div');
    frame.className = 'slide-frame';

    if (s.layout === 'hero' || s.layout === 'chapter' || s.layout === 'hero-text') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <h1 class="s-display s-metal stagger-2">${s.title}</h1>
        <p class="s-subtitle stagger-3">${s.subtitle || ''}</p>
        ${s.note ? `<p class="s-note stagger-4">${s.note}</p>` : ''}
      `;
    } else if (s.layout === 'statement' || s.layout === 'yukino-birth') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <h1 class="s-display stagger-2">
          <span class="s-metal">${s.title}</span><br>
          <span class="s-gradient-text">${s.highlight || ''}</span>
        </h1>
        <p class="s-subtitle stagger-3">${s.subtitle || ''}</p>
      `;
    } else if (s.layout === 'split') {
      frame.innerHTML = `
        <div class="layout-split">
          <div class="split-num stagger-1">${s.bigNum}</div>
          <div class="split-copy">
            <p class="s-kicker stagger-1">${s.kicker}</p>
            <h1 class="s-display s-metal stagger-2">${s.title}</h1>
            <p class="s-subtitle stagger-3">${s.subtitle || ''}</p>
          </div>
        </div>
      `;
    } else if (s.layout === 'quote') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <div class="quote-box stagger-2">
          <p class="quote-text">${s.quote}</p>
        </div>
        <p class="s-subtitle stagger-3">${s.subtitle || ''}</p>
      `;
    } else if (s.layout === 'contrast') {
      frame.innerHTML = `
        <div class="contrast-wrap">
          <p class="s-kicker stagger-1">${s.kicker}</p>
          <h1 class="s-display s-metal stagger-2" style="font-size:clamp(28px,4vw,48px)">${s.title}</h1>
          <div class="contrast-grid stagger-3">
            <article class="contrast-card">
              <div class="contrast-head"><h3>${s.leftTitle}</h3><span class="contrast-tag">${s.leftTag}</span></div>
              <ul class="contrast-list">${s.leftItems.map((i) => `<li>${i}</li>`).join('')}</ul>
            </article>
            <article class="contrast-card is-accent">
              <div class="contrast-head"><h3>${s.rightTitle}</h3><span class="contrast-tag">${s.rightTag}</span></div>
              <ul class="contrast-list">${s.rightItems.map((i) => `<li>${i}</li>`).join('')}</ul>
            </article>
          </div>
        </div>
      `;
    } else if (s.layout === 'formula') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <h1 class="s-display s-metal stagger-2" style="font-size:clamp(30px,4.2vw,54px)">${s.title}</h1>
        <div class="formula-chain stagger-3">
          ${s.steps.map((step, i) => `<span class="formula-pill">${step}</span>${i < s.steps.length - 1 ? '<span class="formula-arrow" aria-hidden="true">→</span>' : ''}`).join('')}
        </div>
        <p class="s-subtitle stagger-4">${s.subtitle || ''}</p>
      `;
    } else if (s.layout === 'pillars') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <h1 class="s-display s-gradient-text stagger-2">${s.title}</h1>
        <div class="pillars-grid stagger-3">
          ${s.items.map((it) => `<article class="pillar-card"><h3>${it.label}</h3><p>${it.text}</p></article>`).join('')}
        </div>
        <p class="s-note stagger-4">${s.note || ''}</p>
      `;
    } else if (s.layout === 'interactive') {
      frame.innerHTML = `
        <div class="interactive-wrap">
          <div class="interactive-head stagger-1">
            <p class="s-kicker">${s.kicker}</p>
            <h1 class="s-display s-metal">${s.title}</h1>
            <p class="s-subtitle">${s.subtitle || ''}</p>
          </div>
          <div class="interactive-box stagger-2">
            <canvas class="interactive-canvas"></canvas>
          </div>
          <div class="interactive-controls stagger-3"></div>
        </div>
      `;
    } else if (s.layout === 'end') {
      frame.innerHTML = `
        <p class="s-kicker stagger-1">${s.kicker}</p>
        <h1 class="s-display s-gradient-text stagger-2">${s.title}</h1>
        <div class="end-lines stagger-3">${s.lines.map((l) => `<p>${l}</p>`).join('')}</div>
        <div class="end-actions stagger-4">
          <button type="button" class="dock-btn dock-btn-primary" data-restart>↺ 从第 1 页重播</button>
        </div>
        <p class="end-footer stagger-4">${s.footer}</p>
      `;
      const restart = frame.querySelector('[data-restart]');
      if (restart) restart.addEventListener('click', () => goTo(0));
    }

    return frame;
  };

  const goTo = (target, dirOverride) => {
    const nextIdx = Math.max(0, Math.min(slides.length - 1, target));
    if (nextIdx === current && slideStage.children.length > 0) return;

    const dir = dirOverride || (nextIdx >= current ? 'next' : 'prev');

    if (!userTouchedAudio && !audio.playing && current === 0 && nextIdx === 1) {
      syncAudioUI(audio.toggle());
    } else if (slideStage.children.length > 0) {
      audio.playTransition();
    }

    if (activeInteractiveCleanup) {
      activeInteractiveCleanup();
      activeInteractiveCleanup = null;
    }

    const oldFrame = slideStage.querySelector('.slide-frame:not(.exit-next):not(.exit-prev)');
    if (oldFrame) {
      if (reducedMotion) {
        oldFrame.remove();
      } else {
        oldFrame.classList.remove('enter-next', 'enter-prev');
        oldFrame.classList.add(dir === 'next' ? 'exit-next' : 'exit-prev');
        window.setTimeout(() => oldFrame.remove(), 380);
      }
    }

    current = nextIdx;
    const s = slides[current];

    document.body.classList.toggle('theme-dark', s.theme === 'dark');
    document.body.classList.toggle('theme-light', s.theme === 'light');

    const newFrame = createSlideDOM(s);
    if (!reducedMotion && slideStage.children.length > 0) {
      newFrame.classList.add(dir === 'next' ? 'enter-next' : 'enter-prev');
    }
    slideStage.appendChild(newFrame);

    if (s.layout === 'interactive') {
      const c = newFrame.querySelector('.interactive-canvas');
      const ctrl = newFrame.querySelector('.interactive-controls');
      if (c && ctrl) {
        activeInteractiveCleanup = mountInteractiveDemo(s.visual, c, ctrl);
      }
    }

    /* Update HUD & Progress */
    topAct.textContent = s.act;
    topEra.textContent = s.era;
    dockCounter.textContent = `${pad2(current + 1)} / ${pad2(slides.length)}`;
    const pct = ((current + 1) / slides.length) * 100;
    progressFill.style.width = `${pct}%`;
    progressRail.setAttribute('aria-valuenow', String(current + 1));

    btnPrev.disabled = current === 0;
    edgePrev.disabled = current === 0;
    btnNext.disabled = current === slides.length - 1;
    edgeNext.disabled = current === slides.length - 1;
    btnNextText.textContent = current === 0 ? '开始放映' : (current === slides.length - 1 ? '放映结束' : '下一页');

    audio.setAct(getActIndex(current));

    Array.from(overviewGrid.children).forEach((card, i) => {
      card.classList.toggle('is-current', i === current);
    });
  };

  /* Build 50-Slide Overview Grid */
  slides.forEach((s, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `thumb-card${s.theme === 'light' ? ' is-light-thumb' : ''}`;
    card.innerHTML = `
      <div class="thumb-top"><span>${pad2(i + 1)}</span><span>${s.era}</span></div>
      <div class="thumb-title">${s.title}${s.highlight ? ' ' + s.highlight : ''}</div>
    `;
    card.addEventListener('click', () => {
      closeOverview();
      goTo(i);
    });
    overviewGrid.appendChild(card);
  });

  const openOverview = () => {
    overviewModal.hidden = false;
    btnGrid.setAttribute('aria-expanded', 'true');
  };

  const closeOverview = () => {
    overviewModal.hidden = true;
    btnGrid.setAttribute('aria-expanded', 'false');
  };

  const toggleAutoplay = () => {
    isAutoplaying = !isAutoplaying;
    btnAutoplay.classList.toggle('is-active', isAutoplaying);
    btnAutoplay.setAttribute('aria-pressed', String(isAutoplaying));
    autoplayLabel.textContent = isAutoplaying ? '暂停放映' : '自动放映';

    window.clearInterval(autoplayTimer);
    if (isAutoplaying) {
      autoplayTimer = window.setInterval(() => {
        if (current < slides.length - 1) goTo(current + 1, 'next');
        else toggleAutoplay();
      }, 5200);
    }
  };

  /* Controls & Interactions */
  btnHome.addEventListener('click', () => goTo(0));
  btnPrev.addEventListener('click', () => goTo(current - 1, 'prev'));
  edgePrev.addEventListener('click', () => goTo(current - 1, 'prev'));
  btnNext.addEventListener('click', () => goTo(current + 1, 'next'));
  edgeNext.addEventListener('click', () => goTo(current + 1, 'next'));
  btnAutoplay.addEventListener('click', toggleAutoplay);
  btnGrid.addEventListener('click', () => (overviewModal.hidden ? openOverview() : closeOverview()));
  btnGridClose.addEventListener('click', closeOverview);

  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  /* Click/scrub progress rail to jump to any of the 50 slides */
  progressRail.addEventListener('click', (e) => {
    const r = progressRail.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const idx = Math.min(slides.length - 1, Math.floor(ratio * slides.length));
    goTo(idx);
  });

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overviewModal.hidden) {
      closeOverview();
      return;
    }
    if (e.key === 'g' || e.key === 'G') {
      overviewModal.hidden ? openOverview() : closeOverview();
      return;
    }
    if (!overviewModal.hidden) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') {
      if (e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        goTo(current + 1, 'next');
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goTo(current - 1, 'prev');
    } else if (e.key === 'Home') {
      goTo(0, 'prev');
    } else if (e.key === 'End') {
      goTo(slides.length - 1, 'next');
    } else if (e.key === 'a' || e.key === 'A') {
      toggleAutoplay();
    } else if (e.key === 'm' || e.key === 'M') {
      userTouchedAudio = true;
      syncAudioUI(audio.toggle());
    } else if (e.key === 'f' || e.key === 'F') {
      btnFullscreen.click();
    }
  });

  /* Smooth debounced mouse wheel slide navigation */
  let lastWheel = 0;
  deckViewport.addEventListener('wheel', (e) => {
    if (!overviewModal.hidden) return;
    const now = Date.now();
    if (now - lastWheel < 480) return;
    if (Math.abs(e.deltaY) > 22 || Math.abs(e.deltaX) > 22) {
      lastWheel = now;
      const forward = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY > 0 : e.deltaX > 0;
      goTo(current + (forward ? 1 : -1), forward ? 'next' : 'prev');
    }
  }, { passive: true });

  /* Touch swipe navigation */
  let tsX = 0;
  let tsY = 0;
  deckViewport.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    tsX = e.touches[0].clientX;
    tsY = e.touches[0].clientY;
  }, { passive: true });

  deckViewport.addEventListener('touchend', (e) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - tsX;
    const dy = e.changedTouches[0].clientY - tsY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      goTo(current + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
    }
  }, { passive: true });

  /* Start background canvas loop & initial slide */
  resizeBg();
  window.addEventListener('resize', resizeBg, { passive: true });
  goTo(0);

  let bgRaf = 0;
  const bgLoop = (time) => {
    renderBg(time);
    if (!reducedMotion) bgRaf = window.requestAnimationFrame(bgLoop);
  };
  bgRaf = window.requestAnimationFrame(bgLoop);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && bgRaf) {
      window.cancelAnimationFrame(bgRaf);
      bgRaf = 0;
    } else if (!document.hidden && !reducedMotion && !bgRaf) {
      bgRaf = window.requestAnimationFrame(bgLoop);
    }
  });
})();
