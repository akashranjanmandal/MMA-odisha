(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMAILJS_PUBLIC_KEY = 'wvo7Smary0lSa1kDO';
  const EMAILJS_SERVICE_ID = 'service_pproild';
  if (window.emailjs && EMAILJS_PUBLIC_KEY !== 'YOUR_EMAILJS_PUBLIC_KEY') {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
  }
  function sendLeadEmail(templateId, params) {
    if (!window.emailjs) return;
    emailjs.send(EMAILJS_SERVICE_ID, templateId, params).catch(err => {
      console.error('EmailJS send failed:', err);
    });
  }

  /* Google Sheets lead log: same-origin CORS isn't available from an Apps
     Script webapp, so this fires as a no-cors POST — we can't read the
     response, but the sheet still receives the row. */
  const SHEETS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzdL2PHs68d9y_QDjJfAI_Yny5TwEmXmtvZjU8cwxEA0WuM3LVXBqv_F5gux0lwzqGIKw/exec';

  /* lead attribution: remember how the visitor arrived (Google Ads click ID,
     UTM tags from Business Profile links, or the referring site) for 30 days,
     so every lead row and email says where the parent came from */
  const ATTR_KEY = 'mma_attr';
  const ATTR_DAYS = 30;
  function readAttr() {
    try {
      const a = JSON.parse(localStorage.getItem(ATTR_KEY));
      if (a && Date.now() - a.ts < ATTR_DAYS * 864e5) return a;
    } catch (e) { /* storage blocked: fall through */ }
    return null;
  }
  const attribution = (() => {
    const q = new URLSearchParams(location.search);
    const fresh = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'gclid', 'gbraid', 'wbraid'].forEach(k => {
      if (q.get(k)) fresh[k] = q.get(k);
    });
    let ref = '';
    try { if (document.referrer && new URL(document.referrer).hostname !== location.hostname) ref = document.referrer; } catch (e) { }
    const prev = readAttr();
    /* a new campaign/ad click or a new external referrer replaces the old record */
    if (!prev || Object.keys(fresh).length || ref) {
      const a = Object.assign(fresh, { referrer: ref, landing_page: location.pathname + location.search, ts: Date.now() });
      try { localStorage.setItem(ATTR_KEY, JSON.stringify(a)); } catch (e) { }
      return a;
    }
    return prev;
  })();
  function leadSource() {
    const a = attribution || {};
    if (a.gclid || a.gbraid || a.wbraid) return 'Google Ads';
    if (a.utm_source) return [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(' / ');
    const r = (a.referrer || '').toLowerCase();
    if (!r) return 'Direct';
    if (r.includes('google.')) return 'Google Search';
    if (r.includes('bing.') || r.includes('duckduckgo') || r.includes('yahoo.')) return 'Other search engine';
    if (r.includes('facebook.') || r.includes('instagram.') || r.includes('fb.')) return 'Facebook / Instagram';
    if (r.includes('youtube.')) return 'YouTube';
    try { return new URL(r).hostname; } catch (e) { return r; }
  }

  function sendLeadToSheet(fields) {
    if (!SHEETS_WEBAPP_URL) return;
    const a = attribution || {};
    fetch(SHEETS_WEBAPP_URL, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true, /* lets the row finish sending even if the visitor leaves for WhatsApp */
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({
        submittedAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        pageUrl: window.location.href,
        source: leadSource(),
        utm_campaign: a.utm_campaign || '',
        gclid: a.gclid || a.gbraid || a.wbraid || '',
        landingPage: a.landing_page || '',
        referrer: a.referrer || ''
      }, fields))
    }).catch(err => {
      console.error('Sheet log failed:', err);
    });
  }

  /* WhatsApp and phone taps: counted in GA4 and logged to the lead sheet with
     the centre or section they came from (share-to-WhatsApp links are ignored) */
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    const isWhatsApp = /^https:\/\/wa\.me\/\d/.test(href);
    const isPhone = href.startsWith('tel:');
    if (!isWhatsApp && !isPhone) return;
    const card = link.closest('.centre-card');
    const centre = card ? (card.querySelector('h4, h3') || {}).textContent || card.id : '';
    const place = card ? 'centre card'
      : link.closest('.floating-whatsapp') || link.classList.contains('floating-whatsapp') ? 'floating button'
      : link.closest('.mbar') ? 'mobile bottom bar'
      : (link.closest('section[id]') || {}).id || 'page';
    if (typeof window.gtag === 'function') {
      window.gtag('event', isWhatsApp ? 'whatsapp_click' : 'phone_click', {
        link_location: place,
        centre: centre || 'none'
      });
    }
    sendLeadToSheet({
      formType: isWhatsApp ? 'WhatsApp Click' : 'Phone Click',
      centre: centre || 'N/A',
      clickedFrom: place,
      numberTapped: isPhone ? href.replace('tel:', '') : '+919556023002'
    });
  });

  function trackLead(formType) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'generate_lead', { form_type: formType });
  }

  /* Lenis smooth scroll — gives the page the slow, weighted scroll feel */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  /* preloader: blob loader + live percentage + rotating two-word status,
     then a colour wipe sweeps in, hides the preloader underneath it,
     and exits right to reveal the hero page */
  const pre = document.getElementById('preloader');
  const wipeEl = document.getElementById('preWipe');
  if (pre) {
    if (reduced) {
      pre.classList.add('hide');
      if (wipeEl) wipeEl.remove();
    } else {
      const percentEl = document.getElementById('prePercent');
      const taglineEl = document.getElementById('preTagline');
      const taglines = ['Loading fun', 'Sharpening focus', 'Counting beads', 'Building confidence', 'Almost ready'];
      let tIdx = 0;
      const taglineTimer = setInterval(() => {
        tIdx = (tIdx + 1) % taglines.length;
        taglineEl.textContent = taglines[tIdx];
      }, 550);

      let pct = 0;
      const pctTimer = setInterval(() => {
        pct = Math.min(96, pct + (2 + Math.random() * 6));
        percentEl.textContent = Math.floor(pct);
      }, 100);

      const loaded = new Promise(r => {
        if (document.readyState === 'complete') r();
        else addEventListener('load', r, { once: true });
      });
      const minTime = new Promise(r => setTimeout(r, 400));

      Promise.all([loaded, minTime]).then(() => {
        clearInterval(pctTimer);
        clearInterval(taglineTimer);
        percentEl.textContent = 100;
        taglineEl.textContent = "Let's go";
        setTimeout(() => {
          if (wipeEl) wipeEl.classList.add('run');
          setTimeout(() => {
            pre.classList.add('hide');
            if (wipeEl) {
              wipeEl.classList.remove('run');
              wipeEl.classList.add('exit');
              setTimeout(() => wipeEl.remove(), 700);
            }
          }, 550);
        }, 250);
      });
    }
  } else if (wipeEl) {
    wipeEl.remove();
  }

  /* word-flash reveal: wrap text in per-word spans, flash through accent color then settle to normal */
  document.querySelectorAll('.wflash').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w + (i < words.length - 1 ? ' ' : '');
      el.appendChild(span);
    });
  });

  function flashIn(el) {
    if (reduced) { el.classList.add('in'); return; }
    const words = el.querySelectorAll('.w');
    el.classList.add('in');
    words.forEach((w, i) => {
      setTimeout(() => { w.style.color = 'var(--flash)'; }, i * 45);
      setTimeout(() => { w.style.color = ''; }, i * 45 + 260);
    });
  }

  /* hero heading: auto-repeat the word-flash sweep on a loop while it's on screen,
     starting after the initial one-shot reveal (io observer below) has run */
  const heroH1 = document.getElementById('hero-h1');
  if (heroH1 && !reduced) {
    let heroLoopTimer = null;
    const sweepDuration = () => heroH1.querySelectorAll('.w').length * 45 + 700;
    function startHeroLoop() {
      if (heroLoopTimer) return;
      const loop = () => { flashIn(heroH1); heroLoopTimer = setTimeout(loop, sweepDuration() + 2200); };
      heroLoopTimer = setTimeout(loop, sweepDuration() + 2200);
    }
    function stopHeroLoop() { clearTimeout(heroLoopTimer); heroLoopTimer = null; }
    new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? startHeroLoop() : stopHeroLoop());
    }, { threshold: .2 }).observe(heroH1);
  }

  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      if (e.target.classList.contains('wflash')) flashIn(e.target);
      else e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: .16, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.rise,.wflash').forEach(el => io.observe(el));

  /* stat numbers: count up from 0 to their target once scrolled into view */
  function animateCount(el) {
    const target = parseFloat(el.dataset.target);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    if (reduced || !isFinite(target)) {
      el.textContent = prefix + target.toLocaleString('en-US') + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = Math.round(target * eased);
      el.textContent = prefix + value.toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const countIo = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      animateCount(e.target);
      countIo.unobserve(e.target);
    });
  }, { threshold: .5 });
  document.querySelectorAll('.count-up').forEach(el => countIo.observe(el));

  /* nav: shadow on scroll, hide on scroll-down, reveal on scroll-up */
  const nav = document.getElementById('nav');
  let lastScrollY = scrollY;
  addEventListener('scroll', () => {
    nav.style.boxShadow = scrollY > 8 ? '0 1px 0 rgba(0,0,0,.08)' : 'none';
    if (document.documentElement.classList.contains('mnav-open')) return;
    const goingDown = scrollY > lastScrollY;
    if (goingDown && scrollY > 120) { nav.classList.add('hidden'); }
    else { nav.classList.remove('hidden'); }
    lastScrollY = scrollY;
  }, { passive: true });

  /* video lightbox: supports both 9:16 portrait and 16:9 landscape videos */
  const videoLightbox = document.getElementById('videoLightbox');
  const videoLightboxFrame = document.getElementById('videoLightboxFrame');
  const videoLightboxClose = document.getElementById('videoLightboxClose');
  const videoLightboxFallback = document.getElementById('videoLightboxFallback');
  if (videoLightbox) {
    function openVideoLightbox(ytId, isLandscape = false) {
      if (!ytId) return;
      if (isLandscape) {
        videoLightboxFrame.style.width = 'min(92vw, 860px)';
        videoLightboxFrame.style.aspectRatio = '16/9';
        videoLightboxFallback.href = `https://www.youtube.com/watch?v=${ytId}`;
      } else {
        videoLightboxFrame.style.width = 'min(92vw, calc(88vh * 9 / 16))';
        videoLightboxFrame.style.aspectRatio = '9/16';
        videoLightboxFallback.href = `https://youtube.com/shorts/${ytId}`;
      }
      videoLightboxFrame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&playsinline=1&rel=0&enablejsapi=0" title="Mastermind Abacus video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      videoLightbox.classList.add('open');
    }
    function closeVideoLightbox() {
      videoLightbox.classList.remove('open');
      videoLightboxFrame.innerHTML = '';
    }
    document.querySelectorAll('.gcard[data-yt] .gcard-play:not([tabindex="-1"])').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openVideoLightbox(btn.closest('.gcard').dataset.yt, false);
      });
    });
    document.querySelectorAll('.play-frame[data-yt]').forEach(frame => {
      frame.addEventListener('click', () => {
        openVideoLightbox(frame.dataset.yt, true);
      });
      frame.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openVideoLightbox(frame.dataset.yt, true);
        }
      });
    });
    videoLightboxClose.addEventListener('click', closeVideoLightbox);
    videoLightbox.addEventListener('click', e => {
      if (e.target === videoLightbox) closeVideoLightbox();
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && videoLightbox.classList.contains('open')) closeVideoLightbox();
    });
  }

  /* video carousel: arrows scroll one view's worth of cards; each arrow hides
     when there is nothing more to show in its direction */
  const vcarTrack = document.getElementById('vcarTrack');
  if (vcarTrack) {
    const vcarPrev = document.getElementById('vcarPrev');
    const vcarNext = document.getElementById('vcarNext');
    const updateVcar = () => {
      const max = vcarTrack.scrollWidth - vcarTrack.clientWidth - 12;
      vcarPrev.disabled = vcarTrack.scrollLeft <= 12;
      vcarNext.disabled = vcarTrack.scrollLeft >= max;
    };
    const step = dir => {
      const card = vcarTrack.querySelector('.gcard');
      const gap = parseFloat(getComputedStyle(vcarTrack).columnGap) || 0;
      const cardW = card ? card.getBoundingClientRect().width + gap : vcarTrack.clientWidth;
      const perView = Math.max(1, Math.floor((vcarTrack.clientWidth + gap) / cardW));
      vcarTrack.scrollBy({ left: dir * perView * cardW, behavior: reduced ? 'auto' : 'smooth' });
    };
    vcarPrev.addEventListener('click', () => step(-1));
    vcarNext.addEventListener('click', () => step(1));
    vcarTrack.addEventListener('scroll', updateVcar, { passive: true });
    vcarTrack.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    addEventListener('resize', updateVcar);
    updateVcar();
  }

  /* photo gallery (home preview + gallery.html): optional category filter chips,
     and a lightbox that pages through the currently visible photos */
  const galGrid = document.getElementById('galGrid');
  const photoLightbox = document.getElementById('photoLightbox');
  if (galGrid && photoLightbox) {
    const items = [...galGrid.querySelectorAll('.gal-item')];
    const chips = [...document.querySelectorAll('.gal-chip')];
    const plbImg = document.getElementById('plbImg');
    const plbCap = document.getElementById('plbCap');
    const plbCount = document.getElementById('plbCount');
    let visible = items;
    let current = 0;
    let lastFocus = null;

    chips.forEach(chip => chip.addEventListener('click', () => {
      const filter = chip.dataset.filter;
      chips.forEach(c => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on);
      });
      visible = items.filter(it => filter === 'all' || it.dataset.cat === filter);
      items.forEach(it => { it.hidden = !visible.includes(it); });
    }));

    function showPhoto(i) {
      current = (i + visible.length) % visible.length;
      const it = visible[current];
      const img = it.querySelector('img');
      plbImg.src = it.querySelector('.gal-open').dataset.full;
      plbImg.alt = img.alt;
      plbCap.textContent = it.querySelector('figcaption').lastChild.textContent;
      plbCount.textContent = `${current + 1} / ${visible.length}`;
    }
    function openPhoto(i) {
      lastFocus = document.activeElement;
      showPhoto(i);
      photoLightbox.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      if (lenis) lenis.stop();
      document.getElementById('plbClose').focus();
    }
    function closePhoto() {
      photoLightbox.hidden = true;
      plbImg.removeAttribute('src');
      document.documentElement.style.overflow = '';
      if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus();
    }

    galGrid.addEventListener('click', e => {
      const btn = e.target.closest('.gal-open');
      if (btn) openPhoto(visible.indexOf(btn.closest('.gal-item')));
    });
    document.getElementById('plbClose').addEventListener('click', closePhoto);
    document.getElementById('plbPrev').addEventListener('click', () => showPhoto(current - 1));
    document.getElementById('plbNext').addEventListener('click', () => showPhoto(current + 1));
    photoLightbox.addEventListener('click', e => {
      if (e.target === photoLightbox || e.target.classList.contains('plb-stage')) closePhoto();
    });
    addEventListener('keydown', e => {
      if (photoLightbox.hidden) return;
      if (e.key === 'Escape') closePhoto();
      else if (e.key === 'ArrowLeft') showPhoto(current - 1);
      else if (e.key === 'ArrowRight') showPhoto(current + 1);
      else if (e.key === 'Tab') {
        /* keep focus inside the viewer */
        const f = [...photoLightbox.querySelectorAll('button')];
        const idx = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(idx + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    /* swipe left/right on touch screens */
    let touchX = null;
    photoLightbox.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    photoLightbox.addEventListener('touchend', e => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 45) showPhoto(current + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
  }

  /* hero gallery slider: auto-scrolls, pauses on hover, arrows nudge manually,
     loops back to start once the duplicate set has scrolled past */
  const gallerySlider = document.getElementById('gallerySlider');
  if (gallerySlider) {
    const prevBtn = document.getElementById('galleryPrev');
    const nextBtn = document.getElementById('galleryNext');
    let autoPaused = false;
    let resumeTimer = null;

    function pauseAuto() {
      autoPaused = true;
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => { autoPaused = false; }, 2500);
    }

    gallerySlider.addEventListener('mouseenter', () => { autoPaused = true; });
    gallerySlider.addEventListener('mouseleave', () => { autoPaused = false; });
    gallerySlider.addEventListener('touchstart', () => { autoPaused = true; }, { passive: true });
    gallerySlider.addEventListener('touchend', pauseAuto, { passive: true });
    gallerySlider.addEventListener('pointerdown', () => { autoPaused = true; });
    gallerySlider.addEventListener('pointerup', pauseAuto);

    const isMobile = () => matchMedia('(max-width:760px)').matches;
    const isNarrow = () => matchMedia('(max-width:560px)').matches;
    const CARD_STEP = () => (isNarrow() ? 200 : 240) + 22; // card width + gap

    function scrollToCard(dir) {
      const cards = [...gallerySlider.querySelectorAll('.gcard')];
      const wrapRect = gallerySlider.getBoundingClientRect();
      const centerX = wrapRect.left + wrapRect.width / 2;
      let currentIdx = 0;
      let bestDist = Infinity;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const d = Math.abs((r.left + r.width / 2) - centerX);
        if (d < bestDist) { bestDist = d; currentIdx = i; }
      });
      const targetIdx = Math.min(Math.max(currentIdx + dir, 0), cards.length - 1);
      const target = cards[targetIdx];
      const targetRect = target.getBoundingClientRect();
      const delta = (targetRect.left + targetRect.width / 2) - centerX;
      gallerySlider.scrollBy({ left: delta, behavior: 'smooth' });
    }

    prevBtn.addEventListener('click', () => {
      pauseAuto();
      if (isMobile()) scrollToCard(-1);
      else gallerySlider.scrollBy({ left: -CARD_STEP(), behavior: 'smooth' });
    });
    nextBtn.addEventListener('click', () => {
      pauseAuto();
      if (isMobile()) scrollToCard(1);
      else gallerySlider.scrollBy({ left: CARD_STEP(), behavior: 'smooth' });
    });

    if (!reduced) {
      const half = () => gallerySlider.scrollWidth / 2;
      (function autoScroll() {
        if (!autoPaused) {
          gallerySlider.scrollLeft += 0.6;
          if (gallerySlider.scrollLeft >= half()) {
            gallerySlider.scrollLeft -= half();
          }
        }
        requestAnimationFrame(autoScroll);
      })();
    }
  }

  /* custom dropdown component: replaces native <select> (whose option
     list can't be restyled) with a themed button + list, synced to a
     hidden input so form-submit code just reads .value as normal.
     The list is moved to <body> on open — a clip-path'd ancestor (used
     for the form panel's angled corner) clips ANY descendant, including
     position:absolute children, unlike plain overflow:hidden — so the
     list has to live outside that subtree to render/scroll fully. */
  function initCustomSelect(rootId, btnId, currentId, listId, hiddenId) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const btn = document.getElementById(btnId);
    const current = document.getElementById(currentId);
    const hiddenInput = document.getElementById(hiddenId);
    const list = document.getElementById(listId);
    const opts = list.querySelectorAll('.csel-opt');
    const listHome = list.parentElement;

    function positionList() {
      const r = btn.getBoundingClientRect();
      list.style.position = 'fixed';
      list.style.left = r.left + 'px';
      list.style.width = r.width + 'px';
      const spaceBelow = window.innerHeight - r.bottom;
      if (spaceBelow < 320 && r.top > spaceBelow) {
        list.style.bottom = (window.innerHeight - r.top + 8) + 'px';
        list.style.top = 'auto';
        list.style.maxHeight = Math.min(380, r.top - 16) + 'px';
      } else {
        list.style.top = (r.bottom + 8) + 'px';
        list.style.bottom = 'auto';
        list.style.maxHeight = Math.min(380, spaceBelow - 16) + 'px';
      }
    }

    function openList() {
      document.body.appendChild(list);
      positionList();
      list.classList.add('open');
      root.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      addEventListener('scroll', positionList, true);
      addEventListener('resize', positionList);
    }

    function closeList() {
      list.classList.remove('open');
      root.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      list.style.position = '';
      list.style.left = '';
      list.style.top = '';
      list.style.bottom = '';
      list.style.width = '';
      list.style.maxHeight = '';
      listHome.appendChild(list);
      removeEventListener('scroll', positionList, true);
      removeEventListener('resize', positionList);
    }

    btn.addEventListener('click', () => {
      root.classList.contains('open') ? closeList() : openList();
    });

    opts.forEach(opt => {
      opt.addEventListener('click', () => {
        opts.forEach(o => { o.classList.remove('active'); o.setAttribute('aria-selected', 'false'); });
        opt.classList.add('active');
        opt.setAttribute('aria-selected', 'true');
        const value = opt.dataset.value;
        current.textContent = opt.textContent.replace(/\s+/g, ' ').trim();
        btn.classList.toggle('has-value', !!value);
        hiddenInput.value = value;
        hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
        closeList();
      });
    });

    document.addEventListener('click', e => {
      if (root.classList.contains('open') && !root.contains(e.target) && !list.contains(e.target)) {
        closeList();
      }
    });
  }

  initCustomSelect('franchiseeSelect', 'af-franchisee-btn', 'af-franchisee-current', 'af-franchisee-list', 'af-franchisee');
  initCustomSelect('timeSlotSelect', 'dp-time-btn', 'dp-time-current', 'dp-time-list', 'dp-time');
  initCustomSelect('dpCentreSelect', 'dp-centre-btn', 'dp-centre-current', 'dp-centre-list', 'dp-centre');

  /* 5-second demo popup: opens on every reload ONLY on index page */
  const demoBackdrop = document.getElementById('demoPopupBackdrop');
  const path = window.location.pathname;
  const isIndexPage = path.endsWith('/') || path.endsWith('/index.html') || path.endsWith('/index') || path === '';
  if (demoBackdrop && isIndexPage) {
    const demoClose = document.getElementById('demoPopupClose');
    const demoForm = document.getElementById('demoPopupForm');

    function openDemoPopup() {
      demoBackdrop.classList.add('show');
      requestAnimationFrame(() => demoBackdrop.classList.add('in'));
    }
    function closeDemoPopup() {
      demoBackdrop.classList.remove('in');
      setTimeout(() => demoBackdrop.classList.remove('show'), 300);
    }

    setTimeout(openDemoPopup, 5000);
    if (demoClose) demoClose.addEventListener('click', closeDemoPopup);
    demoBackdrop.addEventListener('click', e => {
      if (e.target === demoBackdrop) closeDemoPopup();
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && demoBackdrop.classList.contains('show')) closeDemoPopup();
    });

    /* Dynamic enrolled count: 12 to 49, increments by 1 on each reload */
    let enrolledCount = parseInt(localStorage.getItem('mma_enrolled_count'), 10);
    if (isNaN(enrolledCount) || enrolledCount < 12) {
      enrolledCount = 12;
    } else if (enrolledCount < 49) {
      enrolledCount += 1;
    }
    localStorage.setItem('mma_enrolled_count', enrolledCount);
    const urgencyTextEl = document.getElementById('dpUrgencyText');
    if (urgencyTextEl) {
      urgencyTextEl.textContent = `${enrolledCount} parents are already enrolled`;
    }

    /* auto-format the free-typed date field as DD/MM/YYYY while typing */
    const dpDateInput = document.getElementById('dp-date');
    if (dpDateInput) {
      dpDateInput.addEventListener('input', () => {
        let digits = dpDateInput.value.replace(/\D/g, '').slice(0, 8);
        let out = digits;
        if (digits.length > 4) out = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
        else if (digits.length > 2) out = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        dpDateInput.value = out;
      });
    }

    if (demoForm) {
      demoForm.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('dp-name').value.trim();
        const phone = document.getElementById('dp-phone').value.trim();
        const date = document.getElementById('dp-date').value.trim();
        const time = document.getElementById('dp-time').value;
        const centreInput = document.getElementById('dp-centre');
        const centre = centreInput ? centreInput.value.trim() : '';

        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(date)) {
          if (dpDateInput) {
            dpDateInput.focus();
            dpDateInput.style.borderColor = 'var(--red)';
            setTimeout(() => { dpDateInput.style.borderColor = ''; }, 1500);
          }
          return;
        }
        if (!time) {
          const timeBtn = document.getElementById('dp-time-btn');
          if (timeBtn) {
            timeBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            timeBtn.style.borderColor = 'var(--red)';
            setTimeout(() => { timeBtn.style.borderColor = ''; }, 1500);
          }
          return;
        }
        sendLeadEmail('template_swmz7df', {
        source: leadSource(),
          name: name,
          phone: phone,
          preferred_date: date,
          preferred_time: time,
          centre: centre || 'N/A',
          time: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
        });
        sendLeadToSheet({
          formType: 'Free Demo Popup',
          name: name,
          phone: phone,
          age: '',
          city: '',
          preferred_date: date,
          preferred_time: time,
          centre: centre || 'N/A'
        });
        trackLead('free_demo');
        demoForm.classList.add('sent');
        setTimeout(() => {
          closeDemoPopup();
        }, 3500);
      });
    }
  }

  /* 3D presence globe (globe.gl / Three.js): a real textured, rotating
     Earth with orange markers at each country. The CSS globe underneath
     stays as a guaranteed-visible fallback and is only hidden once
     globe.gl confirms a successful first render. */
  (function initGlobeGl() {
    const stageEl = document.getElementById('globeGl');
    const fallbackEl = document.getElementById('cesiumFallback');
    if (!stageEl) return;
    // three.js + globe.gl (~1 MB) load only when the globe nears the viewport
    const loadScript = src => new Promise((ok, fail) => {
      const el = document.createElement('script');
      el.src = src; el.onload = ok; el.onerror = fail;
      document.head.appendChild(el);
    });
    new IntersectionObserver((es, io) => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      loadScript('https://unpkg.com/three@0.160.0/build/three.min.js')
        .then(() => loadScript('https://unpkg.com/globe.gl@2.32.0/dist/globe.gl.min.js'))
        .then(start)
        .catch(() => { /* CSS globe stays visible */ });
    }, { rootMargin: '400px' }).observe(stageEl);

    function start() {

    let switched = false;
    function switchToGlobe() {
      if (switched) return;
      switched = true;
      stageEl.classList.add('ready');
      fallbackEl.classList.add('hide');
    }

    try {
      const locations = [
        { name: 'Cuttack (HQ)', lat: 20.47, lng: 85.88, epicenter: true },
        { name: 'USA', lat: 39, lng: -98 },
        { name: 'UK', lat: 54, lng: -2 },
        { name: 'Canada', lat: 56, lng: -106 },
        { name: 'UAE', lat: 24, lng: 54 },
        { name: 'Singapore', lat: 1, lng: 104 },
        { name: 'Australia', lat: -25, lng: 134 },
        { name: 'Bangladesh', lat: 24, lng: 90 },
        { name: 'New Zealand', lat: -41, lng: 174 },
      ];

      const globeInstance = Globe()(stageEl)
        .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor('#F26C35')
        .atmosphereAltitude(0.22)
        .htmlElementsData(locations)
        .htmlLat('lat')
        .htmlLng('lng')
        .htmlAltitude(d => d.epicenter ? 0.05 : 0.03)
        .htmlElement(d => {
          const el = document.createElement('div');
          el.className = d.epicenter ? 'globe-html-label globe-html-label--epicenter' : 'globe-html-label';
          el.textContent = d.name;
          return el;
        })
        .width(stageEl.clientWidth)
        .height(stageEl.clientHeight);

      globeInstance.pointOfView({ lat: 15, lng: 80, altitude: 2.1 }, 0);

      // scroll-wheel zooms the camera by default, which hijacks page
      // scroll whenever the cursor happens to be over the globe —
      // disable zoom, keep drag-to-rotate only
      const controls = globeInstance.controls();
      controls.enableZoom = false;
      if (!reduced) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.6;
      }

      addEventListener('resize', () => {
        globeInstance.width(stageEl.clientWidth).height(stageEl.clientHeight);
      });

      // switch away from the CSS fallback once the WebGL renderer has
      // actually painted a frame — a silent construction-time failure
      // would otherwise leave a blank box in place of the working fallback
      requestAnimationFrame(() => requestAnimationFrame(switchToGlobe));
      setTimeout(() => { if (!switched) { /* CSS globe stays visible by default */ } }, 6000);
    } catch (err) {
      /* keep CSS globe visible */
    }
    }
  })();

  /* social rail: opened by default, toggle to collapse/expand on user action */
  const socialRail = document.getElementById('socialRail');
  const socialRailToggle = document.getElementById('socialRailToggle');
  if (socialRail && socialRailToggle) {
    socialRailToggle.addEventListener('click', e => {
      e.stopPropagation();
      const open = socialRail.classList.toggle('open');
      socialRailToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* floating rail + WhatsApp button: stay out of the way of the hero on
     first load, only appear once the visitor has scrolled past it */
  const floatingWhatsapp = document.querySelector('.floating-whatsapp');
  const heroSection = document.getElementById('top');
  if (socialRail || floatingWhatsapp) {
    const revealFloaters = () => {
      const show = !heroSection || window.scrollY > heroSection.offsetHeight * 0.6;
      if (socialRail) socialRail.classList.toggle('is-visible', show);
      if (floatingWhatsapp) floatingWhatsapp.classList.toggle('is-visible', show);
    };
    revealFloaters();
    addEventListener('scroll', revealFloaters, { passive: true });
    addEventListener('resize', revealFloaters);
  }

  /* mobile/tablet nav panel toggle — robust scroll-lock that also blocks touch drag */
  const mnavToggle = document.getElementById('mnavToggle');
  const mnavCloseBtn = document.getElementById('mnavClose');
  const mnav = document.getElementById('mnav');
  let lockedScrollY = 0;

  function lockScroll() {
    lockedScrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${lockedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
  }
  function unlockScroll() {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    window.scrollTo(0, lockedScrollY);
  }

  function openMnav() {
    document.documentElement.classList.add('mnav-open');
    mnavToggle.setAttribute('aria-expanded', 'true');
    lockScroll();
  }
  function closeMnav() {
    document.documentElement.classList.remove('mnav-open');
    mnavToggle.setAttribute('aria-expanded', 'false');
    unlockScroll();
  }
  mnavToggle.addEventListener('click', () => {
    document.documentElement.classList.contains('mnav-open') ? closeMnav() : openMnav();
  });
  mnavCloseBtn.addEventListener('click', closeMnav);
  mnav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMnav));

  /* fullscreen student gallery modal (opened from the compact hero video row) */
  const galleryModal = document.getElementById('galleryModal');
  const openGalleryBtn = document.getElementById('openGalleryModal');
  if (galleryModal && openGalleryBtn) {
    const galleryCloseBtn = document.getElementById('galleryModalClose');
    let galleryLockedScrollY = 0;

    function openGalleryModal() {
      galleryLockedScrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${galleryLockedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      galleryModal.classList.add('open');
      galleryModal.setAttribute('aria-hidden', 'false');
    }
    function closeGalleryModal() {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      window.scrollTo(0, galleryLockedScrollY);
      galleryModal.classList.remove('open');
      galleryModal.setAttribute('aria-hidden', 'true');
    }
    openGalleryBtn.addEventListener('click', openGalleryModal);
    if (galleryCloseBtn) galleryCloseBtn.addEventListener('click', closeGalleryModal);
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && galleryModal.classList.contains('open')) closeGalleryModal();
    });
  }

  /* testimonial carousel */
  const stories = [
    { quote: "“My daughter never liked numbers, and it showed in her grades. After just 4 months with Mastermind Abacus, she has overcome her math fear, and her class performance has improved dramatically.”", name: "Amitesh Kulkarni", role: "COO, Tata Power" },
    { quote: "“The structured approach at Mastermind Abacus has turned my son into a confident learner. His maths skills have improved significantly and he's now more motivated than ever!”", name: "Bhushan Sahoo", role: "Manager, Private Sector" },
    { quote: "“This platform has transformed my child's learning experience. The activities are engaging and educational!”", name: "Ruhi Parween", role: "Home-maker" }
  ];
  let ti = 0;
  const tQuote = document.getElementById('t-quote');
  const tPrev = document.getElementById('t-prev');
  const tNext = document.getElementById('t-next');
  if (tQuote && tPrev && tNext) {
    const tName = document.getElementById('t-name');
    const tRole = document.getElementById('t-role');
    const tTabs = document.querySelectorAll('#t-tabs button');
    function renderStory(i) {
      ti = (i + stories.length) % stories.length;
      const s = stories[ti];
      tQuote.textContent = s.quote;
      tName.textContent = s.name;
      tRole.textContent = s.role;
      tTabs.forEach((b, idx) => b.classList.toggle('on', idx === ti));
    }
    tPrev.addEventListener('click', () => renderStory(ti - 1));
    tNext.addEventListener('click', () => renderStory(ti + 1));
    tTabs.forEach(b => b.addEventListener('click', () => renderStory(+b.dataset.i)));
  }

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(item => {
    const btn = item.querySelector('.faq-q');
    btn.addEventListener('click', () => {
      const open = item.getAttribute('data-open') === 'true';
      document.querySelectorAll('.faq-item[data-open="true"]').forEach(o => {
        if (o !== item) { o.removeAttribute('data-open'); o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); }
      });
      if (open) { item.removeAttribute('data-open'); btn.setAttribute('aria-expanded', 'false'); }
      else { item.setAttribute('data-open', 'true'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* assessment form: priority chips (lead-qualifying urgency) + WhatsApp message (no backend on this static page) */
  const assessForm = document.getElementById('assessForm');
  if (assessForm) {
    let selectedPriority = '';
    const chips = document.querySelectorAll('.af-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => { c.classList.remove('on'); c.setAttribute('aria-checked', 'false'); });
        chip.classList.add('on');
        chip.setAttribute('aria-checked', 'true');
        selectedPriority = chip.dataset.priority;
      });
    });

    assessForm.addEventListener('submit', e => {
      e.preventDefault();
      if (!selectedPriority) {
        const chipsWrap = document.getElementById('afChips');
        chipsWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        chipsWrap.style.outline = '2px solid var(--red)';
        chipsWrap.style.outlineOffset = '6px';
        setTimeout(() => { chipsWrap.style.outline = ''; }, 1600);
        return;
      }
      const name = document.getElementById('af-name').value.trim();
      const phone = document.getElementById('af-phone').value.trim();
      const age = document.getElementById('af-age').value.trim();
      const city = document.getElementById('af-city').value.trim();
      const franchisee = document.getElementById('af-franchisee').value.trim();
      sendLeadEmail('template_6jxgazi', {
        source: leadSource(),
        name: name,
        phone: phone,
        age: age,
        city: city || 'N/A',
        centre: franchisee || 'N/A',
        timeline: selectedPriority,
        time: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      });
      sendLeadToSheet({
        formType: 'Free Assessment',
        name: name,
        phone: phone,
        age: age,
        city: city || 'N/A',
        preferred_date: '',
        preferred_time: selectedPriority,
        centre: franchisee || 'N/A'
      });
      trackLead('free_assessment');
      assessForm.classList.add('sent');
    });
  }

  /* smooth anchor scroll (routed through Lenis when available for consistent easing) */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: 0 });
      else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });
})();
