/* ================================================================================================
   Nabat — light theme choreography (runs after main.js / fx.js, which own Lenis, reveals and the widgets)
   preloader · cursor · scroll-driven page tint · wireframe globe · depth collage · wireframe → live Earth
   · dash field · velocity ticker · pipeline rail · Alma radar · bento / team / card reveals · rising wordmark
   ================================================================================================ */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const D2R = Math.PI / 180;
  const BRAND = document.body.classList.contains('br');   // new-brand skin: dark ground, lime linework
  const PRIMARY = BRAND ? [99, 212, 135] : [36, 108, 95], MINT = [99, 212, 135];
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const inView = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: '120px 0px' }).observe(el);
  const dprOf = () => Math.min(2, devicePixelRatio || 1);

  /* ---------------- preloader → hero intro ---------------- */
  const loader = $('.x-loader');
  function heroIntro() {
    if (!G || reduce) return;
    const words = $$('.x-hero .hero__title .sw > span');
    G.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1.5, stagger: .07, ease: 'power4.out', overwrite: true }, 0)
      .fromTo('.x-hero .hero__sub', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1, overwrite: true }, .6)
      .fromTo('.x-hero__cta > *', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: .08 }, .7)
      .fromTo('.x-hero__side, .x-hero__scroll', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4 }, 1)
      .fromTo('.x-hero__globe', { autoAlpha: 0, scale: .86 }, { autoAlpha: 1, scale: 1, duration: 2.4, ease: 'power3.out' }, 0);
  }
  if (loader) {
    if (reduce || !G) { loader.remove(); }
    else {
      document.body.classList.add('is-loading');
      const n = $('.x-loader__n', loader), bar = $('.x-loader__bar b', loader), letters = $$('.x-loader__mark > *', loader);
      G.set(words0(), { yPercent: 110 });
      const o = { v: 0 };
      let loaded = document.readyState === 'complete';
      addEventListener('load', () => { loaded = true; }, { once: true });
      const tl = G.timeline();
      tl.from(letters, { yPercent: 110, duration: 1, stagger: .05, ease: 'power4.out' }, 0)
        .to(o, { v: 86, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, '0'); bar.style.transform = `scaleX(${o.v / 100})`; } }, 0)
        .add(() => {
          // wait (briefly) for the page to finish loading, never longer than 2.2 s
          const t0 = performance.now();
          tl.pause();
          const go = () => (loaded || performance.now() - t0 > 2200 ? tl.play() : requestAnimationFrame(go));
          go();
        })
        .to(o, { v: 100, duration: .45, ease: 'power2.out', onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, '0'); bar.style.transform = `scaleX(${o.v / 100})`; } })
        .to(letters, { yPercent: -110, duration: .7, stagger: .03, ease: 'power3.in' }, '+=.05')
        .to(loader, { clipPath: 'inset(0% 0% 100% 0% round 0px 0px 0px 0px)', duration: 1, ease: 'expo.inOut' }, '-=.25')
        .add(() => { document.body.classList.remove('is-loading'); heroIntro(); }, '-=.55')
        .add(() => { loader.remove(); ST && ST.refresh(); });
      G.set(loader, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)' });
    }
  } else heroIntro();
  function words0() { return $$('.x-hero .hero__title .sw > span'); }

  /* ---------------- cursor ---------------- */
  (() => {
    const cur = $('.x-cursor'); if (!cur || !fine || reduce || !G) return;
    document.documentElement.classList.add('has-cursor');
    const label = $('.x-cursor__label', cur);
    const xTo = G.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), yTo = G.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    const DARK = '.x-orbit, .story, .tech, .x-svc, .x-video, .x-contact, .x-footer, .x-eco, .case__img' + (BRAND ? ', .x-hero, .x-collage, .x-mission, .x-alma, .x-solutions' : '');
    addEventListener('pointermove', (e) => {
      xTo(e.clientX); yTo(e.clientY);
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const lab = t.closest('[data-cursor]'), link = t.closest('a, button, input, label, .mchip, [role="button"]');
      // the models gallery and the map have their own cursors
      const own = t.closest('.mgal, .rpm');
      cur.classList.toggle('is-hidden', !!own);
      cur.classList.toggle('is-label', !!lab && !own);
      cur.classList.toggle('is-link', !lab && !!link && !own);
      if (lab) label.textContent = lab.dataset.cursor;
      cur.classList.toggle('on-dark', !!t.closest(DARK));
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => cur.classList.remove('is-hidden'));
  })();

  if (!G || !ST) return;

  /* ---------------- page tint follows the section in view ---------------- */
  (() => {
    const body = document.body;
    $$('[data-bg]').forEach((sec) => {
      ST.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: (s) => s.isActive && G.to(body, { backgroundColor: sec.dataset.bg, duration: .9, ease: 'power2.out', overwrite: 'auto' }) });
    });
  })();

  /* ---------------- hero: wireframe globe with Nabat OS sites ---------------- */
  (() => {
    const cv = $('.x-hero__globe'); if (!cv) return;
    const ctx = cv.getContext('2d');
    const SITES = [[54.44, 24.45], [-15.33, 15.74], [31.04, 30.86], [-59.88, -3.1], [103.84, 1.33]];
    let W = 0, dpr = 1, run = false, lon0 = -20, tilt = 18, tx = 0, ty = 0, mx = 0, my = 0, scrollK = 0;
    const size = () => { dpr = dprOf(); W = cv.clientWidth; cv.width = W * dpr; cv.height = W * dpr; };
    size(); addEventListener('resize', size);
    if (fine) addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); }, { passive: true });
    // project lon/lat (deg) for the current rotation → [x, y, z] (z > 0 faces us)
    const proj = (lon, lat, rl, rt) => {
      const l = (lon + rl) * D2R, p = lat * D2R, c = Math.cos(p);
      let x = c * Math.sin(l), y = Math.sin(p), z = c * Math.cos(l);
      const ct = Math.cos(rt * D2R), st = Math.sin(rt * D2R);
      const y2 = y * ct - z * st, z2 = y * st + z * ct;
      return [x, y2, z2];
    };
    function line(pts, R, cx, cy, a) {
      ctx.beginPath(); let on = false;
      for (const [x, y, z] of pts) {
        if (z < 0) { on = false; continue; }
        const X = cx + x * R, Y = cy - y * R;
        on ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); on = true;
      }
      ctx.strokeStyle = rgba(PRIMARY, a); ctx.stroke();
    }
    function frame(t) {
      if (!run) return;
      requestAnimationFrame(frame);
      mx += (tx - mx) * .04; my += (ty - my) * .04;
      lon0 += reduce ? 0 : .045;
      const rl = lon0 + mx * 30, rt = tilt + my * 14;
      const s = W * dpr, R = s * .46, cx = s / 2, cy = s / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, s, s);
      ctx.lineWidth = 1 * dpr;
      // limb
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = rgba(PRIMARY, .16); ctx.stroke();
      // meridians and parallels
      for (let lo = -180; lo < 180; lo += 20) { const pts = []; for (let la = -90; la <= 90; la += 4) pts.push(proj(lo, la, rl, rt)); line(pts, R, cx, cy, .085); }
      for (let la = -75; la <= 75; la += 15) { const pts = []; for (let lo = -180; lo <= 180; lo += 4) pts.push(proj(lo, la, rl, rt)); line(pts, R, cx, cy, la === 0 ? .14 : .07); }
      // sites: pulsing rings
      SITES.forEach(([lo, la], i) => {
        const [x, y, z] = proj(lo, la, rl, rt); if (z < .05) return;
        const X = cx + x * R, Y = cy - y * R, k = (t / 1000 * .5 + i * .23) % 1;
        ctx.beginPath(); ctx.arc(X, Y, (8 + k * 22) * dpr, 0, Math.PI * 2); ctx.strokeStyle = rgba(PRIMARY, (1 - k) * .35 * z); ctx.stroke();
        ctx.beginPath(); ctx.arc(X, Y, 9 * dpr, 0, Math.PI * 2); ctx.strokeStyle = rgba(PRIMARY, .5 * z); ctx.stroke();
        ctx.beginPath(); ctx.arc(X, Y, 3.2 * dpr, 0, Math.PI * 2); ctx.fillStyle = rgba(PRIMARY, .9 * z); ctx.fill();
      });
    }
    inView(cv, (v) => { if (v && !run) { run = true; requestAnimationFrame(frame); } else if (!v) run = false; });
    // scrolling away: the globe swells and thins out, handing over to the collage
    G.to(cv, { scale: 1.25, autoAlpha: .2, yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.x-hero', start: 'top top', end: 'bottom top', scrub: .8 } });
    G.to('.x-hero__copy', { yPercent: -18, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.x-hero', start: '20% top', end: 'bottom top', scrub: .8 } });
  })();

  /* ---------------- collage: depth parallax + pointer drift ---------------- */
  (() => {
    const sec = $('.x-collage'); if (!sec || BRAND) return;   // brand page: radial scatter lives in brand.js
    const tiles = $$('.x-tile', sec);
    const mm = G.matchMedia();
    mm.add('(min-width: 861px)', () => {
      tiles.forEach((t) => {
        const d = +t.dataset.depth || 1;
        G.fromTo(t, { y: () => innerHeight * .28 * d }, { y: () => -innerHeight * .28 * d, ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });
        G.fromTo(t.querySelector('img'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: t, start: 'top bottom', end: 'bottom top', scrub: .6 } });
      });
      G.fromTo(tiles, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power3.inOut', stagger: { each: .08, from: 'random' },
        scrollTrigger: { trigger: sec, start: 'top 80%', once: true } });
      if (!fine) return;
      const xs = tiles.map((t) => G.quickTo(t, 'x', { duration: 1.4, ease: 'power3' }));
      const rs = tiles.map((t) => G.quickTo(t, 'rotation', { duration: 1.6, ease: 'power3' }));
      const move = (e) => { const k = e.clientX / innerWidth - .5; tiles.forEach((t, i) => { const d = +t.dataset.depth || 1; xs[i](-k * 60 * d); rs[i](k * 2.2 * d); }); };
      sec.addEventListener('pointermove', move);
      return () => sec.removeEventListener('pointermove', move);
    });
  })();

  /* ---------------- orbit: the wireframe opens into the live Earth ---------------- */
  (() => {
    const sec = $('.x-orbit'); if (!sec) return;
    const frame = $('.x-orbit__frame', sec), pin = $('.x-orbit__pin', sec), cap = $('.x-orbit__cap', sec);
    if (reduce) { frame.style.setProperty('--orb', '75%'); return; }
    G.set(cap, { autoAlpha: 0, y: 20 });
    const tl = G.timeline({
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: BRAND ? '+=260%' : '+=110%',
        pin,
        scrub: BRAND ? .6 : .8,
        anticipatePin: 1,
        onLeave: () => G.set(frame, { '--orb': '100%', scale: 1 }),
        onLeaveBack: () => G.set(frame, { '--orb': '12%', scale: .94 })
      }
    });
    tl.fromTo(frame, { '--orb': '12%' }, { '--orb': '100%', ease: 'expo.out', duration: .72 }, 0)
      .fromTo(frame, { scale: .94 }, { scale: 1, ease: 'expo.out', duration: .72 }, 0)
      .to(cap, { autoAlpha: 1, y: 0, duration: .22, ease: 'power2.out' }, .34)
      .to(cap, { autoAlpha: 0, y: -12, duration: .18, ease: 'power2.in' }, .76);
    const ui = BRAND && $('.xui', frame), hg = $('.hg-frame', frame);
    if (ui) {
      // Split the frame in one composition: coded interface left, live map right.
      const side = $('.xui-side', ui), top = $('.xui-top', ui), panel = $('.xui-panel', ui);
      G.set(ui, { autoAlpha: 0 });
      tl.to(ui, { autoAlpha: 1, duration: .12, ease: 'none' }, .58)
        .fromTo(side, { xPercent: -100 }, { xPercent: 0, ease: 'expo.out', duration: .38 }, .58)
        .fromTo(top, { yPercent: -100 }, { yPercent: 0, ease: 'expo.out', duration: .38 }, .62)
        .fromTo(panel, { x: -24, autoAlpha: 0 }, { x: 0, autoAlpha: 1, ease: 'expo.out', duration: .42 }, .66)
        .fromTo(ui.querySelectorAll('.xui-row'), { x: -12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, stagger: .025, ease: 'power3.out', duration: .32 }, .78)
        .to($('.hg-tabs', frame), { autoAlpha: 0, y: 10, duration: .22 }, .62)
        .to(frame, { borderRadius: 0, ease: 'power2.out', duration: .5 }, .58);
      // limited functionality: view switch, row select
      ui.querySelectorAll('.xui-seg button').forEach(bt => bt.addEventListener('click', () => {
        ui.querySelectorAll('.xui-seg button').forEach(o => o.classList.toggle('is-on', o === bt));
        const v = bt.dataset.v; ui.dataset.v = v;
        G.to(hg, { x: 0, duration: .35, ease: 'expo.out' });
      }));
      ui.querySelectorAll('.xui-row').forEach(r => r.addEventListener('click', () => ui.querySelectorAll('.xui-row').forEach(o => o.classList.toggle('is-on', o === r))));
    }
    // Reserve the final part of the pin for the expanded interface; it must remain
    // in place when scrolling onward to the next section.
    tl.to({}, { duration: 3.6 });
    frame.style.setProperty('--orb', '12%');
  })();

  /* ---------------- mission: dash field leaning toward the pointer ---------------- */
  (() => {
    const sec = $('.x-mission'), cv = sec && $('.x-dash', sec); if (!cv) return;
    const ctx = cv.getContext('2d'), txt = $('.x-mission__in', sec);
    let W = 0, H = 0, dpr = 1, run = false, px = -1e4, py = -1e4, sx = -1e4, sy = -1e4, box = null;
    const size = () => { dpr = dprOf(); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
      const r = txt.getBoundingClientRect(), s = sec.getBoundingClientRect(); box = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
    size(); addEventListener('resize', size); new ResizeObserver(size).observe(sec);
    sec.addEventListener('pointermove', (e) => { const r = sec.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
    sec.addEventListener('pointerleave', () => { px = py = -1e4; });
    const GAP = 26, LEN = 9;
    function frame(t) {
      if (!run) return;
      requestAnimationFrame(frame);
      sx += (px - sx) * .12; sy += (py - sy) * .12;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      const T = reduce ? 0 : t / 1000;
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      for (let y = GAP / 2; y < H; y += GAP) for (let x = GAP / 2; x < W; x += GAP) {
        // calm sweep across the field
        let a = Math.sin(x * .006 + T * .6) * .5 + Math.cos(y * .008 - T * .4) * .5;
        const dx = sx - x, dy = sy - y, d = Math.hypot(dx, dy);
        let k = 0;
        if (d < 260) { k = (1 - d / 260) ** 2; a = a * (1 - k) + Math.atan2(dy, dx) * k; }
        // quiet zone behind the copy
        const ex = (x - cx) / (box.w * .62), ey = (y - cy) / (box.h * .66), e = Math.min(1, Math.hypot(ex, ey));
        const al = (.16 + .34 * k) * (e < 1 ? e ** 3 : 1) + (k > 0 && e < 1 ? .08 * k : 0);
        if (al < .02) continue;
        const L = LEN * (1 + k * .6), c = Math.cos(a) * L / 2, s = Math.sin(a) * L / 2;
        ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s);
        ctx.strokeStyle = rgba(k > .35 ? MINT : PRIMARY, Math.min(.85, al * (k > .35 ? 1.6 : 1))); ctx.stroke();
      }
    }
    inView(sec, (v) => { if (v && !run) { run = true; size(); requestAnimationFrame(frame); } else if (!v) run = false; });
  })();

  /* ---------------- platform: feature cards float at their own pace ---------------- */
  (() => {
    const feats = $$('.x-feat'); if (!feats.length) return;
    G.fromTo(feats, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.x-platform__media', start: 'top 70%', once: true } });
    G.matchMedia().add('(min-width: 861px)', () => {
      feats.forEach((f, i) => G.fromTo(f, { y: 50 + i * 30 }, { y: -40 - i * 20, ease: 'none', scrollTrigger: { trigger: '.x-platform', start: 'top bottom', end: 'bottom top', scrub: .8 } }));
      G.fromTo('.x-platform .lc', { y: 40 }, { y: -30, ease: 'none', scrollTrigger: { trigger: '.x-platform', start: 'top bottom', end: 'bottom top', scrub: .8 } });
    });
  })();

  /* ---------------- ticker: drifts with time, surges and turns with the scroll ---------------- */
  (() => {
    const el = $('.x-ticker__t'); if (!el) return;
    el.innerHTML += el.innerHTML; // seamless loop
    let x = 0, dir = 1, boost = 0, w = el.scrollWidth / 2, run = false;
    addEventListener('resize', () => { w = el.scrollWidth / 2; });
    ST.create({ start: 0, end: 'max', onUpdate: (s) => { dir = s.direction; boost = Math.min(30, Math.abs(s.getVelocity()) / 120); } });
    G.ticker.add((t, dt) => {
      if (!run || reduce) return;
      boost *= .92;
      x -= (1.1 + boost) * dir * dt / 16.7;
      if (x <= -w) x += w; if (x > 0) x -= w;
      el.style.transform = `translate3d(${x}px,0,0)`;
    });
    inView(el, (v) => { run = v; });
  })();

  /* ---------------- pipeline: the rail fills as the steps pass ---------------- */
  (() => {
    const rail = $('.x-rail'); if (!rail) return;
    const fill = $('.x-rail__line b', rail), labels = $$('span', rail), steps = $$('.x-pipeline .step');
    ST.create({ trigger: '.x-pipeline .pipeline__grid', start: 'top 80%', end: 'bottom 55%', scrub: true,
      onUpdate: (s) => {
        G.set(fill, { scaleX: s.progress });
        const on = Math.floor(s.progress * labels.length - .001);
        labels.forEach((l, i) => l.classList.toggle('is-on', i <= on));
        steps.forEach((st, i) => st.classList.toggle('is-lit', i <= on));
      } });
  })();

  /* ---------------- Alma: radar sweep, ticks and orbiting tags ---------------- */
  (() => {
    const radar = $('.x-radar'); if (!radar) return;
    if (reduce) return;
    G.timeline({ scrollTrigger: { trigger: radar, start: 'top 75%', once: true } })
      .fromTo('.x-radar__core', { clipPath: 'inset(100% 0% 0% 0% round 0px 48px 0px 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px 48px 0px 48px)', duration: 1.4, ease: 'power3.inOut' }, .2)
      .fromTo('.x-stats > div', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .08 }, .6);
  })();

  /* ---------------- reveals: leaf cards open from their base, images settle ---------------- */
  function clipIn(sel, trigger, { stagger = .08, start = 'top 82%' } = {}) {
    const els = $$(sel); if (!els.length || reduce) return;
    G.set(els, { clipPath: 'inset(100% 0% 0% 0%)' });
    ST.batch(els, { start, once: true, onEnter: (b) => {
      G.to(b, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut', stagger, clearProps: 'clipPath' });
      b.forEach((e) => { const img = e.querySelector('img'); img && G.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out', clearProps: 'transform' }); });
    } });
  }
  function rise(sel, { stagger = .06, start = 'top 86%' } = {}) {
    const els = $$(sel); if (!els.length || reduce) return;
    G.set(els, { autoAlpha: 0, y: 36 });
    ST.batch(els, { start, once: true, onEnter: (b) => G.to(b, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger, clearProps: 'transform' }) });
  }
  clipIn('.x-svc');
  clipIn('.x-member__img', null, { stagger: .06 });
  clipIn('.x-eco .eco__img');
  clipIn('.x-video__card');
  clipIn('.x-art-lg .art-lg__img');
  rise('.x-pipeline .step');
  rise('.x-member figcaption');
  rise('.x-art-sm', { stagger: .1 });
  rise('.x-partners .marquee');
  rise('.x-team__cta > *');
  rise('.x-cta-row');

  // services: the photo drifts inside its leaf as the card passes
  $$('.x-svc__img img').forEach((img) => G.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.closest('.x-svc'), start: 'top bottom', end: 'bottom top', scrub: .8 } }));

  /* ---------------- contact: the wordmark rises out of the forest ---------------- */
  (() => {
    const word = $('.x-word'); if (!word || reduce) return;
    const g = $$('.x-word__g', word); // abat, dot, n
    const order = [g[2], g[0], g[1]];
    G.set(word, { overflow: 'hidden' });
    G.fromTo(order, { yPercent: 105 }, { yPercent: 0, ease: 'power3.out', stagger: .12,
      scrollTrigger: { trigger: word, start: 'top 95%', end: 'bottom 85%', scrub: .9 } });
    G.fromTo('.x-contact__v', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.x-contact', start: 'top bottom', end: 'bottom bottom', scrub: .8 } });
  })();

  // the globe pin is created after main.js / fx.js made their triggers: re-order everything by page position
  ST.sort(); ST.refresh();
  /* Globe tabs: one leaf-shaped indicator slides between products, stretching and flipping its corners on the way */
  (() => {
    const nav = $('.hg-tabs'); if (!nav) return;
    const btns = $$('button', nav), ind = document.createElement('span');
    ind.className = 'hg-tabs__ind'; nav.prepend(ind);
    let last = -1;
    const go = (instant) => {
      const i = btns.findIndex((b) => b.classList.contains('is-on')); if (i < 0) return;
      if (i === last && !instant) return;
      const b = btns[i], x = b.offsetLeft, w = b.offsetWidth, c = getComputedStyle(b).getPropertyValue('--c').trim();
      if (instant || reduce || last < 0) { G.set(ind, { x, width: w, '--c': c }); last = i; return; }
      const from = btns[last], dir = i > last ? 1 : -1, x0 = from.offsetLeft, w0 = from.offsetWidth;
      const left = Math.min(x0, x), span = Math.max(x0 + w0, x + w) - left;
      last = i;
      G.timeline({ defaults: { overwrite: 'auto' } })
        .to(ind, { x: left, width: span, skewX: -8 * dir, borderRadius: '20px 0 20px 0', '--c': c, duration: .38, ease: 'power3.in' })
        .to(ind, { x, width: w, skewX: 0, borderRadius: '0 20px 0 20px', duration: .7, ease: 'expo.out' })
        .fromTo(b, { scale: .94 }, { scale: 1, duration: .6, ease: 'back.out(2.4)' }, '<');
    };
    new MutationObserver(() => go()).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', () => go(true));
    go(true); setTimeout(() => go(true), 1500);
  })();

  /* Video card: opens the Vimeo film with sound in a modal; the card keeps its muted loop */
  (() => {
    const card = $('.x-video__card'), f = card && $('.x-video__vimeo', card); if (!f) return;
    const src = `https://player.vimeo.com/video/${f.dataset.vimeo}?h=${f.dataset.h}&dnt=1&autoplay=1&title=0&byline=0&portrait=0`;
    const m = document.createElement('div');
    m.className = 'x-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Nabat in action video');
    m.innerHTML = '<div class="x-modal__box"><div class="x-modal__frame"></div><button type="button" class="x-modal__x" aria-label="Close video">×</button></div>';
    document.body.appendChild(m);
    const frame = $('.x-modal__frame', m), lenis = window.__lenis || null;
    const close = () => { m.classList.remove('is-open'); setTimeout(() => { frame.innerHTML = ''; }, 400); document.documentElement.style.overflow = ''; card.focus(); };
    card.addEventListener('click', (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      frame.innerHTML = `<iframe src="${src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Nabat in action"></iframe>`;
      m.classList.add('is-open'); document.documentElement.style.overflow = 'hidden'; $('.x-modal__x', m).focus();
    }, true);
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.x-modal__x')) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('is-open')) close(); });
  })();

  addEventListener('load', () => { ST.sort(); ST.refresh(); });
})();
