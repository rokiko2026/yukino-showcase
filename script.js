(() => {
  'use strict';

  const spreads = window.BOOK_SPREADS || [];
  if (spreads.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* DOM references */
  const hudStatus = document.getElementById('hud-status');
  const btnHome = document.getElementById('btn-home');
  const btnToc = document.getElementById('btn-toc');
  const btnTocClose = document.getElementById('btn-toc-close');
  const tocDrawer = document.getElementById('toc-drawer');
  const tocList = document.getElementById('toc-list');
  const btnAudio = document.getElementById('btn-audio');
  const audioLabel = document.getElementById('audio-label');

  const leftEra = document.getElementById('left-era');
  const leftPageNum = document.getElementById('left-page-num');
  const rightChapter = document.getElementById('right-chapter');
  const rightReadtime = document.getElementById('right-readtime');
  const rightPageNum = document.getElementById('right-page-num');
  const demoTitle = document.getElementById('demo-title');
  const demoHint = document.getElementById('demo-hint');
  const demoControls = document.getElementById('demo-controls');
  const demoViewport = document.getElementById('demo-viewport');
  const canvas = document.getElementById('demo-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  /* Safe roundRect polyfill for older canvas contexts */
  const drawRoundRect = (c, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    if (typeof c.roundRect === 'function') {
      c.roundRect(x, y, w, h, radius);
      return;
    }
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  };

  const readingScroll = document.getElementById('reading-scroll');
  const readingFill = document.getElementById('reading-progress-fill');
  const articleTitle = document.getElementById('article-title');
  const articleSubtitle = document.getElementById('article-subtitle');
  const articleBody = document.getElementById('article-body');
  const articleEndCta = document.getElementById('article-end-cta');

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnNextLabel = document.getElementById('btn-next-label');
  const cornerPrev = document.getElementById('corner-prev');
  const cornerNext = document.getElementById('corner-next');
  const spreadDots = document.getElementById('spread-dots');
  const flipLayer = document.getElementById('flip-layer');
  const bookShell = document.getElementById('book-shell');

  let currentIndex = 0;
  let isFlipping = false;

  /* =========================================================
     1. Web Audio API Generative Ambient Score + Page Turn SFX
     ========================================================= */
  class AmbientScore {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.padGain = null;
      this.padOscs = [];
      this.delayNode = null;
      this.isPlaying = false;
      this.noteTimer = null;
      this.currentChord = spreads[0].chord;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(this.ctx.destination);

      /* Ethereal delay bus for crystalline piano plucks */
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.42;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.36;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(this.delayNode);
      delayFilter.connect(this.master);

      /* Warm glass-pad chord drone */
      const padFilter = this.ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 680;
      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = 0.14;
      padFilter.connect(this.padGain);
      this.padGain.connect(this.master);

      for (let i = 0; i < 3; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = (this.currentChord[i] || 220) * 0.5;
        osc.detune.value = (i - 1) * 5;
        osc.connect(padFilter);
        osc.start();
        this.padOscs.push(osc);
      }
    }

    setChord(chord) {
      this.currentChord = chord;
      if (!this.ctx || !this.padOscs.length) return;
      const now = this.ctx.currentTime;
      this.padOscs.forEach((osc, i) => {
        const freq = (chord[i] || chord[0]) * 0.5;
        osc.frequency.setTargetAtTime(freq, now, 0.9);
      });
    }

    scheduleNote() {
      if (!this.isPlaying || !this.ctx) return;
      const chord = this.currentChord;
      const baseFreq = chord[Math.floor(Math.random() * chord.length)];
      const octave = Math.random() > 0.45 ? 2 : 1;
      const freq = baseFreq * octave;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

      osc.connect(gain);
      gain.connect(this.master);
      gain.connect(this.delayNode);
      osc.start(now);
      osc.stop(now + 2.9);

      const nextDelay = 1500 + Math.random() * 1900;
      this.noteTimer = window.setTimeout(() => this.scheduleNote(), nextDelay);
    }

    playPageTurn() {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const duration = 0.24;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.8;
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    }

    toggle() {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      if (this.isPlaying) {
        this.isPlaying = false;
        window.clearTimeout(this.noteTimer);
        this.master.gain.setTargetAtTime(0.0001, now, 0.25);
      } else {
        this.isPlaying = true;
        this.master.gain.setTargetAtTime(0.42, now, 0.5);
        this.setChord(spreads[currentIndex].chord);
        this.scheduleNote();
      }
      return this.isPlaying;
    }
  }

  const score = new AmbientScore();
  let userTouchedAudio = false;

  const syncAudioButton = (playing) => {
    btnAudio.classList.toggle('is-playing', playing);
    btnAudio.setAttribute('aria-pressed', String(playing));
    audioLabel.textContent = playing ? '原声：开' : '原声：关';
  };

  btnAudio.addEventListener('click', () => {
    userTouchedAudio = true;
    const playing = score.toggle();
    syncAudioButton(playing);
  });

  /* =========================================================
     2. Interactive Canvas Demo Engine (10 Custom Live Scenes)
     ========================================================= */
  let cw = 0;
  let ch = 0;
  let dpr = 1;
  let pointer = { x: 0.5, y: 0.5, active: false };

  const resizeCanvas = () => {
    if (!ctx || !demoViewport) return;
    const rect = demoViewport.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(240, rect.width);
    ch = Math.max(220, rect.height);
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /* Scene-specific interactive states */
  const demoState = {
    /* Shakey A* grid (11 x 8) */
    shakey: {
      cols: 11,
      rows: 8,
      start: { c: 1, r: 6 },
      goal: { c: 9, r: 1 },
      walls: new Set(['3,1', '3,2', '3,3', '3,4', '6,3', '6,4', '6,5', '6,6', '7,3']),
      path: [],
      botProgress: 0
    },
    /* AlphaGo 9x9 board */
    alphago: {
      size: 9,
      stones: [
        { c: 2, r: 2, color: 'b' },
        { c: 6, r: 2, color: 'w' },
        { c: 6, r: 6, color: 'b' },
        { c: 2, r: 6, color: 'w' },
        { c: 4, r: 4, color: 'b' },
        { c: 5, r: 3, color: 'w' }
      ],
      nextColor: 'b',
      lastPulse: 0
    },
    /* Transformer Attention */
    transformer: {
      tokens: ['七十年', '引擎', '读懂', '一句话', '让', '它', '完成'],
      activeToken: 5,
      auto: true,
      weights: [
        [0.45, 0.25, 0.1, 0.06, 0.04, 0.04, 0.06],
        [0.2, 0.42, 0.14, 0.08, 0.04, 0.08, 0.04],
        [0.05, 0.22, 0.3, 0.28, 0.05, 0.05, 0.05],
        [0.04, 0.1, 0.34, 0.35, 0.05, 0.06, 0.06],
        [0.05, 0.14, 0.12, 0.18, 0.22, 0.16, 0.13],
        [0.08, 0.44, 0.1, 0.08, 0.06, 0.16, 0.08],
        [0.06, 0.2, 0.15, 0.24, 0.08, 0.15, 0.12]
      ]
    },
    /* ReAct loop */
    react: {
      step: 0,
      auto: true,
      timer: 0,
      labels: [
        { title: 'Thought · 思考', desc: '识别需求缺口，制定检索策略' },
        { title: 'Action · 行动', desc: '调用外部工具获取实时依据' },
        { title: 'Observation · 观察', desc: '读取反馈结果，验证或自纠' }
      ]
    },
    /* Function Calling */
    functions: {
      activeTool: 0,
      pulse: 0,
      tools: [
        { name: 'search()', intent: '查证资料', json: '{ "tool": "search", "q": "MCP spec" }' },
        { name: 'calendar()', intent: '整理日程', json: '{ "tool": "calendar", "action": "align" }' },
        { name: 'editFile()', intent: '修改网页', json: '{ "tool": "edit", "target": "index.html" }' },
        { name: 'deploy()', intent: '推送上线', json: '{ "tool": "git_push", "branch": "main" }' }
      ]
    },
    /* MCP protocol morph */
    mcp: {
      enabled: true,
      morph: 1
    },
    /* Computer Use */
    computer: {
      step: 0,
      cx: 0.25,
      cy: 0.28
    },
    /* Agent Anatomy */
    anatomy: {
      selected: 0,
      nodes: [
        { name: '推理大脑', desc: '理解隐含意图与逻辑推演', x: 0.5, y: 0.48 },
        { name: '分层记忆', desc: '长期偏好与跨日上下文延续', x: 0.22, y: 0.25 },
        { name: '规划中枢', desc: '拆解子步骤并动态追踪闭环', x: 0.78, y: 0.25 },
        { name: '标准工具', desc: '检索、编码、操作与部署之手', x: 0.22, y: 0.74 },
        { name: '克制边界', desc: '隐私专属，未知直说，做完即停', x: 0.78, y: 0.74 }
      ]
    },
    /* Finale converging stars */
    finaleStars: Array.from({ length: 96 }, (_, i) => ({
      angle: (i / 96) * Math.PI * 2,
      dist: 0.22 + ((i * 29) % 100) / 110,
      speed: 0.004 + (i % 5) * 0.0014,
      size: 1 + (i % 3) * 0.6
    }))
  };

  /* Compute A* path for Shakey */
  const computeAStar = () => {
    const s = demoState.shakey;
    const key = (c, r) => `${c},${r}`;
    const open = [{ c: s.start.c, r: s.start.r, g: 0, f: 0 }];
    const came = new Map();
    const gScore = new Map([[key(s.start.c, s.start.r), 0]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const cur = open.shift();
      if (cur.c === s.goal.c && cur.r === s.goal.r) {
        const path = [];
        let k = key(cur.c, cur.r);
        let node = cur;
        while (node) {
          path.unshift({ c: node.c, r: node.r });
          node = came.get(k);
          k = node ? key(node.c, node.r) : '';
        }
        s.path = path;
        return;
      }

      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        const nk = key(nc, nr);
        if (nc < 0 || nc >= s.cols || nr < 0 || nr >= s.rows || s.walls.has(nk)) continue;
        const tentative = (gScore.get(key(cur.c, cur.r)) ?? Infinity) + 1;
        if (tentative < (gScore.get(nk) ?? Infinity)) {
          came.set(nk, cur);
          gScore.set(nk, tentative);
          const h = Math.abs(nc - s.goal.c) + Math.abs(nr - s.goal.r);
          open.push({ c: nc, r: nr, g: tentative, f: tentative + h });
        }
      }
    }
    s.path = [];
  };
  computeAStar();

  /* Helper: draw precision snowflake on canvas */
  const drawSnowflake = (cx, cy, radius, rotation, alpha = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;

    const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(0.5, '#a5b4fc');
    grad.addColorStop(1, '#c4b5fd');

    ctx.strokeStyle = grad;
    ctx.fillStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.lineWidth = Math.max(1.5, radius * 0.022);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius);
      ctx.stroke();

      const b1 = radius * 0.42;
      const b2 = radius * 0.68;
      ctx.lineWidth = Math.max(1.2, radius * 0.018);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.14, -b1 + radius * 0.11);
      ctx.lineTo(0, -b1);
      ctx.lineTo(radius * 0.14, -b1 + radius * 0.11);
      ctx.moveTo(-radius * 0.18, -b2 + radius * 0.14);
      ctx.lineTo(0, -b2);
      ctx.lineTo(radius * 0.18, -b2 + radius * 0.14);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -radius - radius * 0.09);
      ctx.lineTo(radius * 0.045, -radius);
      ctx.lineTo(0, -radius + radius * 0.07);
      ctx.lineTo(-radius * 0.045, -radius);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.lineWidth = Math.max(1.2, radius * 0.016);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = Math.cos(a) * radius * 0.26;
      const y = Math.sin(a) * radius * 0.26;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };

  /* Render each demo type */
  const renderDemo = (time) => {
    if (!ctx) return;
    const t = time * 0.001;
    const spread = spreads[currentIndex];
    const type = spread.demoType;

    ctx.clearRect(0, 0, cw, ch);

    /* Subtle dark ambient vignette */
    const bg = ctx.createRadialGradient(cw * 0.5, ch * 0.48, 0, cw * 0.5, ch * 0.48, Math.max(cw, ch) * 0.72);
    bg.addColorStop(0, '#0f1628');
    bg.addColorStop(1, '#05070c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    const minD = Math.min(cw, ch);

    if (type === 'cover') {
      const ox = (pointer.x - 0.5) * 18;
      const oy = (pointer.y - 0.5) * 18;
      const cx = cw * 0.5 + ox * 0.4;
      const cy = ch * 0.48 + oy * 0.4;

      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 + t * (i % 2 === 0 ? 0.08 : -0.05);
        const r = minD * (0.24 + (i % 7) * 0.045);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r * 0.85;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(125,211,252,0.55)' : 'rgba(196,181,253,0.45)';
        ctx.beginPath();
        ctx.arc(px, py, 1.3 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }

      [0.39, 0.32, 0.25].forEach((ratio, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (idx % 2 === 0 ? 0.06 : -0.09));
        ctx.beginPath();
        if (idx === 1) ctx.setLineDash([4, 6]);
        ctx.arc(0, 0, minD * ratio, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? 'rgba(125,211,252,0.22)' : 'rgba(196,181,253,0.24)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      });

      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, minD * 0.34);
      halo.addColorStop(0, 'rgba(125,211,252,0.28)');
      halo.addColorStop(0.55, 'rgba(196,181,253,0.1)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, minD * 0.34, 0, Math.PI * 2);
      ctx.fill();

      drawSnowflake(cx, cy, minD * 0.23, t * (Math.PI * 2 / 60), 1);

      ctx.fillStyle = 'rgba(245,245,247,0.55)';
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1956 · DARTMOUTH   ——————   2026 · YUKINO', cw * 0.5, ch - 22);
    } else if (type === 'shakey') {
      const s = demoState.shakey;
      const pad = 28;
      const cell = Math.min((cw - pad * 2) / s.cols, (ch - pad * 2 - 20) / s.rows);
      const ox = (cw - cell * s.cols) * 0.5;
      const oy = (ch - cell * s.rows) * 0.5 - 6;

      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const x = ox + c * cell;
          const y = oy + r * cell;
          const isWall = s.walls.has(`${c},${r}`);
          ctx.fillStyle = isWall ? 'rgba(196,181,253,0.28)' : 'rgba(255,255,255,0.03)';
          ctx.strokeStyle = isWall ? 'rgba(196,181,253,0.65)' : 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          drawRoundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 6);
          ctx.fill();
          ctx.stroke();
        }
      }

      if (s.path.length > 1) {
        ctx.beginPath();
        s.path.forEach((p, idx) => {
          const px = ox + (p.c + 0.5) * cell;
          const py = oy + (p.r + 0.5) * cell;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        const pGrad = ctx.createLinearGradient(ox, oy + cell * s.rows, ox + cell * s.cols, oy);
        pGrad.addColorStop(0, '#7dd3fc');
        pGrad.addColorStop(1, '#c4b5fd');
        ctx.strokeStyle = pGrad;
        ctx.lineWidth = 3;
        ctx.stroke();

        s.botProgress = (s.botProgress + 0.025) % (s.path.length - 1);
        const seg = Math.floor(s.botProgress);
        const frac = s.botProgress - seg;
        const p1 = s.path[seg];
        const p2 = s.path[seg + 1] || p1;
        const bx = ox + (p1.c + (p2.c - p1.c) * frac + 0.5) * cell;
        const by = oy + (p1.r + (p2.r - p1.r) * frac + 0.5) * cell;

        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(bx, by, cell * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      /* Start & Goal markers */
      const sx = ox + (s.start.c + 0.5) * cell;
      const sy = oy + (s.start.r + 0.5) * cell;
      const gx = ox + (s.goal.c + 0.5) * cell;
      const gy = oy + (s.goal.r + 0.5) * cell;

      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(sx, sy, cell * 0.26, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(gx, gy, cell * 0.28 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(245,245,247,0.68)';
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const status = s.path.length ? `A* 最优步数：${s.path.length - 1} 步 · 感知 → 规划 → 行动闭环` : '路径已被完全封堵，请点击移除部分障碍';
      ctx.fillText(status, cw * 0.5, ch - 14);
    } else if (type === 'alphago') {
      const ag = demoState.alphago;
      const boardSize = Math.min(cw, ch) - 72;
      const step = boardSize / (ag.size - 1);
      const ox = (cw - boardSize) * 0.5;
      const oy = (ch - boardSize) * 0.5 - 6;

      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i < ag.size; i++) {
        ctx.beginPath();
        ctx.moveTo(ox + i * step, oy);
        ctx.lineTo(ox + i * step, oy + boardSize);
        ctx.moveTo(ox, oy + i * step);
        ctx.lineTo(ox + boardSize, oy + i * step);
        ctx.stroke();
      }

      /* MCTS probability heatmap hotspots */
      const candidates = [
        { c: 4, r: 2, p: 0.92 },
        { c: 3, r: 5, p: 0.74 },
        { c: 7, r: 4, p: 0.61 },
        { c: 4, r: 6, p: 0.48 }
      ];
      candidates.forEach((cand, idx) => {
        if (ag.stones.some((st) => st.c === cand.c && st.r === cand.r)) return;
        const hx = ox + cand.c * step;
        const hy = oy + cand.r * step;
        const rad = step * (0.48 + Math.sin(t * 2.5 + idx) * 0.1);
        const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, rad);
        hg.addColorStop(0, `rgba(125,211,252,${(cand.p * 0.65).toFixed(2)})`);
        hg.addColorStop(1, 'rgba(196,181,253,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, rad, 0, Math.PI * 2);
        ctx.fill();
      });

      /* Stones */
      ag.stones.forEach((st, idx) => {
        const sx = ox + st.c * step;
        const sy = oy + st.r * step;
        const r = step * 0.36;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        if (st.color === 'b') {
          ctx.fillStyle = '#181a24';
          ctx.fill();
          ctx.strokeStyle = idx === ag.stones.length - 1 ? '#7dd3fc' : 'rgba(255,255,255,0.38)';
          ctx.lineWidth = idx === ag.stones.length - 1 ? 2.2 : 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#e8ecf6';
          ctx.fill();
          ctx.strokeStyle = 'rgba(125,211,252,0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });

      ctx.fillStyle = 'rgba(245,245,247,0.68)';
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`当前落子数：${ag.stones.length} · 冰蓝光晕代表策略网络高胜率落点`, cw * 0.5, ch - 14);
    } else if (type === 'transformer') {
      const tr = demoState.transformer;
      if (tr.auto) {
        tr.activeToken = Math.floor(t * 0.65) % tr.tokens.length;
      }
      const n = tr.tokens.length;
      const topY = ch * 0.26;
      const botY = ch * 0.74;
      const padX = Math.max(36, cw * 0.1);
      const gap = (cw - padX * 2) / (n - 1);

      const srcX = padX + tr.activeToken * gap;
      const weights = tr.weights[tr.activeToken];

      /* Attention Bezier beams */
      for (let j = 0; j < n; j++) {
        const dstX = padX + j * gap;
        const w = weights[j];
        const grad = ctx.createLinearGradient(srcX, topY, dstX, botY);
        grad.addColorStop(0, `rgba(125,211,252,${Math.min(1, w * 2.2).toFixed(2)})`);
        grad.addColorStop(1, `rgba(196,181,253,${Math.min(1, w * 2.1).toFixed(2)})`);
        ctx.beginPath();
        ctx.moveTo(srcX, topY + 18);
        ctx.bezierCurveTo(srcX, ch * 0.5, dstX, ch * 0.5, dstX, botY - 18);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1 + w * 10;
        ctx.stroke();

        /* Flowing attention spark */
        const prog = (t * 0.75 + j * 0.13) % 1;
        const u = 1 - prog;
        const px = u * u * u * srcX + 3 * u * u * prog * srcX + 3 * u * prog * prog * dstX + prog * prog * prog * dstX;
        const py = u * u * u * (topY + 18) + 3 * u * u * prog * (ch * 0.5) + 3 * u * prog * prog * (ch * 0.5) + prog * prog * prog * (botY - 18);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 1.5 + w * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Draw token capsules */
      tr.tokens.forEach((tok, idx) => {
        const x = padX + idx * gap;
        const isAct = idx === tr.activeToken;
        [topY, botY].forEach((y, row) => {
          const highlight = row === 0 ? isAct : weights[idx] > 0.2;
          ctx.fillStyle = highlight ? 'rgba(41,151,255,0.22)' : 'rgba(255,255,255,0.06)';
          ctx.strokeStyle = highlight ? '#7dd3fc' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = highlight ? 1.6 : 1;
          ctx.beginPath();
          drawRoundRect(ctx, x - 28, y - 14, 56, 28, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = highlight ? '#ffffff' : 'rgba(245,245,247,0.72)';
          ctx.font = '600 12px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tok, x, y);
        });
      });
      ctx.textBaseline = 'alphabetic';
    } else if (type === 'react') {
      const ra = demoState.react;
      if (ra.auto) {
        ra.step = Math.floor(t * 0.55) % 3;
      }
      const cx = cw * 0.5;
      const cy = ch * 0.47;
      const R = minD * 0.28;

      /* Orbital ring */
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      /* Moving energy arc */
      const arcStart = t * 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, arcStart, arcStart + 1.3);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      const angles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
      angles.forEach((a, idx) => {
        const nx = cx + Math.cos(a) * R;
        const ny = cy + Math.sin(a) * R;
        const active = idx === ra.step;

        if (active) {
          const glow = ctx.createRadialGradient(nx, ny, 4, nx, ny, 44);
          glow.addColorStop(0, 'rgba(125,211,252,0.45)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(nx, ny, 44, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = active ? '#112238' : '#0d1018';
        ctx.strokeStyle = active ? '#7dd3fc' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = active ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.arc(nx, ny, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#ffffff' : 'rgba(245,245,247,0.72)';
        ctx.font = '700 12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(['思考', '行动', '观察'][idx], nx, ny);
      });

      ctx.textBaseline = 'alphabetic';
      const curInfo = ra.labels[ra.step];
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.fillText(curInfo.title, cx, ch - 34);
      ctx.fillStyle = 'rgba(245,245,247,0.75)';
      ctx.font = '400 12px -apple-system, sans-serif';
      ctx.fillText(curInfo.desc, cx, ch - 14);
    } else if (type === 'functions') {
      const fn = demoState.functions;
      const lx = cw * 0.17;
      const mx = cw * 0.46;
      const rx = cw * 0.8;
      const cy = ch * 0.46;

      /* Input natural language bubble */
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      drawRoundRect(ctx, lx - 48, cy - 22, 96, 44, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5f5f7';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fn.tools[fn.activeTool].intent, lx, cy);

      /* Central LLM JSON Router */
      ctx.fillStyle = 'rgba(41,151,255,0.16)';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText('JSON 核', mx, cy);

      /* Incoming pulse */
      ctx.strokeStyle = 'rgba(125,211,252,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx + 48, cy);
      ctx.lineTo(mx - 34, cy);
      ctx.stroke();

      /* Right tool ports */
      fn.tools.forEach((tool, idx) => {
        const ty = ch * (0.2 + idx * 0.18);
        const active = idx === fn.activeTool;

        ctx.beginPath();
        ctx.moveTo(mx + 34, cy);
        ctx.bezierCurveTo(mx + 80, cy, rx - 90, ty, rx - 52, ty);
        ctx.strokeStyle = active ? '#7dd3fc' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = active ? 2.6 : 1;
        ctx.stroke();

        if (active) {
          const p = (t * 0.9) % 1;
          const u = 1 - p;
          const px = u * u * u * (mx + 34) + 3 * u * u * p * (mx + 80) + 3 * u * p * p * (rx - 90) + p * p * p * (rx - 52);
          const py = u * u * u * cy + 3 * u * u * p * cy + 3 * u * p * p * ty + p * p * p * ty;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = active ? 'rgba(125,211,252,0.18)' : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = active ? '#c4b5fd' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.beginPath();
        drawRoundRect(ctx, rx - 52, ty - 16, 104, 32, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#ffffff' : 'rgba(245,245,247,0.65)';
        ctx.font = '600 12px monospace';
        ctx.fillText(tool.name, rx, ty);
      });

      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '500 12px monospace';
      ctx.fillText(fn.tools[fn.activeTool].json, cw * 0.5, ch - 16);
    } else if (type === 'mcp') {
      const m = demoState.mcp;
      const target = m.enabled ? 1 : 0;
      m.morph += (target - m.morph) * 0.08;

      const leftCount = 4;
      const rightCount = 5;
      const lx = cw * 0.16;
      const rx = cw * 0.84;
      const mx = cw * 0.5;
      const cy = ch * 0.48;

      const lPts = Array.from({ length: leftCount }, (_, i) => ({
        x: lx,
        y: ch * (0.22 + (i / (leftCount - 1)) * 0.52)
      }));
      const rPts = Array.from({ length: rightCount }, (_, i) => ({
        x: rx,
        y: ch * (0.17 + (i / (rightCount - 1)) * 0.62)
      }));

      /* Tangled M x N lines fade out as morph -> 1 */
      if (m.morph < 0.98) {
        const messyAlpha = (1 - m.morph) * 0.42;
        ctx.strokeStyle = `rgba(255, 130, 150, ${messyAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        lPts.forEach((lp) => {
          rPts.forEach((rp) => {
            ctx.beginPath();
            ctx.moveTo(lp.x + 28, lp.y);
            ctx.lineTo(rp.x - 28, rp.y);
            ctx.stroke();
          });
        });
      }

      /* Clean MCP central bus fades in as morph -> 1 */
      if (m.morph > 0.02) {
        const cleanAlpha = m.morph;
        ctx.strokeStyle = `rgba(125,211,252,${(cleanAlpha * 0.75).toFixed(3)})`;
        ctx.lineWidth = 2;
        lPts.forEach((lp) => {
          ctx.beginPath();
          ctx.moveTo(lp.x + 28, lp.y);
          ctx.quadraticCurveTo(mx - 48, lp.y, mx - 38, cy);
          ctx.stroke();
        });
        ctx.strokeStyle = `rgba(196,181,253,${(cleanAlpha * 0.75).toFixed(3)})`;
        rPts.forEach((rp) => {
          ctx.beginPath();
          ctx.moveTo(mx + 38, cy);
          ctx.quadraticCurveTo(mx + 48, rp.y, rp.x - 28, rp.y);
          ctx.stroke();
        });

        /* Central MCP Hub */
        ctx.fillStyle = `rgba(14,24,42,${cleanAlpha.toFixed(2)})`;
        ctx.strokeStyle = `rgba(125,211,252,${cleanAlpha.toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        drawRoundRect(ctx, mx - 38, cy - 26, 76, 52, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = `rgba(255,255,255,${cleanAlpha.toFixed(2)})`;
        ctx.font = '700 14px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MCP', mx, cy);
      }

      /* Nodes */
      ctx.font = '600 11px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ['助手 A', '助手 B', '助手 C', '助手 D'].forEach((lbl, i) => {
        const p = lPts[i];
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.strokeStyle = 'rgba(125,211,252,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        drawRoundRect(ctx, p.x - 28, p.y - 13, 56, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f5f5f7';
        ctx.fillText(lbl, p.x, p.y);
      });

      ['代码库', '浏览器', '日历', '文档', '终端'].forEach((lbl, i) => {
        const p = rPts[i];
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.strokeStyle = 'rgba(196,181,253,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        drawRoundRect(ctx, p.x - 28, p.y - 13, 56, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f5f5f7';
        ctx.fillText(lbl, p.x, p.y);
      });

      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = m.enabled ? '#7dd3fc' : 'rgba(255,150,165,0.9)';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.fillText(m.enabled ? 'MCP 统一协议：M + N 极简接入' : '协议前：M × N 碎片化适配地狱（20 条独立胶水）', cw * 0.5, ch - 14);
    } else if (type === 'computer') {
      const comp = demoState.computer;
      const winW = cw * 0.78;
      const winH = ch * 0.66;
      const wx = (cw - winW) * 0.5;
      const wy = (ch - winH) * 0.5 - 8;

      /* Simulated OS window */
      ctx.fillStyle = '#0d111b';
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      drawRoundRect(ctx, wx, wy, winW, winH, 14);
      ctx.fill();
      ctx.stroke();

      /* Window dots */
      [0, 1, 2].forEach((d) => {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(wx + 18 + d * 12, wy + 16, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      const targets = [
        { x: wx + 22, y: wy + 42, w: winW - 44, h: 32, label: '视觉定位：搜索输入框' },
        { x: wx + 22, y: wy + 90, w: winW * 0.44, h: 56, label: '读取界面：提取页面内容' },
        { x: wx + winW - 110, y: wy + winH - 48, w: 88, h: 30, label: '执行点击：确认交付' }
      ];

      const step = Math.floor(t * 0.55) % targets.length;
      const activeT = targets[step];

      targets.forEach((box, idx) => {
        const isAct = idx === step;
        ctx.fillStyle = isAct ? 'rgba(41,151,255,0.16)' : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = isAct ? '#7dd3fc' : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = isAct ? 1.8 : 1;
        ctx.beginPath();
        drawRoundRect(ctx, box.x, box.y, box.w, box.h, 8);
        ctx.fill();
        ctx.stroke();
      });

      /* Moving virtual cursor */
      const tx = (activeT.x + activeT.w * 0.5) / cw;
      const ty = (activeT.y + activeT.h * 0.5) / ch;
      comp.cx += (tx - comp.cx) * 0.08;
      comp.cy += (ty - comp.cy) * 0.08;
      const px = comp.cx * cw;
      const py = comp.cy * ch;

      /* Scanning laser line */
      const scanY = wy + 32 + ((t * 58) % (winH - 42));
      ctx.strokeStyle = 'rgba(125,211,252,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx + 8, scanY);
      ctx.lineTo(wx + winW - 8, scanY);
      ctx.stroke();

      /* Click ripple */
      const ripple = ((t * 1.4) % 1) * 18;
      ctx.strokeStyle = `rgba(125,211,252,${(1 - ripple / 18).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, 6 + ripple, 0, Math.PI * 2);
      ctx.stroke();

      /* Cursor arrow */
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 13, py + 9);
      ctx.lineTo(px + 6, py + 11);
      ctx.lineTo(px + 3, py + 17);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeT.label, cw * 0.5, ch - 14);
    } else if (type === 'anatomy') {
      const an = demoState.anatomy;
      const pts = an.nodes.map((n) => ({ ...n, px: n.x * cw, py: n.y * ch }));
      const center = pts[0];

      /* Connections between center brain and 4 organs */
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        const highlighted = an.selected === 0 || an.selected === i;
        ctx.strokeStyle = highlighted ? 'rgba(125,211,252,0.65)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = highlighted ? 2.2 : 1;
        ctx.beginPath();
        ctx.moveTo(center.px, center.py);
        ctx.lineTo(p.px, p.py);
        ctx.stroke();

        if (highlighted) {
          const prog = (t * 0.7 + i * 0.25) % 1;
          const sx = center.px + (p.px - center.px) * prog;
          const sy = center.py + (p.py - center.py) * prog;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Outer synergy ring */
      ctx.strokeStyle = 'rgba(196,181,253,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[1].px, pts[1].py);
      ctx.lineTo(pts[2].px, pts[2].py);
      ctx.lineTo(pts[4].px, pts[4].py);
      ctx.lineTo(pts[3].px, pts[3].py);
      ctx.closePath();
      ctx.stroke();

      pts.forEach((p, idx) => {
        const isSel = idx === an.selected;
        const r = idx === 0 ? 36 : 30;
        ctx.fillStyle = isSel ? 'rgba(41,151,255,0.24)' : '#0f1320';
        ctx.strokeStyle = isSel ? '#7dd3fc' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = isSel ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isSel ? '#ffffff' : 'rgba(245,245,247,0.82)';
        ctx.font = '600 12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.name, p.px, p.py);
      });

      ctx.textBaseline = 'alphabetic';
      const cur = an.nodes[an.selected];
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.fillText(`${cur.name}：${cur.desc}`, cw * 0.5, ch - 14);
    } else if (type === 'finale') {
      const cx = cw * 0.5;
      const cy = ch * 0.45;

      /* Converging 70-year star streams */
      demoState.finaleStars.forEach((st) => {
        st.angle += st.speed;
        const spiral = st.dist * (0.72 + Math.sin(t * 0.7 + st.angle) * 0.08);
        const px = cx + Math.cos(st.angle) * minD * spiral;
        const py = cy + Math.sin(st.angle) * minD * spiral;
        ctx.fillStyle = st.size > 1.5 ? 'rgba(125,211,252,0.75)' : 'rgba(196,181,253,0.6)';
        ctx.beginPath();
        ctx.arc(px, py, st.size, 0, Math.PI * 2);
        ctx.fill();
      });

      const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, minD * 0.42);
      aura.addColorStop(0, 'rgba(125,211,252,0.34)');
      aura.addColorStop(0.5, 'rgba(196,181,253,0.14)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, minD * 0.42, 0, Math.PI * 2);
      ctx.fill();

      drawSnowflake(cx, cy, minD * 0.25, t * (Math.PI * 2 / 60), 1);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2026.10.09 · Yukino', cx, ch - 34);
      ctx.fillStyle = 'rgba(125,211,252,0.85)';
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.fillText('Muse Spark 1.3 · 冷静 · 精准 · 无可替代', cx, ch - 14);
    }
  };

  /* Canvas interactive click & hover handlers */
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - rect.left) / rect.width;
    pointer.y = (e.clientY - rect.top) / rect.height;
    pointer.active = true;

    const type = spreads[currentIndex].demoType;
    if (type === 'transformer') {
      const n = demoState.transformer.tokens.length;
      const padX = Math.max(36, cw * 0.1);
      const gap = (cw - padX * 2) / (n - 1);
      const mx = e.clientX - rect.left;
      const idx = Math.max(0, Math.min(n - 1, Math.round((mx - padX) / gap)));
      demoState.transformer.auto = false;
      demoState.transformer.activeToken = idx;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
    if (spreads[currentIndex].demoType === 'transformer') {
      demoState.transformer.auto = true;
    }
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const type = spreads[currentIndex].demoType;

    if (type === 'shakey') {
      const s = demoState.shakey;
      const pad = 28;
      const cell = Math.min((cw - pad * 2) / s.cols, (ch - pad * 2 - 20) / s.rows);
      const ox = (cw - cell * s.cols) * 0.5;
      const oy = (ch - cell * s.rows) * 0.5 - 6;
      const c = Math.floor((mx - ox) / cell);
      const r = Math.floor((my - oy) / cell);
      if (c >= 0 && c < s.cols && r >= 0 && r < s.rows) {
        if ((c === s.start.c && r === s.start.r) || (c === s.goal.c && r === s.goal.r)) return;
        const k = `${c},${r}`;
        if (s.walls.has(k)) s.walls.delete(k);
        else s.walls.add(k);
        computeAStar();
      }
    } else if (type === 'alphago') {
      const ag = demoState.alphago;
      const boardSize = Math.min(cw, ch) - 72;
      const step = boardSize / (ag.size - 1);
      const ox = (cw - boardSize) * 0.5;
      const oy = (ch - boardSize) * 0.5 - 6;
      const c = Math.round((mx - ox) / step);
      const r = Math.round((my - oy) / step);
      if (c >= 0 && c < ag.size && r >= 0 && r < ag.size) {
        if (!ag.stones.some((st) => st.c === c && st.r === r)) {
          ag.stones.push({ c, r, color: ag.nextColor });
          ag.nextColor = ag.nextColor === 'b' ? 'w' : 'b';
        }
      }
    } else if (type === 'anatomy') {
      const an = demoState.anatomy;
      an.nodes.forEach((n, idx) => {
        const dx = mx - n.x * cw;
        const dy = my - n.y * ch;
        if (dx * dx + dy * dy < 38 * 38) {
          an.selected = idx;
          renderDemoControls(spreads[currentIndex]);
        }
      });
    }
  });

  /* Render scene-specific interactive buttons below demo */
  const renderDemoControls = (spread) => {
    demoControls.innerHTML = '';
    const type = spread.demoType;

    const addBtn = (label, active, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `demo-chip-btn${active ? ' is-active' : ''}`;
      b.textContent = label;
      b.addEventListener('click', onClick);
      demoControls.appendChild(b);
    };

    if (type === 'shakey') {
      addBtn('重置障碍', false, () => {
        demoState.shakey.walls = new Set(['3,1', '3,2', '3,3', '3,4', '6,3', '6,4', '6,5', '6,6', '7,3']);
        computeAStar();
      });
      addBtn('清空障碍', false, () => {
        demoState.shakey.walls.clear();
        computeAStar();
      });
    } else if (type === 'alphago') {
      addBtn('重置棋局', false, () => {
        demoState.alphago.stones = demoState.alphago.stones.slice(0, 6);
        demoState.alphago.nextColor = 'b';
      });
    } else if (type === 'react') {
      addBtn('下一步循环', false, () => {
        demoState.react.auto = false;
        demoState.react.step = (demoState.react.step + 1) % 3;
      });
      addBtn(demoState.react.auto ? '自动运转中' : '恢复自动', demoState.react.auto, () => {
        demoState.react.auto = true;
        renderDemoControls(spread);
      });
    } else if (type === 'functions') {
      demoState.functions.tools.forEach((tool, idx) => {
        addBtn(tool.intent, idx === demoState.functions.activeTool, () => {
          demoState.functions.activeTool = idx;
          renderDemoControls(spread);
        });
      });
    } else if (type === 'mcp') {
      addBtn('协议前：M×N 蛛网', !demoState.mcp.enabled, () => {
        demoState.mcp.enabled = false;
        renderDemoControls(spread);
      });
      addBtn('MCP 后：通用总线', demoState.mcp.enabled, () => {
        demoState.mcp.enabled = true;
        renderDemoControls(spread);
      });
    } else if (type === 'anatomy') {
      demoState.anatomy.nodes.forEach((n, idx) => {
        addBtn(n.name, idx === demoState.anatomy.selected, () => {
          demoState.anatomy.selected = idx;
          renderDemoControls(spread);
        });
      });
    }
  };

  /* =========================================================
     3. Spread Rendering & 3D Flipbook Engine
     ========================================================= */
  const pad2 = (n) => String(n).padStart(2, '0');

  const updateReadingProgress = () => {
    const max = readingScroll.scrollHeight - readingScroll.clientHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, readingScroll.scrollTop / max)) : 1;
    readingFill.style.width = `${(ratio * 100).toFixed(1)}%`;
  };

  readingScroll.addEventListener('scroll', updateReadingProgress, { passive: true });

  const renderSpread = (index) => {
    currentIndex = index;
    const spread = spreads[index];
    const total = spreads.length - 1;

    hudStatus.textContent = `${spread.index} / ${pad2(total)} · ${spread.chapter}`;
    leftEra.textContent = spread.era;
    leftPageNum.textContent = `P.${pad2(index * 2 + 1)}`;
    rightChapter.textContent = spread.chapter;
    rightReadtime.textContent = spread.readTime;
    rightPageNum.textContent = `P.${pad2(index * 2 + 2)}`;

    demoTitle.textContent = spread.demoTitle;
    demoHint.textContent = spread.demoHint;
    renderDemoControls(spread);

    articleTitle.textContent = spread.title;
    articleSubtitle.textContent = spread.subtitle;

    articleBody.innerHTML = '';
    spread.sections.forEach((sec) => {
      const secEl = document.createElement('section');
      secEl.className = 'article-section';

      const h2 = document.createElement('h2');
      h2.textContent = sec.heading;
      secEl.appendChild(h2);

      sec.paragraphs.forEach((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        secEl.appendChild(p);
      });

      articleBody.appendChild(secEl);
    });

    if (spread.isFinale) {
      const box = document.createElement('div');
      box.className = 'finale-callout';
      box.innerHTML = `
        <div class="finale-callout-badge">2026.10.09 · YUKINO · MUSE SPARK 1.3</div>
        <p>她记得你说过的事。</p>
        <p>她把话说完，也把事办完。</p>
        <p>她只属于一个人，不对外发售。</p>
      `;
      articleBody.appendChild(box);
    }

    articleEndCta.innerHTML = '';
    if (index < spreads.length - 1) {
      const nextSpread = spreads[index + 1];
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'inline-turn-btn';
      nextBtn.textContent = `继续翻阅：${nextSpread.chapter} →`;
      nextBtn.addEventListener('click', () => goToSpread(index + 1));
      articleEndCta.appendChild(nextBtn);
    } else {
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'inline-turn-btn';
      restartBtn.textContent = '回到序幕封面 ↺';
      restartBtn.addEventListener('click', () => goToSpread(0));
      articleEndCta.appendChild(restartBtn);
    }

    readingScroll.scrollTop = 0;
    window.requestAnimationFrame(updateReadingProgress);

    /* Controls & pagination sync */
    btnPrev.disabled = index === 0;
    cornerPrev.disabled = index === 0;
    btnNext.disabled = index === spreads.length - 1;
    cornerNext.disabled = index === spreads.length - 1;
    btnNextLabel.textContent = index === 0 ? '翻开典籍' : (index === spreads.length - 1 ? '已至终章' : '下一页');

    Array.from(spreadDots.children).forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.setAttribute('aria-selected', String(i === index));
    });

    Array.from(tocList.querySelectorAll('.toc-item-btn')).forEach((btn, i) => {
      btn.classList.toggle('is-current', i === index);
    });

    score.setChord(spread.chord);
    resizeCanvas();
  };

  const goToSpread = (targetIndex) => {
    if (isFlipping || targetIndex < 0 || targetIndex >= spreads.length || targetIndex === currentIndex) {
      return;
    }

    if (!userTouchedAudio && !score.isPlaying && currentIndex === 0 && targetIndex > 0) {
      const playing = score.toggle();
      syncAudioButton(playing);
    }

    const direction = targetIndex > currentIndex ? 'next' : 'prev';
    score.playPageTurn();

    if (reducedMotion) {
      renderSpread(targetIndex);
      return;
    }

    isFlipping = true;
    flipLayer.classList.remove('dir-next', 'dir-prev', 'is-active');
    void flipLayer.offsetWidth;
    flipLayer.classList.add(direction === 'next' ? 'dir-next' : 'dir-prev', 'is-active');

    window.setTimeout(() => {
      renderSpread(targetIndex);
    }, 310);

    window.setTimeout(() => {
      flipLayer.classList.remove('is-active', 'dir-next', 'dir-prev');
      isFlipping = false;
    }, 670);
  };

  /* Build pagination dots & TOC drawer */
  spreads.forEach((sp, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'spread-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `${sp.chapter}：${sp.title}`);
    dot.addEventListener('click', () => goToSpread(i));
    spreadDots.appendChild(dot);

    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-item-btn';
    btn.innerHTML = `
      <span class="toc-item-meta"><span>${sp.index} · ${sp.chapter}</span><span>${sp.era}</span></span>
      <span class="toc-item-title">${sp.title}</span>
      <span class="toc-item-sub">${sp.demoTitle}</span>
    `;
    btn.addEventListener('click', () => {
      closeToc();
      goToSpread(i);
    });
    li.appendChild(btn);
    tocList.appendChild(li);
  });

  const openToc = () => {
    tocDrawer.hidden = false;
    btnToc.setAttribute('aria-expanded', 'true');
  };

  const closeToc = () => {
    tocDrawer.hidden = true;
    btnToc.setAttribute('aria-expanded', 'false');
  };

  btnToc.addEventListener('click', () => {
    if (tocDrawer.hidden) openToc();
    else closeToc();
  });
  btnTocClose.addEventListener('click', closeToc);
  tocDrawer.addEventListener('click', (e) => {
    if (e.target === tocDrawer) closeToc();
  });

  btnHome.addEventListener('click', () => goToSpread(0));
  btnPrev.addEventListener('click', () => goToSpread(currentIndex - 1));
  cornerPrev.addEventListener('click', () => goToSpread(currentIndex - 1));
  btnNext.addEventListener('click', () => goToSpread(currentIndex + 1));
  cornerNext.addEventListener('click', () => goToSpread(currentIndex + 1));

  /* Keyboard navigation */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !tocDrawer.hidden) {
      closeToc();
      return;
    }
    if (!tocDrawer.hidden) return;
    if (e.key === 'ArrowRight') goToSpread(currentIndex + 1);
    if (e.key === 'ArrowLeft') goToSpread(currentIndex - 1);
  });

  /* Touch swipe page flip */
  let touchStartX = 0;
  let touchStartY = 0;
  bookShell.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  bookShell.addEventListener('touchend', (e) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) goToSpread(currentIndex + 1);
      else goToSpread(currentIndex - 1);
    }
  }, { passive: true });

  /* Main animation loop */
  let rafId = 0;
  const loop = (time) => {
    renderDemo(time);
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  renderSpread(0);
  window.addEventListener('resize', () => {
    resizeCanvas();
    if (reducedMotion) renderDemo(performance.now());
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && !reducedMotion && !rafId) {
      rafId = window.requestAnimationFrame(loop);
    }
  });

  rafId = window.requestAnimationFrame(loop);
})();
