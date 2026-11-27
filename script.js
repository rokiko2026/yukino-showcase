(() => {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 768px)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  const timeline = document.getElementById('timeline');
  const axis = document.querySelector('.timeline-axis');
  const progressBar = document.getElementById('timeline-progress');
  const comet = document.getElementById('timeline-comet');
  const readBar = document.getElementById('read-progress-bar');

  const dots = Array.from(document.querySelectorAll('.timeline-dot'));
  const finaleDot = document.querySelector('.finale-dot');
  const chapterDots = dots.filter((d) => d !== finaleDot);
  const revealEls = Array.from(document.querySelectorAll('.reveal-fade, .reveal-card'));
  const epochSections = Array.from(document.querySelectorAll('[data-epoch]'));
  const railItems = Array.from(document.querySelectorAll('[data-epoch-nav]'));

  let activeEpoch = 0;
  let activeThemeDark = true;

  const getAxisHeight = () => {
    if (!timeline) return 0;
    const timelineRect = timeline.getBoundingClientRect();
    const anchorDot = mobileQuery.matches
      ? chapterDots[chapterDots.length - 1]
      : finaleDot;
    if (!anchorDot) return timeline.offsetHeight;
    const dotRect = anchorDot.getBoundingClientRect();
    return Math.max(0, Math.round(dotRect.top + dotRect.height / 2 - timelineRect.top));
  };

  const syncAxisHeight = () => {
    if (!axis) return 0;
    const h = getAxisHeight();
    axis.style.height = `${h}px`;
    return h;
  };

  const showAllImmediate = () => {
    document.documentElement.classList.remove('js-reveal');
    revealEls.forEach((el) => el.classList.add('is-visible'));
    dots.forEach((dot) => dot.classList.add('is-lit'));
    const h = syncAxisHeight();
    if (progressBar) progressBar.style.height = `${h}px`;
    if (readBar) readBar.style.transform = 'scaleX(1)';
  };

  if (reducedMotionQuery.matches) {
    showAllImmediate();
    window.addEventListener('resize', () => {
      const h = syncAxisHeight();
      if (progressBar) progressBar.style.height = `${h}px`;
    }, { passive: true });
    return;
  }

  /* 1. One-shot reveal observer */
  if (revealEls.length > 0 && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* 2. Scroll timeline growth, node ripple lighting & side epoch tracker */
  const litState = new WeakMap();
  let scrollTicking = false;

  const updateScroll = () => {
    scrollTicking = false;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pageRatio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (readBar) {
      readBar.style.transform = `scaleX(${pageRatio.toFixed(4)})`;
    }

    const focusY = window.innerHeight * 0.58;

    if (timeline && axis && progressBar) {
      const axisHeight = syncAxisHeight();
      if (axisHeight > 0) {
        const rect = timeline.getBoundingClientRect();
        const raw = focusY - rect.top;
        const clamped = Math.max(0, Math.min(axisHeight, raw));
        progressBar.style.height = `${clamped}px`;

        if (comet) {
          comet.classList.toggle('is-active', clamped > 8 && clamped < axisHeight - 4);
        }

        dots.forEach((dot) => {
          const dotRect = dot.getBoundingClientRect();
          const dotCenter = dotRect.top + dotRect.height / 2;
          const shouldLit = dotCenter <= focusY + 6;
          const wasLit = litState.get(dot) === true;

          dot.classList.toggle('is-lit', shouldLit);
          if (shouldLit && !wasLit) {
            dot.classList.remove('just-lit');
            void dot.offsetWidth;
            dot.classList.add('just-lit');
          }
          litState.set(dot, shouldLit);
        });
      }
    }

    /* Detect active epoch for canvas choreography & side rail */
    let current = epochSections[0];
    for (let i = 0; i < epochSections.length; i++) {
      const rect = epochSections[i].getBoundingClientRect();
      if (rect.top <= focusY) {
        current = epochSections[i];
      }
    }

    if (current) {
      const nextEpoch = Number(current.dataset.epoch || 0);
      activeEpoch = nextEpoch;
      activeThemeDark = current.dataset.theme !== 'light';

      railItems.forEach((item) => {
        item.classList.toggle('is-active', Number(item.dataset.epochNav) === nextEpoch);
      });
    }

    /* Subtle architectural depth shift for chapter watermarks */
    const watermarks = document.querySelectorAll('.chapter-watermark');
    watermarks.forEach((wm) => {
      const parent = wm.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      const ratio = (window.innerHeight * 0.5 - r.top) / Math.max(1, r.height);
      const shift = Math.max(-32, Math.min(32, (ratio - 0.5) * 64));
      wm.style.transform = `translate3d(-50%, ${shift.toFixed(1)}px, 0)`;
    });
  };

  const requestScrollUpdate = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScroll);
    }
  };

  updateScroll();
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });

  /* 3. Pointer spotlight on cards & gentle 3D tilt on snowflake stages (fine pointers only) */
  if (finePointerQuery.matches) {
    const spotlightCards = document.querySelectorAll('[data-spotlight]');
    spotlightCards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }, { passive: true });
    });

    const tiltStages = Array.from(document.querySelectorAll('[data-tilt]'));
    if (tiltStages.length > 0) {
      window.addEventListener('pointermove', (e) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        const rx = (-ny * 6).toFixed(2);
        const ry = (nx * 6).toFixed(2);
        tiltStages.forEach((stage) => {
          stage.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        });
      }, { passive: true });
    }
  }

  /* 4. Living Epoch Canvas: Monumental Generative Background Choreography */
  const canvas = document.getElementById('epoch-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = 0;
      let darkBlend = 1;

      const NODE_COUNT = mobileQuery.matches ? 42 : 76;
      const nodes = Array.from({ length: NODE_COUNT }, (_, i) => ({
        angle: (i / NODE_COUNT) * Math.PI * 2,
        radius: 0.16 + ((i * 37) % 100) / 145,
        speed: (0.0006 + ((i * 19) % 10) * 0.00014) * (i % 2 === 0 ? 1 : -1),
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        cx: 0,
        cy: 0,
        initialized: false,
        vx: (((i * 29) % 10) - 5) * 0.00004,
        vy: (((i * 17) % 10) - 5) * 0.00004,
        size: 1.1 + (i % 3) * 0.65,
        phase: i * 0.45
      }));

      const resizeCanvas = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });

      const draw = (time) => {
        const t = time * 0.001;
        const targetDark = activeThemeDark ? 1 : 0;
        darkBlend += (targetDark - darkBlend) * 0.08;

        ctx.clearRect(0, 0, width, height);

        const cx = width * 0.5;
        const cy = height * 0.46;
        const minDim = Math.min(width, height);

        /* Subtle atmospheric nebula glow on dark epochs */
        if (darkBlend > 0.04) {
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, minDim * 0.68);
          glow.addColorStop(0, `rgba(125, 211, 252, ${(0.085 * darkBlend).toFixed(4)})`);
          glow.addColorStop(0.45, `rgba(196, 181, 253, ${(0.045 * darkBlend).toFixed(4)})`);
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

        /* Epoch-specific macro geometry */
        const lineAlphaBase = darkBlend > 0.5 ? 0.14 : 0.08;
        const strokeBlue = `rgba(41, 151, 255, ${lineAlphaBase})`;
        const strokeIce = `rgba(125, 211, 252, ${(lineAlphaBase * 1.1).toFixed(3)})`;
        const strokeViolet = `rgba(196, 181, 253, ${(lineAlphaBase * 0.95).toFixed(3)})`;

        if (activeEpoch === 0 || activeEpoch === 5) {
          /* Monumental celestial rings & converging radial lines */
          const ringCount = activeEpoch === 5 ? 4 : 3;
          for (let r = 1; r <= ringCount; r++) {
            const rad = minDim * (0.18 + r * 0.115) + Math.sin(t * 0.6 + r) * 4;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.strokeStyle = r % 2 === 0 ? strokeViolet : strokeIce;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        } else if (activeEpoch === 2) {
          /* Epoch 2: Transformer Self-Attention sweeping arcs */
          ctx.lineWidth = 1;
          for (let a = 0; a < 10; a++) {
            const sx = width * (0.12 + (a / 9) * 0.76);
            const ex = width * (0.12 + (((a * 3 + 2) % 10) / 9) * 0.76);
            const midY = cy + Math.sin(t * 0.9 + a) * minDim * 0.24;
            ctx.beginPath();
            ctx.moveTo(sx, height * 0.88);
            ctx.quadraticCurveTo((sx + ex) * 0.5, midY, ex, height * 0.14);
            ctx.strokeStyle = a % 2 === 0 ? strokeIce : strokeViolet;
            ctx.stroke();
          }
        } else if (activeEpoch === 4) {
          /* Epoch 4: Infrastructure horizon columns */
          ctx.lineWidth = 1;
          const cols = 12;
          for (let c = 1; c < cols; c++) {
            const lx = (width / cols) * c;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, height);
            ctx.strokeStyle = `rgba(125, 211, 252, ${(0.045 + Math.sin(t + c) * 0.02).toFixed(4)})`;
            ctx.stroke();
          }
        }

        /* Compute node positions with smooth epoch morphing */
        const pts = [];
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.angle += n.speed;
          n.x = (n.x + n.vx + 1) % 1;
          n.y = (n.y + n.vy + 1) % 1;

          let tx;
          let ty;
          if (activeEpoch === 5) {
            /* Finale: orbital convergence toward center Yukino sanctuary */
            const pull = 0.56 + Math.sin(t * 0.8 + n.phase) * 0.07;
            const r = minDim * n.radius * pull;
            tx = cx + Math.cos(n.angle * 1.45) * r;
            ty = cy + Math.sin(n.angle * 1.45) * r;
          } else if (activeEpoch === 4) {
            /* Epoch 4: Structured production columns */
            const col = (i % 10) + 1;
            tx = (width / 11) * col + Math.sin(t * 0.5 + n.phase) * 8;
            ty = ((n.y + t * 0.015) % 1) * height;
          } else if (activeEpoch === 3) {
            /* Epoch 3: Protocol orbital rings radiating outward */
            const r = minDim * (0.14 + n.radius * 0.65);
            tx = cx + Math.cos(n.angle * 1.8) * r * 1.35;
            ty = cy + Math.sin(n.angle * 1.8) * r * 0.78;
          } else if (activeEpoch === 2) {
            /* Epoch 2: Transformer core wave field */
            const col = (i / nodes.length);
            tx = width * (0.08 + col * 0.84);
            ty = cy + Math.sin(col * Math.PI * 4 + t * 1.2 + n.phase * 0.3) * minDim * 0.28;
          } else {
            tx = n.x * width;
            ty = n.y * height;
          }

          if (!n.initialized) {
            n.cx = tx;
            n.cy = ty;
            n.initialized = true;
          } else {
            n.cx += (tx - n.cx) * 0.055;
            n.cy += (ty - n.cy) * 0.055;
          }

          pts.push({ x: n.cx, y: n.cy, size: n.size, phase: n.phase });
        }

        /* Draw selective crisp constellation edges */
        const maxDist = activeEpoch === 2 ? 175 : 135;
        ctx.lineWidth = 0.9;
        for (let i = 0; i < pts.length; i++) {
          const p1 = pts[i];
          for (let j = i + 1; j < pts.length; j++) {
            const p2 = pts[j];
            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxDist * maxDist) {
              const alpha = (1 - Math.sqrt(distSq) / maxDist) * (darkBlend > 0.5 ? 0.22 : 0.14);
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = i % 3 === 0
                ? `rgba(196, 181, 253, ${alpha.toFixed(3)})`
                : `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
              ctx.stroke();
            }
          }
        }

        /* Draw glowing nodes */
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const pulse = 0.55 + Math.sin(t * 2 + p.phase) * 0.45;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0
            ? `rgba(125, 211, 252, ${(pulse * (darkBlend > 0.5 ? 0.75 : 0.42)).toFixed(3)})`
            : `rgba(196, 181, 253, ${(pulse * (darkBlend > 0.5 ? 0.65 : 0.36)).toFixed(3)})`;
          ctx.fill();
        }

        rafId = window.requestAnimationFrame(draw);
      };

      const startCanvas = () => {
        if (!rafId) rafId = window.requestAnimationFrame(draw);
      };

      const stopCanvas = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      startCanvas();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopCanvas();
        } else if (!reducedMotionQuery.matches) {
          startCanvas();
        }
      });

      if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', (e) => {
          if (e.matches) {
            stopCanvas();
            ctx.clearRect(0, 0, width, height);
            showAllImmediate();
          }
        });
      }
    }
  }
})();
