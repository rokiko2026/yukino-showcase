(() => {
  'use strict';

  const timeline = document.getElementById('timeline');
  const axis = document.querySelector('.timeline-axis');
  const progressBar = document.getElementById('timeline-progress');
  const dots = Array.from(document.querySelectorAll('.timeline-dot'));
  const finaleDot = document.querySelector('.finale-dot');
  const chapterDots = dots.filter((dot) => dot !== finaleDot);
  const revealEls = Array.from(document.querySelectorAll('.reveal-fade, .reveal-card'));
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 768px)');

  const getAxisHeight = () => {
    if (!timeline) return 0;
    const timelineRect = timeline.getBoundingClientRect();
    const anchorDot = mobileQuery.matches
      ? chapterDots[chapterDots.length - 1]
      : finaleDot;

    if (!anchorDot) return timeline.offsetHeight;

    const dotRect = anchorDot.getBoundingClientRect();
    const dotCenter = dotRect.top + dotRect.height / 2 - timelineRect.top;
    return Math.max(0, Math.round(dotCenter));
  };

  const syncAxisHeight = () => {
    if (!axis) return 0;
    const h = getAxisHeight();
    axis.style.height = `${h}px`;
    return h;
  };

  const showEverythingImmediately = () => {
    document.documentElement.classList.remove('js-reveal');
    revealEls.forEach((el) => el.classList.add('is-visible'));
    dots.forEach((dot) => dot.classList.add('is-lit'));
    const h = syncAxisHeight();
    if (progressBar) {
      progressBar.style.height = `${h}px`;
    }
  };

  if (reducedMotionQuery.matches) {
    showEverythingImmediately();
    window.addEventListener('resize', () => {
      const h = syncAxisHeight();
      if (progressBar) progressBar.style.height = `${h}px`;
    }, { passive: true });
    return;
  }

  /* One-shot reveal for chapter leads & event cards */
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
      {
        threshold: 0.14,
        rootMargin: '0px 0px -36px 0px'
      }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* Scroll-driven timeline growth & node lighting */
  if (timeline && axis && progressBar) {
    let ticking = false;

    const updateTimeline = () => {
      ticking = false;
      const axisHeight = syncAxisHeight();
      if (axisHeight <= 0) return;

      const rect = timeline.getBoundingClientRect();
      const focusY = window.innerHeight * 0.62;
      const rawProgress = focusY - rect.top;
      const clamped = Math.max(0, Math.min(axisHeight, rawProgress));
      progressBar.style.height = `${clamped}px`;

      dots.forEach((dot) => {
        const dotRect = dot.getBoundingClientRect();
        const dotCenter = dotRect.top + dotRect.height / 2;
        dot.classList.toggle('is-lit', dotCenter <= focusY + 4);
      });
    };

    const requestUpdate = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateTimeline);
      }
    };

    updateTimeline();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', (e) => {
        if (e.matches) {
          window.removeEventListener('scroll', requestUpdate);
          window.removeEventListener('resize', requestUpdate);
          showEverythingImmediately();
        }
      });
    }
  }
})();
