/* ============================================================
   METASPOTLIGHT — main.js
   ============================================================ */

/* ── THEME SYSTEM ─────────────────────────────────────────── */
const THEMES = {
  blue:    { name:'Electric Blue', color:'#1847F8' },
  violet:  { name:'Violet',        color:'#7C3AED' },
  rose:    { name:'Hot Pink',      color:'#E91E8C' },
  emerald: { name:'Emerald',       color:'#059669' },
  amber:   { name:'Amber',         color:'#D97706' },
  crimson: { name:'Crimson',       color:'#DC2626' },
};

function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('ms-theme', t);
  document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s.dataset.theme === t));
}

const savedTheme = localStorage.getItem('ms-theme') || 'blue';
applyTheme(savedTheme);

document.addEventListener('DOMContentLoaded', () => {
  /* ── BUILD THEME SWATCHES ─────────────────────────────── */
  const panel = document.getElementById('theme-panel');
  const toggleBtn = document.getElementById('theme-toggle');
  if (panel) {
    Object.entries(THEMES).forEach(([key, val]) => {
      const s = document.createElement('button');
      s.className = 'swatch';
      s.dataset.theme = key;
      s.dataset.name = val.name;
      s.style.background = val.color;
      s.setAttribute('title', val.name);
      if (key === savedTheme) s.classList.add('active');
      s.addEventListener('click', () => {
        applyTheme(key);
        panel.classList.remove('open');
      });
      panel.appendChild(s);
    });
  }
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      panel?.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#theme-switcher')) panel?.classList.remove('open');
    });
  }

  /* ── CURSOR ───────────────────────────────────────────── */
  const curDot  = document.getElementById('cursor-dot');
  const curRing = document.getElementById('cursor-ring');
  let rawX = window.innerWidth / 2, rawY = window.innerHeight / 2;
  let ringX = rawX, ringY = rawY;
  let isTouch = false;

  window.addEventListener('touchstart', () => { isTouch = true; }, { once: true });
  document.addEventListener('mousemove', e => { rawX = e.clientX; rawY = e.clientY; });

  document.querySelectorAll('a,button,.port-card,.srv-card,.val-card,.faq-item,.clink,.swatch,.sv-stat').forEach(el => {
    el.addEventListener('mouseenter', () => curRing?.classList.add('grow'));
    el.addEventListener('mouseleave', () => curRing?.classList.remove('grow'));
  });

  /* ── FLASHLIGHT ENGINE ────────────────────────────────── */
  const flGlow = document.getElementById('fl-glow');
  let flGlowX = window.innerWidth / 2;
  let flGlowY = window.innerHeight / 2;
  let targetFlX = flGlowX, targetFlY = flGlowY;

  // Collect all spotlight-card targets once
  const FL_SELECTOR = '.srv-card,.val-card,.sv-stat,.res-cell,.port-card,.proc-step,.faq-item,.clink';
  let flCards = [];

  function collectFlCards() {
    document.querySelectorAll(FL_SELECTOR).forEach(el => el.classList.add('fl-card'));
    flCards = Array.from(document.querySelectorAll('.fl-card'));
  }
  collectFlCards();

  // Activate ambient glow after hero (or immediately on sub-pages)
  const heroEl = document.getElementById('hero');
  if (!heroEl) {
    setTimeout(() => flGlow?.classList.add('active'), 400);
  } else {
    new IntersectionObserver(([e]) => {
      flGlow?.classList.toggle('active', !e.isIntersecting);
    }, { threshold: 0.05 }).observe(heroEl);
  }

  const LIT_RADIUS = 280;

  function updateCardLighting(mx, my) {
    flCards.forEach(el => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width  / 2;
      const cy = r.top  + r.height / 2;
      const dist = Math.sqrt((mx - cx) ** 2 + (my - cy) ** 2);
      el.classList.toggle('fl-lit', dist < LIT_RADIUS);
    });
  }

  document.addEventListener('mousemove', e => {
    targetFlX = e.clientX;
    targetFlY = e.clientY;
    // Throttle card check to once per frame via flag
    lastLitFrame = 0;
  });

  /* ── MASTER RAF LOOP ──────────────────────────────────── */
  let frameCount = 0;
  function rafLoop() {
    frameCount++;
    if (!isTouch) {
      // Cursor dot — snap
      if (curDot) {
        curDot.style.left = rawX + 'px';
        curDot.style.top  = rawY + 'px';
      }
      // Cursor ring — lag
      ringX += (rawX - ringX) * 0.12;
      ringY += (rawY - ringY) * 0.12;
      if (curRing) {
        curRing.style.left = ringX + 'px';
        curRing.style.top  = ringY + 'px';
      }
      // Ambient glow — slow weighted ease
      flGlowX += (targetFlX - flGlowX) * 0.06;
      flGlowY += (targetFlY - flGlowY) * 0.06;
      if (flGlow) {
        flGlow.style.left = flGlowX + 'px';
        flGlow.style.top  = flGlowY + 'px';
      }
      // Card proximity lighting — every 2nd frame for perf
      if (frameCount % 2 === 0) {
        updateCardLighting(rawX, rawY);
      }
    }
    requestAnimationFrame(rafLoop);
  }
  rafLoop();

  // Re-check card lighting on scroll (cards shift in viewport)
  window.addEventListener('scroll', () => {
    updateCardLighting(rawX, rawY);
  }, { passive: true });

  /* ── NAV ──────────────────────────────────────────────── */
  const navEl  = document.getElementById('nav');
  const hamBtn = document.getElementById('ham');
  const mnavEl = document.getElementById('mnav');

  window.addEventListener('scroll', () => {
    navEl?.classList.toggle('scrolled', window.scrollY > 60);
    updatePageDots();
  }, { passive: true });

  hamBtn?.addEventListener('click', function () {
    this.classList.toggle('open');
    mnavEl?.classList.toggle('open');
  });
  mnavEl?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    hamBtn?.classList.remove('open');
    mnavEl?.classList.remove('open');
  }));

  // Active nav link
  const currentPage = document.body.dataset.page || 'index';
  document.querySelectorAll('.nav-links a[data-page], .mobile-nav a[data-page]').forEach(a => {
    if (a.dataset.page === currentPage) a.classList.add('active');
  });

  /* ── PAGE DOTS (index only) ───────────────────────────── */
  const pdotSections = ['hero','about-teaser','services-teaser','portfolio','cta-section'];
  function updatePageDots() {
    const dots = document.querySelectorAll('.pdot');
    if (!dots.length) return;
    let current = pdotSections[0];
    pdotSections.forEach(id => {
      const el = document.getElementById(id);
      if (el && window.scrollY >= el.offsetTop - 220) current = id;
    });
    dots.forEach((d, i) => d.classList.toggle('active', pdotSections[i] === current));
  }
  document.querySelectorAll('.pdot').forEach((d, i) => {
    d.addEventListener('click', () => {
      const el = document.getElementById(pdotSections[i]);
      el?.scrollIntoView({ behavior: 'smooth' });
    });
  });
  updatePageDots();

  /* ── SCROLL REVEAL ────────────────────────────────────── */
  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
    });
  }, { threshold: 0.07 });
  document.querySelectorAll('.rv,.rvl,.rvr').forEach(el => revObs.observe(el));

  /* ── COUNT-UP ─────────────────────────────────────────── */
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function runCount(el) {
    const target = parseFloat(el.dataset.count);
    const isFloat = el.dataset.count.includes('.');
    const dur = 1700, t0 = performance.now();
    function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = isFloat ? (easeOut(p) * target).toFixed(1) : Math.floor(easeOut(p) * target);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = isFloat ? target.toFixed(1) : target;
    }
    requestAnimationFrame(step);
  }
  const cntObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { runCount(e.target); cntObs.unobserve(e.target); } });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(el => cntObs.observe(el));

  /* ── 3D CARD TILT ─────────────────────────────────────── */
  document.querySelectorAll('.srv-card,.val-card,.port-card,.sv-stat,.faq-item').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const rx2 = ((e.clientY - r.top  - r.height / 2) / (r.height / 2)) * -5;
      const ry2 = ((e.clientX - r.left - r.width  / 2) / (r.width  / 2)) *  5;
      card.style.transform = `perspective(600px) rotateX(${rx2}deg) rotateY(${ry2}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  /* ── HERO BEAM PARALLAX ───────────────────────────────── */
  window.addEventListener('scroll', () => {
    const beam = document.querySelector('.spot-beam');
    if (beam) {
      const p = Math.min(window.scrollY / 600, 1);
      beam.style.opacity = String(1 - p * 0.5);
    }
  }, { passive: true });

  /* ── CONTACT FORM ─────────────────────────────────────── */
  window.sendMsg = function () {
    const name   = document.getElementById('cName')?.value.trim();
    const email  = document.getElementById('cEmail')?.value.trim();
    const brand  = document.getElementById('cBrand')?.value.trim();
    const plat   = document.getElementById('cPlatform')?.value.trim();
    const msg    = document.getElementById('cMsg')?.value.trim();
    const msgBox = document.getElementById('contactMsg');
    const btnTxt = document.getElementById('sBtnTxt');

    if (msgBox) msgBox.className = 'form-msg';
    if (!name || !email || !msg) {
      if (msgBox) { msgBox.textContent = '⚠ Please fill in name, email, and message.'; msgBox.className = 'form-msg err'; }
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (msgBox) { msgBox.textContent = '⚠ Please enter a valid email address.'; msgBox.className = 'form-msg err'; }
      return;
    }
    if (btnTxt) btnTxt.textContent = 'Sending…';
    const sub  = encodeURIComponent(`Enquiry from ${name} — MetaSpotlight`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nBrand: ${brand || 'N/A'}\nPlatforms: ${plat || 'N/A'}\n\n${msg}`);
    window.location.href = `mailto:Info@metaspotlight.com?subject=${sub}&body=${body}`;
    if (msgBox) { msgBox.textContent = '📧 Opening your email app — we\'ll get back within 24 hours!'; msgBox.className = 'form-msg ok'; }
    if (btnTxt) btnTxt.textContent = 'Send Message';
  };
});