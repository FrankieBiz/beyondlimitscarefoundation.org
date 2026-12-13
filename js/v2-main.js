/**
 * Beyond Limits Care Foundation
 * V2 Main JavaScript — Advanced Interactions
 *
 * Anything that moves is driven through transform / opacity / translate / scale
 * (compositor-only), and nothing here delays navigation.
 */

document.addEventListener('DOMContentLoaded', () => {

  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)');

  // ── 1. Navbar Scroll Logic ────────────────────────────────────────────────
  // The class only flips when the state changes; the CSS cross-fades opacity.
  const navbar = document.getElementById('navbar');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let navScrolled = null;

  const syncNavbar = () => {
    const scrolled = window.scrollY > 24;
    if (scrolled === navScrolled) return;
    navScrolled = scrolled;
    if (navbar) navbar.classList.toggle('scrolled', scrolled);
    // Keep the mobile browser chrome matched to whatever sits at the top edge
    if (themeColor) themeColor.setAttribute('content', scrolled ? '#fdfaf6' : '#1b2e28');
  };

  window.addEventListener('scroll', syncNavbar, { passive: true });
  syncNavbar(); // run once on load for pages restored mid-scroll

  // Mark the current page in the desktop nav and the drawer
  const normalize = (p) => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const here = normalize(window.location.pathname);
  document.querySelectorAll('.nav-link, .mobile-link').forEach(link => {
    const url = new URL(link.href, window.location.origin);
    if (url.hash) return; // in-page anchors are never "current"
    if (normalize(url.pathname) === here && here !== '/') link.setAttribute('aria-current', 'page');
  });

  // ── 2. Mobile Drawer ──────────────────────────────────────────────────────
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');

  if (hamburger && mobileMenu) {
    const panel = mobileMenu.querySelector('.mobile-menu-panel');
    const closeBtn = mobileMenu.querySelector('.mobile-menu-close');
    const scrim = mobileMenu.querySelector('[data-menu-close]');
    const desktop = window.matchMedia('(min-width: 901px)');

    const setMenu = (open, restoreFocus = true) => {
      if (mobileMenu.classList.contains('open') === open) return;
      mobileMenu.classList.toggle('open', open);
      html.classList.toggle('menu-open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      if (open) {
        requestAnimationFrame(() => closeBtn && closeBtn.focus({ preventScroll: true }));
      } else if (restoreFocus) {
        hamburger.focus({ preventScroll: true });
      }
    };

    hamburger.addEventListener('click', () => setMenu(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setMenu(false));
    if (scrim) scrim.addEventListener('click', () => setMenu(false));

    // Links close the drawer without stealing focus from the destination
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setMenu(false, false));
    });

    // Esc closes; Tab stays inside the dialog
    mobileMenu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll('a[href], button:not([disabled])')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // Rotating or resizing past the breakpoint must not leave the page locked
    desktop.addEventListener('change', (e) => { if (e.matches) setMenu(false, false); });
  }

  // ── 3. Intersection Observer (Reveal + Counters) ──────────────────────────
  // HTML ships the real numbers (works without JS); play them up from 0 here.
  const counters = [...document.querySelectorAll('.stat-number[data-target]')]
    .filter(c => !c.classList.contains('stat-badge'));
  const canObserve = 'IntersectionObserver' in window;

  if (canObserve && !reduceMotion.matches) {
    counters.forEach(c => { c.textContent = '0' + (c.getAttribute('data-suffix') || ''); });
  }

  function animateCounter(el, target) {
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1600;
    const started = performance.now();

    const tick = (now) => {
      const t = Math.min((now - started) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4); // ease-out quart
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (canObserve) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('active');

        if (entry.target.classList.contains('stat-item') && !reduceMotion.matches) {
          const counter = entry.target.querySelector('.stat-number[data-target]');
          if (counter && !counter.classList.contains('stat-badge')) {
            const target = +counter.getAttribute('data-target');
            if (target > 0) animateCounter(counter, target);
          }
        }

        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('active'));
  }

  // ── 4. Hero Slideshow ─────────────────────────────────────────────────────
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');

  if (slides.length > 1) {
    let current = 0;
    let autoplay = null;
    let heroVisible = true;

    const setDot = (i, on) => {
      if (!dots[i]) return;
      dots[i].classList.toggle('active', on);
      dots[i].setAttribute('aria-selected', String(on));
    };

    function goToSlide(next) {
      if (next === current) return;
      const leaving = slides[current];
      leaving.classList.remove('active');
      leaving.classList.add('leaving');
      setDot(current, false);

      // Remove "leaving" after transition finishes
      setTimeout(() => leaving.classList.remove('leaving'), 1500);

      current = next;
      slides[current].classList.add('active');
      setDot(current, true);
    }

    function stopAutoplay() {
      clearInterval(autoplay);
      autoplay = null;
    }

    // Only runs while the tab and the hero are visible, and never for reduced motion
    function startAutoplay() {
      stopAutoplay();
      if (reduceMotion.matches || document.hidden || !heroVisible) return;
      autoplay = setInterval(() => goToSlide((current + 1) % slides.length), 5500);
    }

    // Dot navigation (dots are real buttons, so Enter / Space already click)
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { goToSlide(i); startAutoplay(); });
    });

    const hero = document.querySelector('.hero');
    if (hero) {
      // Hover-pause is for mice only; a tap must not freeze the slideshow
      if (finePointer.matches) {
        hero.addEventListener('mouseenter', stopAutoplay);
        hero.addEventListener('mouseleave', startAutoplay);
      }
      if (canObserve) {
        new IntersectionObserver(([entry]) => {
          heroVisible = entry.isIntersecting;
          heroVisible ? startAutoplay() : stopAutoplay();
        }, { threshold: 0.1 }).observe(hero);
      }
    }

    document.addEventListener('visibilitychange', () => (document.hidden ? stopAutoplay() : startAutoplay()));
    startAutoplay();
  }

  // ── 5. Scroll-to-Top Button ───────────────────────────────────────────────
  const scrollBtn = document.createElement('button');
  scrollBtn.type = 'button';
  scrollBtn.className = 'scroll-to-top';
  scrollBtn.setAttribute('aria-label', 'Scroll to top');
  scrollBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>`;
  document.body.appendChild(scrollBtn);

  let topVisible = false;
  window.addEventListener('scroll', () => {
    const show = window.scrollY > 400;
    if (show === topVisible) return;
    topVisible = show;
    scrollBtn.classList.toggle('visible', show);
  }, { passive: true });

  scrollBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  });

  // ── 6. Smooth Anchor Scroll (with navbar offset) ──────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      const navHeight = navbar ? navbar.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 24;
      window.scrollTo({ top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      // Move keyboard focus too (skip link -> <main tabindex="-1">)
      if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
    });
  });

  // ── 7. Accordion Cards ────────────────────────────────────────────────────
  document.querySelectorAll('.accordion-toggle').forEach(toggle => {
    const bodyId = toggle.getAttribute('aria-controls');
    const body   = bodyId ? document.getElementById(bodyId) : null;
    if (!body) return;

    toggle.addEventListener('click', () => {
      const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isExpanded));
      toggle.querySelector('span').textContent = isExpanded ? 'Learn More' : 'Show Less';
      body.classList.toggle('open', !isExpanded);
    });
  });

  // ── 8. GA4 Conversion Tracking ─────────────────────────────────────────────
  // Track donation button clicks (Zeffy links)
  document.querySelectorAll('a[href*="zeffy.com"]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (typeof gtag === 'function') {
        gtag('event', 'donation_click', {
          event_category: 'engagement',
          event_label: 'Zeffy Donation',
          value: 1
        });
      }
    });
  });

  // Track contact form submissions
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function () {
      if (typeof gtag === 'function') {
        gtag('event', 'generate_lead', {
          event_category: 'engagement',
          event_label: 'Contact Form'
        });
      }
    });
  }

  // Track newsletter signups
  var newsletterForm = document.querySelector('.footer-newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function () {
      if (typeof gtag === 'function') {
        gtag('event', 'sign_up', {
          event_category: 'engagement',
          event_label: 'Newsletter'
        });
      }
    });
  }

  // ── 9. Donation Amount Presets ────────────────────────────────────────────
  // Tier chips (and a custom amount) rewrite the Zeffy link and button label.
  // Zeffy documents no amount parameter, so `amount` is a best-effort prefill:
  // if the form ignores it the donor simply picks the figure there, and the
  // copy beside the chips says so. Without the chips the link is untouched.
  const amountGroup = document.querySelector('[data-donate-amounts]');
  const donateLink  = document.querySelector('[data-donate-link]');
  const donateLabel = donateLink && donateLink.querySelector('[data-donate-label]');

  if (amountGroup && donateLink && donateLabel) {
    const customWrap  = amountGroup.querySelector('[data-donate-custom]');
    const customInput = customWrap && customWrap.querySelector('input');
    const customError = customWrap && customWrap.querySelector('.donate-custom-error');
    const previousAmount = customWrap && customWrap.querySelector('[data-donate-previous-amount]');
    const baseHref    = donateLink.href;
    const baseLabel   = donateLabel.textContent;
    let lastValidCustomAmount = null;

    const formatUSD = (n) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));

    // "$1,250.5" -> 1250.5; anything that is not a plain dollar figure of at least $1 -> null
    const parseAmount = (raw) => {
      if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw)) return null;
      const clean = raw.replace(/[$,]/g, '');
      if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
      const n = Number(clean);
      return n >= 1 ? n : null;
    };

    const applyAmount = (amount) => {
      if (amount === null) {
        donateLink.href = baseHref;
        donateLabel.textContent = baseLabel;
        return;
      }
      const url = new URL(baseHref);
      url.searchParams.set('amount', String(amount));
      donateLink.href = url.href;
      donateLabel.textContent = `Donate ${formatUSD(amount)}`;
    };

    // Single source of truth: whatever is checked decides the link
    const sync = () => {
      const picked = amountGroup.querySelector('input[type="radio"]:checked');
      const isCustom = !!picked && picked.value === 'custom';
      if (customWrap) customWrap.hidden = !isCustom;

      let amount = null;
      let invalid = false;
      if (isCustom && customInput) {
        const raw = customInput.value.trim();
        amount = raw ? parseAmount(raw) : null;
        invalid = raw !== '' && amount === null;
        if (!invalid) lastValidCustomAmount = amount;
      } else if (picked) {
        amount = Number(picked.value);
      }

      if (customInput) customInput.setAttribute('aria-invalid', String(invalid));
      if (customError) customError.hidden = !invalid;
      if (invalid) {
        if (previousAmount) {
          previousAmount.textContent = lastValidCustomAmount === null
            ? ''
            : ` Last valid amount: ${formatUSD(lastValidCustomAmount)}.`;
        }
        donateLink.removeAttribute('href');
        donateLink.setAttribute('role', 'link');
        donateLink.setAttribute('aria-disabled', 'true');
        donateLabel.textContent = 'Correct amount to continue';
      } else {
        donateLink.removeAttribute('role');
        donateLink.removeAttribute('aria-disabled');
        applyAmount(amount);
      }
    };

    amountGroup.addEventListener('change', (e) => {
      sync();
      // Choosing "Custom" is a request to type: hand over the keyboard
      if (e.target.type === 'radio' && e.target.value === 'custom' && customInput) {
        customInput.focus({ preventScroll: true });
      }
    });

    if (customInput) {
      customInput.addEventListener('input', sync);
      const blockDisabledActivation = (e) => {
        if (donateLink.getAttribute('aria-disabled') === 'true') e.preventDefault();
      };
      donateLink.addEventListener('click', blockDisabledActivation);
      donateLink.addEventListener('auxclick', blockDisabledActivation);
      // Enter confirms, like a form would
      customInput.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (parseAmount(customInput.value.trim()) !== null) donateLink.click();
      });
    }

    // Back/forward restores the checked chip; make the link match it
    sync();
    window.addEventListener('pageshow', sync);
  }

  // Page transitions are handled by CSS (`@view-transition`), so navigation is
  // never delayed by script and Back / middle-click keep working natively.

});
