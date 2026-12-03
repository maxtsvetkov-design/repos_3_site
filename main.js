/* Nabat landing — motion layer (Lenis + GSAP ScrollTrigger) */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Case study slides (one set; horizontal scroll) ---------- */
  const track = $('.cases__track');
  const tpl = $('#case-slides');
  for (let k = 0; k < 3; k++) track.appendChild(tpl.content.cloneNode(true));   // 3 copies -> seamless loop
  const slides = $$('.case', track);
  const N = slides.length / 3;
  slides.forEach((s, k) => { if (k < N || k >= 2 * N) s.setAttribute('aria-hidden', 'true'); });
  let caseIndex = 0;

  /* ---------- Marquees: duplicate group for seamless loop ---------- */
  $$('.marquee').forEach((m) => {
    const t = $('.marquee__track', m);
    const g = $('.marquee__group', t);
    const clone = g.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    t.appendChild(clone);
  });

  const slideW = () => slides[0].getBoundingClientRect().width;
  const viewport = $('.cases__viewport');
  let casesST = null, lenisRef = null;
  const setActive = (i, force) => {
    if (i === caseIndex && !force) return;
    caseIndex = i;
    slides.forEach((s, k) => s.classList.toggle('is-active', k % N === i));
    runCounters($$('[data-count]', slides[N + i]));
  };
  slides.forEach((s, k) => s.classList.toggle('is-active', k % N === 0));
  // Native horizontal scroll (small screens / no GSAP): keep the active slide in sync
  viewport.addEventListener('scroll', () => { if (!casesST) setActive(Math.round(viewport.scrollLeft / slideW()) % N); }, { passive: true });
  $$('.cases__btn').forEach((b) => b.addEventListener('click', () => {
    const i = Math.max(0, Math.min(N - 1, caseIndex + Number(b.dataset.dir)));
    if (casesST) casesST.step(Number(b.dataset.dir));
    else viewport.scrollTo({ left: i * slideW(), behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- Counters ---------- */
  function runCounters(els) {
    if (!hasGsap || reduce) return;
    els.forEach((el) => {
      const end = Number(el.dataset.count); const suf = el.dataset.suffix || '';
      const o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
    });
  }

  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger);
  // one motion language across the page: same entrance ease and pace everywhere
  gsap.defaults({ ease: 'expo.out', duration: 1.1 });

  /* Pinned horizontal scroll through the case studies (desktop) */
  if (!reduce) gsap.matchMedia().add('(min-width: 861px)', () => {
    document.documentElement.classList.add('cases-pinned');
    // Endless loop driven by the pointer: right of centre glides forward, left glides back,
    // faster towards the edges; idles with a slow drift. Position wraps over the middle copy.
    const sec = $('.cases');
    let pos = 0, v = 0, vT = 30, hold = 0;
    const L = () => N * slideW();
    const wrap = (x) => ((x % L()) + L()) % L();
    const place = () => { gsap.set(track, { x: -(L() + wrap(pos)) }); setActive(Math.round(wrap(pos) / slideW()) % N); };
    const onMove = (e) => {
      const r = sec.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * 2 - 1;
      const d = Math.sign(t) * Math.max(0, Math.abs(t) - .18) / .82;
      vT = d * d * d * 1100 + d * 260;
    };
    const onLeave = () => { vT = 30; };
    const tick = (time, dt) => {
      if (hold > 0) { hold -= dt; return; }
      v += (vT - v) * (1 - Math.exp(-dt / 1000 * 3));
      pos += v * dt / 1000; place();
    };
    gsap.ticker.add(tick);
    sec.addEventListener('mousemove', onMove); sec.addEventListener('mouseleave', onLeave);
    casesST = { step: (dir) => {
      const sw = slideW(), o = { p: pos };
      hold = 1100; v = 0;
      gsap.to(o, { p: (Math.round(pos / sw) + dir) * sw, duration: 1, ease: 'expo.out', onUpdate: () => { pos = o.p; place(); } });
    } };
    place();
    return () => { gsap.ticker.remove(tick); sec.removeEventListener('mouseleave', onLeave); sec.removeEventListener('mousemove', onMove); casesST = null; document.documentElement.classList.remove('cases-pinned'); gsap.set(track, { clearProps: 'transform' }); };
  });

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined') {
    // Framer-style smooth scroll: a continuous lerp toward the wheel target (not a fixed-duration tween),
    // so the page glides with soft inertia and every new wheel tick blends in without restarting the curve.
    // Touch keeps native momentum, as Framer does; inner scroll areas keep their own scrolling.
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9, touchMultiplier: 1, syncTouch: false,
      prevent: (node) => !!(node.closest && node.closest('[data-lenis-prevent], .sp__table, .rpm, select, textarea')) });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenisRef = lenis;
    /* Anchor navigation:
       every link is a plain smooth auto-scroll; duration grows gently with distance. */
    const easeIO = (t) => (t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
    let busy = false;
    function go(el, name, hash) {
      if (busy) return; busy = true;
      const target = el === document.body ? 0 : Math.max(0, el.getBoundingClientRect().top + window.scrollY - 24);
      const dist = Math.abs(target - window.scrollY), vh = window.innerHeight;
      const done = () => { busy = false; clearTimeout(go.t); history.replaceState(null, '', hash); };
      go.t = setTimeout(done, 4000);                       // never stay locked if a scroll is interrupted
      if (dist < 4) { done(); return; }
      // always a plain smooth auto-scroll, however far: duration grows gently with distance
      lenis.scrollTo(target, { duration: Math.min(2.6, 1 + Math.sqrt(dist / vh) * .45), easing: easeIO, lock: true, onComplete: done });
    }
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = id === '#top' ? document.body : $(id); if (!el) return;
      e.preventDefault();
      go(el, (a.textContent || '').trim() || id.slice(1), id);
    }));
  }

  /* ---------- Progress bar + nav hide/show ---------- */
  const bar = $('.progress span');
  const nav = $('#nav');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      gsap.set(bar, { scaleX: self.progress });
      const y = self.scroll();
      if (y > 120 && y > lastY + 2) nav.classList.add('is-compact');
      else if (y < lastY - 2 || y <= 120) nav.classList.remove('is-compact');
      lastY = y;
    },
  });

  /* ---------- Magnetic buttons ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    $$('.magnetic').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: .7, ease: 'expo.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: .7, ease: 'expo.out' });
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .08);
        yTo((e.clientY - r.top - r.height / 2) * .12);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Marquee motion ---------- */
  $$('.marquee').forEach((m) => {
    const t = $('.marquee__track', m);
    const g = $('.marquee__group', t);
    if (reduce) return;
    const speed = Number(m.dataset.speed || 40);
    const tween = gsap.to(t, { x: () => -g.offsetWidth, duration: () => g.offsetWidth / speed, ease: 'none', repeat: -1 });
    m.addEventListener('mouseenter', () => gsap.to(tween, { timeScale: .15, duration: .6 }));
    m.addEventListener('mouseleave', () => gsap.to(tween, { timeScale: 1, duration: .6 }));
    ScrollTrigger.create({ trigger: m, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? tween.play() : tween.pause()) });
  });

  if (reduce) return; // everything below is decorative motion

  /* ---------- Split helper (word masks) ---------- */
  function splitWords(el) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'sw';
            const i = document.createElement('span'); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return $$('.sw > span', el);
  }

  /* ---------- Hero intro ---------- */
  const heroWords = splitWords($('.hero__title'));
  const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .15 });
  heroTl
    .add(() => window.__navIntro && window.__navIntro(), 0)
    .from('.hero__dots span', { scaleX: 0, transformOrigin: 'left', stagger: .1, duration: .8 }, '<.2')
    .from(heroWords, { yPercent: 105, duration: 1.4, stagger: .045, ease: 'power3.out' }, '<')
    .from('.hero__sub', { y: 12, autoAlpha: 0, duration: 1 }, '-=.9')
    .from('.hero .btn-cta', { y: 12, autoAlpha: 0, duration: 1 }, '-=.8')
    .from('.hero__media', { autoAlpha: 0, duration: 1.6, ease: 'power2.out' }, .2);
  gsap.to('.hero__media', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .8 } });

  /* ---------- Two-way reveals ----------
     Every reveal plays in BOTH scroll directions: entering from below it rises up, entering from
     above (scrolling back up) it settles down from the top, staggered in reading order of travel.
     Elements are reset only once they are fully off screen, so nothing ever pops while visible. */
  const mirrorY = (v, d) => { const o = { ...v }; ['y', 'yPercent'].forEach((k) => { if (typeof o[k] === 'number') o[k] *= d; }); if (o.clipPath) o.clipPath = d > 0 ? o.clipPath : o.clipPath.replace(/inset\(0(px|%)? 0(px|%)? 100% 0(px|%)?\)/, 'inset(100% 0 0 0)'); return o; };
  function twoWay(targets, trigger, from, to, opts = {}) {
    const els = gsap.utils.toArray(targets); if (!els.length) return;
    const st = opts.stagger || 0;
    let state = 0;   // 0 hidden-below, 1 shown, -1 hidden-above
    // once settled, hand the element back to its CSS (hover clip-paths and transforms keep working)
    const clear = [...new Set(Object.keys(from).map((k) => (k === 'autoAlpha' ? 'opacity,visibility' : k === 'clipPath' ? 'clipPath' : 'transform')))].join(',');
    gsap.set(els, from);
    const show = (d) => {
      if (state === 1) return; state = 1;
      gsap.fromTo(els, mirrorY(from, d), { ...to, overwrite: 'auto', stagger: st ? { each: st, from: d > 0 ? 'start' : 'end' } : 0, onComplete: () => gsap.set(els, { clearProps: clear }) });
      opts.onShow && opts.onShow(d);
    };
    // d = 1: left through the top (rest above), d = -1: left through the bottom (rest below)
    const hide = (d) => { state = d > 0 ? -1 : 0; gsap.killTweensOf(els); gsap.set(els, mirrorY(from, d > 0 ? -1 : 1)); };
    ScrollTrigger.create({ trigger, start: opts.start || 'top 88%', end: opts.end || 'bottom 10%', onEnter: () => show(1), onEnterBack: () => show(-1) });
    ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onLeave: () => hide(1), onLeaveBack: () => hide(-1) });
  }
  const IN = { ease: 'power3.out' };   // calm deceleration, no snap

  /* ---------- Heading mask reveals ---------- */
  $$('[data-reveal-heading]').forEach((h) => {
    twoWay(splitWords(h), h, { yPercent: 45, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.3, ...IN }, { stagger: .035 });
  });
  $$('[data-reveal-text]').forEach((h) => {
    twoWay(splitWords(h), h, { yPercent: 35, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.2, ...IN }, { stagger: .01 });
  });
  $$('[data-fade], .eyebrow, .services__lead, .team__lead, .pipeline__lead, .video__text, .contact p, .btn-contact, .insights__all').forEach((el) => {
    twoWay(el, el, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ...IN });
  });

  /* ---------- Image clip reveals + parallax ---------- */
  $$('[data-clip]').forEach((el) => {
    twoWay(el, el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut' });
    const img = el.querySelector('img');
    if (img && !img.hasAttribute('data-parallax')) twoWay(img, el, { scale: 1.05 }, { scale: 1, duration: 1.8, ...IN });
  });
  $$('[data-parallax]').forEach((img) => {
    const amt = Number(img.dataset.parallax);
    gsap.fromTo(img, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: .8 } });
  });
  $$('[data-float]').forEach((el) => {
    gsap.fromTo(el, { y: Number(el.dataset.float) }, { y: -Number(el.dataset.float) * .5, ease: 'none', scrollTrigger: { trigger: '.platform__media', start: 'top bottom', end: 'bottom top', scrub: .8 } });
  });

  /* ---------- Staggered card entrances ---------- */
  $$('[data-stagger]').forEach((wrap) => {
    const items = Array.from(wrap.children).filter((c) => !c.matches('.alma__glow6'));
    twoWay(items, wrap, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ...IN }, { stagger: .06 });
  });
  twoWay('.member', '.team__marquee', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ...IN }, { stagger: .04 });
  twoWay('.cases__viewport', '.cases', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ...IN }, { onShow: () => runCounters($$('[data-count]', slides[caseIndex])) });
  twoWay('.footer__cols > *', '.footer__cols', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ...IN }, { stagger: .08 });

  /* ---------- NabatOS pinned stacked cards ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1181px) and (min-height: 860px)', () => {
    const pipeline = $('.pipeline');
    const alma = $('.alma');
    const steps = $$('.step', pipeline);
    const top = Math.max(24, (window.innerHeight - pipeline.offsetHeight) / 2);
    let pipeHold = pipeline.parentElement.classList.contains('pipe-hold') ? pipeline.parentElement : null;
    if (!pipeHold) { pipeHold = document.createElement('div'); pipeHold.className = 'pipe-hold'; pipeline.before(pipeHold); pipeHold.appendChild(pipeline); }

    // Methodology: no pin, no scroll-jacking — the six steps reveal in place as the card scrolls by
    steps.forEach((s) => s.style.setProperty('--p', 1));
    twoWay(steps, pipeline.querySelector('.pipeline__grid'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ...IN }, { stagger: .05 });
    // icons appear on hover only (CSS)
    //    twoWay(steps.map((s) => s.querySelector('img')), pipeline.querySelector('.pipeline__grid'), { scale: .88, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.1, ease: 'power3.out' }, { stagger: .08 });

    // 2) pipeline stays fully visible; it only settles back a touch as Alma arrives (stacked deck)
    // (no settle-back: the pipeline keeps its edges; it leaves with the shared exit)
    // Alma arrives full-bleed and settles into its card size (scale only, no rotation)
    gsap.fromTo(alma, { scale: () => innerWidth / alma.offsetWidth, transformOrigin: '50% 0%' },
      { scale: 1, ease: 'power2.inOut', immediateRender: true,
        scrollTrigger: { trigger: alma, start: 'top 95%', end: 'top 25%', scrub: .8, invalidateOnRefresh: true } });
    // hold Alma on screen a little longer before the next block arrives
    // pin a wrapper, not Alma itself: Alma's own transform (the scale-in) must not live on the pinned element
    let hold = alma.parentElement.classList.contains('alma-hold') ? alma.parentElement : null;
    if (!hold) { hold = document.createElement('div'); hold.className = 'alma-hold'; alma.before(hold); hold.appendChild(alma); }
    ScrollTrigger.create({ trigger: hold, start: 'top 25%', end: '+=' + Math.round(innerHeight * .9), pin: hold, pinSpacing: true });
    return () => gsap.set(steps, { clearProps: 'all' });
  });
  mm.add('(max-width: 1180px), (max-height: 859px)', () => {
    twoWay('.step', '.pipeline__grid', { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ...IN }, { stagger: .05 });
    $$('.step').forEach((s) => s.style.setProperty('--p', 1));
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
