/* ================================================================================================
   Nabat — "bold · new brand" additions (runs after main.js / fx.js / light.js)
   mission dot map · photo globe follows the wireframe · statement eyebrow · compact case cards ·
   solutions connector
   ================================================================================================ */
(() => {
  if (!document.body.classList.contains('br')) return;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const inView = (el, cb, m = '120px 0px') => new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: m }).observe(el);

  /* ---------------- Magnetic dot maps ---------------- */
  (() => {
    const canvases = $$('.x-dots'); if (!canvases.length) return;
    const maps = new Map();
    canvases.forEach((cv) => {
      const icon = cv.classList.contains('x-dots--icon');
      const box = cv.closest('.x-dots-box'), cover = !!cv.closest('.x-dots-box--ic'), host = icon ? cv.closest('.step') : box ? (cv.closest('.sol') || box) : cv.closest('section');
      const ctx = cv.getContext('2d');
      if (!ctx || !host) return;
      let map = null, W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0;
      let visible = false, raf = 0, born = -1, active = false, strength = 0;
      let px = 0, py = 0, sx = 0, sy = 0;

      function size() {
        dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
        cv.width = W * dpr; cv.height = H * dpr;
        if (map) {
          k = icon ? W / 325 : cover ? 6 / 22 : (box ? Math.min : Math.max)(W / map.w, H / map.h);
          ox = (W - map.w * k) / 2; oy = (H - map.h * k) / 2;
          if (visible && (reduce || icon) && !raf) draw(performance.now());
        }
      }
      function leaf(x, y, s, a) {
        const h = s / 2, r = s * .42;
        ctx.globalAlpha = a; ctx.beginPath();
        ctx.moveTo(x - h, y - h); ctx.lineTo(x + h - r, y - h); ctx.quadraticCurveTo(x + h, y - h, x + h, y - h + r);
        ctx.lineTo(x + h, y + h); ctx.lineTo(x - h + r, y + h); ctx.quadraticCurveTo(x - h, y + h, x - h, y + h - r); ctx.closePath(); ctx.fill();
      }
      function draw(t) {
        raf = 0;
        if (!visible || !map) return;
        if (born < 0) born = t;
        const T = reduce || icon ? 1e4 : (t - born) / 1000;
        sx += (px - sx) * .18; sy += (py - sy) * .18;
        strength += ((active ? 1 : 0) - strength) * .12;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        const radius = icon ? W * .75 : box ? Math.max(65, W * .42) : 240, sweep = T * 1.4;
        const point = (mx, my) => {
          const x = ox + mx * k, y = oy + my * k, dx = sx - x, dy = sy - y;
          if (icon && (x < -10 || x > W + 10 || y < -10 || y > H + 10)) return null;
          const near = Math.max(0, 1 - Math.hypot(dx, dy) / radius) ** 2 * strength;
          return [x + (dx * .24 - dy * .06) * near, y + (dy * .24 + dx * .06) * near, near];
        };
        ctx.fillStyle = icon ? '#a4eac0' : box ? '#54766b' : 'rgb(84,109,130)';
        for (const [mx, my] of map.water) {
          if (mx / map.w > sweep) continue;
          const p = point(mx, my); if (!p) continue;
          const [x, y, near] = p;
          const s = (icon ? .8 : box ? 1.4 : 2 * Math.min(1, k * 1.1)) * (1 + near * 1.1);
          ctx.globalAlpha = (icon ? .22 : box ? .3 : .55) + near * .4;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
        ctx.fillStyle = box ? '#246c5f' : '#63D487';
        for (const [mx, my, a0] of map.land) {
          const inP = Math.min(1, Math.max(0, (sweep - mx / map.w) * 4)); if (inP <= 0) continue;
          const p = point(mx, my); if (!p) continue;
          const [x, y, near] = p;
          const breathe = reduce || icon ? 0 : Math.sin(mx * .012 + my * .008 + T * .9) * .12;
          const a = Math.min(1, Math.max(.14, a0 + breathe) + near * .9) * inP * (icon ? .48 : 1);
          leaf(x, y, (icon ? 1.4 : box ? 2.5 : 6 * Math.min(1.2, k)) * (1 + near * 1.3) * (.6 + .4 * inP), a);
        }
        ctx.globalAlpha = 1;
        if (!reduce && (!icon || active || strength > .01)) raf = requestAnimationFrame(draw);
      }
      if (fine && !reduce) {
        host.addEventListener('pointermove', (e) => {
          const r = (icon ? host : cv).getBoundingClientRect();
          px = (e.clientX - r.left) * (icon ? W / r.width : 1);
          py = (e.clientY - r.top) * (icon ? H / r.height : 1);
          if (!active && strength < .01) { sx = px; sy = py; }
          active = true;
          if (icon && visible && map && !raf) raf = requestAnimationFrame(draw);
        }, { passive: true });
        host.addEventListener('pointerleave', () => { active = false; });
      }
      new ResizeObserver(size).observe(cv);
      inView(host, (v) => {
        visible = v;
        if (!v) { cancelAnimationFrame(raf); raf = 0; active = false; }
        else if (map && !raf) { size(); if (!reduce && !icon) raf = requestAnimationFrame(draw); }
      });
      if (!maps.has(cv.dataset.map)) {
        maps.set(cv.dataset.map, fetch(cv.dataset.map).then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        }));
      }
      maps.get(cv.dataset.map).then((data) => {
        map = data; size();
        if (visible && !reduce && !icon && !raf) raf = requestAnimationFrame(draw);
      }).catch((err) => console.error('[dot map] Unable to load pattern:', err));
    });
  })();

  if (!G || !ST) return;

  /* ---------------- 02 Hero: the photo globe swells and fades with the wireframe ---------------- */
  (() => {
    const orb = $('.x-hero__orb'); if (!orb || reduce) return;
    G.fromTo(orb, { autoAlpha: 0, scale: .9 }, { autoAlpha: 1, scale: 1, duration: 2.2, ease: 'power3.out', delay: .2 });
    G.to(orb, { scale: 1.25, yPercent: 8, autoAlpha: .25, ease: 'none', scrollTrigger: { trigger: '.x-hero', start: 'top top', end: 'bottom top', scrub: .8 } });
    if (fine) {
      const xTo = G.quickTo(orb, 'x', { duration: 1.6, ease: 'power3' }), yTo = G.quickTo(orb, 'y', { duration: 1.6, ease: 'power3' });
      addEventListener('pointermove', (e) => { xTo((e.clientX / innerWidth - .5) * -18); yTo((e.clientY / innerHeight - .5) * -12); }, { passive: true });
    }
  })();

  /* ---------------- 03 Collage: pinned radial scatter ----------------
     The stage pins; the photos start gathered round the headline and fly outward along their own
     radius from the centre (deeper tiles travel further), darkening as they reach the edges, while the
     headline holds still. Pointer drift rides on the CSS `translate` property so it never fights the scrub. */
  (() => {
    const sec = $('.x-collage'), stage = sec && $('.x-collage__stage', sec); if (!stage) return;
    const tiles = $$('.x-tile', stage), copy = $('.x-collage__copy', stage);
    G.matchMedia().add('(min-width: 861px)', () => {
      if (reduce) return;
      const vec = (t) => {                       // tile centre relative to stage centre, in stage units
        const s = stage.getBoundingClientRect(), r = t.getBoundingClientRect();
        return [((r.left + r.width / 2) - (s.left + s.width / 2)) / s.width, ((r.top + r.height / 2) - (s.top + s.height / 2)) / s.height];
      };
      G.set(tiles, { clearProps: 'transform' });
      const V = tiles.map(vec), END = '+=110%';
      const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top top', end: END, pin: true, scrub: .9, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1 } });
      tiles.forEach((t, i) => {
        const d = +t.dataset.depth || 1, [vx, vy] = V[i], W = () => stage.clientWidth, H = () => innerHeight;
        tl.fromTo(t, { x: () => -vx * W() * .14, y: () => -vy * H() * .16, scale: .9, filter: 'brightness(1)' },
          { x: () => vx * W() * (.45 + .35 * d), y: () => vy * H() * (.8 + .6 * d), scale: 1 + .12 * d, filter: 'brightness(.45)', ease: 'power1.in', duration: 1 }, 0);
        G.fromTo($('img', t), { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.02, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: END, scrub: .9 } });
      });
      tl.fromTo(copy, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: .2, immediateRender: false }, .8);
      // the headline sits inside the pin, so it gets its own arrival instead of the page-wide two-way reveal
      G.fromTo(copy.children, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: .1, scrollTrigger: { trigger: sec, start: 'top 60%', once: true } });
      // arrival: the tiles open from their top edge, in random order
      G.fromTo(tiles, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut', stagger: { each: .07, from: 'random' }, scrollTrigger: { trigger: sec, start: 'top 85%', once: true } });
      if (!fine) return;
      const st = tiles.map(() => ({ x: 0, y: 0 }));
      const move = (e) => { const k = e.clientX / innerWidth - .5, q = e.clientY / innerHeight - .5;
        tiles.forEach((t, i) => { const d = +t.dataset.depth || 1;
          G.to(st[i], { x: -k * 50 * d, y: -q * 30 * d, duration: 1.4, ease: 'power3', overwrite: true, onUpdate: () => { t.style.translate = `${st[i].x}px ${st[i].y}px`; } }); }); };
      sec.addEventListener('pointermove', move);
      return () => { sec.removeEventListener('pointermove', move); tiles.forEach((t) => { t.style.translate = ''; }); };
    });
  })();

  /* ---------------- 05 Statement: eyebrow shows while the sentence is on screen ---------------- */
  (() => {
    const k = $('.story__k'), txt = $('[data-story-text]'); if (!k || !txt) return;
    let run = false;
    const loop = () => {
      if (!run) return; requestAnimationFrame(loop);
      const on = $$('.sw', txt).some((el) => el.style.visibility !== 'hidden' && parseFloat(el.style.opacity || '0') > .35);
      if (on !== k.classList.contains('is-on')) k.classList.toggle('is-on', on);
    };
    inView($('.story'), (v) => {
      if (v && !run) { run = true; loop(); }
      else if (!v) { run = false; k.classList.toggle('is-on', false); }
    }, '0px');
  })();

  /* ---------------- 12 Cases: stacked banners that follow each other ----------------
     Each case sticks under the nav; the next slides over it while the covered one recedes
     (scale + ink shade) and its photo settles. Numbers count up as each banner arrives. */
  (() => {
    const stack = $('.cases__stack'), tpl = $('#case-slides'); if (!stack || !tpl) return;
    const cards = $$('.case', tpl.content).map((c) => c.cloneNode(true)), N = cards.length;
    cards.forEach((c, i) => {
      c.style.setProperty('--i', i);
      c.insertAdjacentHTML('afterbegin', `<span class="case__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}<small>/ ${String(N).padStart(2, '0')}</small></span>`);
      stack.append(c);
    });
    const count = (c) => $$('[data-count]', c).forEach((el) => {
      const end = +el.dataset.count, suf = el.dataset.suffix || '', o = { v: 0 };
      G.to(o, { v: end, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
    });
    if (!G || !ST || reduce) return;
    cards.forEach((c) => ST.create({ trigger: c, start: 'top 75%', once: true, onEnter: () => count(c) }));
    G.matchMedia().add('(min-width: 861px) and (min-height: 701px)', () => {
      cards.forEach((c, i) => {
        const img = $('.case__img img', c);
        G.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 30%', scrub: .6 } });
        G.fromTo(c, { y: 60 }, { y: 0, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 55%', scrub: .6 } });
        const next = cards[i + 1]; if (!next) return;
        G.to(c, { scale: 1 - (N - 1 - i) * .04 - .02, '--shade': .38, ease: 'none',
          scrollTrigger: { trigger: next, start: 'top bottom', end: () => `top ${96 + (i + 1) * 20}px`, scrub: .6, invalidateOnRefresh: true } });
      });
    });
  })();

  /* ---------------- 10 Solutions: the connector drops in from the section above ---------------- */
  (() => {
    const line = $('.x-solutions__line'); if (!line || reduce) return;
    G.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.x-solutions', start: 'top 85%', end: 'top 30%', scrub: .6 } });
  })();

  addEventListener('load', () => ST.refresh());
})();

/* 06b Products: staggered rise + clip reveal, pointer tilt */
(() => {
  const G = window.gsap; if (!G || !document.body.classList.contains('br')) return;
  const cards = [...document.querySelectorAll('.x-products [data-xp]')]; if (!cards.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  G.set(cards, { y: 70, rotateX: 8, opacity: 0, transformOrigin: '50% 100%' });
  G.set(cards.map(c => c.querySelector('.xp-card__img')).filter(Boolean), { clipPath: 'inset(100% 0 0 0)' });
  window.ScrollTrigger.batch(cards, { start: 'top 88%', once: true, onEnter: b => {
    G.to(b, { y: 0, rotateX: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: .09 });
    G.to(b.map(c => c.querySelector('.xp-card__img')).filter(Boolean), { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.inOut', stagger: .09, delay: .1 });
  } });
  if (!matchMedia('(hover: hover)').matches) return;
  cards.forEach(c => {
    const rx = G.quickTo(c, 'rotateX', { duration: .6, ease: 'power3' }), ry = G.quickTo(c, 'rotateY', { duration: .6, ease: 'power3' });
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 6); rx(-((e.clientY - r.top) / r.height - .5) * 5); });
    c.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
})();

/* product card hover video: plays only while hovered/focused, rewinds after the fade-out */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.xp-card').forEach((card) => {
    const v = card.querySelector('.xp-card__vid'); if (!v) return;
    let t;
    const on = () => { clearTimeout(t); v.preload = 'auto'; const p = v.play(); p && p.catch(() => {}); card.classList.add('is-vid'); };
    const off = () => { card.classList.remove('is-vid'); t = setTimeout(() => { v.pause(); v.currentTime = 0; }, 450); };
    card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
    card.addEventListener('focusin', on); card.addEventListener('focusout', off);
  });
})();

/* Swiss buttons: grid column + variable-weight wave following the pointer.
   Primary buttons reuse the fx.js letter roll (the second row is the one visible on hover);
   other buttons get a centred weighted row over an invisible copy of the label (no width change). */
(() => {
  if (!document.body.classList.contains('br')) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const MIN = 380, MAX = 800, SPREAD = 26;
  document.querySelectorAll('.btn, .x-btn-ghost').forEach((b) => {
    let chars = [...b.querySelectorAll('.fx-text__row + .fx-text__row .fx-char')], row = chars[0]?.parentElement;
    if (!chars.length) {
      b.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      const label = b.textContent.trim(); if (!label) return;
      b.textContent = '';
      const vf = document.createElement('span'); vf.className = 'vf'; vf.setAttribute('aria-label', label);
      vf.innerHTML = `<span class="vf__ghost" aria-hidden="true">${label}</span><span class="vf__row" aria-hidden="true">${[...label].map((c) => `<span class="vf-c">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
      b.append(vf); row = vf.querySelector('.vf__row'); chars = [...row.children];
    }
    if (!fine) return;
    let C = [];
    const wave = (x) => chars.forEach((c, i) => { const d = (x - C[i]) / SPREAD; c.style.fontWeight = Math.round(MIN + (MAX - MIN) * Math.exp(-d * d)); });
    const move = (e) => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left;
      b.style.setProperty('--gx', Math.floor(x / 8) * 8 + 'px');
      if (!RM) wave(e.clientX);
    };
    b.addEventListener('pointerenter', (e) => {
      C = chars.map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
      b.classList.add('is-vf-on'); move(e);
    });
    b.addEventListener('pointermove', move);
    b.addEventListener('pointerleave', () => { b.classList.remove('is-vf-on'); chars.forEach((c) => (c.style.fontWeight = '')); });
  });
})();
