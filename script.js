/* ==========================================================================
   Man Yan Chan — Interactive Behavior & Live GitHub Resume Sync
   ========================================================================== */

(() => {
  'use strict';

  const RESUME_REPO = 'manyan-chan/resume';
  const RESUME_RAW_BASE = `https://raw.githubusercontent.com/${RESUME_REPO}/HEAD`;
  const RESUME_VARIANTS = {
    quant: {
      file: 'resume_quant.tex',
      tab: 'Quant',
      label: 'Quantitative Developer'
    },
    dev: {
      file: 'resume_dev.tex',
      tab: 'Software',
      label: 'Software Engineer'
    },
    support: {
      file: 'resume_support.tex',
      tab: 'Support',
      label: 'Front-Office Production Support'
    },
    data: {
      file: 'resume_data.tex',
      tab: 'Data',
      label: 'Data & Analytics Engineer'
    },
    ai: {
      file: 'resume_ai.tex',
      tab: 'AI / ML',
      label: 'AI / Machine Learning Engineer'
    },
    devops: {
      file: 'resume_devops.tex',
      tab: 'DevOps',
      label: 'DevOps & SRE'
    }
  };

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
    setDrawerOpen(!mobileDrawer.classList.contains('is-open'));
  });

  document.querySelectorAll('.mobile-drawer__link').forEach((link) => {
    link.addEventListener('click', () => setDrawerOpen(false));
  });

  // Experience progressive disclosure accordions
  document.querySelectorAll('.exp-card').forEach((card) => {
    const trigger = card.querySelector('.exp-card__trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const willExpand = !card.classList.contains('is-expanded');
      card.classList.toggle('is-expanded', willExpand);
      trigger.setAttribute('aria-expanded', String(willExpand));
    });
  });

  // ========================================================================
  // Lightweight LaTeX Resume Parser (for manyan-chan/resume resume.sty macros)
  // ========================================================================

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const trimmed = url.trim();
    if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function skipWs(src, idx) {
    while (idx < src.length && /\s/.test(src[idx])) idx++;
    return idx;
  }

  function readBraceArg(src, idx) {
    const start = skipWs(src, idx);
    if (src[start] !== '{') return null;
    let depth = 0;
    let i = start;
    while (i < src.length) {
      const ch = src[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return {
            content: src.slice(start + 1, i),
            next: i + 1
          };
        }
      }
      i++;
    }
    return null;
  }

  function formatInlineLatex(raw) {
    let i = 0;
    let out = '';

    while (i < raw.length) {
      const ch = raw[i];

      // Inline math mode: $...$
      if (ch === '$') {
        const end = raw.indexOf('$', i + 1);
        if (end !== -1) {
          const math = raw
            .slice(i + 1, end)
            .replace(/\\log\b/g, 'log')
            .replace(/\\times\b/g, '×')
            .replace(/\\cdot\b/g, '·');
          out += `<em>${escapeHtml(math)}</em>`;
          i = end + 1;
          continue;
        }
      }

      // LaTeX commands
      if (ch === '\\') {
        const rest = raw.slice(i);

        // Escaped special characters
        if (/^\\[#&%_$]/.test(rest)) {
          out += escapeHtml(rest[1]);
          i += 2;
          continue;
        }
        if (rest.startsWith('\\;') || rest.startsWith('\\ ') || rest.startsWith('\\,')) {
          out += ' ';
          i += 2;
          continue;
        }
        if (rest.startsWith('\\textbar')) {
          out += ' | ';
          i += 8;
          continue;
        }
        if (rest.startsWith('\\textbf')) {
          const arg = readBraceArg(raw, i + 7);
          if (arg) {
            out += `<strong>${formatInlineLatex(arg.content)}</strong>`;
            i = arg.next;
            continue;
          }
        }
        if (rest.startsWith('\\textit') || rest.startsWith('\\emph')) {
          const cmdLen = rest.startsWith('\\textit') ? 7 : 5;
          const arg = readBraceArg(raw, i + cmdLen);
          if (arg) {
            out += `<em>${formatInlineLatex(arg.content)}</em>`;
            i = arg.next;
            continue;
          }
        }
        if (rest.startsWith('\\href')) {
          const urlArg = readBraceArg(raw, i + 5);
          const textArg = urlArg ? readBraceArg(raw, urlArg.next) : null;
          if (urlArg && textArg) {
            const safeUrl = sanitizeUrl(urlArg.content);
            const inner = formatInlineLatex(textArg.content);
            out += safeUrl
              ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
              : inner;
            i = textArg.next;
            continue;
          }
        }
        if (rest.startsWith('\\vspace')) {
          const arg = readBraceArg(raw, i + 7);
          if (arg) {
            i = arg.next;
            continue;
          }
        }
        if (rest.startsWith('\\small') || rest.startsWith('\\normalsize') || rest.startsWith('\\par')) {
          const match = rest.match(/^\\[a-zA-Z]+/);
          i += match ? match[0].length : 1;
          continue;
        }

        // Unknown command: skip command name safely
        const unknown = rest.match(/^\\[a-zA-Z]+/);
        if (unknown) {
          i += unknown[0].length;
          continue;
        }
        i += 1;
        continue;
      }

      // Dashes
      if (raw.startsWith('---', i)) {
        out += '&mdash;';
        i += 3;
        continue;
      }
      if (raw.startsWith('--', i)) {
        out += '&ndash;';
        i += 2;
        continue;
      }

      // Grouping braces (strip outer braces cleanly)
      if (ch === '{' || ch === '}') {
        i += 1;
        continue;
      }

      out += escapeHtml(ch);
      i += 1;
    }

    return out.replace(/\s{2,}/g, ' ').trim();
  }

  function stripLatexComments(tex) {
    return tex
      .split('\n')
      .map((line) => {
        let out = '';
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) break;
          out += line[i];
        }
        return out;
      })
      .join('\n');
  }

  function parseResumeLatex(texSource) {
    const clean = stripLatexComments(texSource);
    const beginMatch = clean.indexOf('\\begin{document}');
    const endMatch = clean.indexOf('\\end{document}');
    const body =
      beginMatch !== -1
        ? clean.slice(beginMatch + '\\begin{document}'.length, endMatch !== -1 ? endMatch : clean.length)
        : clean;

    let subtitle = '';
    const sections = [];
    let currentSection = null;
    let currentJob = null;

    let i = 0;
    while (i < body.length) {
      i = skipWs(body, i);
      if (i >= body.length) break;

      const rest = body.slice(i);

      if (rest.startsWith('\\resumeheader')) {
        const arg = readBraceArg(body, i + '\\resumeheader'.length);
        if (arg) {
          subtitle = formatInlineLatex(arg.content);
          i = arg.next;
          continue;
        }
      }

      if (rest.startsWith('\\ressection')) {
        const arg = readBraceArg(body, i + '\\ressection'.length);
        if (arg) {
          currentJob = null;
          currentSection = {
            title: formatInlineLatex(arg.content),
            items: []
          };
          sections.push(currentSection);
          i = arg.next;
          continue;
        }
      }

      if (rest.startsWith('\\skill') && currentSection) {
        const a1 = readBraceArg(body, i + '\\skill'.length);
        const a2 = a1 ? readBraceArg(body, a1.next) : null;
        if (a1 && a2) {
          currentSection.items.push({
            type: 'skill',
            label: formatInlineLatex(a1.content),
            value: formatInlineLatex(a2.content)
          });
          i = a2.next;
          continue;
        }
      }

      if (rest.startsWith('\\job') && currentSection) {
        const a1 = readBraceArg(body, i + '\\job'.length);
        const a2 = a1 ? readBraceArg(body, a1.next) : null;
        const a3 = a2 ? readBraceArg(body, a2.next) : null;
        const a4 = a3 ? readBraceArg(body, a3.next) : null;
        if (a1 && a2 && a3 && a4) {
          currentJob = {
            type: 'job',
            company: formatInlineLatex(a1.content),
            dates: formatInlineLatex(a2.content),
            role: formatInlineLatex(a3.content),
            location: formatInlineLatex(a4.content),
            bullets: []
          };
          currentSection.items.push(currentJob);
          i = a4.next;
          continue;
        }
      }

      if (rest.startsWith('\\begin{bullets}')) {
        const closeIdx = body.indexOf('\\end{bullets}', i);
        if (closeIdx !== -1) {
          const inner = body.slice(i + '\\begin{bullets}'.length, closeIdx);
          const parts = inner
            .split(/\\item\b/)
            .map((p) => p.trim())
            .filter(Boolean);
          if (currentJob) {
            parts.forEach((p) => currentJob.bullets.push(formatInlineLatex(p)));
          } else if (currentSection) {
            currentSection.items.push({
              type: 'bullets',
              bullets: parts.map((p) => formatInlineLatex(p))
            });
          }
          i = closeIdx + '\\end{bullets}'.length;
          continue;
        }
      }

      if (rest.startsWith('\\project') && currentSection) {
        const a1 = readBraceArg(body, i + '\\project'.length);
        const a2 = a1 ? readBraceArg(body, a1.next) : null;
        const a3 = a2 ? readBraceArg(body, a2.next) : null;
        const a4 = a3 ? readBraceArg(body, a3.next) : null;
        if (a1 && a2 && a3 && a4) {
          currentSection.items.push({
            type: 'project',
            title: formatInlineLatex(a1.content),
            tech: formatInlineLatex(a2.content),
            url: sanitizeUrl(a3.content),
            desc: formatInlineLatex(a4.content)
          });
          i = a4.next;
          continue;
        }
      }

      if (rest.startsWith('\\edu') && currentSection) {
        const a1 = readBraceArg(body, i + '\\edu'.length);
        const a2 = a1 ? readBraceArg(body, a1.next) : null;
        const a3 = a2 ? readBraceArg(body, a2.next) : null;
        if (a1 && a2 && a3) {
          currentSection.items.push({
            type: 'edu',
            school: formatInlineLatex(a1.content),
            dates: formatInlineLatex(a2.content),
            degree: formatInlineLatex(a3.content)
          });
          i = a3.next;
          continue;
        }
      }

      // Freeform braced block such as {\small ...} (Summary, Certifications & Languages)
      if (body[i] === '{' && currentSection) {
        const block = readBraceArg(body, i);
        if (block) {
          const paragraphs = block.content
            .replace(/\\vspace\{[^}]*\}/g, '')
            .split(/\\par\b|\n\s*\n/)
            .map((p) => formatInlineLatex(p))
            .filter(Boolean);
          paragraphs.forEach((p) => {
            currentSection.items.push({ type: 'paragraph', html: p });
          });
          i = block.next;
          continue;
        }
      }

      // Advance past any unrecognized character
      i++;
    }

    return { subtitle, sections };
  }

  function renderParsedResume(parsed) {
    return parsed.sections
      .map((sec) => {
        const hasOnlySkills = sec.items.length > 0 && sec.items.every((it) => it.type === 'skill');
        let innerHtml = '';

        if (hasOnlySkills) {
          innerHtml = `<div class="cv-skills-list">${sec.items
            .map((s) => `<p><strong>${s.label}:</strong> ${s.value}</p>`)
            .join('')}</div>`;
        } else {
          innerHtml = sec.items
            .map((item) => {
              if (item.type === 'skill') {
                return `<div class="cv-skills-list"><p><strong>${item.label}:</strong> ${item.value}</p></div>`;
              }
              if (item.type === 'job') {
                const locHtml = item.location ? `<span class="cv-role__loc">${item.location}</span>` : '';
                const bulletsHtml = item.bullets.length
                  ? `<ul class="cv-role__list">${item.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`
                  : '';
                return `
                  <div class="cv-role">
                    <div class="cv-role__top">
                      <span>${item.company}</span>
                      <span class="cv-role__date">${item.dates}</span>
                    </div>
                    <div class="cv-role__subrow">
                      <span class="cv-role__sub">${item.role}</span>
                      ${locHtml}
                    </div>
                    ${bulletsHtml}
                  </div>`;
              }
              if (item.type === 'project') {
                const titleHtml = item.url
                  ? `<a class="cv-project__title" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${item.title}</a>`
                  : `<span class="cv-project__title">${item.title}</span>`;
                return `<p class="cv-project">${titleHtml} &nbsp;|&nbsp; <span class="cv-project__tech">${item.tech}</span> &mdash; ${item.desc}</p>`;
              }
              if (item.type === 'edu') {
                return `
                  <div class="cv-edu-row">
                    <div class="cv-edu-row__top">
                      <strong>${item.school}</strong>
                      <span class="cv-role__date">${item.dates}</span>
                    </div>
                    <p class="cv-edu-row__degree">${item.degree}</p>
                  </div>`;
              }
              if (item.type === 'bullets') {
                return `<ul class="cv-role__list">${item.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`;
              }
              return `<p class="cv-paragraph">${item.html}</p>`;
            })
            .join('');
        }

        return `
          <div class="cv-section">
            <h3 class="cv-section__title">${sec.title}</h3>
            ${innerHtml}
          </div>`;
      })
      .join('');
  }

  // Expose parser for Node verification tests if imported
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseResumeLatex, renderParsedResume };
    return;
  }

  // ========================================================================
  // Resume Modal Sheet Controller (Live-Synced with github.com/manyan-chan/resume)
  // ========================================================================

  const resumeModal = document.getElementById('resume-modal');
  const resumeBackdrop = document.getElementById('resume-modal-backdrop');
  const resumeCloseBtn = document.getElementById('resume-close-btn');
  const resumePrintBtn = document.getElementById('resume-print-btn');
  const resumeBodyEl = document.getElementById('resume-dynamic-body');
  const resumeSubtitleEl = document.getElementById('resume-header-subtitle');
  const resumeStatusEl = document.getElementById('resume-source-status');
  const resumeSourceFileLink = document.getElementById('resume-source-file-link');
  const segmentedEl = document.querySelector('#resume-modal .segmented');

  const resumeCache = new Map();
  let activeVariant = 'quant';
  let activeRequestId = 0;
  let repoDiscoveryAttempted = false;
  let latestCommitMeta = '';

  function getVariantTabs() {
    return Array.from(document.querySelectorAll('[data-cv-variant]'));
  }

  function formatTabTitleFromFilename(filename) {
    const stem = filename.replace(/^resume_/i, '').replace(/\.tex$/i, '');
    return stem
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => (part.length <= 2 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1)))
      .join(' ');
  }

  async function discoverRepoResumes() {
    if (repoDiscoveryAttempted) return;
    repoDiscoveryAttempted = true;

    try {
      const [contentsRes, commitRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${RESUME_REPO}/contents`, { cache: 'no-cache' }),
        fetch(`https://api.github.com/repos/${RESUME_REPO}/commits/HEAD`, { cache: 'no-cache' })
      ]);

      if (commitRes.ok) {
        const commitData = await commitRes.json();
        const iso = commitData?.commit?.committer?.date || commitData?.commit?.author?.date;
        if (iso) {
          const formatted = new Date(iso).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          });
          latestCommitMeta = ` · Updated ${formatted}`;
          if (resumeStatusEl && RESUME_VARIANTS[activeVariant] && resumeCache.has(activeVariant)) {
            resumeStatusEl.textContent = `Live from ${RESUME_REPO} · ${RESUME_VARIANTS[activeVariant].file}${latestCommitMeta}`;
          }
        }
      }

      if (!contentsRes.ok || !segmentedEl) return;
      const entries = await contentsRes.json();
      if (!Array.isArray(entries)) return;

      const knownFiles = new Set(Object.values(RESUME_VARIANTS).map((v) => v.file));
      entries
        .filter((entry) => entry.type === 'file' && /\.tex$/i.test(entry.name) && !knownFiles.has(entry.name))
        .forEach((entry) => {
          const key = entry.name.replace(/^resume_/i, '').replace(/\.tex$/i, '').toLowerCase();
          const label = formatTabTitleFromFilename(entry.name);
          RESUME_VARIANTS[key] = { file: entry.name, tab: label, label };

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.role = 'tab';
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'segmented__btn';
          btn.setAttribute('data-cv-variant', key);
          btn.textContent = label;
          btn.addEventListener('click', () => loadResumeVariant(key));
          segmentedEl.appendChild(btn);
        });
    } catch (_err) {
      // Quietly continue with default known variants if REST API is rate-limited
    }
  }

  async function loadResumeVariant(variantKey) {
    const key = RESUME_VARIANTS[variantKey] ? variantKey : 'quant';
    const meta = RESUME_VARIANTS[key];
    activeVariant = key;

    getVariantTabs().forEach((tab) => {
      const isSelected = tab.getAttribute('data-cv-variant') === key;
      tab.classList.toggle('is-active', isSelected);
      tab.setAttribute('aria-selected', String(isSelected));
    });

    if (resumeSourceFileLink) {
      resumeSourceFileLink.href = `https://github.com/${RESUME_REPO}/blob/HEAD/${meta.file}`;
    }

    if (resumeCache.has(key)) {
      const cached = resumeCache.get(key);
      if (resumeSubtitleEl && cached.subtitle) resumeSubtitleEl.innerHTML = cached.subtitle;
      if (resumeBodyEl) resumeBodyEl.innerHTML = cached.html;
      if (resumeStatusEl) resumeStatusEl.textContent = `Live from ${RESUME_REPO} · ${meta.file}${latestCommitMeta}`;
      return;
    }

    const requestId = ++activeRequestId;
    if (resumeStatusEl) resumeStatusEl.textContent = `Fetching ${meta.file} from GitHub…`;
    if (resumeBodyEl) {
      resumeBodyEl.innerHTML = `<div class="cv-loading">Fetching latest ${escapeHtml(meta.label)} resume from github.com/${RESUME_REPO}&hellip;</div>`;
    }

    const rawUrl = `${RESUME_RAW_BASE}/${meta.file}`;

    try {
      const response = await fetch(rawUrl, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const tex = await response.text();
      const parsed = parseResumeLatex(tex);
      const html = renderParsedResume(parsed);

      resumeCache.set(key, { subtitle: parsed.subtitle, html });

      if (requestId !== activeRequestId) return;
      if (resumeSubtitleEl && parsed.subtitle) resumeSubtitleEl.innerHTML = parsed.subtitle;
      if (resumeBodyEl) resumeBodyEl.innerHTML = html;
      if (resumeStatusEl) resumeStatusEl.textContent = `Live from ${RESUME_REPO} · ${meta.file}${latestCommitMeta}`;
    } catch (_err) {
      if (requestId !== activeRequestId) return;
      if (resumeStatusEl) resumeStatusEl.textContent = `Could not reach raw.githubusercontent.com`;
      if (resumeBodyEl) {
        resumeBodyEl.innerHTML = `
          <div class="cv-loading">
            <p style="margin-bottom: 12px;">Unable to fetch <strong>${escapeHtml(meta.file)}</strong> directly from GitHub in this network environment.</p>
            <p>
              <a href="https://github.com/${RESUME_REPO}/blob/HEAD/${meta.file}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-link); font-weight: 500;">View ${escapeHtml(meta.file)} on GitHub &rsaquo;</a>
              &nbsp;&nbsp;&middot;&nbsp;&nbsp;
              <a href="https://github.com/${RESUME_REPO}/actions/workflows/compile-resume.yml" target="_blank" rel="noopener noreferrer" style="color: var(--accent-link); font-weight: 500;">Download compiled PDFs &rsaquo;</a>
            </p>
          </div>`;
      }
    }
  }

  function openResumeModal(variant) {
    if (!resumeModal) return;
    resumeModal.classList.add('is-open');
    resumeModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setDrawerOpen(false);
    discoverRepoResumes();
    loadResumeVariant(variant || activeVariant);
    resumeCloseBtn?.focus();
  }

  function closeResumeModal() {
    if (!resumeModal) return;
    resumeModal.classList.remove('is-open');
    resumeModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-resume]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openResumeModal(btn.getAttribute('data-open-resume') || 'quant');
    });
  });

  getVariantTabs().forEach((tab) => {
    tab.addEventListener('click', () => {
      loadResumeVariant(tab.getAttribute('data-cv-variant') || 'quant');
    });
  });

  resumeBackdrop?.addEventListener('click', closeResumeModal);
  resumeCloseBtn?.addEventListener('click', closeResumeModal);
  resumePrintBtn?.addEventListener('click', () => window.print());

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
        navigator.clipboard
          .writeText(email)
          .then(() => showToast('Email copied to clipboard'))
          .catch(() => showToast(email));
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
