/**
 * PHAME — script.js
 * Handles: sticky nav, mobile menu, scroll reveal, active nav links, year.
 */

'use strict';

/* ── Helpers ──────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── DOM refs ─────────────────────────────────────────────── */
const navbar       = $('#navbar');
const hamburger    = $('#hamburger');
const navMenu      = $('#nav-menu');
const navLinks     = $$('.nav-link');
const revealEls    = $$('.reveal');
const yearSpan     = $('#year');
const sections     = $$('section[id]');

/* ── 1. Current year in footer ────────────────────────────── */
if (yearSpan) yearSpan.textContent = new Date().getFullYear();

/* ── 2. Sticky navbar shadow on scroll ────────────────────── */
function handleNavScroll() {
  if (window.scrollY > 20) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}
window.addEventListener('scroll', handleNavScroll, { passive: true });
handleNavScroll(); // run once on load

/* ── 3. Mobile hamburger toggle ───────────────────────────── */
function toggleMenu(open) {
  const isOpen = open ?? !navMenu.classList.contains('open');
  hamburger.classList.toggle('open', isOpen);
  navMenu.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', isOpen);
}

hamburger.addEventListener('click', () => toggleMenu());

// Close menu when a nav link is clicked
navLinks.forEach(link => {
  link.addEventListener('click', () => {
    if (navMenu.classList.contains('open')) toggleMenu(false);
  });
});

// Close menu on outside click
document.addEventListener('click', (e) => {
  if (navMenu.classList.contains('open')
      && !navMenu.contains(e.target)
      && !hamburger.contains(e.target)) {
    toggleMenu(false);
  }
});

// Close on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navMenu.classList.contains('open')) toggleMenu(false);
});

/* ── 4. Scroll-reveal with IntersectionObserver ───────────── */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target); // animate once
      }
    });
  },
  {
    threshold: 0.12,      // trigger when 12% of element is visible
    rootMargin: '0px 0px -48px 0px', // offset from bottom
  }
);

revealEls.forEach(el => revealObserver.observe(el));

/* ── 5. Active nav link highlighting on scroll ────────────── */
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          const href = link.getAttribute('href').replace('#', '');
          link.classList.toggle('active', href === id);
        });
      }
    });
  },
  {
    threshold: 0.4, // section must be 40% visible to be "active"
  }
);

sections.forEach(sec => sectionObserver.observe(sec));

/* ── 6. Smooth scroll for anchor links ────────────────────── */
// (CSS scroll-behavior: smooth covers most cases, but this adds offset
//  compensation for the sticky navbar height)
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (targetId === '#') return; // skip bare '#' links

    const target = document.querySelector(targetId);
    if (!target) return;

    e.preventDefault();

    const navH = navbar ? navbar.offsetHeight : 0;
    const targetTop = target.getBoundingClientRect().top + window.scrollY - navH - 8;

    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  });
});

/* ── 7. Service card tilt micro-interaction (desktop only) ── */
if (window.matchMedia('(pointer: fine)').matches) {
  $$('.service-card, .feature-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;  // x inside card
      const y = e.clientY - rect.top;   // y inside card
      const cx = rect.width  / 2;
      const cy = rect.height / 2;
      const rotateX = ((y - cy) / cy) * -5;   // max ±5deg
      const rotateY = ((x - cx) / cx) *  5;

      card.style.transform =
        `translateY(-6px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ── 8. CTA button ripple effect ─────────────────────────── */
$$('.btn-primary').forEach(btn => {
  btn.addEventListener('click', function (e) {
    // Remove any existing ripple
    const old = this.querySelector('.btn-ripple');
    if (old) old.remove();

    const ripple   = document.createElement('span');
    ripple.className = 'btn-ripple';
    const rect     = this.getBoundingClientRect();
    const size     = Math.max(rect.width, rect.height) * 2;

    Object.assign(ripple.style, {
      width:    `${size}px`,
      height:   `${size}px`,
      left:     `${e.clientX - rect.left - size / 2}px`,
      top:      `${e.clientY - rect.top  - size / 2}px`,
      position: 'absolute',
      borderRadius: '50%',
      background: 'rgba(255,255,255,.25)',
      transform: 'scale(0)',
      animation: 'rippleAnim 0.6s ease-out forwards',
      pointerEvents: 'none',
    });

    this.style.position = 'relative';
    this.style.overflow = 'hidden';
    this.appendChild(ripple);

    ripple.addEventListener('animationend', () => ripple.remove());
  });
});

/* Inject ripple keyframes dynamically (avoids needing a <style> tag) */
(function injectRippleKeyframes() {
  if (document.getElementById('phame-ripple-style')) return;
  const style = document.createElement('style');
  style.id = 'phame-ripple-style';
  style.textContent = `
    @keyframes rippleAnim {
      to { transform: scale(1); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
})();

/* ── 9. Hero illustration rider movement ─────────────────── */
// Subtle continuous movement of the rider icon on the SVG map
(function animateRider() {
  const riderCircle = document.querySelector('.illus-map svg circle:last-of-type');
  const riderText   = document.querySelector('.illus-map svg text');
  if (!riderCircle || !riderText) return;

  let t = 0;
  function tick() {
    t += 0.008;
    // Oscillate the rider icon along the route
    const offsetX = Math.sin(t) * 14;
    riderCircle.setAttribute('cx', 160 + offsetX);
    riderText.setAttribute('x',   153 + offsetX);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

/* ── 10. Number counter animation for hero stats ─────────── */
function animateCounter(el, target, suffix = '') {
  let start = 0;
  const duration = 1800; // ms
  const step     = 16;   // ~60fps
  const increment = target / (duration / step);

  function update() {
    start += increment;
    if (start >= target) {
      el.textContent = target.toLocaleString() + suffix;
    } else {
      el.textContent = Math.floor(start).toLocaleString() + suffix;
      setTimeout(update, step);
    }
  }
  update();
}

// Fire counters once hero is visible
const heroStats = document.querySelector('.hero-stats');
if (heroStats) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const [el1, , el2, , el3] = heroStats.querySelectorAll('strong');
        if (el1) animateCounter(el1, 10000, 'k+');
        if (el2) animateCounter(el2, 500,   '+');
        if (el3) {
          // Static rating — just flash in
          setTimeout(() => { el3.textContent = '4.9★'; }, 600);
        }
        counterObserver.disconnect();
      }
    });
  }, { threshold: 0.5 });

  counterObserver.observe(heroStats);
}