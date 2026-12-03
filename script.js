/* ==========================================================================
   Man Yan Chan — Interactive Behavior (Minimal & Dependency-Free)
   ========================================================================== */

(() => {
  'use strict';

  // Footer year
  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Mobile menu drawer
  const menuToggle = document.getElementById('nav-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    mobileDrawer.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  menuToggle?.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.contains('is-open');
    setDrawerOpen(!isOpen);
  });

  document.querySelectorAll('.mobile-drawer__link').forEach((link) => {
    link.addEventListener('click', () => setDrawerOpen(false));
  });

  // Experience progressive disclosure accordions
  const expCards = document.querySelectorAll('.exp-card');
  expCards.forEach((card) => {
    const trigger = card.querySelector('.exp-card__trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const willExpand = !card.classList.contains('is-expanded');
      card.classList.toggle('is-expanded', willExpand);
      trigger.setAttribute('aria-expanded', String(willExpand));
    });
  });

  // Resume modal sheet
  const resumeModal = document.getElementById('resume-modal');
  const resumeBackdrop = document.getElementById('resume-modal-backdrop');
  const resumeCloseBtn = document.getElementById('resume-close-btn');
  const resumePrintBtn = document.getElementById('resume-print-btn');
  const cvTabQuant = document.getElementById('cv-tab-quant');
  const cvTabTrading = document.getElementById('cv-tab-trading');
  const cvContentQuant = document.getElementById('cv-content-quant');
  const cvContentTrading = document.getElementById('cv-content-trading');

  function openResumeModal(version) {
    if (!resumeModal) return;
    if (version) switchResumeVersion(version);
    resumeModal.classList.add('is-open');
    resumeModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setDrawerOpen(false);
    resumeCloseBtn?.focus();
  }

  function closeResumeModal() {
    if (!resumeModal) return;
    resumeModal.classList.remove('is-open');
    resumeModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function switchResumeVersion(version) {
    const isQuant = version === 'quant';
    cvContentQuant?.classList.toggle('is-hidden', !isQuant);
    cvContentTrading?.classList.toggle('is-hidden', isQuant);
    cvTabQuant?.classList.toggle('is-active', isQuant);
    cvTabTrading?.classList.toggle('is-active', !isQuant);
    cvTabQuant?.setAttribute('aria-selected', String(isQuant));
    cvTabTrading?.setAttribute('aria-selected', String(!isQuant));
  }

  document.querySelectorAll('[data-open-resume]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openResumeModal(btn.getAttribute('data-open-resume') || 'quant');
    });
  });

  resumeBackdrop?.addEventListener('click', closeResumeModal);
  resumeCloseBtn?.addEventListener('click', closeResumeModal);
  resumePrintBtn?.addEventListener('click', () => window.print());
  cvTabQuant?.addEventListener('click', () => switchResumeVersion('quant'));
  cvTabTrading?.addEventListener('click', () => switchResumeVersion('trading'));

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (resumeModal?.classList.contains('is-open')) {
        closeResumeModal();
      }
      if (mobileDrawer?.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    }
  });

  // Subtle copy email toast
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const email = 'richard.mychan@gmail.com';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(email).then(() => {
          showToast('Email copied to clipboard');
        }).catch(() => {
          showToast(email);
        });
      } else {
        showToast(email);
      }
    });
  });

  // Scroll-driven reveal animation
  const revealNodes = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealNodes.forEach((node) => revealObserver.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }

  // Active nav link highlight & adaptive dark frosted nav over obsidian sections
  const siteNav = document.getElementById('site-nav');
  const darkSection = document.getElementById('experience');
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function updateNavTheme() {
    if (!siteNav || !darkSection) return;
    const navH = siteNav.offsetHeight || 52;
    const rect = darkSection.getBoundingClientRect();
    const isOverDark = rect.top <= navH * 0.5 && rect.bottom > navH * 0.5;
    siteNav.classList.toggle('is-dark', isOverDark);
  }

  window.addEventListener('scroll', updateNavTheme, { passive: true });
  window.addEventListener('resize', updateNavTheme, { passive: true });
  updateNavTheme();

  if ('IntersectionObserver' in window && observedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => sectionObserver.observe(sec));
  }
})();
