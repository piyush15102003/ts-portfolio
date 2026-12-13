/**
 * Piyush Pandey Portfolio — the honest log
 * Typed hero, scroll reveals, back-to-top, an ambient audio pad tied to
 * scroll position, a 60-day public-contribution ledger, a tag-filterable post stream,
 * a develop-on-click photo gallery with synthesized notes, a private
 * localStorage guestbook, and a `~`-triggered command-shell overlay.
 */

document.documentElement.classList.add('js-ready');

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================
     SHARED SCROLL / NAV HELPERS
     ============================================ */

  function initRevealOnScroll() {
    const targets = document.querySelectorAll('.reveal');
    if (!targets.length) return;

    if (prefersReducedMotion) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  function initBackToTop() {
    const button = document.getElementById('back-to-top');
    if (!button) return;

    window.addEventListener('scroll', () => {
      button.classList.toggle('is-visible', window.scrollY > 600);
    });

    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return false;
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    const heading = target.querySelector('h1, h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus();
    }
    return true;
  }

  /* ============================================
     AUDIO
     ============================================ */

  let audioCtx = null;

  function ensureAudioCtx() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    return audioCtx;
  }

  const NOTE_SCALE = [261.63, 311.13, 349.23, 392.0, 466.16];

  function playNote(index) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freq = NOTE_SCALE[index % NOTE_SCALE.length];
    try {
      [[1, 'triangle', 0.16], [2.005, 'sine', 0.05], [3.01, 'sine', 0.02]].forEach(([mult, type, peak]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq * mult;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(peak, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 2.5);
      });
    } catch (e) {
      /* audio unavailable; fail silently */
    }
  }

  let ambientNodes = null;
  let ambientGain = null;
  let ambientOn = false;

  function setupAmbient() {
    const ctx = ensureAudioCtx();
    if (!ctx || ambientNodes) return;
    const freqs = [130.81, 164.81, 196.0];
    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0;
    ambientGain.connect(ctx.destination);
    ambientNodes = freqs.map((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.value = 0.03;
      osc.connect(gain);
      gain.connect(ambientGain);
      osc.start();
      return osc;
    });

    window.addEventListener('scroll', () => {
      if (!ambientOn || !ambientGain) return;
      const max = document.body.scrollHeight - window.innerHeight || 1;
      const progress = Math.min(1, window.scrollY / max);
      ambientGain.gain.linearRampToValueAtTime(0.05 + progress * 0.08, ctx.currentTime + 0.3);
    });
  }

  function initAmbientToggle() {
    const button = document.getElementById('ambient-toggle');
    if (!button) return;

    button.addEventListener('click', () => {
      setupAmbient();
      ambientOn = !ambientOn;
      button.setAttribute('aria-pressed', String(ambientOn));
      button.textContent = ambientOn ? '[ ambient: on ]' : '[ ambient: off ]';
      if (ambientGain) {
        const ctx = ensureAudioCtx();
        ambientGain.gain.linearRampToValueAtTime(ambientOn ? 0.05 : 0, (ctx && ctx.currentTime + 0.4) || 0.4);
      }
    });
  }

  /* ============================================
     TYPED HERO
     ============================================ */

  const HERO_TEXT_DEFAULT = 'Java backend.\nIdentity, events, scale.';

  /* Product demo videos: any element with data-video="<YouTube id>" becomes a
     click-to-play facade, so no third-party iframe loads until asked. Empty
     data-video means no video yet, and the slot stays hidden. */
  function initDemoVideos() {
    document.querySelectorAll('[data-video]').forEach((slot) => {
      const id = slot.dataset.video.trim();
      if (!id) { slot.hidden = true; return; }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'demo-facade';
      btn.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
      btn.innerHTML = '<span>[ ▶ watch demo ]</span>';
      btn.setAttribute('aria-label', `Play demo video: ${slot.dataset.title || 'product demo'}`);
      btn.addEventListener('click', () => {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&cc_load_policy=1`;
        f.title = slot.dataset.title || 'Product demo';
        f.allow = 'autoplay; encrypted-media; picture-in-picture';
        f.allowFullscreen = true;
        btn.replaceWith(f);
      });
      slot.appendChild(btn);
    });
  }

  function initTypedHero() {
    const el = document.getElementById('typed-hero');
    if (!el) return;
    // a page can override the line via data-text (\n = line break)
    const HERO_TEXT = el.dataset.text ? el.dataset.text.replace(/\\n/g, '\n') : HERO_TEXT_DEFAULT;

    const render = (text) => {
      el.innerHTML = '';
      text.split('\n').forEach((line, i) => {
        if (i > 0) el.appendChild(document.createElement('br'));
        el.appendChild(document.createTextNode(line));
      });
    };

    if (prefersReducedMotion) {
      render(HERO_TEXT);
      return;
    }

    let i = 0;
    const timer = setInterval(() => {
      i++;
      render(HERO_TEXT.slice(0, i));
      if (i >= HERO_TEXT.length) clearInterval(timer);
    }, 45);
  }

  /* ============================================
     CONTRIBUTION LEDGER
     Real data: dates on which a pull request was opened or merged,
     taken from github.com/piyush15102003. Blank days are blank.
     Add new dates here as they happen.
     ============================================ */

  // Generated from GitHub PR history (opened or merged dates). Regenerate, don't hand-edit.
  const CONTRIB_DATES = [
    '2026-08-31',
    '2026-09-02',
    '2026-09-03',
    '2026-09-17',
    '2026-09-21',
    '2026-09-23',
    '2026-09-24',
    '2026-09-29',
    '2026-09-30',
    '2026-10-01',
    '2026-10-04',
    '2026-10-08',
    '2026-10-27',
    '2026-10-28',
    '2026-11-01',
    '2026-11-02',
    '2026-11-04',
    '2026-11-15',
    '2026-11-17',
    '2026-11-20',
    '2026-11-29',
    '2026-12-10',
    '2026-12-12',
  ];

  const CONTRIB_NOTES = {
    '2026-08-31': 'Adyen Java SDK #2057 opened',
    '2026-09-02': 'InterFax #44 opened; InterFax #45 opened',
    '2026-09-03': 'Autodesk Forge #65 opened; Infor ION SDK #22 opened',
    '2026-09-17': 'cri-dockerd #578 opened',
    '2026-09-21': 'TROLIE spec #271 opened; kebab-krafter #28 opened',
    '2026-09-23': 'TROLIE spec #271 merged',
    '2026-09-24': 'ClickHouse JDBC #3146 opened',
    '2026-09-29': 'Turso #9412 opened; Turso #9414 opened',
    '2026-09-30': 'ClickHouse JDBC #3171 merged; ClickHouse JDBC #3171 opened',
    '2026-10-01': 'ClickHouse JDBC #3146 merged',
    '2026-10-04': 'Intuit QuickBooks SDK #254 opened',
    '2026-10-08': 'ClickHouse JDBC #3194 opened',
    '2026-10-27': 'ClickHouse JDBC #3194 merged',
    '2026-10-28': 'Turso #9412 merged',
    '2026-11-01': 'ClickHouse JDBC #3282 opened',
    '2026-11-02': 'ClickHouse JDBC #3282 merged',
    '2026-11-04': 'ClickHouse JDBC #3294 opened',
    '2026-11-15': 'ClickHouse JDBC #3352 opened',
    '2026-11-17': 'ClickHouse JDBC #3294 merged; ClickHouse JDBC #3352 merged',
    '2026-11-20': 'ClickHouse JDBC #3398 opened',
    '2026-11-29': 'Apache DataFusion #27837 opened; Meilisearch LMDB #6 opened',
    '2026-12-10': 'ClickHouse JDBC #3668 opened',
    '2026-12-12': 'Apache Iceberg (Rust) #3929 opened; Kill Bill #2386 opened',
  };

  const LEDGER_DAYS = 60;

  function buildLedgerData() {
    const filled = new Set(CONTRIB_DATES);
    const today = new Date();
    const seq = [];

    for (let back = LEDGER_DAYS - 1; back >= 0; back--) {
      const d = new Date(today);
      d.setDate(d.getDate() - back);
      const iso = d.toISOString().slice(0, 10);
      seq.push({
        iso,
        type: filled.has(iso) ? 'shipped' : 'blank',
        note: CONTRIB_NOTES[iso] || null,
      });
    }
    return seq;
  }

  function initLedger() {
    const grid = document.getElementById('ledger-grid');
    if (!grid) return;

    buildLedgerData().forEach(({ iso, type, note }) => {
      const cell = document.createElement('div');
      cell.className = `ledger-day is-${type}`;
      cell.title = note ? `${iso} — ${note}` : `${iso} — nothing public`;
      grid.appendChild(cell);
    });
  }

  /* ============================================
     STREAM
     ============================================ */

  const POSTS = [
    { date: '12-12', tag: 'BUILD', title: "Apache Iceberg (Rust): return an error instead of panicking on malformed partition bounds. Kill Bill: replace shiro-ehcache3 with an in-house cache adapter." },
    { date: '12-10', tag: 'BUILD', title: "ClickHouse JDBC #3668: read DateTime64 and Time64 with no precision as precision 3." },
    { date: '11-29', tag: 'BUILD', title: "Apache DataFusion: tell apart table-function scans with different arguments. LMDB: backport a mutex-leak fix." },
    { date: '11-17', tag: 'BUILD', title: "ClickHouse merged #3294 and #3352 — rows lost at Native block boundaries, and INSERT targets the parser dropped." },
    { date: '11-02', tag: 'BUILD', title: "ClickHouse merged #3282 — disable_frameworks_detection becomes a driver property." },
    { date: '10-27', tag: 'BUILD', title: "ClickHouse merged #3194 — reject a non-array value instead of silently writing no bytes." },
    { date: '09-30', tag: 'BUILD', title: "ClickHouse merged #3171 — bound parameters instead of concatenated SQL in the JDBC driver." },
    { date: '09-29', tag: 'BUILD', title: "Turso simulator: two PRs on interaction ids and CLI help accuracy." },
    { date: '09-24', tag: 'LEARN', title: "Reading clickhouse-java internals to find where quoting actually breaks." },
    { date: '09-23', tag: 'BUILD', title: "TROLIE spec merged — rate-limit headers standardised to X-RateLimit-*." },
    { date: '09-17', tag: 'BUILD', title: "cri-dockerd: ship the systemd unit files in the Linux static tarballs." },
    { date: '09-03', tag: 'BUILD', title: "Autodesk Forge and Infor ION SDK — two SDK gaps, two PRs." },
  ];

  const STREAM_TAGS = ['BUILD', 'LEARN', 'APPLY', 'LIFE'];

  function initStream() {
    const filterBar = document.getElementById('tag-filters');
    const list = document.getElementById('stream-list');
    if (!filterBar || !list) return;

    let activeTag = null;

    function renderFilters() {
      filterBar.innerHTML = '';
      STREAM_TAGS.forEach((tag) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tag-pill' + (activeTag === tag ? ' is-active' : '');
        btn.textContent = activeTag === tag ? `${tag} ×` : tag;
        btn.addEventListener('click', () => {
          activeTag = activeTag === tag ? null : tag;
          renderFilters();
          renderList();
        });
        filterBar.appendChild(btn);
      });
    }

    function renderList() {
      list.innerHTML = '';
      POSTS.filter((p) => !activeTag || p.tag === activeTag).forEach((post) => {
        const row = document.createElement('article');
        row.className = 'stream-row';

        const date = document.createElement('span');
        date.className = 'stream-date';
        date.textContent = post.date;

        const tag = document.createElement('span');
        tag.className = 'stream-tag';
        tag.textContent = post.tag;

        const title = document.createElement('span');
        title.className = 'stream-title';
        title.textContent = post.title;

        row.append(date, tag, title);
        list.appendChild(row);
      });
    }

    renderFilters();
    renderList();
  }

  /* ============================================
     GALLERY ("UNDEVELOPED")
     ============================================ */

  const GALLERY_CARDS = [
    { no: 'FRAME 01', label: 'chalk, a full board, and a room that stayed', src: 'assets/frames/frame-01.webp', pos: '80% center', alt: 'Piyush teaching at a chalk-covered blackboard in front of a classroom' },
    { no: 'FRAME 02', label: 'the river, through the trees', src: 'assets/frames/frame-02.webp', alt: 'A turquoise river seen from a hillside through bare and leafy trees' },
    { no: 'FRAME 03', label: 'towers, looking straight up at night', src: 'assets/frames/frame-03.webp', alt: 'Lit residential towers framing a night sky with a bright light flare' },
    { no: 'FRAME 04', label: 'New Delhi, the market at full volume', src: 'assets/frames/frame-04.webp', alt: 'Black-and-white photo of a crowded New Delhi market street' },
    { no: 'FRAME 05', label: 'Greater Noida, fog and floodlights', src: 'assets/frames/frame-05.webp', alt: 'Black-and-white night photo of people on a bridge under floodlights in fog' },
  ];

  function initGallery() {
    const grid = document.getElementById('frames-grid');
    const soundToggle = document.getElementById('frames-sound-toggle');
    if (!grid) return;

    let gallerySoundOn = true;
    if (soundToggle) {
      soundToggle.addEventListener('click', () => {
        gallerySoundOn = !gallerySoundOn;
        soundToggle.setAttribute('aria-pressed', String(gallerySoundOn));
        soundToggle.textContent = gallerySoundOn ? '[ sound: on ]' : '[ sound: off ]';
      });
    }

    grid.querySelectorAll('[data-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (gallerySoundOn) playNote(Number(btn.dataset.note));
      });
    });
  }

  /* ============================================
     GUESTBOOK
     ============================================ */

  const GUESTBOOK_KEY = 'piyush_guestbook';

  function initGuestbook() {
    const form = document.getElementById('guestbook-form');
    if (!form) return;
    const nameInput = document.getElementById('gb-name');
    const msgInput = document.getElementById('gb-msg');
    const sent = document.getElementById('guestbook-sent');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const existing = JSON.parse(localStorage.getItem(GUESTBOOK_KEY) || '[]');
        existing.push({ name: nameInput.value, msg: msgInput.value, at: Date.now() });
        localStorage.setItem(GUESTBOOK_KEY, JSON.stringify(existing));
      } catch (e2) {
        /* localStorage unavailable; entry just won't persist */
      }
      nameInput.value = '';
      msgInput.value = '';
      if (sent) sent.hidden = false;
    });
  }

  /* ============================================
     SHELL OVERLAY + COMMAND REGISTRY
     ============================================ */

  function editDistance(a, b) {
    const m = [];
    for (let i = 0; i <= a.length; i++) m[i] = [i];
    for (let j = 0; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        m[i][j] = a[i - 1] === b[j - 1] ? m[i - 1][j - 1] : 1 + Math.min(m[i - 1][j], m[i][j - 1], m[i - 1][j - 1]);
      }
    }
    return m[a.length][b.length];
  }

  const COMMANDS_LIST = ['help', 'goto', 'sudo hire-me', 'badminton', 'uptime', 'email', 'clear'];

  const SECTION_MAP = {
    code: 'products',
    work: 'paid-work', 'paid-work': 'paid-work',
    products: 'products',
    frames: 'frames', guestbook: 'guestbook',
  };

  function initShellOverlay() {
    const overlay = document.getElementById('shell-overlay');
    const backdrop = document.getElementById('shell-backdrop');
    const scrollback = document.getElementById('shell-scrollback');
    const form = document.getElementById('shell-form');
    const input = document.getElementById('shell-input');
    if (!overlay || !backdrop || !scrollback || !form || !input) return;

    function printLines(lines, className) {
      lines.forEach((text) => {
        const p = document.createElement('p');
        if (className) p.className = className;
        p.textContent = text;
        scrollback.appendChild(p);
      });
      scrollback.scrollTop = scrollback.scrollHeight;
    }

    function echoInput(text) {
      printLines([`$ ${text}`], 'shell-echo');
    }

    function openShell() {
      overlay.hidden = false;
      if (!scrollback.childElementCount) {
        printLines(["piyush's shell — type 'help'"]);
      }
      setTimeout(() => input.focus(), 30);
    }

    function closeShell() {
      overlay.hidden = true;
    }

    const COMMANDS = {
      help: () => printLines(['goto <products|work|frames|guestbook>', 'sudo hire-me', 'badminton', 'uptime', 'email', 'clear']),
      goto: (args) => {
        const id = SECTION_MAP[(args[0] || '').toLowerCase()];
        if (id) {
          scrollToSection(id);
          closeShell();
        } else {
          printLines([`no such section: ${args[0] || ''}`]);
        }
      },
      cat: (args) => {
        const arg = args.join(' ').replace('log/', '');
        const hit = POSTS.find((p) => arg.toLowerCase().includes(p.date) || p.title.toLowerCase().includes(arg.toLowerCase()));
        printLines(hit ? [`[${hit.tag}] ${hit.date} — ${hit.title}`] : ["cat: no matching entry — try 'grep' instead"]);
      },
      grep: (args) => {
        const q = args.join(' ').toLowerCase();
        const hits = POSTS.filter((p) => p.title.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q));
        printLines(hits.length ? hits.map((h) => `${h.date} [${h.tag}] ${h.title}`) : [`grep: no matches for '${args.join(' ')}'`]);
      },
      sudo: (args) => {
        const joined = args.join(' ');
        if (joined === 'hire-me') printLines(['permission granted.', "let's talk: piyushpandey1510@outlook.com"]);
        else printLines([`sudo: password required for '${joined}'`]);
      },
      badminton: () => printLines(['0-1 today. reset achieved anyway.']),
      uptime: () => printLines(['5 products shipped in TypeScript. 2 live, 1 in pilot.']),
      email: () => {
        window.location.href = 'mailto:piyushpandey1510@outlook.com';
        printLines(['opening mail client...']);
      },
      clear: () => { scrollback.innerHTML = ''; },
    };

    function runShell(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return;
      echoInput(trimmed);
      const [cmd, ...args] = trimmed.split(/\s+/);
      const handler = COMMANDS[cmd.toLowerCase()];
      if (handler) {
        handler(args);
        return;
      }
      const guess = COMMANDS_LIST.reduce(
        (best, c) => {
          const dist = editDistance(cmd.toLowerCase(), c.split(' ')[0]);
          return dist < best.dist ? { cmd: c, dist } : best;
        },
        { cmd: null, dist: 99 }
      );
      if (guess.cmd && guess.dist <= 2) {
        printLines([`command not found: ${cmd} — did you mean '${guess.cmd}'?`]);
      } else {
        printLines([`command not found: ${cmd} — type 'help'`]);
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = input.value;
      input.value = '';
      runShell(value);
    });

    backdrop.addEventListener('click', closeShell);

    document.addEventListener('keydown', (e) => {
      if (e.key === '~' && overlay.hidden) {
        e.preventDefault();
        openShell();
      } else if (e.key === 'Escape' && !overlay.hidden) {
        closeShell();
      }
    });
  }

  /* ============================================
     INIT
     ============================================ */

  document.addEventListener('DOMContentLoaded', () => {
    initTypedHero();
    initAmbientToggle();
    initLedger();
    initStream();
    initGallery();
    initDemoVideos();
    initGuestbook();
    initShellOverlay();
    initRevealOnScroll();
    initBackToTop();
  });
})();
