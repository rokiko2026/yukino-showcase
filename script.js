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
    const handleResize = (e) => {
      if (e.matches) closeMenu();
    };
    if (typeof desktopMedia.addEventListener === 'function') {
      desktopMedia.addEventListener('change', handleResize);
    }
  }

  /* Segmented scenario tabs with full keyboard navigation */
  const tabList = document.querySelector('[role="tablist"]');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls') || ''))
      .filter(Boolean);

    const activateTab = (targetTab, shouldFocus = false) => {
      tabs.forEach((tab) => {
        const isSelected = tab === targetTab;
        tab.classList.toggle('is-active', isSelected);
        tab.setAttribute('aria-selected', String(isSelected));
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
      });

      const targetPanelId = targetTab.getAttribute('aria-controls');
      panels.forEach((panel) => {
        const isMatch = panel.id === targetPanelId;
        panel.hidden = !isMatch;
        panel.classList.toggle('is-active', isMatch);
      });

      if (shouldFocus) {
        targetTab.focus();
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab, false));

      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          activateTab(tabs[nextIndex], true);
        }
      });
    });
  }

  /* Active navigation link tracking */
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const observedTargets = navLinks
    .map((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (observedTargets.length > 0 && 'IntersectionObserver' in window) {
    const setCurrent = (activeId) => {
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-current', isMatch);
        if (isMatch) {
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
