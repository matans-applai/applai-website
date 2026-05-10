/* ApplAI - global behavior */
(function () {
  'use strict';

  // Mobile menu
  var toggle = document.getElementById('mobileToggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      document.body.classList.toggle('menu-open');
      var open = document.body.classList.contains('menu-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Reveal-on-scroll (covers .reveal + directional variants + section-enter)
  var setupScrollStages = function () {
    document.querySelectorAll('.why-cards .highlight-card, .services-story-grid .service-card').forEach(function (item) {
      item.classList.add('reveal-seq-item');
    });

    document.querySelectorAll('main .highlights-section, main .outcomes-section, main .process-section, main .logistics-section, main .faq-section').forEach(function (section) {
      if (section.classList.contains('why-section')) return;
      var container = section.querySelector(':scope > .container');
      if (!container) return;
      var track = container.querySelector(':scope > .highlights-grid, :scope > .outcomes-grid, :scope > .stepper, :scope > .logistics-grid, :scope > .faq-list');
      if (!track) return;
      if (!container.querySelector(':scope > .scroll-stage-intro')) {
        var intro = document.createElement('div');
        intro.className = 'scroll-stage-intro';
        var cursor = container.firstElementChild;
        while (cursor && cursor !== track) {
          var next = cursor.nextElementSibling;
          intro.appendChild(cursor);
          cursor = next;
        }
        container.insertBefore(intro, track);
      }
      section.classList.add('scroll-stage');
      track.classList.add('scroll-stage-track');
      Array.prototype.forEach.call(track.children, function (item) {
        item.classList.add('reveal-seq-item');
      });
    });
  };

  setupScrollStages();

  var revealSelectors = '.reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-blur, .section-enter';
  var sequenceSelectors = '.reveal-seq-item';
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll(revealSelectors).forEach(function (el) {
      if (el.classList.contains('reveal-seq-item')) return;
      io.observe(el);
    });

    var seqIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          seqIo.unobserve(e.target);
        }
      });
    }, { threshold: 0.34, rootMargin: '0px 0px -24% 0px' });
    document.querySelectorAll(sequenceSelectors).forEach(function (el) { seqIo.observe(el); });
  } else {
    document.querySelectorAll(revealSelectors).forEach(function (el) {
      if (el.classList.contains('reveal-seq-item')) return;
      el.classList.add('visible'); el.classList.add('in-view');
    });
    document.querySelectorAll(sequenceSelectors).forEach(function (el) {
      el.classList.add('visible');
    });
  }

  // Scroll-progress bar + decorative orbs (injected once)
  var prefersReducedMotionGlobal = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotionGlobal) {
    var bar = document.createElement('div'); bar.className = 'scroll-progress';
    document.body.appendChild(bar);
    var orbs = document.createElement('div'); orbs.className = 'scroll-orbs';
    orbs.innerHTML = '<span class="o1"></span><span class="o2"></span><span class="o3"></span>';
    document.body.appendChild(orbs);
    var ticking = false;
    var onProg = function () {
      if (ticking) return; ticking = true;
      window.requestAnimationFrame(function () {
        var h = document.documentElement;
        var sc = (h.scrollTop || document.body.scrollTop);
        var max = (h.scrollHeight - h.clientHeight) || 1;
        var pct = Math.max(0, Math.min(100, (sc / max) * 100));
        bar.style.width = pct + '%';
        if (sc > 80) document.body.classList.add('scrolled');
        else document.body.classList.remove('scrolled');
        // Parallax orbs
        var oEls = orbs.children;
        oEls[0].style.transform = 'translate3d(0,' + (sc * -0.08) + 'px,0)';
        oEls[1].style.transform = 'translate3d(0,' + (sc * 0.06) + 'px,0)';
        oEls[2].style.transform = 'translate3d(0,' + (sc * -0.04) + 'px,0)';
        ticking = false;
      });
    };
    window.addEventListener('scroll', onProg, { passive: true });
    onProg();
  }

  // FAQ accordion
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q, .faq-question');
    if (!q) return;
    q.addEventListener('click', function () {
      item.classList.toggle('open');
      q.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');
    });
  });

  // Counter animation — triggers when element scrolls into view
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('.counter-value[data-target]');
  var animateCounter = function (el) {
    var target = parseInt(el.getAttribute('data-target'), 10);
    if (!target || target < 1) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var prefix = el.getAttribute('data-prefix') || '';
    if (prefersReducedMotion) { el.textContent = prefix + target + suffix; return; }
    var duration = 1400;
    var startTs = null;
    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
    var run = function (ts) {
      if (!startTs) startTs = ts;
      var progress = Math.min((ts - startTs) / duration, 1);
      var val = Math.floor(easeOut(progress) * target);
      el.textContent = prefix + val + suffix;
      if (progress < 1) window.requestAnimationFrame(run);
      else el.textContent = prefix + target + suffix;
    };
    window.requestAnimationFrame(run);
  };
  if ('IntersectionObserver' in window && counters.length) {
    counters.forEach(function (el) { el.textContent = (el.getAttribute('data-prefix') || '') + '0' + (el.getAttribute('data-suffix') || ''); });
    var counterObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    counters.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      if (r.top < vh && r.bottom > 0) {
        animateCounter(el);
      } else {
        counterObs.observe(el);
      }
    });
  } else {
    counters.forEach(animateCounter);
  }

  // Header shadow on scroll
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 8) header.style.boxShadow = '0 6px 22px rgba(12,14,42,0.06)';
      else header.style.boxShadow = 'none';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Contact form → Make.com webhook (shared with workshop)
  var form = document.getElementById('contactForm');
  if (form) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) { status.textContent = ''; status.className = 'form-status'; }
      var btn = form.querySelector('button[type="submit"]');
      var originalText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = btn.dataset.sending || 'Sending…'; }
      var data = Object.fromEntries(new FormData(form).entries());
      data.source = 'main-website';
      data.lang = document.documentElement.lang || 'en';
      fetch('https://hook.eu1.make.com/rm7gevet2hesc69mp5f4qxmq3bsp1rjx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (r) {
          if (!r.ok) throw new Error('Network response was not ok');
          var isHe = (document.documentElement.lang || '').indexOf('he') !== -1;
          form.outerHTML =
            '<div class="form-success">' +
              '<div class="form-success-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div>' +
              '<h3>' + (isHe ? 'הפרטים התקבלו בהצלחה!' : 'Thank you for reaching out!') + '</h3>' +
              '<p>' + (isHe
                ? 'נחזור אליכם תוך יום עסקים אחד עם מידע נוסף ולתיאום שיחה קצרה.'
                : 'We\'ll get back to you within one business day to schedule a short intro call.') + '</p>' +
            '</div>';
        })
        .catch(function () {
          if (status) {
            status.textContent = form.dataset.errorMsg || 'Something went wrong. Please email info@applai-consulting.com.';
            status.className = 'form-status error';
          }
          if (btn) { btn.disabled = false; btn.textContent = originalText; }
        });
    });
  }

  // Update copyright year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
