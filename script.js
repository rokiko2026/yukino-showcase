(() => {
  'use strict';

  /* Mobile navigation menu */
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');

  const closeMenu = () => {
    if (!toggle || !menu) return;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '打开导航菜单');
  };

  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? '关闭导航菜单' : '打开导航菜单');
    });

    menu.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });

    const desktopMedia = window.matchMedia('(min-width: 769px)');
    if (typeof desktopMedia.addEventListener === 'function') {
      desktopMedia.addEventListener('change', (e) => {
        if (e.matches) closeMenu();
      });
    }
  }

  /* Highlights pill tab carousel */
  const highlightTabs = Array.from(document.querySelectorAll('.pill-tab'));
  if (highlightTabs.length > 0) {
    const highlightPanels = highlightTabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls') || ''))
      .filter(Boolean);

    const activateHighlight = (targetTab, focusTab = false) => {
      highlightTabs.forEach((tab) => {
        const active = tab === targetTab;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });

      const panelId = targetTab.getAttribute('aria-controls');
      highlightPanels.forEach((panel) => {
        const match = panel.id === panelId;
        panel.hidden = !match;
        panel.classList.toggle('is-active', match);
      });

      if (focusTab) targetTab.focus();
    };

    highlightTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateHighlight(tab, false));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight') next = (index + 1) % highlightTabs.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + highlightTabs.length) % highlightTabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = highlightTabs.length - 1;
        if (next !== null) {
          event.preventDefault();
          activateHighlight(highlightTabs[next], true);
        }
      });
    });
  }

  /* Design explorer expandable capsules synced with visual stage */
  const explorerItems = Array.from(document.querySelectorAll('.explorer-item'));
  const explorerStages = Array.from(document.querySelectorAll('.explorer-visual'));

  if (explorerItems.length > 0) {
    const selectExplorer = (targetItem) => {
      const visualKey = targetItem.dataset.visual;

      explorerItems.forEach((item) => {
        const open = item === targetItem;
        item.classList.toggle('is-open', open);
        const btn = item.querySelector('.explorer-trigger');
        const content = item.querySelector('.explorer-content');
        if (btn) btn.setAttribute('aria-expanded', String(open));
        if (content) content.hidden = !open;
      });

      explorerStages.forEach((stage) => {
        stage.classList.toggle('is-active', stage.dataset.stage === visualKey);
      });
    };

    explorerItems.forEach((item) => {
      const btn = item.querySelector('.explorer-trigger');
      if (btn) {
        btn.addEventListener('click', () => selectExplorer(item));
      }
    });
  }

  /* Horizontal scenario gallery buttons */
  const track = document.getElementById('scenario-track');
  const prevBtn = document.querySelector('[data-gallery-prev]');
  const nextBtn = document.querySelector('[data-gallery-next]');

  if (track && prevBtn && nextBtn) {
    const scrollStep = () => Math.max(track.clientWidth * 0.72, 300);

    prevBtn.addEventListener('click', () => {
      track.scrollBy({ left: -scrollStep(), behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', () => {
      track.scrollBy({ left: scrollStep(), behavior: 'smooth' });
    });
  }

  /* Active navigation link tracking */
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const observedTargets = navLinks
    .map((link) => {
      const section = document.getElementById(link.getAttribute('href').slice(1));
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (observedTargets.length > 0 && 'IntersectionObserver' in window) {
    const setCurrent = (activeId) => {
      navLinks.forEach((link) => {
        const match = link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-current', match);
        if (match) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const navObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setCurrent(visible[0].target.id);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: 0
      }
    );

    observedTargets.forEach(({ section }) => navObserver.observe(section));
  }

  /* Subtle scroll reveal respecting prefers-reduced-motion */
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const revealItems = document.querySelectorAll('.reveal');

  const showAll = () => {
    document.documentElement.classList.remove('js-reveal');
    revealItems.forEach((el) => el.classList.add('is-visible'));
  };

  if (revealItems.length > 0 && 'IntersectionObserver' in window && !reducedMotionQuery.matches) {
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
        threshold: 0.1,
        rootMargin: '0px 0px -32px 0px'
      }
    );

    revealItems.forEach((el) => revealObserver.observe(el));

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', (e) => {
        if (e.matches) {
          revealObserver.disconnect();
          showAll();
        }
      });
    }
  } else {
    showAll();
  }
})();
