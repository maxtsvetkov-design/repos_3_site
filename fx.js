/* page container, mirrors CSS: min(1280px, 100% - 2 × clamp(20px, 4vw, 64px)) */
window.__container = (W = document.documentElement.clientWidth) => Math.min(1280, W - 2 * Math.min(64, Math.max(20, W * .04)));
/* Liquid-glass header + hero leaves + strict CTA hover */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover)').matches;

  /* ---------- Liquid glass: generate displacement map for the pill ---------- */
  const isChromium = !!window.chrome && CSS.supports('backdrop-filter', 'url(#x)');
  const pill = $('.nav__inner');
  const feImg = $('#liquid-glass feImage');
  function buildMap() {
    const r = pill.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width / 2)), h = Math.max(2, Math.round(r.height / 2));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); const img = ctx.createImageData(w, h);
    const rad = h / 2, edge = Math.min(14, h * .45);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x, rad), w - rad), cy = rad;
      const dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, 1 - (rad - d) / edge);
      const k = t * t * 127, i = (y * w + x) * 4;
      img.data[i] = 128 + (dx / d) * k; img.data[i + 1] = 128 + (dy / d) * k; img.data[i + 2] = 128; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    feImg.setAttribute('href', c.toDataURL());
  }
  if (isChromium && pill && feImg) {
    document.documentElement.classList.add('supports-liquid');
    buildMap();
    new ResizeObserver(() => { clearTimeout(buildMap.t); buildMap.t = setTimeout(buildMap, 80); }).observe(pill);
  }

  /* ---------- Header: intro expand + collapse on scroll ---------- */
  const nav = $('#nav'), links = $('.nav__links'), linkEls = $$('.nav__links a');
  const desktop = () => matchMedia('(min-width: 861px)').matches;
  /* Each item owns its width: the pill breathes item by item instead of squashing text. */
  let open = true;
  const natural = () => linkEls.map((a) => { const w = a.style.width; a.style.width = 'auto'; const n = a.offsetWidth; a.style.width = w; return n; });
  let widths = null;
  function setOpen(v, instant) {
    if (!v) return;                     // menu always fully open (no collapse)
    if (!window.gsap || !desktop() || v === open) return; open = v;
    const d = instant ? 0 : 1;
    gsap.killTweensOf([links, ...linkEls]);
    links.classList.add('is-morphing');
    clearTimeout(setOpen.t); setOpen.t = setTimeout(() => links.classList.remove('is-morphing'), (d + .35) * 1000);
    if (v) {
      widths = natural();
      gsap.to(links, { paddingLeft: 12, paddingRight: 12, duration: d, ease: 'expo.out' });
      linkEls.forEach((a, i) => gsap.to(a, {
        width: widths[i], paddingLeft: 14, paddingRight: 14, autoAlpha: 1, filter: 'blur(0px)', x: 0,
        duration: d, ease: 'expo.out', delay: instant ? 0 : i * .06,
        onComplete: () => gsap.set(a, { clearProps: 'width,filter,transform' }),
      }));
    } else {
      gsap.to(links, { paddingLeft: 0, paddingRight: 0, duration: d * .9, ease: 'expo.inOut', delay: d * .2 });
      const n = linkEls.length;
      linkEls.forEach((a, i) => {
        gsap.set(a, { width: a.offsetWidth });
        gsap.to(a, { width: 0, paddingLeft: 0, paddingRight: 0, autoAlpha: 0, filter: 'blur(6px)', x: -10,
          duration: d * .9, ease: 'expo.inOut', delay: instant ? 0 : (n - 1 - i) * .05 });
      });
    }
  }
  new MutationObserver(() => setOpen(!nav.classList.contains('is-compact'))).observe(nav, { attributes: true, attributeFilter: ['class'] });
  pill.addEventListener('mouseenter', () => setOpen(true));
  pill.addEventListener('mouseleave', () => nav.classList.contains('is-compact') && setOpen(false));
  window.__navIntro = () => {
    if (reduce || !window.gsap) return;
    if (desktop()) { open = true; setOpen(false, true); }
    gsap.fromTo(pill, { y: -16, scale: .96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 1.2, ease: 'power3.out', clearProps: 'transform' });
    setTimeout(() => !nav.classList.contains('is-compact') && setOpen(true), 650);
  };

  /* ---------- Hero: leaves drift, sway and part on scroll ---------- */
  if (!reduce && window.gsap) {
    const leaves = $$('.hero__bg i'), base = [-14, 38, -32];
    if (leaves.length) leaves.forEach((b, i) => {
      gsap.set(b, { rotation: base[i] });
      gsap.to(b, {
        x: () => gsap.utils.random(-60, 60), y: () => gsap.utils.random(-40, 40),
        rotation: () => base[i] + gsap.utils.random(-12, 12), scale: () => gsap.utils.random(.94, 1.08),
        duration: 10 + i * 3, ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true,
      });
    });
    const bg = $('.hero__bg');
    if (fine && bg) {
      const xTo = gsap.quickTo(bg, 'x', { duration: 1.6, ease: 'power3' }), yTo = gsap.quickTo(bg, 'y', { duration: 1.6, ease: 'power3' });
      $('.hero').addEventListener('mousemove', (e) => { xTo((e.clientX / innerWidth - .5) * -30); yTo((e.clientY / innerHeight - .5) * -20); });
    }
    if (bg) gsap.to('.hero__bg', { yPercent: 25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .8 } });
  }

  /* ---------- Buttons: directional wipe, label roll, arrow hand-off ---------- */
  if (reduce || !window.gsap) return;
  $$('.btn-cta, .btn--brand, .btn-contact').forEach((btn) => {
    const host = btn.classList.contains('btn-cta') ? btn.querySelector('span') : btn;
    const label = host.textContent.trim();
    btn.classList.add('fx-btn'); host.classList.add('fx-host');
    const row = () => `<span class="fx-text__row" aria-hidden="true">${[...label].map((c) => `<span class="fx-char">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
    host.textContent = '';
    host.insertAdjacentHTML('beforeend', `<span class="fx-fill" aria-hidden="true"></span><span class="fx-text" aria-label="${label}">${row()}${row()}</span>`);
    const fill = $('.fx-fill', host), rows = $$('.fx-text__row', host).map((r) => $$('.fx-char', r));
    const fromLeft = (e) => { const r = host.getBoundingClientRect(); return e.clientX - r.left < r.width / 2; };
    btn.addEventListener('mouseenter', (e) => {
      btn.classList.add('is-hot');
      gsap.fromTo(fill, { clipPath: fromLeft(e) ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .65, ease: 'expo.out', overwrite: true });
      gsap.to(rows.flat(), { yPercent: -100, duration: .6, stagger: .012, ease: 'expo.out', overwrite: true });
    });
    btn.addEventListener('mouseleave', (e) => {
      btn.classList.remove('is-hot');
      gsap.to(fill, { clipPath: fromLeft(e) ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)', duration: .55, ease: 'expo.inOut', overwrite: true });
      gsap.to(rows.flat(), { yPercent: 0, duration: .55, stagger: .008, ease: 'expo.out', overwrite: true });
    });
  });
})();

/* ================= Videos + pinned tech sequence ================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const io = new IntersectionObserver((ents) => ents.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) {
      if (!v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; v.addEventListener('canplay', () => v.classList.add('is-ready'), { once: true }); }
      if (!reduce || v.classList.contains('hero__video')) v.play().catch(() => {});
    } else v.pause();
  }), { rootMargin: '300px 0px' });
  $$('video').forEach((v) => io.observe(v));

  const prev = $('.video__preview'), vm = $('.video__media');
  if (prev && vm) prev.addEventListener('click', () => {
    if (!vm.getAttribute('src')) vm.src = vm.dataset.src;
    const playing = prev.classList.toggle('is-playing');
    vm.muted = !playing; vm.play().catch(() => {});
  });

  /* Scroll-to-play image sequence on a canvas (cover fit, coarse-first preload, nearest-frame fallback) */
  function sequence(cv) {
    const N = +cv.dataset.count, base = cv.dataset.frames, ctx = cv.getContext('2d');
    const frames = new Array(N); let cur = -1, want = 0, started = false;
    const load = (i) => {
      if (frames[i]) return;
      const im = new Image(); im.decoding = 'async'; im.src = `${base}${String(i + 1).padStart(3, '0')}.jpg`;
      im.onload = () => { if (i === want || cur < 0) draw(want); };
      frames[i] = im;
    };
    const ok = (im) => im && im.complete && im.naturalWidth;
    function draw(i) {
      want = i; let im = null;
      for (let d = 0; d < N && !im; d++) im = ok(frames[i - d]) ? frames[i - d] : ok(frames[i + d]) ? frames[i + d] : null;
      if (!im) return;
      const w = cv.width, h = cv.height, s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      ctx.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); cur = i;
    }
    function size() { const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(cv.offsetWidth * dpr); cv.height = Math.round(cv.offsetHeight * dpr); cur = -1; draw(want); }
    function preload() {
      if (started) return; started = true;
      for (let i = 0; i < N; i += 8) load(i);
      let i = 0; const next = () => { const e = Math.min(N, i + 12); for (; i < e; i++) load(i); if (i < N) setTimeout(next, 30); }; next();
    }
    new IntersectionObserver(([e]) => e.isIntersecting && preload(), { rootMargin: '150% 0px' }).observe(cv);
    addEventListener('resize', size); size();
    let fT = 0, fC = -1, raf = 0;
    function glide() {
      raf = 0; if (fC < 0) fC = fT;
      fC += (fT - fC) * .28; if (Math.abs(fT - fC) < .01) fC = fT;
      const i = Math.round(fC); if (i !== cur) draw(i);
      if (fC !== fT) raf = requestAnimationFrame(glide);
    }
    return { N, preload, set(p) { fT = Math.max(0, Math.min(1, p)) * (N - 1); if (!raf) raf = requestAnimationFrame(glide); } };
  }
  const techCanvas = $('canvas.tech__v');
  const techSeq = techCanvas && sequence(techCanvas);
  if (techSeq && (reduce || !window.gsap)) { techSeq.preload(); techSeq.set(.5); }

  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  const tech = $('.tech');
  if (!tech) return;
  // Frame-by-frame zoom from orbit to site, tied to scroll in both directions:
  // from the moment the section enters until the end of its pinned stretch.
  if (techSeq) ScrollTrigger.create({ trigger: tech, start: 'top bottom', end: () => '+=' + innerHeight * 4.4, onUpdate: (st) => techSeq.set((st.progress - .15) / .85) });   // hold the first frame ≈1 s of footage (15% of the range) before the zoom plays
  const bgv = $('.tech__v', tech), steps = $$('.tech__chain li', tech), rail = $('.tech__chain ol', tech), cards = $$('.tech__card', tech);
  let cur = -1;
  gsap.set(cards, { autoAlpha: 0, y: 18 });
  function show(i) {
    if (i === cur) return; cur = i;
    cards.forEach((c, k) => {
      const on = k < i, v = $('video', c);
      if (on && !v.getAttribute('src')) v.src = v.dataset.src;
      if (on) v.play().catch(() => {}); else v.pause();
      gsap.to(c, on ? { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', overwrite: true }
                    : { autoAlpha: 0, y: 18, duration: .6, ease: 'power2.in', overwrite: true });
    });
    gsap.to(bgv, { filter: i ? 'brightness(.6) saturate(.85)' : 'brightness(1) saturate(1)', duration: .9, overwrite: 'auto' });
    steps.forEach((st, k) => { st.classList.toggle('is-on', k === i); st.classList.toggle('is-done', k < i); });
    rail.style.setProperty('--chain', i / (steps.length - 1));
  }
  show(0);

  const techPin = $('.tech__pin', tech);
  let techHold = techPin.parentElement.classList.contains('tech-hold') ? techPin.parentElement : null;
  if (!techHold) { techHold = document.createElement('div'); techHold.className = 'tech-hold'; techPin.before(techHold); techHold.appendChild(techPin); }
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: tech, start: 'top top', end: '+=340%', pin: techHold, scrub: .8,
      onUpdate: (st) => { const p = (st.progress - .4) / .6; show(Math.max(0, Math.min(2, Math.floor(p * 3)))); },
    },
  });
  // 1) frame opens, title parts  2) only then the chain resolves, node by node
  // the stage arrives as a leaf card rising from below, then opens full-bleed once pinned
  gsap.fromTo('.tech__stage', { y: () => innerHeight * .45, scale: .82 }, { y: 0, scale: 1, ease: 'none',
    scrollTrigger: { trigger: tech, start: 'top bottom', end: 'top top', scrub: .8, invalidateOnRefresh: true } });
  // illustrative cards drift slowly from bottom to top through the whole pinned stretch
  // card → page-block frame (container width, 80px top and bottom); all in px so the clip interpolates cleanly
  const stageCard = () => `inset(${innerHeight * .18}px ${innerWidth * .22}px ${innerHeight * .18}px ${innerWidth * .22}px round 0px 120px 0px 120px)`;
  const stageBlock = () => { const X = (innerWidth - window.__container()) / 2; return `inset(80px ${X}px 80px ${X}px round 0px 0px 0px 0px)`; };
  gsap.set('.tech__stage', { clipPath: stageCard() });
  tl.fromTo('.tech__stage', { clipPath: stageCard }, { clipPath: stageBlock, ease: 'power2.inOut', duration: .22, immediateRender: false }, 0)
    .to('.tech__title span:first-child', { xPercent: -40, autoAlpha: 0, ease: 'power2.in', duration: .14 }, .04)
    .to('.tech__title span:last-child', { xPercent: 40, autoAlpha: 0, ease: 'power2.in', duration: .14 }, .04)
    .fromTo('.tech__chain', { autoAlpha: 0 }, { autoAlpha: 1, duration: .04 }, .3)
    .fromTo('.tech__chain-k', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .06, ease: 'expo.out' }, .3)
    .fromTo(rail, { '--rail': 0 }, { '--rail': 1, duration: .12, ease: 'power2.inOut' }, .32)
    .fromTo('.tech__chain li > span', { scale: 0 }, { scale: 1, duration: .06, stagger: .03, ease: 'expo.out' }, .32)
    .fromTo('.tech__chain li > div', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: .07, stagger: .03, ease: 'expo.out' }, .34)
    .to({}, { duration: .6 });

  if (vm) gsap.fromTo(vm, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: prev, start: 'top bottom', end: 'bottom top', scrub: .8 } });
  ScrollTrigger.sort(); ScrollTrigger.refresh();
})();

/* ================= Story: frame sequence in a leaf that opens, then settles back ================= */
(() => {
  const sec = document.querySelector('.story');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = sec.querySelector('canvas'), txt = sec.querySelector('[data-story-text]');
  // one block per sentence, stacked in the same spot: each resolves word by word, then dissolves before the next
  txt.innerHTML = txt.textContent.trim().split(/(?<=\.)\s+|(?<=,)\s+(?=guides |and verifies |and scalable action into)/).map((s) => `<span class="story__s">${s.split(/\s+/).map((w) => `<span class="sw">${w}</span>`).join(' ')}</span>`).join('');
  const words = [...txt.querySelectorAll('.sw')], sentences = [...txt.querySelectorAll('.story__s')].map((el) => [...el.querySelectorAll('.sw')]);

  const N = +cv.dataset.count, base = cv.dataset.frames, ctx = cv.getContext('2d');
  const frames = new Array(N); let curF = -1, wanted = 44, started = false;
  const src = (i) => `${base}${String(i + 1).padStart(3, '0')}.jpg`;
  function load(i) {
    if (frames[i]) return frames[i];
    const im = new Image(); im.decoding = 'async'; im.src = src(i);
    im.onload = () => { if (i === wanted || curF < 0) draw(wanted); };
    return (frames[i] = im);
  }
  function preload() {
    if (started) return; started = true;
    load(44);
    for (let i = 44; i < N; i += 8) load(i);
    let i = 44; const next = () => { const end = Math.min(N, i + 12); for (; i < end; i++) load(i); if (i < N) setTimeout(next, 30); };
    next();
  }
  function nearestLoaded(i) {
    for (let d = 0; d < N; d++) {
      const a = frames[i - d], b = frames[i + d];
      if (a && a.complete && a.naturalWidth) return a;
      if (b && b.complete && b.naturalWidth) return b;
    }
    return null;
  }
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); curF = -1; draw(wanted);
  }
  function draw(i) {
    wanted = i; const im = nearestLoaded(i); if (!im) return;
    const w = cv.width, h = cv.height, s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); curF = i;
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting) preload(); }, { rootMargin: '150% 0px' }).observe(sec);
  addEventListener('resize', size); size();
  // frames glide toward the scroll target one whole frame at a time (never blended, so no ghosting)
  let fT = 0, fC = -1, fRaf = 0;
  const ready = (im) => im && im.complete && im.naturalWidth;
  function blend(f) {
    const i = Math.round(f); if (i !== curF) draw(i);
  }
  function glide() {
    fRaf = 0; if (fC < 0) fC = fT;
    fC += (fT - fC) * .28; if (Math.abs(fT - fC) < .01) fC = fT;
    blend(fC); if (fC !== fT) fRaf = requestAnimationFrame(glide);
  }
  const SKIP = 44;                                                 // trim the first ~2 s of footage (220 frames ≈ 10 s)
  const setFrame = (p) => { fT = Math.min(N - 1, Math.max(SKIP, SKIP + p * (N - 1 - SKIP))); if (!fRaf) fRaf = requestAnimationFrame(glide); };

  if (reduce || !window.gsap) { preload(); return; }

  /* One scroll-driven value, no competing tweens or scrub lags (Lenis already smooths the input).
     Leaf mask: border-radius 0 R 0 R, R = 25% of the short side.
     Opening is deliberately disproportional: width leads, height follows; the exit mirrors it. */
  const media = sec.querySelector('.story__media'), shade = sec.querySelector('.story__shade');
  const io = gsap.parseEase('power3.inOut'), out = gsap.parseEase('power2.out');
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const seg = (s, a, b, e = io) => e(clamp((s - a) / (b - a)));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Sentences are computed straight from scroll (no paused tweens that cache start values),
     so exactly one sentence is ever on screen, in either scroll direction, from any reload position.
     In: words rise out of a soft blur one after another. Out: they lift away and dissolve, faster. */
  const eIn = gsap.parseEase('power3.out'), eOut = gsap.parseEase('power2.in');
  const ST_IN = .14, ST_OUT = .06;
  const wordState = new WeakMap();
  function sentence(ws, pin, pout) {
    const n = ws.length, tIn = 1 + (n - 1) * ST_IN, tOut = 1 + (n - 1) * ST_OUT;
    ws.forEach((el, k) => {
      const a = eIn(clamp(pin * tIn - k * ST_IN)), b = eOut(clamp(pout * tOut - k * ST_OUT));
      const o = a * (1 - b), key = `${o.toFixed(3)}|${a.toFixed(3)}|${b.toFixed(3)}`;
      if (wordState.get(el) === key) return; wordState.set(el, key);
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o > .001 ? 'visible' : 'hidden';
      el.style.transform = `translate3d(0, ${((1 - a) * 22 - b * 16).toFixed(2)}%, 0)`;
      const bl = 0;
      el.style.filter = bl > .05 ? `blur(${bl.toFixed(2)}px)` : 'none';
    });
  }
  // [in start, in end, out start, out end] per sentence, in scroll units
  // sentence 1, then sentence 2 phrase by phrase, each in the same spot: [in start, in end, out start, out end]
  const SW = [[1.85, 2.4, 2.6, 2.85], [2.9, 3.4, 3.75, 4.05]];
  gsap.set(txt, { opacity: 1 });

  /* Brand geometry inside the pin: the video settles into the large leaf, then the rest of the
     figure is drawn as ONE continuous stroke (baseline → small → medium → large leaf) and erased
     along the same path on further scroll. Mirrored so every leaf reads 0 R 0 R like the mask. */
  const ui = sec.querySelector('.story__ui'), uiFills = ui ? [...ui.querySelectorAll('.sp__fill')] : [];
  // panel appears whole; its figures count up with scroll (original text kept in data-v for the sort code)
  const uiNums = ui ? [...ui.querySelectorAll('.sp__row:not(.sp__head) :is(.sp__area, .sp__sap, .sp__sv, .sp__pl small)')].map((el) => {
    el.dataset.v = el.textContent; return { el, t: el.textContent, k: -1 };
  }) : [];
  const countTo = (t, k) => t.replace(/\d[\d,]*(\.\d+)?/, (m, d) => { const v = parseFloat(m.replace(/,/g, '')) * k, dp = d ? d.length - 1 : 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }); });
  const pin = sec.querySelector('.story__pin'), geoLines = [...sec.querySelectorAll('.story__geo .geo__l')];
  const bigLeaf = geoLines[geoLines.length - 1], geoSvg = sec.querySelector('.story__geo');
  const geoLen = geoLines.map((p) => p.getTotalLength()), geoTot = geoLen.reduce((a, b) => a + b, 0);
  // exit: the footage hops leaf to leaf (large → medium → small), each outline erasing behind it,
  // sinks into the baseline, and the baseline sweeps out to the page container and down to the pin's
  // bottom edge, where it becomes the top edge of the next block (the stack follows with no gap)
  const rule = document.createElement('i'); rule.className = 'story__rule'; pin.appendChild(rule);
  function strokeEach(draw, erases) {
    let acc = 0;
    geoLines.forEach((p, i) => {
      const dv = clamp((draw * geoTot - acc) / geoLen[i]), ev = erases[i] || 0;
      p.style.strokeDashoffset = (ev > 0 ? -ev : 1 - dv).toFixed(4);
      acc += geoLen[i];
    });
  }
  function stroke(draw, erase) {
    let acc = 0;
    geoLines.forEach((p, i) => {
      const dv = clamp((draw * geoTot - acc) / geoLen[i]), ev = clamp((erase * geoTot - acc) / geoLen[i]);
      p.style.strokeDashoffset = (ev > 0 ? -ev : 1 - dv).toFixed(4);
      acc += geoLen[i];
    });
  }

  // n vertical columns, each retracting upward (bottom edge rises) with a left-to-right stagger; from below if up=true
  function blinds(p, n, up) {
    const ease = gsap.parseEase('expo.inOut'), top = [], bot = [];
    for (let i = 0; i < n; i++) {
      const k = ease(clamp(p * (1 + (n - 1) * .18) - i * .18)), u0 = i / n, u1 = (i + 1) / n;
      const a = up ? k : 0, b = up ? 1 : 1 - k;
      top.push([u0, a], [u1, a]); bot.unshift([u1, b], [u0, b]);
    }
    return [...top, ...bot];
  }
  let last = -1;
  function render(s) {                       // s = scroll distance in viewport heights since the section entered
    if (Math.abs(s - last) < 1e-4) return; last = s;
    const pr = pin.getBoundingClientRect(), W = pr.width, H = pr.height, small = W < 861;
    const w0 = small ? .62 : .28, h0 = small ? .42 : .38;
    // open: width .15→1.15, height .85→1.9   |   close into the large leaf: height 3.35→3.8, width 3.55→4.1
    const wp = seg(s, .15, 1.15), hp = seg(s, .85, 1.9);
    // close: size eases down while the aspect ratio converges early, so the frame never turns into a strip
    // exit: vertical geometric blinds, columns retract upward one after another (no leaf shapes)
    media.style.transform = 'none'; media.style.opacity = '1'; media.style.filter = ''; geoSvg.style.display = 'none'; rule.style.visibility = 'hidden';
    const FW = window.__container(W), FH = H - 160;
    const w = lerp(W * w0, FW, wp), h = lerp(H * h0, FH, hp), x = (W - w) / 2, y = (H - h) / 2;
    const full = Math.min(wp, hp), R0 = .25 * Math.min(w, h) * (1 - Math.pow(full, 3)), f = (v) => v.toFixed(2);
    const ex = seg(s, 6.1, 7.15, (t) => t);
    if (ex > 0) {
      media.style.clipPath = `polygon(${blinds(ex, 8).map(([u, v]) => `${f(x + u * w)}px ${f(y + v * h)}px`).join(',')})`;
      media.style.visibility = ex >= 1 ? 'hidden' : 'visible';
    } else {
      media.style.visibility = 'visible';
      media.style.clipPath = `inset(${f(y)}px ${f(W - x - w)}px ${f(H - y - h)}px ${f(x)}px round 0 ${f(R0)}px 0 ${f(R0)}px)`;
    }
    cv.style.transform = `scale(${(lerp(1.3, 1, seg(s, 0, 1.9, out)) + .06 * seg(s, 6.1, 7.15)).toFixed(4)})`;
    shade.style.opacity = 0;   // no dark overlay: the footage stays clean
    SW.forEach((w, i) => { if (sentences[i]) sentence(sentences[i], seg(s, w[0], w[1], (x) => x), seg(s, w[2], w[3], (x) => x)); });
    // NabatOS Sites panel: slides in on the left during the full-screen second half, rows resolve one by one, leaves before the close
    if (ui) {
      const inP = seg(s, 3.85, 4.45, (t) => t), outP = seg(s, 5.15, 5.6, (t) => t);
      ui._fullH = Math.max(ui._fullH || 0, ui.offsetHeight);
      const sc = Math.min(1, (H - 224) / ui._fullH, (W * .46) / 680);
      // vertical blinds: columns rise in from below, then retract upward, staggered left to right
      const pts = outP > 0 ? blinds(outP, 6) : blinds(1 - inP, 6, true);
      ui.style.visibility = inP > 0.001 && outP < 1 ? 'visible' : 'hidden';
      ui.style.opacity = '1'; ui.style.filter = 'none';
      ui.style.clipPath = `polygon(${pts.map(([u, v]) => `${(u * 100).toFixed(2)}% ${(v * 100).toFixed(2)}%`).join(',')})`;
      ui.style.transform = `scale(${sc.toFixed(4)})`;
      const ck = gsap.parseEase('power2.out')(seg(s, 4.1, 4.9, (x) => x)), kq = Math.round(ck * 200) / 200;
      uiNums.forEach((n) => { if (n.k !== kq) { n.k = kq; n.el.textContent = kq >= 1 ? n.t : countTo(n.t, kq); } });
      uiFills.forEach((f) => { f.style.transform = `scaleX(${ck.toFixed(3)})`; });
    }
    // first half of the footage under the copy, second half full-screen and clean, then into the leaf
    // footage holds its first frame while the frame opens and the first sentence lands, then starts playing
    setFrame(s < 3.4 ? .5 * clamp((s - 2.1) / 1.3) : .5 + .5 * clamp((s - 3.4) / 3.1));  // p maps onto frames after the trimmed opening
  }

  // compressed: the whole pinned sequence (6.2 timeline units) plays over 3.4 viewport heights of scroll
  const PIN = 3.4, K = 6.2 / PIN, tl = (v) => (v <= 1 ? v : 1 + (v - 1) * K);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + innerHeight * PIN, pin: '.story__pin', pinSpacing: true });
  const track = ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: () => '+=' + innerHeight * (PIN + 1.4),
    onUpdate: (st) => render(tl((st.scroll() - st.start) / innerHeight)), onRefresh: (st) => { last = -1; render(tl((st.scroll() - st.start) / innerHeight)); } });
  addEventListener('resize', () => { last = -1; });
  render(0);
  ScrollTrigger.sort(); ScrollTrigger.refresh();
})();

/* ================= Platform: restoration planner map (ported from the NabatOS Habitat prototype, #areas) =================
   Suitability raster in an SVG; draw areas (drag = box, clicks = points, close on first point / Enter / double-click);
   once areas exist the raster is muted outside them and shown in full colour inside (clip-path mask); hectares from a
   simple georeference of the image. */
(() => {
  const map = document.querySelector('.rpm'), panel = document.querySelector('[data-rpp]');
  if (!map || !panel) return;
  const svg = map.querySelector('svg'), g = svg.querySelector('.rpm__g'), clip = svg.querySelector('#rpmClip');
  const NS = 'http://www.w3.org/2000/svg', list = panel.querySelector('.rpp__list'), addBtn = panel.querySelector('.rpp__add');
  const S = { areas: [], sel: null, drawing: false, pts: [] };
  const toLL = ([x, y]) => [51.07 + x * 0.00268, 25.93 - y * 0.00243];          // image georeference (Abu Dhabi / Dubai anchors)
  const haOf = (pts) => { const ll = pts.map(toLL), lat0 = ll.reduce((s, p) => s + p[1], 0) / ll.length, kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.57; let a = 0;
    for (let i = 0; i < ll.length; i++) { const [x1, y1] = ll[i], [x2, y2] = ll[(i + 1) % ll.length]; a += (x1 * kx) * (y2 * ky) - (x2 * kx) * (y1 * ky); } return Math.abs(a) / 2 * 100; };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const svgPt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const r = p.matrixTransform(svg.getScreenCTM().inverse()); return [r.x, r.y]; };
  const scale = () => { const m = svg.getScreenCTM(); return m ? m.a : 1; };
  const el = (n, cls) => { const e = document.createElementNS(NS, n); if (cls) e.setAttribute('class', cls); return e; };
  let live = null, cursor = null;

  function syncMask() {
    const shapes = [...S.areas.map((a) => a.pts), ...(S.drawing && S.pts.length >= 3 ? [S.pts] : [])];
    clip.innerHTML = shapes.map((pts) => `<polygon points="${pts.map((q) => q.join(',')).join(' ')}"/>`).join('');
    svg.classList.toggle('is-masked', shapes.length > 0);
  }
  function paint(newId) {
    g.querySelectorAll('.rpm__poly,.rpm__lbl').forEach((n) => n.remove()); syncMask();
    S.areas.forEach((a) => {
      const p = el('polygon', 'rpm__poly' + (a.id === newId ? ' new' : '') + (a.id === S.sel ? ' sel' : '')); p.dataset.id = a.id;
      p.setAttribute('points', a.pts.map((q) => q.join(',')).join(' ')); g.insertBefore(p, g.firstChild);
      const cx = a.pts.reduce((s, q) => s + q[0], 0) / a.pts.length, cy = a.pts.reduce((s, q) => s + q[1], 0) / a.pts.length;
      const t = el('text', 'rpm__lbl'); t.setAttribute('x', cx); t.setAttribute('y', cy); t.setAttribute('font-size', 12 / scale()); t.style.strokeWidth = 4 / scale() + 'px'; t.textContent = a.name; g.appendChild(t);
    });
    list.innerHTML = S.areas.length ? S.areas.map((a, i) => `<li class="${a.id === S.sel ? 'sel' : ''} ${a.id === newId ? 'new' : ''}"><button type="button" data-id="${a.id}"><i></i><b>${a.name}</b><small>${fmt(a.ha)} ha</small></button><button type="button" class="rpp__del" data-del="${a.id}" aria-label="Delete ${a.name}">×</button></li>`).join('')
      : '<li class="rpp__empty">No areas yet. Draw one on the map.</li>';
  }
  function setDrawing(on) {
    S.drawing = on; map.classList.toggle('is-drawing', on); addBtn.setAttribute('aria-pressed', on); addBtn.classList.toggle('on', on);
    addBtn.querySelector('span').textContent = on ? 'Drawing… click the map' : 'Draw new area';
    if (on) { S.pts = []; live = el('polygon', 'rpm__live'); g.appendChild(live); }
    else { live && live.remove(); live = null; g.querySelectorAll('.rpm__v').forEach((v) => v.remove()); syncMask(); }
  }
  function drawLive() { syncMask(); if (!live) return; const pts = cursor ? [...S.pts, cursor] : S.pts; live.setAttribute('points', pts.map((p) => p.join(',')).join(' ')); }
  function addVertex(p) { const c = el('circle', 'rpm__v' + (S.pts.length ? '' : ' first')); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', 5 / scale()); g.appendChild(c); S.pts.push(p); drawLive(); }
  function finish(name) {
    if (S.pts.length < 3) return;
    const pts = S.pts.slice(); setDrawing(false); S.pts = [];
    S.n = (S.n || 0) + 1;
    const a = { id: 'a' + Date.now() + Math.random().toString(36).slice(2, 5), name: name || 'Area ' + S.n, pts, ha: haOf(pts) };
    // only one area at a time: the previous outline folds away as the new one lands
    g.querySelectorAll('.rpm__poly, .rpm__lbl').forEach((old) => {
      const ghost = old.cloneNode(true); ghost.classList.add('out'); ghost.classList.remove('new', 'sel'); g.appendChild(ghost);
      setTimeout(() => ghost.remove(), 600);
    });
    S.areas = [a]; S.sel = a.id; paint(a.id);
  }
  addBtn.addEventListener('click', () => setDrawing(!S.drawing));

  // pointer: drag a box on the first press, otherwise clicks add points
  let st = null, lastUp = null;
  map.addEventListener('pointerdown', (e) => { if (!S.drawing || e.button !== 0) return; e.preventDefault(); st = { id: e.pointerId, x: e.clientX, y: e.clientY, p0: svgPt(e), on: false, canDrag: !S.pts.length }; map.setPointerCapture(e.pointerId); });
  map.addEventListener('pointermove', (e) => {
    if (!S.drawing) return;
    if (st && e.pointerId === st.id) {
      if (st.canDrag && !st.on && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) st.on = true;
      if (st.on) { const [x0, y0] = st.p0, [x1, y1] = svgPt(e); live.setAttribute('points', `${x0},${y0} ${x1},${y0} ${x1},${y1} ${x0},${y1}`); }
      return;
    }
    cursor = svgPt(e); drawLive();
    const f = g.querySelector('.rpm__v.first'); if (f && S.pts.length >= 3) f.classList.toggle('hot', Math.hypot(S.pts[0][0] - cursor[0], S.pts[0][1] - cursor[1]) * scale() < 12);
  });
  map.addEventListener('pointerup', (e) => {
    if (!st || e.pointerId !== st.id) return; const d = st; st = null; const p = svgPt(e);
    if (d.on) { const [x0, y0] = d.p0, [x1, y1] = p; if (Math.abs(x1 - x0) * scale() < 8 || Math.abs(y1 - y0) * scale() < 8) { drawLive(); return; }
      S.pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; finish(); return; }
    const now = performance.now(), dbl = lastUp && now - lastUp.t < 350 && Math.hypot(e.clientX - lastUp.x, e.clientY - lastUp.y) < 8; lastUp = { t: now, x: e.clientX, y: e.clientY };
    if (dbl && S.pts.length >= 3) { lastUp = null; finish(); return; }
    if (S.pts.length >= 3) { const f = S.pts[0]; if (Math.hypot(f[0] - p[0], f[1] - p[1]) * scale() < 12) { lastUp = null; finish(); return; } }
    if (!dbl) addVertex(p);
  });
  map.addEventListener('mouseleave', () => { cursor = null; drawLive(); });
  map.addEventListener('click', (e) => { if (S.drawing) return; const poly = e.target.closest('.rpm__poly'); if (poly) { S.sel = poly.dataset.id; paint(); } });
  addEventListener('keydown', (e) => {
    if (!S.drawing) return;
    if (e.key === 'Escape') setDrawing(false);
    else if (e.key === 'Enter') finish();
    else if (e.key === 'Backspace' && S.pts.length) { S.pts.pop(); const vs = g.querySelectorAll('.rpm__v'); vs[vs.length - 1]?.remove(); drawLive(); }
  });
  list.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) { const li = del.closest('li'); li.classList.add('gone'); setTimeout(() => { S.areas = S.areas.filter((a) => a.id !== del.dataset.del); if (S.sel === del.dataset.del) S.sel = null; paint(); }, 320); return; }
    const b = e.target.closest('[data-id]'); if (b) { S.sel = b.dataset.id; paint(); }
  });
  panel.querySelector('input[type=range]').addEventListener('input', (e) => { svg.style.setProperty('--op', e.target.value / 100); });

  // first time the map is seen: draw an example area over the strongest suitability cluster, point by point
  paint();
  const demo = [[1158, 572], [1236, 538], [1300, 566], [1318, 640], [1252, 676], [1176, 652]];
  new IntersectionObserver(([en], ob) => {
    if (!en.isIntersecting) return; ob.disconnect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { S.pts = demo.slice(); finish('Mangrove site A'); return; }
    setDrawing(true); demo.forEach((p, i) => setTimeout(() => addVertex(p), 700 + i * 260));
    setTimeout(() => finish('Mangrove site A'), 700 + demo.length * 260 + 300);
  }, { threshold: .55 }).observe(map);
})();

/* ================= Alma: output viewer ================= */
(() => {
  const frame = document.querySelector('.alma__frame');
  if (!frame || !frame.querySelector('.av')) return;
  const views = [...frame.querySelectorAll('.av')], tabs = [...frame.querySelectorAll('[data-to]')], cap = frame.querySelector('.av__cap');
  const CAP = { detect: 'Greater flamingo · 11 detected', structure: 'LiDAR point cloud · forest stand', height: 'Canopy height model · 0–40 m [sample]' };
  // Height view: point-cloud luminance banded through the brand ramp
  const cloud = frame.querySelector('img[data-av="structure"]'), hc = frame.querySelector('canvas[data-av="height"]');
  function buildHeight() {
    const w = 400, h = 400; hc.width = w; hc.height = h; const c = hc.getContext('2d');
    c.drawImage(cloud, 0, 0, w, h);
    let px; try { px = c.getImageData(0, 0, w, h); } catch (e) { c.filter = 'grayscale(1) contrast(1.4)'; c.drawImage(cloud, 0, 0, w, h); return; }
    const RAMP = [[9, 22, 18], [57, 59, 58], [125, 125, 127], [216, 212, 218], [240, 238, 230]], d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = (i / 4 / w) | 0, lum = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
      const t = Math.min(.999, Math.max(0, lum * 1.6 * (1 - y / h * .35)));
      const band = Math.floor(t * 6) / 6 * (RAMP.length - 1), k = Math.min(RAMP.length - 2, band | 0), f = band - k;
      for (let j = 0; j < 3; j++) d[i + j] = RAMP[k][j] + (RAMP[k + 1][j] - RAMP[k][j]) * f;
    }
    c.putImageData(px, 0, 0);
  }
  if (cloud.complete && cloud.naturalWidth) buildHeight(); else cloud.addEventListener('load', buildHeight, { once: true });

  let cur = 'detect';
  tabs.forEach((t) => t.addEventListener('click', () => {
    const to = t.dataset.to; if (to === cur) return;
    views.forEach((v) => { v.classList.remove('is-prev'); if (v.dataset.av === cur) v.classList.add('is-prev'); });
    views.forEach((v) => v.classList.toggle('is-on', v.dataset.av === to));
    tabs.forEach((x) => x.classList.toggle('is-on', x === t));
    cap.textContent = CAP[to]; cur = to;
  }));
})();

/* ================= Solutions: one-by-one fade ================= */
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = gsap.utils.toArray('.sol');
  if (!cards.length) return;
  cards.forEach((c) => c.classList.add('is-pre'));
  const parts = (c) => c.querySelectorAll('h4, .sol__tag, .sol__rule, .sol__text p:not(.sol__tag), .sol__pill');
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.sol-cards', start: 'top 85%', once: true } });
  cards.forEach((c, i) => {
    const img = c.querySelector('.sol__img'), inner = img.querySelectorAll(':scope > img, :scope > .sol__map');
    const at = i * .28;
    tl.add(() => c.classList.remove('is-pre'), at)
      .fromTo(c, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'power3.out', clearProps: 'filter,transform' }, at)
      .fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut', clearProps: 'clipPath' }, at)
      .fromTo(inner, { scale: 1.3 }, { scale: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform' }, at)
      .fromTo(parts(c), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .9, ease: 'expo.out', stagger: .06 }, at + .35);
  });
})();


/* ================= Hero: particle morph (WebGL2) =================
   ~37k points gather into Nabat forms (leaf, terrain, planet, survey drone, nested-leaf geometry).
   Each morph: staggered smootherstep per point, a brief outward throw and a sine-field swirl.
   Pointer leaves velocity "brushes" that smear points in screen space. Click = next form. */
(() => {
  const cv = document.querySelector('.hero__particles');
  if (!cv) return;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: 'high-performance' });
  if (!gl) { cv.parentElement.classList.add('no-gl'); return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // data-scroll="seed" (brand hero): the canvas leaves the hero for a fixed full-screen layer; on scroll the planet's dots
  // wrap the 3D propagule (seed3d.js) in a sparse floating veil, then dissolve cluster by cluster.
  const SCROLL = cv.dataset.scroll === 'seed';
  const colEl = document.querySelector('.x-collage'), orbEl = document.querySelector('.x-orbit');
  const anchor = cv.parentElement, heroEl = cv.closest('section');
  if (SCROLL) { document.body.appendChild(cv); cv.classList.add('is-fixed'); }
  const N = Math.max(1024, Math.min(SCROLL && innerWidth < 760 ? 70000 : 1e7, +cv.dataset.n || 36864)), PS = Math.max(.42, Math.sqrt(36864 / N)), GAIN = +cv.dataset.gain || .62;
  let MASK = null;

  /* ---------- point clouds ---------- */
  const prng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Brand leaf outline (Figma "Geometry": rounded top-left and bottom-right, R ≈ .46 of side), unit square centred at 0
  function leafPoly(R = .46, n = 360) {
    const P = [], arc = (cx, cy, a0, a1, k) => { for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; P.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
    P.push([.5, .5], [.5, -.5 + R]); arc(.5 - R, -.5 + R, 0, -Math.PI / 2, n / 4); P.push([-.5, -.5], [-.5, .5 - R]);
    arc(-.5 + R, .5 - R, Math.PI, Math.PI / 2, n / 4); P.push([.5, .5]);
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, L, len: L[L.length - 1] };
  }
  function onPoly(pl, u) { const d = u * pl.len; let i = 1; while (i < pl.L.length - 1 && pl.L[i] < d) i++; const t = (d - pl.L[i - 1]) / (pl.L[i] - pl.L[i - 1] || 1), a = pl.P[i - 1], b = pl.P[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  const inLeaf = (x, y, R = .46) => {
    if (Math.abs(x) > .5 || Math.abs(y) > .5) return false;
    if (x < -.5 + R && y > .5 - R) return Math.hypot(x - (-.5 + R), y - (.5 - R)) <= R;
    if (x > .5 - R && y < -.5 + R) return Math.hypot(x - (.5 - R), y - (-.5 + R)) <= R;
    return true;
  };
  const LEAF = leafPoly();
  const SHAPES = {
    leaf(r) {                                   // thick brand leaf: faces + rim
      const o = new Float32Array(N * 3), S = 1.45, T = .075;
      for (let i = 0; i < N; i++) {
        let x, y, z;
        if (r() < .3) { [x, y] = onPoly(LEAF, r()); z = (r() * 2 - 1) * T; }
        else { do { x = r() - .5; y = r() - .5; } while (!inLeaf(x, y)); z = r() < .5 ? -T : T; }
        o.set([x * S, y * S, z], i * 3);
      }
      return o;
    },
    terrain(r) {                                // dune / habitat relief
      const o = new Float32Array(N * 3), h = (x, z) => .16 * Math.sin(2.2 * x + .6) * Math.cos(1.8 * z) + .08 * Math.sin(5.1 * x + 2.3 * z) + .05 * Math.cos(7.3 * z - 1.1 * x);
      for (let i = 0; i < N; i++) { const x = (r() * 2 - 1) * .95, z = (r() * 2 - 1) * .95; o.set([x, h(x, z) - .05, z], i * 3); }
      return o;
    },
    planet(r) {                                 // shell + latitude rings
      const o = new Float32Array(N * 3), R = .78;
      for (let i = 0; i < N; i++) {
        let y = r() * 2 - 1; if (r() < .16) y = Math.round(y * 4) / 4 + (r() - .5) * .006;
        const a = r() * Math.PI * 2, s = Math.sqrt(1 - y * y);
        o.set([s * Math.cos(a) * R, y * R, s * Math.sin(a) * R], i * 3);
      }
      return o;
    },
    geometry(r) {                               // three nested leaves on a baseline (brand Graphic Language)
      const o = new Float32Array(N * 3), sizes = [.3, .57, 1.06], x0 = -.92, y0 = -.53;
      const parts = []; let x = x0;
      sizes.forEach((s) => { parts.push({ s, x: x + s / 2, y: y0 + s / 2, w: LEAF.len * s }); x += s; });
      const base = { w: (x0 + .3 + .57) - (x0 - .3) }, tot = parts.reduce((a, p) => a + p.w, 0) + base.w;
      for (let i = 0; i < N; i++) {
        let u = r() * tot, px, py;
        if (u < base.w) { px = x0 - .3 + u; py = y0; }
        else { u -= base.w; let p = parts[0]; for (const q of parts) { if (u <= q.w) { p = q; break; } u -= q.w; } const [a, b] = onPoly(LEAF, r()); px = p.x + a * p.s; py = p.y + b * p.s; }
        o.set([px * .82 + .12, py * .82, (r() - .5) * .03], i * 3);
      }
      return o;
    },
    drone(r) {                                  // survey quadcopter: body, X arms, motors, spinning-rotor discs, gimbal, skids
      const o = new Float32Array(N * 3), A = .62, ang = [1, 3, 5, 7].map((k) => k * Math.PI / 4);
      const parts = [
        [.16, () => { // rounded body shell
          const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
          return [s * Math.cos(a) * .2, u * .065 + .02, s * Math.sin(a) * .28]; }],
        [.12, () => { // four arms (thin tubes)
          const t = ang[(r() * 4) | 0], d = .12 + r() * (A - .12), a = r() * Math.PI * 2, w = .016;
          return [Math.cos(t) * d - Math.sin(t) * Math.cos(a) * w, .03 + Math.sin(a) * w, Math.sin(t) * d + Math.cos(t) * Math.cos(a) * w]; }],
        [.08, () => { // motor cans
          const t = ang[(r() * 4) | 0], a = r() * Math.PI * 2;
          return [Math.cos(t) * A + Math.cos(a) * .045, .03 + r() * .07, Math.sin(t) * A + Math.sin(a) * .045]; }],
        [.44, () => { // rotor discs: dense rim + faint swept blur + two blade bars
          const t = ang[(r() * 4) | 0], k = r(), a = r() * Math.PI * 2, R = .34;
          const rr = k < .45 ? R * (.97 + r() * .03) : k < .75 ? R * Math.sqrt(r()) : R * r();
          const aa = k < .75 ? a : (r() < .5 ? 0 : Math.PI) + t * 2 + (r() - .5) * .08;
          return [Math.cos(t) * A + Math.cos(aa) * rr, .11 + (k < .45 ? 0 : (r() - .5) * .006), Math.sin(t) * A + Math.sin(aa) * rr]; }],
        [.08, () => { // camera gimbal sphere under the nose
          const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
          return [s * Math.cos(a) * .07, -.09 + u * .07, .2 + s * Math.sin(a) * .07]; }],
        [.12, () => { // landing skids: two legs each side + rails
          const side = r() < .5 ? -1 : 1, k = r();
          if (k < .55) return [side * .17, -.2, (r() * 2 - 1) * .3];
          const z = r() < .5 ? -.14 : .14, v = r();
          return [side * (.1 + .07 * v), -.03 - .17 * v, z]; }],
      ];
      const cum = []; let c = 0; parts.forEach(([w]) => cum.push(c += w));
      for (let i = 0; i < N; i++) { const q = r() * c; let j = 0; while (cum[j] < q) j++; const [x, y, z] = parts[j][1](); o.set([x * .74, y * .74 + .04, z * .74], i * 3); }
      return o;
    },
    mangrove(r) {                               // mangrove: clustered canopy, trunk, arching prop roots, waterline
      const o = new Float32Array(N * 3), W = -.42;   // waterline height
      const blobs = []; { const g = prng(5); for (let k = 0; k < 9; k++) { const a = g() * Math.PI * 2, d = g() * .42; blobs.push([Math.cos(a) * d, .34 + g() * .2 - d * .25, Math.sin(a) * d * .8, .2 + g() * .12]); } }
      const roots = []; { const g = prng(9); for (let k = 0; k < 14; k++) roots.push([g() * Math.PI * 2, .32 + g() * .3, -.05 - g() * .2]); }
      const parts = [
        [.5, () => { const b = blobs[(r() * blobs.length) | 0], u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = Math.cbrt(r()) * .25 + .75;   // canopy clumps (shell-weighted)
          return [b[0] + s * Math.cos(a) * b[3] * k, b[1] + u * b[3] * .7 * k, b[2] + s * Math.sin(a) * b[3] * k]; }],
        [.08, () => { const t = r(), a = r() * Math.PI * 2, w = .035 - t * .015;                              // trunk
          return [Math.cos(a) * w + Math.sin(t * 3) * .02, -.1 + t * .45, Math.sin(a) * w]; }],
        [.06, () => { const t = r(), b = (r() < .5 ? -1 : 1) * (.6 + r() * .6), a = r() * Math.PI * 2;      // branches into canopy
          return [Math.sin(b) * t * .3 + Math.cos(a) * .012, .2 + t * .22, Math.cos(b) * t * .2 + Math.sin(a) * .012]; }],
        [.24, () => { const rt = roots[(r() * roots.length) | 0], t = r(), a = r() * Math.PI * 2;           // arching prop roots
          const d = rt[1] * t, y = rt[2] + Math.sin(t * Math.PI * .55) * .12 - t * t * (rt[2] - W + .12);
          return [Math.cos(rt[0]) * d + Math.cos(a) * .008, y, Math.sin(rt[0]) * d * .8 + Math.sin(a) * .008]; }],
        [.12, () => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .78;                                   // water surface ripples
          const ring = Math.round(d * 9) / 9; const dd = r() < .6 ? ring + (r() - .5) * .01 : d;
          return [Math.cos(a) * dd, W, Math.sin(a) * dd * .8]; }],
      ];
      const cum = []; let c = 0; parts.forEach(([w]) => cum.push(c += w));
      for (let i = 0; i < N; i++) { const q = r() * c; let k = 0; while (cum[k] < q) k++; const [x, y, z] = parts[k][1](); o.set([x * .86, y * .86 - .02, z * .86], i * 3); }
      return o;
    },
    earth(r) {                                  // dotted Earth: dense continents, faint ocean shell, thin halo
      if (!MASK) return SHAPES.planet(r);
      const o = new Float32Array(N * 3), R = .8, land = (x, y, z) => { const u = Math.atan2(x, z) / (2 * Math.PI) + .5, v = Math.acos(y) / Math.PI; return MASK.g[Math.min(MASK.rows - 1, v * MASK.rows | 0) * MASK.cols + Math.min(MASK.cols - 1, u * MASK.cols | 0)] || 0; };
      for (let i = 0; i < N; i++) {
        const k = r(); let x, y, z, rr = R;
        for (let n = 0; n < 60; n++) {
          y = r() * 2 - 1; const a = r() * Math.PI * 2, s = Math.sqrt(1 - y * y); x = s * Math.sin(a); z = s * Math.cos(a);
          const l = land(x, y, z);
          if (k < .78 ? r() < l : k < .94 ? l < .5 : true) break;
        }
        if (k >= .94) { rr = R * (1.02 + r() * r() * .1); }
        o.set([x * rr, y * rr, z * rr], i * 3);
      }
      return o;
    },
  };
  const ORDER = cv.dataset.forms ? cv.dataset.forms.split(',').filter((k) => SHAPES[k]) : ['leaf', 'terrain', 'mangrove', 'drone', 'planet', 'geometry'], TILT = { leaf: .18, terrain: .62, mangrove: .22, drone: .42, planet: .3, earth: .32, geometry: .08 };
  if (!ORDER.length) ORDER.push('planet');
  const cache = {}; const shape = (k) => cache[k] || (cache[k] = SHAPES[k](prng(k.length * 7919 + 3)));
  const cloud = (() => { const r = prng(11), o = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const y = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - y * y), d = 1.3 + r() * 1.5; o.set([s * Math.cos(a) * d, y * d * .7, s * Math.sin(a) * d * .6], i * 3); } return o; })();

  /* ---------- GL ---------- */
  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB;
uniform mat4 uP; uniform mat3 uR; uniform float uT, uMix, uDist, uPx, uMin, uAsp, uGain;
uniform vec4 uBrush[6];
uniform vec4 uEarth, uSeed; uniform vec2 uView; uniform float uS1, uS2, uFade, uSeedA;
out float vA; out float vG;
uint hsh(uint x){ x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
float rnd(uint x){ return float(hsh(x) >> 8) / 16777216.0; }
vec3 swirl(vec3 q, float t){ return .5 * vec3(sin(q.y*2.1+t)+sin(q.z*3.3-t*.6+q.x), sin(q.x*2.5-t*.9)+sin(q.z*2.7+t*.5+q.y), sin(q.x*3.1+t*.4)+sin(q.y*3.5-t)); }
float ease(float s, float r){ float e = clamp(s*1.7 - r*.7, 0., 1.); return e*e*(3. - 2.*e); }
void main(){
  uint id = uint(gl_VertexID);
  float r1 = rnd(id*3u+17u), r2 = rnd(id*5u+29u), r3 = rnd(id*11u+71u), r4 = rnd(id*17u+113u), r5 = rnd(id*23u+7u);
  vec3 rv = vec3(r2, r3, r4)*2. - 1.;

  /* A · planet (morphs out of the intro cloud), projected inside the hero anchor box */
  float e = clamp(uMix*1.6 - r1*.6, 0., 1.); e = e*e*e*(e*(e*6.-15.)+10.);
  float fly = sin(3.14159265*e);
  float thrown = (1. - exp(-uMix*9.)) * (1. - e);
  vec3 p = mix(aA, aB, e) + rv*fly*.17 + normalize(aA*1.2 + rv*.6 + 1e-4)*thrown*.45*(.1 + .9*r2*r2) + swirl(aA*1.7 + rv*.3, uT*1.2)*thrown*.1;
  p = uR * p;
  float shade = clamp(.6 + .45*p.z, .3, 1.);
  p += swirl(p*2. + r2*3., uT*.2) * .004;
  vec4 c = uP * vec4(p.xy, p.z - uDist, 1.);
  vec2 lE = c.xy / c.w;
  vec2 pos = uEarth.xy + lE*uEarth.zw;
  float sz = uPx*(.75 + .5*r3)/c.w;
  float al = uGain * shade * (1. - .25*fly) * smoothstep(1., .82, max(abs(lE.x), abs(lE.y)));

  float spark = 0.;

  /* B · floating veil: a sparse share of the planet drifts around the propagule, slowly rising and orbiting
     at individual speeds inside its spindle silhouette; the rest dissolves on the way */
  if (uS1 > 0.) {
    float dir = r4 < .5 ? 1. : -1.;
    float h = fract(r3 + uT*(.006 + .014*r1))*2. - 1.;
    float th = r2*6.2832 + uT*(.05 + .16*r1)*dir;
    float rr = sqrt(max(0., 1. - pow(abs(h), 4.))) * (.35 + .65*sqrt(r1)) * (1. + .07*sin(uT*.5 + r5*6.2832));
    vec3 q = vec3(sin(th)*rr, h, cos(th)*rr);
    vec2 o = vec2(q.x*uSeed.z, q.y*uSeed.w) + swirl(vec3(q.xy*1.5, r5*4.), uT*.35).xy*9.;
    float cs = cos(uSeedA), sn = sin(uSeedA);
    o = vec2(cs*o.x - sn*o.y, sn*o.x + cs*o.y);
    float fz = q.z*.5 + .5, ends = sin(3.14159265*(h*.5 + .5));
    float e1 = ease(uS1, r1), f1 = sin(3.14159265*e1);
    pos = mix(pos, uSeed.xy + o/uView*2., e1) + (rv.xy*.12 + swirl(vec3(pos*2., r5*4.), uT*.5).xy*.05)*f1;
    sz = mix(sz, uMin*(1. + .9*fz)*(.7 + .6*r3), e1);
    float keep = r5 < .3 ? 1. : 0.;
    al = mix(al, keep*.5*(.3 + .7*fz)*ends, e1);
    spark = max(spark, (1. - keep)*f1*f1);
  }

  /* C · dissolve: dots go out cluster by cluster on a coarse grid, the wave rising bottom-up,
     each one flickering once before it disappears */
  if (uS2 > 0.) {
    uvec2 cl = uvec2(floor((pos*.5 + .5)*uView/28. + 512.));
    float k = rnd(cl.x*73856093u ^ cl.y*19349663u)*.6 + (pos.y*.5 + .5)*.3 + r1*.1;
    float d = smoothstep(k, k + .06, uS2*1.08);
    spark = max(spark, sin(3.14159265*d));
    pos.y += d*.03;
    al *= 1. - d;
  }

  vec2 asp = vec2(uAsp, 1.), push = vec2(0.);
  for (int i = 0; i < 6; i++) { vec2 d = (pos - uBrush[i].xy)*asp; vec2 v = uBrush[i].zw; push += (v + vec2(-v.y, v.x)*(r2 - .5)*1.3) * exp(-dot(d, d)*20.) * (.45 + 1.1*r1); }
  pos += push/asp;
  float g = pow(max(0., sin(uT*(.6 + r3*2.2) + r4*6.2832)), 60.) * (1. - .7*uS1);
  sz *= 1. + 1.5*g + .9*spark;
  vA = al * min(1., sz/uMin) * (1. + .6*g + 1.2*spark) * uFade;
  vG = max(g, spark*.7);
  gl_PointSize = max(sz, uMin);
  gl_Position = vec4(pos, 0., 1.);
}`;
  const FS = `#version 300 es
precision highp float;
in float vA; in float vG; uniform vec3 uInk, uGlow; out vec4 o;
void main(){ float r = length(gl_PointCoord*2. - 1.); float k = min(1., vA*(1. - smoothstep(.4, 1., r))); o = vec4(mix(uInk, uGlow, vG)*k, k); }`;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); cv.parentElement.classList.add('no-gl'); return; } gl.attachShader(prog, sh); }
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = {}; for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(prog, i); U[u.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, u.name); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const bufA = gl.createBuffer(), bufB = gl.createBuffer();
  [[bufA, 0], [bufB, 1]].forEach(([b, l]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); });
  const upload = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const INK = hex(cv.dataset.ink || '#246c5f'), GLOW = hex(cv.dataset.glow || '#63d487');

  /* ---------- state ---------- */
  const st = { t0: performance.now() / 1000, last: 0, mixT0: 0, dur: 2.4, cur: cloud, idx: -1, yaw: .4, tilt: .3, tiltT: .3, px: 0, py: 0, ptr: { x: 0, y: 0, in: false }, brush: Array.from({ length: 6 }, () => [9, 9, 0, 0]), bi: 0, raf: 0, vis: true, next: 0, W: 1, H: 1, dpr: 1 };
  const now = () => performance.now() / 1000 - st.t0;
  upload(bufA, cloud); upload(bufB, cloud);
  function morph(k) { const to = k === '__cloud' ? cloud : shape(k); upload(bufA, st.cur); upload(bufB, to); st.cur = to; st.mixT0 = now(); if (TILT[k] != null) st.tiltT = TILT[k]; }
  function next() { if (now() - st.mixT0 < st.dur && st.idx >= 0) return; if (ORDER.length === 1 && st.idx >= 0) { st.next = Infinity; return; } st.idx = (st.idx + 1) % ORDER.length; morph(ORDER[st.idx]); st.next = now() + st.dur + 3.2; }

  function size() { st.dpr = Math.min(devicePixelRatio || 1, 2); const r = cv.getBoundingClientRect(); st.W = Math.max(1, Math.round(r.width * st.dpr)); st.H = Math.max(1, Math.round(r.height * st.dpr)); cv.width = st.W; cv.height = st.H; }
  new ResizeObserver(size).observe(cv); size();
  addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = -((e.clientY - r.top) / r.height * 2 - 1), inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    if (inside && st.ptr.in) { let vx = (x - st.ptr.x) * 2.2, vy = (y - st.ptr.y) * 2.2; const m = Math.hypot(vx, vy); if (m > .25) { vx *= .25 / m; vy *= .25 / m; } if (m > .002) { st.brush[st.bi] = [x, y, vx, vy]; st.bi = (st.bi + 1) % 6; } }
    Object.assign(st.ptr, { x, y, in: inside });
  }, { passive: true });
  (SCROLL ? heroEl : cv).addEventListener('click', (ev) => {
    if (SCROLL && (ev.target.closest('a, button') || st.s1 > .05)) return;
    if (ORDER.length > 1) { st.next = 0; next(); return; }
    if (now() - st.mixT0 < st.dur) return;   // single form: burst into dust, then regather
    const home = st.cur; morph('__cloud'); st.dur = 1.1; setTimeout(() => { st.dur = 2.4; upload(bufA, st.cur); upload(bufB, home); st.cur = home; st.mixT0 = now(); }, 700);
  });

  const FOV = Math.tan(15 * Math.PI / 180);
  function frame() {
    const t = now(), dt = Math.min(.05, t - (st.last || t)); st.last = t;
    if (!reduce && st.idx >= 0 && t > st.next) next();
    const asp = st.W / st.H, dist = 3.45, vw = innerWidth, vh = innerHeight;
    let pAsp = asp, eb = [0, 0, 1, 1], pxH = st.H, sd = [0, 0, 1, 1], sa = 0;
    st.s1 = 0; let s2 = 0, fade = 1;
    if (SCROLL) {
      const y = scrollY, sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
      const top = (el) => el ? (el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el).getBoundingClientRect().top + y : 1e9;
      const c0 = top(colEl), o0 = top(orbEl);
      st.s1 = sm(vh * .04, vh * .5, y); s2 = sm(c0 - vh * .1, c0 + vh * .9, y); fade = 1 - sm(o0 - vh * .7, o0 - vh * .15, y);
      const r = anchor.getBoundingClientRect();
      pAsp = 1; pxH = r.height * st.dpr;
      eb = [(r.left + r.width / 2) / vw * 2 - 1, 1 - (r.top + r.height / 2) / vh * 2, r.width / vw, r.height / vh];
      const S = window.__nabatSeed, ax = S ? S.ax : vw / 2, ay = S ? S.ay : vh * .78, bx = S ? S.bx : vw / 2, by = S ? S.by : vh * .22;
      const len = Math.hypot(bx - ax, by - ay) || 1, k = 1 - Math.exp(-dt * 8), T = [(ax + bx) / vw - 1, 1 - (ay + by) / vh, Math.max(len * .2, 84), len * .62, Math.atan2(-(bx - ax), ay - by)];
      st.seed = st.seed ? st.seed.map((v, i) => v + (T[i] - v) * k) : T;
      sd = st.seed.slice(0, 4); sa = st.seed[4];
    }
    st.yaw += dt * (reduce ? .08 : .32);
    st.tilt += (st.tiltT - st.tilt) * (1 - Math.exp(-dt * 2));
    const tx = st.ptr.in ? st.ptr.x : 0, ty = st.ptr.in ? st.ptr.y : 0;
    st.px += (tx * .12 - st.px) * (1 - Math.exp(-dt * 3)); st.py += (-ty * .1 - st.py) * (1 - Math.exp(-dt * 3));
    for (const b of st.brush) { b[2] *= Math.exp(-dt * 3.5); b[3] *= Math.exp(-dt * 3.5); }
    const yw = st.yaw + st.px, pt = st.tilt + st.py, cy = Math.cos(yw), sy = Math.sin(yw), cx = Math.cos(pt), sx = Math.sin(pt);
    // R = Rx(pt) * Ry(yw), column-major
    const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    const f = 1 / FOV, nr = .05, fr = 50;
    const P = [f / pAsp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0];
    gl.viewport(0, 0, st.W, st.H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uP, false, P); gl.uniformMatrix3fv(U.uR, false, R);
    gl.uniform1f(U.uT, reduce ? t * .3 : t); gl.uniform1f(U.uMix, Math.min(1, (t - st.mixT0) / st.dur)); gl.uniform1f(U.uDist, dist);
    gl.uniform1f(U.uGain, GAIN); gl.uniform1f(U.uPx, .0062 * PS * pxH / (2 * FOV)); gl.uniform1f(U.uMin, st.dpr); gl.uniform1f(U.uAsp, asp);
    gl.uniform4fv(U.uEarth, eb); gl.uniform4fv(U.uSeed, sd); gl.uniform1f(U.uSeedA, sa); gl.uniform2f(U.uView, vw, vh);
    gl.uniform1f(U.uS1, st.s1); gl.uniform1f(U.uS2, s2); gl.uniform1f(U.uFade, fade);
    gl.uniform4fv(U.uBrush, st.brush.flat()); gl.uniform3fv(U.uInk, INK); gl.uniform3fv(U.uGlow, GLOW);
    const live = fade > 0 && s2 < 1;
    if (live) gl.drawArrays(gl.POINTS, 0, N);
    return live;
  }
  function loop() { st.raf = 0; if (!st.vis || document.hidden) return; if (frame() === false) return; st.raf = requestAnimationFrame(loop); }
  const wake = () => { if (!st.raf && st.vis && !document.hidden) st.raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { st.vis = e.isIntersecting; wake(); }).observe(cv);
  document.addEventListener('visibilitychange', wake);
  if (SCROLL) addEventListener('scroll', wake, { passive: true });
  const maskP = cv.dataset.mask ? fetch(cv.dataset.mask).then((r) => r.json()).then((m) => {
    const step = 22, cols = Math.ceil(m.w / step), rows = Math.ceil(m.h / step), g = new Float32Array(cols * rows);
    for (const [x, y, v] of m.land) g[Math.floor(y / step) * cols + Math.floor(x / step)] = v;
    MASK = { g, cols, rows };
  }).catch(() => {}) : Promise.resolve();
  maskP.then(() => setTimeout(next, reduce ? 0 : 450));   // cloud gathers into the first form
  wake();
})();

/* ================= Task-specific AI models: chips cascade, title wipe, screens glide ================= */
(() => {
  const sec = document.querySelector('.models');
  if (!sec || !window.gsap) return;
  const chips = sec.querySelectorAll('.mchip'), track = sec.querySelector('.models__track');
  const tl = matchMedia('(prefers-reduced-motion: reduce)').matches ? gsap.timeline({ paused: true }) : gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 85%', once: true } });
  tl.fromTo(sec.querySelector('.pill'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out' })
    .fromTo('.models__title', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: 'expo.inOut' }, .1)
    .fromTo('.models__spark', { autoAlpha: 0, y: 3 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out' }, .8)
    .fromTo(chips, { autoAlpha: 0, y: 8, scale: .98 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'power3.out', stagger: { each: .03, from: 'start' }, clearProps: 'transform' }, .5)
    .fromTo(sec.querySelectorAll('.mchip img'), { autoAlpha: 0, y: 2 }, { autoAlpha: 1, y: 0, duration: .3, ease: 'power2.out', stagger: .045 }, .7)
    .fromTo('.models__strip', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'power3.inOut' }, .6);
  /* Horizontal gallery: native scroll underneath (touch keeps its momentum + snap), with drag-and-fling,
     horizontal wheel, keyboard, prev/next, a live counter and a progress line on top. Vertical wheel always scrolls the page. */
  const shots = [...sec.querySelectorAll('.mshot')], strip = sec.querySelector('.models__strip'), gal = sec.querySelector('.mgal');
  const count = gal.querySelector('.mgal__count b'), prog = gal.querySelector('.mgal__prog i'), btns = [...gal.querySelectorAll('.mgal__btn')];
  const cursor = gal.querySelector('.mgal__cursor');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, small = () => innerWidth <= 860;
  // layout cached on resize; per-frame work only uses scrollLeft
  let O = [], M = 0, SW = 0, SL = [], WD = [];
  const measure = () => {
    M = strip.scrollWidth - strip.clientWidth; SW = strip.clientWidth;
    const p0 = shots[0].offsetLeft;
    SL = shots.map((f) => f.offsetLeft - p0); WD = shots.map((f) => f.offsetWidth);
    O = SL.map((v, k) => (k === shots.length - 1 ? M : Math.min(M, v)));
    O[0] = 0;
  };
  const offs = () => O, max = () => M;
  // hover lens: the current screen zooms toward the pointer (springy scale, origin trails the cursor)
  const IMG = shots.map((f) => f.querySelector('img')), E = shots.map(() => 0);
  const Z = shots.map(() => ({ z: 0, tz: 0, x: .5, y: .5, tx: .5, ty: .5 })), ZOOM = 1.25;
  const imgT = (k) => {
    const s = Z[k], q = s.z * s.z * (3 - 2 * s.z), m = 1 + q * ZOOM, b = 1 + E[k] * .05;
    IMG[k].style.transform = q > .001
      ? `translate(${(s.x * (1 - m) * 100).toFixed(3)}%, ${(s.y * (1 - m) * 100).toFixed(3)}%) scale(${(b * m).toFixed(4)})`
      : `scale(${b.toFixed(4)})`;
  };
  // each screen is open at the reading anchor and folds toward its top-left corner further right; the first peek folds less
  const shape = () => {
    const x = strip.scrollLeft;
    shots.forEach((f, k) => {
      if (RM || small()) { f.style.clipPath = f.style.transform = f.style.opacity = ''; IMG[k].style.transform = ''; return; }
      const d = Math.min(1, Math.max(0, Math.abs(SL[k] - x) - 8) / (SW * .8));
      const e = Math.pow(d * d * (3 - 2 * d), 1.6), R = 28 + e * 100;
      f.style.clipPath = `inset(0% ${(e * 26).toFixed(2)}% ${(e * 22).toFixed(2)}% 0% round 0 ${R.toFixed(1)}px 0 ${R.toFixed(1)}px)`;
      f.style.transform = `scale(${(1 - e * .06).toFixed(4)})`;
      f.style.opacity = (1 - e * .45).toFixed(3);
      E[k] = e; imgT(k);
    });
  };
  const nearest = (x) => { let i = 0; O.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(O[i] - x)) i = k; }); return i; };
  const live = gal.querySelector('.mgal__count');
  let cur = -1, uiRaf = 0, announce = 0;
  const ui = () => {
    uiRaf = 0;
    const x = strip.scrollLeft, i = nearest(x);
    if (i !== cur) {
      cur = i; count.textContent = String(i + 1).padStart(2, '0');
      shots.forEach((f, k) => { f.classList.toggle('is-current', k === i); f.inert = Math.abs(k - i) > 0 && (SL[k] - x > SW || SL[k] + WD[k] < x); });
      live.setAttribute('aria-live', 'off'); clearTimeout(announce); announce = setTimeout(() => live.setAttribute('aria-live', 'polite'), 350);
    }
    prog.style.transform = `scaleX(${M > 0 ? ((1 + (shots.length - 1) * x / M) / shots.length).toFixed(4) : 1})`;
    btns[0].disabled = x <= 4; btns[1].disabled = x >= M - 4;
    shape();
  };
  const req = () => uiRaf || (uiRaf = requestAnimationFrame(ui));
  // one animation loop: scrollLeft eases toward a target (wheel, buttons, keys, fling + snap)
  let target = null, raf = 0, idle = 0, wStart = null;
  const run = () => {
    raf = 0; if (target === null) return;
    const x = strip.scrollLeft, nx = x + (target - x) * .14;
    strip.scrollLeft = Math.abs(target - nx) < .5 ? target : nx;
    if (Math.abs(target - strip.scrollLeft) < .6) { strip.scrollLeft = target; target = null; return; }
    raf = requestAnimationFrame(run);
  };
  const to = (x) => { target = Math.max(0, Math.min(M, x)); if (RM) { strip.scrollLeft = target; target = null; return; } if (!raf) raf = requestAnimationFrame(run); };
  const go = (i) => to(O[Math.max(0, Math.min(shots.length - 1, i))]);
  // settle in the direction of travel once the move passes ~15% of a screen
  const settle = (from, at) => {
    const b = nearest(from), dir = Math.sign(at - from), step = Math.abs((O[b + dir] ?? O[b]) - O[b]) || SW;
    if (dir && Math.abs(at - from) > step * .15) { let i = b; while (O[i + dir] !== undefined && (dir > 0 ? O[i + dir] <= at + step * .85 : O[i + dir] >= at - step * .85)) i += dir; return go(i === b ? b + dir : i); }
    go(b);
  };
  // horizontal wheel / trackpad swipe (and shift+wheel); vertical deltas pass through to the page
  strip.addEventListener('wheel', (e) => {
    const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
    if (!dx || Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault(); e.stopPropagation();
    if (wStart === null) wStart = O[nearest(strip.scrollLeft)];
    to((target ?? strip.scrollLeft) + dx);
    clearTimeout(idle); idle = setTimeout(() => { const f = wStart; wStart = null; settle(f, target ?? strip.scrollLeft); }, 160);
  }, { passive: false });
  // mouse drag with fling
  let drag = null;
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    target = null; drag = { x: e.clientX, s: strip.scrollLeft, v: 0, lx: e.clientX, lt: performance.now(), moved: 0 };
    gal.classList.add('is-drag'); e.preventDefault();
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now(), dx = e.clientX - drag.lx;
    drag.v = .8 * (dx / Math.max(1, now - drag.lt)) + .2 * drag.v; drag.lx = e.clientX; drag.lt = now;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    strip.scrollLeft = drag.s - (e.clientX - drag.x);
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag; drag = null; gal.classList.remove('is-drag');
    if (d.moved < 6) return;
    settle(O[nearest(d.s)], strip.scrollLeft - d.v * 260);
    strip.dataset.dragged = '1'; setTimeout(() => delete strip.dataset.dragged, 0);
  });
  shots.forEach((f, k) => f.addEventListener('click', () => { if (!strip.dataset.dragged && k !== cur) go(k); }));
  btns.forEach((b) => b.addEventListener('click', () => go(cur + Number(b.dataset.dir))));
  strip.addEventListener('keydown', (e) => {
    const k = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: shots.length - 1 }[e.key];
    if (k === undefined) return; e.preventDefault(); go(k);
  });
  // "Drag" bubble: outer element moves, inner label scales (no transform conflict)
  if (!RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const inner = cursor.querySelector('span');
    gsap.set(inner, { scale: 0 });
    const cx = gsap.quickTo(cursor, 'x', { duration: .45, ease: 'power3.out' }), cy = gsap.quickTo(cursor, 'y', { duration: .45, ease: 'power3.out' });
    const at = (e) => { const r = gal.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    strip.addEventListener('pointerenter', (e) => { const [x, y] = at(e); gsap.set(cursor, { x, y }); gsap.to(inner, { scale: 1, duration: .4, ease: 'expo.out', overwrite: 'auto' }); });
    strip.addEventListener('pointermove', (e) => { const [x, y] = at(e); cx(x); cy(y); });
    strip.addEventListener('pointerleave', () => gsap.to(inner, { scale: 0, duration: .3, ease: 'power3.in', overwrite: 'auto' }));
    strip.addEventListener('pointerdown', () => gsap.to(inner, { scale: .78, duration: .3, overwrite: 'auto' }));
    addEventListener('pointerup', () => gal.matches(':hover') && gsap.to(inner, { scale: 1, duration: .3, overwrite: 'auto' }));
  }
  strip.addEventListener('scroll', req, { passive: true });
  if (!RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let zRaf = 0, zOn = -1;
    const tick = () => {
      zRaf = 0; let busy = false;
      Z.forEach((s, k) => {
        const dz = s.tz - s.z, dx = s.tx - s.x, dy = s.ty - s.y;
        if (Math.abs(dz) < .002 && Math.abs(dx) < .0005 && Math.abs(dy) < .0005) { if (s.z !== s.tz) { s.z = s.tz; imgT(k); } return; }
        s.z += dz * (dz > 0 ? .11 : .16); s.x += dx * .14; s.y += dy * .14; busy = true; imgT(k);
      });
      if (busy) zRaf = requestAnimationFrame(tick);
    };
    const kick = () => zRaf || (zRaf = requestAnimationFrame(tick));
    const release = () => { zOn = -1; Z.forEach((s) => (s.tz = 0)); shots.forEach((f) => f.classList.remove('is-zoom')); gal.classList.remove('is-zoom'); kick(); };
    strip.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || small()) return;
      const f = e.target.closest('.mshot'), k = shots.indexOf(f);
      if (drag || target !== null || k < 0 || k !== cur) { if (zOn >= 0) release(); return; }
      const r = f.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      const s = Z[k]; s.tx = Math.min(1, Math.max(0, px)); s.ty = Math.min(1, Math.max(0, py));
      f.style.setProperty('--mx', (px * 100).toFixed(2) + '%'); f.style.setProperty('--my', (py * 100).toFixed(2) + '%');
      if (zOn !== k) { if (zOn >= 0) release(); zOn = k; if (s.z < .01) { s.x = s.tx; s.y = s.ty; } s.tz = 1; f.classList.add('is-zoom'); gal.classList.add('is-zoom'); }
      kick();
    });
    strip.addEventListener('pointerleave', release);
    strip.addEventListener('pointerdown', release);
    strip.addEventListener('scroll', () => zOn >= 0 && target !== null && release(), { passive: true });
  }
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const c = Math.max(0, cur); measure(); cur = -1; strip.scrollLeft = O[c]; ui(); }, 150); });
  measure(); ui();
})();

/* ================= Ecosystem focus: hover reveals the analysis layer (heatmap / elevation) ================= */
(() => {
  document.querySelectorAll('.eco').forEach((card) => {
    const v = card.querySelector('.eco__v'); if (!v) return;
    const pos = (e) => { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px'); };
    card.addEventListener('mouseenter', (e) => { pos(e); if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); card.classList.add('is-live'); });
    card.addEventListener('mousemove', pos);
    card.addEventListener('mouseleave', (e) => { pos(e); card.classList.remove('is-live'); setTimeout(() => !card.classList.contains('is-live') && v.pause(), 900); });
  });
})();

/* ================= One exit for every block =================
   As a block's last third leaves the top of the screen it recedes the same way everywhere:
   a gentle settle back (scale .95, anchored at its bottom), the brand leaf corners (0 R 0 R) growing in,
   a soft fade. Scrubbed to scroll, so it reverses. Pinned film sections (story, orbit, stack) keep their own endings. */
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const blocks = ['.hero', '.mission', '.platform__intro', '.solutions', '.focus', '.cases', '.video', '.team', '.insights', '.partners'];
  const ease = 'power1.inOut';
  // pinned blocks get the same exit, TIMED by their pin wrapper (so it starts only once the pinned stretch is over)
  // but APPLIED to the block itself: a transform/filter on the wrapper would become the containing block of the
  // position: fixed pin and push it sideways while it re-pins on the way back up
  const pinned = ['.tech__pin'].map((s) => {
    const el = document.querySelector(s); if (!el) return null;
    return { el, trig: el.closest('.pin-spacer') || el };
  }).filter(Boolean);
  [...blocks.map((s) => ({ el: document.querySelector(s) })).map((o) => ({ ...o, trig: o.el })), ...pinned].forEach(({ el, trig }) => {
    if (!el) return;
    el.style.transformOrigin = '100% 0%';
    // styles exist only while the exit is running: an idle transform on a wrapper would become the containing
    // block for pinned (position: fixed) children and shift them, so clear everything before the start point
    const clear = () => gsap.set(el, { clearProps: 'transform,clipPath,opacity,visibility,filter' });
    // geometric exit, no blur, no soft fade: the block folds into a brand leaf (0 R 0 R) that retracts into its
    // top-right corner. The bottom edge rises and the left edge sweeps right (the bottom leading), the leaf
    // corners grow as it shrinks, and the whole block settles back slightly toward that same corner.
    const R = () => Math.min(160, el.offsetWidth * .09);
    gsap.timeline({ scrollTrigger: { trigger: trig, start: 'bottom 85%', end: 'bottom 5%', scrub: .7, invalidateOnRefresh: true,
        onLeaveBack: clear, onRefresh: (st) => st.progress === 0 && clear() } })
      .fromTo(el, { clipPath: 'inset(-20% -12% -20% -12% round 0px 0px 0px 0px)' },
        { clipPath: () => `inset(0% 0% 100% 10% round 0px ${R()}px 0px ${R()}px)`, ease: 'power2.in', duration: 1, immediateRender: false }, 0)
      .fromTo(el, { y: 0, scale: 1 }, { y: -14, scale: .985, ease: 'power1.in', duration: 1, immediateRender: false }, 0)
      .set(el, { autoAlpha: 0 }, .999);
  });
})();

/* ================= NabatOS Sites panel: filter chips, sortable columns, row hover moves the footage ================= */
(() => {
  const ui = document.querySelector('.story__ui'); if (!ui) return;
  const table = ui.querySelector('.sp__table'), head = table.querySelector('.sp__head'), cv = document.querySelector('.story__video');
  const num = (t) => parseFloat(String(t).replace(/[^0-9.]/g, '')) || 0, txt = (el) => el.dataset.v ?? el.textContent;
  const rows = [...table.querySelectorAll('.sp__row:not(.sp__head)')].map((el, i) => ({
    el, i,
    site: el.querySelector('.sp__site b').textContent.trim(),
    type: el.querySelector('.sp__site small').textContent.toLowerCase(),
    area: num(txt(el.querySelector('.sp__area'))),
    planted: num(txt(el.querySelector('.sp__pl small'))),
    saplings: num(txt(el.querySelector('.sp__sap'))),
    survival: num(txt(el.querySelector('.sp__sv'))),
  }));
  const COL = { '.sp__site': 'site', '.sp__area': 'area', '.sp__pl': 'planted', '.sp__sap': 'saplings', '.sp__sv': 'survival' };
  const NAME = { site: 'site', area: 'area', planted: 'planted', saplings: 'saplings', survival: 'severity' };
  let filter = 'all', key = 'survival', dir = 1;                     // default: severity = lowest survival first
  const visible = (r) => filter === 'all' || (filter === 'low' && r.survival < 75) || (filter === 'coastal' && r.type.includes('coastal')) || (filter === 'desert' && r.type.includes('desert'));

  // header cells become sort buttons
  Object.entries(COL).forEach(([sel, k]) => {
    const c = head.querySelector(sel); if (!c) return;
    c.classList.add('sp__th'); c.dataset.k = k; c.setAttribute('role', 'button'); c.tabIndex = 0;
    c.insertAdjacentHTML('beforeend', '<i class="sp__ar" aria-hidden="true"></i>');
    const act = () => { if (key === k) dir = -dir; else { key = k; dir = k === 'site' ? 1 : -1; } apply(); };
    c.addEventListener('click', act); c.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), act()));
  });
  ui.querySelector('.sp__sort').addEventListener('click', () => { key = 'survival'; dir = 1; apply(); });
  ui.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; apply(); }));

  function apply() {
    // FLIP: remember positions, reorder, animate from the old place
    const before = new Map(rows.map((r) => [r.el, r.el.getBoundingClientRect().top]));
    const sorted = rows.slice().sort((a, b) => {
      const va = a[key], vb = b[key];
      return (typeof va === 'string' ? va.localeCompare(vb) : va - vb) * dir || a.i - b.i;
    });
    sorted.forEach((r) => table.appendChild(r.el));
    rows.forEach((r) => r.el.classList.toggle('is-hidden', !visible(r)));
    sorted.forEach((r) => { const d = before.get(r.el) - r.el.getBoundingClientRect().top; if (Math.abs(d) > 1 && visible(r)) r.el.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' }); });
    // UI state
    ui.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('is-on', b.dataset.f === filter));
    head.querySelectorAll('.sp__th').forEach((c) => { c.classList.toggle('is-sorted', c.dataset.k === key); c.querySelector('.sp__ar').textContent = c.dataset.k === key ? (dir > 0 ? '▲' : '▼') : ''; });
    ui.querySelector('.sp__sort').textContent = `Sorted by ${NAME[key]} ${dir > 0 ? '▴' : '▾'}`;
    // summary cards follow the filter: <60% need attention, 60–74% at risk, ≥75% healthy
    const vis = rows.filter(visible), n = (f) => vis.filter(f).length;
    const [att, risk, ok] = ui.querySelectorAll('.sp__stat b');
    [[att, n((r) => r.survival < 60)], [risk, n((r) => r.survival >= 60 && r.survival < 75)], [ok, n((r) => r.survival >= 75)]].forEach(([el, v]) => {
      if (el.textContent !== String(v)) { el.textContent = v; el.animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' }); }
    });
  }
  apply();

  // hovering a site nudges the footage to a different framing of the same frame
  const SPOT = [[-3, -2], [3, -1.5], [-2, 2.2], [2.6, 2], [0, -3], [-3.4, .6], [3.4, 0], [1.2, 3], [-1.2, -1.2], [2, -2.6]];
  rows.forEach((r) => {
    r.el.addEventListener('mouseenter', () => { const [x, y] = SPOT[r.i % SPOT.length]; cv.style.translate = `${x}% ${y}%`; cv.style.scale = '1.06'; });
  });
  table.addEventListener('mouseleave', () => { cv.style.translate = '0% 0%'; cv.style.scale = '1'; });
})();

/* Mission divider: draws down as the block arrives, retracts downward as it leaves */
(() => {
  const ln = document.querySelector('.mission__line');
  if (!ln || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.timeline({ scrollTrigger: { trigger: '.mission', start: 'top 80%', end: 'bottom 20%', scrub: .8 } })
    .fromTo(ln, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, ease: 'power2.inOut', duration: .35 })
    .to({}, { duration: .3 })
    .set(ln, { transformOrigin: '50% 100%' })
    .to(ln, { scaleY: 0, ease: 'power2.inOut', duration: .35 });
})();

/* ================= Alma · Intelligence layer: ONE masked sequence =================
   Everything in the card resolves as a single choreography, each piece revealed through a mask:
   label wipes open → title and copy rise line by line → the viewer opens from its base while the
   image settles → controls → the four stats wipe up in turn. Plays once the card has settled, reverses on the way back. */
(() => {
  const alma = document.querySelector('.alma');
  if (!alma || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const q = (s) => alma.querySelector(s), qa = (s) => [...alma.querySelectorAll(s)];
  const texts = ['.alma__title', '.alma__lead', '.alma__body'].map(q).filter(Boolean);
  texts.forEach((el) => { el.dataset.src = el.textContent.trim().replace(/\s+/g, ' '); });

  function splitLines(el) {
    const words = el.dataset.src.split(' ');
    el.innerHTML = words.map((w) => `<span class="mw" style="display:inline-block">${w}</span>`).join(' ');
    const groups = []; let top = null;
    el.querySelectorAll('.mw').forEach((w) => { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 4) { groups.push([]); top = t; } groups[groups.length - 1].push(w.textContent); });
    el.innerHTML = groups.map((g) => `<span class="mline"><span class="mline__i">${g.join(' ')}</span></span>`).join('');
    return [...el.querySelectorAll('.mline__i')];
  }

  let tl, st;
  function build() {
    const p = tl ? tl.progress() : 0;
    if (tl) { tl.kill(); st && st.kill(); }
    const [title, lead, body] = texts.map(splitLines);
    const frame = q('.alma__frame'), img = q('.alma__img'), stats = qa('.stat');
    tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .fromTo(q('.pill'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut' }, 0)
      .fromTo(q('.alma__dots'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0)
      .fromTo(title, { yPercent: 110 }, { yPercent: 0, duration: 1.2 }, .15)
      .fromTo(lead, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .07 }, .3)
      .fromTo(body, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .05 }, .5)
      .fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut' }, .25)
      .fromTo(img, { scale: 1.05 }, { scale: 1, duration: 1.8 }, .35)
            .fromTo(stats, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power3.inOut', stagger: .06 }, .75)
      .fromTo(stats.map((s) => s.querySelector('div')), { yPercent: 20, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: .06 }, 1.05)
      .fromTo(stats.map((s) => s.querySelector('.stat__ic')), { scale: .9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.1, stagger: .06 }, 1.0)
      .fromTo(q('.alma__glow6'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' }, 1.1);
    tl.progress(p);
    st = ScrollTrigger.create({ trigger: alma, start: 'top 85%', end: 'bottom top',
      onEnter: () => tl.timeScale(1.6).play(), onLeaveBack: () => tl.timeScale(2).reverse() });
    if (st.progress > 0 && p === 0) tl.progress(1);
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    build();
    let w = innerWidth, t;
    addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(build, 200); });
  });
})();

/* Alma dots follow the cursor: the grid shows only inside a soft circle that trails the mouse,
   grows in on enter and closes on leave */
(() => {
  const card = document.querySelector('.alma'), dots = card && card.querySelector('.alma__dots');
  if (!dots || !window.gsap || !matchMedia('(hover: hover)').matches) return;
  const s = { x: 0, y: 0, r: 0 };
  const apply = () => { dots.style.setProperty('--mx', s.x.toFixed(1) + 'px'); dots.style.setProperty('--my', s.y.toFixed(1) + 'px'); dots.style.setProperty('--r', s.r.toFixed(1) + 'px'); };
  const toX = gsap.quickTo(s, 'x', { duration: .9, ease: 'power3.out', onUpdate: apply });
  const toY = gsap.quickTo(s, 'y', { duration: .9, ease: 'power3.out', onUpdate: apply });
  const pos = (e) => { const r = dots.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  card.addEventListener('pointerenter', (e) => {
    const [x, y] = pos(e); s.x = x; s.y = y; toX(x); toY(y);
    gsap.to(s, { r: 150, duration: 1.1, ease: 'expo.out', overwrite: 'auto', onUpdate: apply });
  });
  card.addEventListener('pointermove', (e) => { const [x, y] = pos(e); toX(x); toY(y); });
  card.addEventListener('pointerleave', () => gsap.to(s, { r: 0, duration: .8, ease: 'power3.inOut', overwrite: 'auto', onUpdate: apply }));
  apply();
})();

/* Header: detect a dark block under the logo and switch to the on-dark logo */
(() => {
  const nav = document.getElementById('nav'), logo = nav && nav.querySelector('.logo');
  if (!logo) return;
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] < .5)) return null;
    const [r, g, b] = m.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b; };
  const isDark = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (nav.contains(el)) continue;
      if (/^(VIDEO|CANVAS)$/.test(el.tagName)) return true;
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const L = lum(getComputedStyle(n).backgroundColor); if (L !== null) return L < .2;
      }
      return false;
    }
    return false;
  };
  let raf = 0;
  const check = () => { raf = 0; const r = logo.getBoundingClientRect();
    nav.classList.toggle('on-dark', isDark(r.left + r.width / 2, r.top + r.height / 2)); };
  const req = () => raf || (raf = requestAnimationFrame(check));
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); setInterval(req, 400); check();
})();

/* ================= Hero title: on hover the lower half of the letters dissolves into vertical lines =================
   Like a light-bar field: inside a soft area around the cursor, thin gaps open in the lower half of every text line,
   fading in from nothing at a wavy top edge to fully open at the bottom, so the letters resolve into lines.
   The wave dips near the cursor and drifts over time. Drawn into a small canvas used as the title's CSS mask. */
(() => {
  const title = document.querySelector('.hero__title');
  if (!title || !matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const PITCH = 5, GAP = 2;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const s = { x: 0, y: 0, tx: 0, ty: 0, k: 0, tk: 0, t: 0 };
  let running = false, L = null;
  function layout() {
    const tr = title.getBoundingClientRect(), cs = getComputedStyle(title);
    const ws = [...title.querySelectorAll('.sw')]; if (!ws.length) return;
    const c = document.createElement('canvas').getContext('2d');
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = c.measureText('Hg'), capH = c.measureText('H').actualBoundingBoxAscent, asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    const r0 = ws[0].getBoundingClientRect(), lineH = r0.height - parseFloat(getComputedStyle(ws[0]).paddingBottom || 0);
    const base = (lineH - (asc + desc)) / 2 + asc;
    const tops = [...new Set(ws.map((w) => Math.round(w.getBoundingClientRect().top - tr.top)))].sort((a, b) => a - b);
    L = { w: Math.ceil(tr.width), h: Math.ceil(tr.height), lines: tops.map((t) => ({ split: t + base - capH * .5, bot: t + base + desc })) };
    cv.width = L.w; cv.height = L.h;
  }
  function frame() {
    s.t += .016; s.x += (s.tx - s.x) * .12; s.y += (s.ty - s.y) * .12; s.k += (s.tk - s.k) * .08;
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, L.w, L.h);
    ctx.globalCompositeOperation = 'destination-out';
    const sig = Math.max(120, L.w * .16);
    for (let x = PITCH - GAP; x < L.w; x += PITCH) {
      const dx = x - s.x, nx = Math.exp(-(dx * dx) / (2 * sig * sig));
      L.lines.forEach((ln) => {
        const dy = (ln.split + ln.bot) / 2 - s.y, near = s.k * nx * Math.exp(-(dy * dy) / (2 * (sig * .7) ** 2));
        if (near < .02) return;
        const span = ln.bot - ln.split;
        // wavy top edge: lower (shorter lines) right under the cursor, rising away from it, slowly drifting
        const wave = .5 + .5 * Math.sin(x * .045 + s.t * 1.6) * Math.cos(x * .011 - s.t * .7);
        const top = ln.split + span * Math.min(.6, .02 + .22 * wave + .16 * nx);
        const g = ctx.createLinearGradient(0, top, 0, ln.bot);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, `rgba(0,0,0,${Math.min(1, near * 1.1).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(x, top, GAP, ln.bot - top + 2);
      });
    }
    const url = `url(${cv.toDataURL()})`;
    title.style.webkitMaskImage = url; title.style.maskImage = url;
    if (s.tk === 0 && s.k < .01) {
      running = false; title.style.webkitMaskImage = title.style.maskImage = ''; title.classList.remove('is-lines'); return;
    }
    requestAnimationFrame(frame);
  }
  const pos = (e) => { const r = title.getBoundingClientRect(); s.tx = e.clientX - r.left; s.ty = e.clientY - r.top; };
  title.addEventListener('pointerenter', (e) => {
    if (!L) layout(); if (!L) return; pos(e); if (s.k < .02) { s.x = s.tx; s.y = s.ty; }
    s.tk = 1; title.classList.add('is-lines');
    if (!running) { running = true; requestAnimationFrame(frame); }
  });
  title.addEventListener('pointermove', pos);
  title.addEventListener('pointerleave', () => { s.tk = 0; });
  addEventListener('resize', () => { L = null; });
})();

/* ================= Alma stage background: green fluid light (WebGL) =================
   Domain-warped noise in deep → mint greens, a soft glowing orb that drifts toward the cursor,
   fine film grain, and a ripple pulse on click. Renders only while on screen. */
window.__almaFluid = (cv) => {
  const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float P;uniform vec2 PC;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/R, q=(gl_FragCoord.xy-.5*R)/R.y;
  float t=T*.06;
  vec2 w=vec2(fbm(q*1.6+vec2(0.,t)),fbm(q*1.6+vec2(5.2,-t)));
  float f=fbm(q*1.2+2.2*w+vec2(t*.5,-t*.3));
  vec2 m=(M-.5*R)/R.y;
  float d=length(q-m);
  // ripple pulse from the last click
  float pr=length(q-(PC-.5*R)/R.y), ring=P*exp(-pow((pr-(1.-P)*.9)*9.,2.));
  float orb=exp(-d*d*9.)*(.75+.25*sin(T*.7))+ring*.6;
  vec3 deep=vec3(.004,.10,.07), mid=vec3(.06,.34,.26), mint=vec3(.39,.83,.53), lime=vec3(.81,.96,.34);
  vec3 c=mix(deep,mid,smoothstep(.25,.85,f));
  c=mix(c,mint,smoothstep(.55,1.,f*w.x)*.55);
  c+=mint*orb*.55+lime*pow(orb,3.)*.35;
  c*=.78+.22*smoothstep(1.2,.2,length(uv-.5)*1.4);
  c+=(h(gl_FragCoord.xy+fract(T)*91.)-.5)*.045;
  gl_FragColor=vec4(c,1.);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(pr, k), uR = U('R'), uT = U('T'), uM = U('M'), uP = U('P'), uPC = U('PC');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, hh = 0, vis = false, raf = 0, t0 = performance.now(), pulse = 0;
  const m = { x: 0, y: 0, tx: 0, ty: 0 }, pc = { x: 0, y: 0 };
  const size = () => { const d = Math.min(1.5, devicePixelRatio || 1), r = cv.getBoundingClientRect(); w = cv.width = Math.max(2, r.width * d | 0); hh = cv.height = Math.max(2, r.height * d | 0); gl.viewport(0, 0, w, hh); if (!m.x) { m.x = m.tx = w * .38; m.y = m.ty = hh * .58; } };
  const frame = (now) => {
    raf = 0; const T = (now - t0) / 1000;
    m.x += (m.tx - m.x) * .04; m.y += (m.ty - m.y) * .04; pulse = Math.max(0, pulse - .012);
    gl.uniform2f(uR, w, hh); gl.uniform1f(uT, RM ? 8 : T); gl.uniform2f(uM, m.x, m.y); gl.uniform1f(uP, pulse); gl.uniform2f(uPC, pc.x, pc.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vis && !RM) raf = requestAnimationFrame(frame);
  };
  const host = cv.parentElement, d = () => Math.min(1.5, devicePixelRatio || 1);
  host.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); m.tx = (e.clientX - r.left) * d(); m.ty = (r.bottom - e.clientY) * d(); });
  host.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); pc.x = (e.clientX - r.left) * d(); pc.y = (r.bottom - e.clientY) * d(); pulse = 1; });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(frame); }).observe(cv);
  addEventListener('resize', size); size(); requestAnimationFrame(frame);
};

/* ================= Alma stage: "Ask Alma" palette — opens on scroll, filters, glides, answers ================= */
(() => {
  const stage = document.querySelector('.alma-stage'); if (!stage) return;
  const pal = stage.querySelector('.palette'), list = stage.querySelector('.pal-list'), hl = list.querySelector('.pal-hl');
  const field = stage.querySelector('.pal-ai'), input = stage.querySelector('.pal-input'), send = stage.querySelector('.pal-ai__send'), reply = stage.querySelector('.pal-reply');
  const rows = [...list.querySelectorAll('button')], heads = [...list.querySelectorAll('h6')];
  window.__almaFluid && window.__almaFluid(stage.querySelector('.alma-stage__fluid'));
  // demo replies: qualitative only (no figures), they show the shape of an answer, not real data
  const ANSWERS = [
    'Opening the <b>Bu Tinah</b> alert: radar imagery, the affected area and nearby seagrass beds.',
    'Opening the <b>Al Wathba</b> alert: new bare-ground change since the last pass, with a field-check request.',
    'Opening the <b>Abu Dhabi</b> natural-cover report and its change over the last year.',
    'Alma is ranking habitats by <b>trend and severity</b> across your sites…',
    'Alma is tracing <b>where and why</b> the habitat is changing, layer by layer…',
    'Alma is ranking projects by <b>survival, risk and deadlines</b>…',
    'Alma is summarising <b>germination and survival</b> across seeding campaigns…',
    'Showing your <b>projects as a list</b>, sorted by severity.',
    '<b>Habitat layers</b> toggled on the map.',
  ];
  let active = -1, kbd = false;
  const vis = () => rows.filter((r) => !r.hidden);
  const glide = (r) => {
    if (!r) { list.classList.remove('hl-on'); rows.forEach((x) => x.classList.remove('hov')); return; }
    hl.style.transform = `translateY(${r.offsetTop}px)`; hl.style.height = r.offsetHeight + 'px';
    list.classList.add('hl-on'); rows.forEach((x) => x.classList.toggle('hov', x === r));
  };
  list.addEventListener('pointermove', (e) => {
    kbd = false; const r = e.target.closest('button'); if (!r) return;
    hl.style.setProperty('--mx', (e.clientX - list.getBoundingClientRect().left) + 'px'); glide(r);
  });
  list.addEventListener('pointerleave', () => !kbd && glide(null));
  const answer = (i, q) => {
    reply.hidden = false; reply.style.animation = 'none'; reply.offsetHeight; reply.style.animation = '';
    reply.innerHTML = i >= 0 ? ANSWERS[i] : `Alma is looking into “${q.replace(/[<>&]/g, '')}” across your sites…`;
  };
  rows.forEach((r, i) => r.addEventListener('click', () => { input.value = r.querySelector('span').textContent; sync(); answer(i); }));
  const sync = () => {
    const q = input.value.trim().toLowerCase(); field.classList.toggle('has-text', !!q); send.disabled = !q;
    rows.forEach((r) => { r.hidden = !!q && !r.textContent.toLowerCase().includes(q); });
    heads.forEach((h) => { let n = h.nextElementSibling, any = false; while (n && n.tagName === 'BUTTON') { any = any || !n.hidden; n = n.nextElementSibling; } h.hidden = !any; });
    active = -1; glide(null);
  };
  input.addEventListener('input', sync);
  input.addEventListener('keydown', (e) => {
    const v = vis();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); kbd = true; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + v.length) % v.length; glide(v[active]); v[active]?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0 && v[active]) v[active].click(); else if (input.value.trim()) answer(-1, input.value.trim()); }
    else if (e.key === 'Escape') { input.value = ''; sync(); reply.hidden = true; }
  });
  send.addEventListener('click', () => input.value.trim() && answer(-1, input.value.trim()));
  stage.querySelector('.pal-ai__clear')?.addEventListener('click', (e) => { e.preventDefault(); input.value = ''; sync(); reply.hidden = true; input.focus(); });
  // opens by itself as the card scrolls into view, closes again when scrolled well away (replays)
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) pal.classList.add('open');
    else if (e.boundingClientRect.top > 0) { pal.classList.remove('open'); reply.hidden = true; input.value = ''; sync(); }
  }, { threshold: .45 }).observe(stage);
})();
