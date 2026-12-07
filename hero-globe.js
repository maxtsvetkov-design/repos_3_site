/* ================= Hero: framed Earth + Nabat OS keyword tour =================
   OpenGlobus renders the Earth (Esri imagery, Globus terrain, atmosphere, night lights) on a transparent canvas over
   a starfield. The camera is driven here, not by OpenGlobus navigation: a pose is { lon, lat, range, tilt, heading }
   around a ground target, flights slerp the target along the great circle and hop out to orbit on the way.
   Each product chapter lands on a real place, grows rays out of the ground with the product's applications, draws
   an area, runs its workflow along arcs between pins and fills the Nabat OS stack panel with the keywords. */
import { Globe, XYZ, GlobusRgbTerrain, LonLat, Vec3 } from './assets/vendor/og/og.es.js';

const root = document.querySelector('[data-globe-hero]');
if (root) init();

function init() {
  const frame = root.querySelector('.hg-frame');
  const host = root.querySelector('.hg-globe');
  const svg = root.querySelector('.hg-svg');
  const G = { rings: svg.querySelector('.hg-svg__rings'), areas: svg.querySelector('.hg-svg__areas'), arcs: svg.querySelector('.hg-svg__arcs'), rays: svg.querySelector('.hg-svg__rays') };
  const pinsEl = root.querySelector('.hg-pins');
  const flash = root.querySelector('.hg-flash');
  const tabs = [...root.querySelectorAll('.hg-tabs button')];
  const stack = root.querySelector('.hg-stack');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = window.gsap;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- the keywords: from the Nabat OS map ---------- */
  const PLAT_FEAT = ['Draw an area', 'Upload an area', 'Export chart'];
  const PLAT_DATA = ['Satellite imagery', 'drone imagery'];
  const CH = [
    { name: 'Protect', c: '#5fd38f', place: 'Abu Dhabi coast · UAE', lon: 54.44, lat: 24.455, range: 82e3, tilt: 56, heading: -18,
      pins: [
        { t: 'Habitat Monitor', lon: 54.43, lat: 24.565, h: 1, tags: [['Feature', 'Change Detection', 1], ['Model', 'Mangrove Extent Mapping']] },
        { t: 'Env. Surveillance', lon: 54.6, lat: 24.4, h: .78, tags: [['Model', 'Habitat Classification']] },
        { t: 'Permits', lon: 54.3, lat: 24.4, h: .66 }],
      apps: ['Habitat Monitor', 'Env. Surveillance', 'Permits'],
      feats: ['Change Detection'], models: ['Habitat Classification', 'Mangrove Extent Mapping'],
      area: { label: 'Change Detection', pts: [[54.468, 24.5], [54.505, 24.49], [54.535, 24.515], [54.528, 24.548], [54.49, 24.556], [54.463, 24.53]] },
      flows: [['alert', 'dispatch', 'verify'], ['permit submit', 'review', 'approve']], flowAt: [1, 0, 'area'] },
    { name: 'Restore', c: '#86a9ff', place: 'Great Green Wall · Sahel, Senegal', lon: -15.33, lat: 15.74, range: 96e3, tilt: 54, heading: 22,
      pins: [
        { t: 'Site Suitability', lon: -15.44, lat: 15.85, h: 1, tags: [['Feature', 'Suitability Scoring', 1], ['Model', 'Site Suitability Model']] },
        { t: 'Restoration Planner', lon: -15.19, lat: 15.82, h: .74 },
        { t: 'Survival Monitoring', lon: -15.47, lat: 15.64, h: .42, tags: [['Model', 'Seed Detection'], ['Data', 'drone imagery']] },
        { t: 'Contractor Mgmt', lon: -15.2, lat: 15.64, h: .56 }],
      apps: ['Site Suitability', 'Restoration Planner', 'Survival Monitoring', 'Contractor Mgmt'],
      feats: ['Suitability Scoring'], models: ['Site Suitability Model', 'Seed Detection'],
      area: { label: 'Draw an area', pts: [[-15.3, 15.735], [-15.24, 15.725], [-15.205, 15.76], [-15.23, 15.8], [-15.29, 15.795]] },
      flows: [['Site selection', 'plant', 'monitor']], flowAt: [0, 'area', 2] },
    { name: 'Cultivate', c: '#e9a25a', place: 'Nile Delta · Egypt', lon: 31.04, lat: 30.86, range: 120e3, tilt: 52, heading: -8,
      pins: [
        { t: 'Overview', meta: 'Section', lon: 30.92, lat: 30.98, h: .9 },
        { t: 'Area', meta: 'Section', lon: 31.2, lat: 30.9, h: .72, tags: [['Feature', 'Upload an area', 1]] },
        { t: 'Reports', meta: 'Section', lon: 30.95, lat: 30.74, h: .4, tags: [['Feature', 'Export chart', 1]] }],
      apps: null, feats: [], models: ['Data + Model'],
      area: { label: 'Upload an area', pts: [[31.0, 30.83], [31.08, 30.82], [31.11, 30.87], [31.06, 30.905], [30.995, 30.88]] },
      flows: [['Site selection', 'plant', 'monitor']], flowAt: [1, 'area', 2] },
    { name: 'Assess', c: '#c9a2ff', place: 'Amazonas · Brazil', lon: -59.88, lat: -3.1, range: 110e3, tilt: 55, heading: 30,
      pins: [
        { t: 'Overview', meta: 'Section', lon: -59.98, lat: -3.0, h: .9, tags: [['Data', 'Satellite imagery']] },
        { t: 'Area', meta: 'Section', lon: -59.72, lat: -3.06, h: .7, tags: [['Feature', 'Draw an area', 1]] },
        { t: 'Reports', meta: 'Section', lon: -59.97, lat: -3.22, h: .34, tags: [['Data', 'Data + Model']] }],
      apps: null, feats: [], models: ['Data + Model'],
      area: { label: 'Draw an area', pts: [[-59.86, -3.14], [-59.79, -3.15], [-59.77, -3.09], [-59.82, -3.06], [-59.87, -3.09]] },
      flows: [['alert', 'dispatch', 'verify']], flowAt: [0, 1, 'area'] },
    { name: 'Urban', c: '#8fe6cf', place: 'Singapore', lon: 103.84, lat: 1.335, range: 52e3, tilt: 52, heading: 18,
      pins: [
        { t: 'Overview', meta: 'Section', lon: 103.8, lat: 1.39, h: .9, tags: [['Data', 'drone imagery']] },
        { t: 'Area', meta: 'Section', lon: 103.92, lat: 1.36, h: .7 },
        { t: 'Reports', meta: 'Section', lon: 103.77, lat: 1.3, h: .38, tags: [['Feature', 'Export chart', 1]] }],
      apps: null, feats: [], models: ['Data + Model'],
      area: { label: 'Draw an area', pts: [[103.815, 1.33], [103.855, 1.322], [103.875, 1.345], [103.85, 1.37], [103.817, 1.36]] },
      flows: [['permit submit', 'review', 'approve']], flowAt: [2, 'area', 0] },
  ];
  const INTRO = { lon: 34, lat: 14, range: 2.6e7, tilt: 0, heading: 0 };

  /* ---------- starfield ---------- */
  const stars = (() => {
    const cv = root.querySelector('.hg-stars'), ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, list = [];
    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const n = Math.round(W * H / 1500);
      let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      list = Array.from({ length: n }, () => ({ x: rnd() * 2, y: rnd(), r: rnd() ** 3 * 1.3 + .25, a: rnd() * .6 + .15, p: rnd() * 6.28, d: rnd() * .7 + .3,
        tint: rnd() < .06 ? 'rgba(206,246,87,' : rnd() < .1 ? 'rgba(160,220,255,' : 'rgba(236,255,244,' }));
    };
    size(); addEventListener('resize', size);
    return (t, shift) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const st of list) {
        let x = ((st.x - shift * st.d) % 2 + 2) % 2 * W * .5 * 2 - W * .5; if (x < -2 || x > W + 2) continue;
        const a = st.a * (.65 + .35 * Math.sin(t * 1.3 + st.p));
        ctx.fillStyle = st.tint + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, st.y * H, st.r, 0, 6.283); ctx.fill();
      }
    };
  })();

  /* ---------- small vector kit (plain arrays) ---------- */
  const R2D = 180 / Math.PI, D2R = Math.PI / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const unit = (lon, lat) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
  const toLL = (u) => [Math.atan2(u[1], u[0]) * R2D, Math.asin(clamp(u[2], -1, 1)) * R2D];
  const slerp = (a, b, w, t) => { if (w < 1e-6) return a; const s = Math.sin(w); return add(mul(a, Math.sin((1 - t) * w) / s), mul(b, Math.sin(t * w) / s)); };
  const angDelta = (a, b) => ((b - a) % 360 + 540) % 360 - 180;

  /* ---------- scramble text ---------- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+·';
  function scramble(el, text, dur = .7, delay = 0) {
    if (reduce || !gs) { el.textContent = text; return; }
    const o = { p: 0 };
    el.textContent = '';
    gs.to(o, { p: 1, duration: dur, delay, ease: 'none', onUpdate() {
      const n = Math.floor(o.p * text.length); let s = text.slice(0, n);
      for (let i = n; i < Math.min(text.length, n + 4); i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
    }, onComplete() { el.textContent = text; } });
  }

  /* ---------- globe ---------- */
  let globe = null, cam = null, ell = null;
  try {
    globe = new Globe({
      target: host,
      name: 'nabat-earth',
      terrain: new GlobusRgbTerrain(),
      layers: [new XYZ('Esri World Imagery', {
        isBaseLayer: true,
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        maxNativeZoom: 18,
        attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
      })],
      resourcesSrc: 'assets/vendor/og/res',
      fontsSrc: 'assets/vendor/og/res/fonts',
      controls: [],
      navigation: { active: false },
      atmosphereEnabled: true,
      transparentBackground: true,
      attributionContainer: root.querySelector('.hg-attr'),
      maxAltitude: 6e7,
    });
    cam = globe.planet.camera; ell = globe.planet.ellipsoid;
    window.__nabatGlobe = globe;
  } catch (err) {
    console.warn('[hero-globe] WebGL globe unavailable, keeping the starfield', err);
    frame.classList.add('no-gl');
  }
  const attr = root.querySelector('.hg-attr');
  if (attr && !attr.textContent.trim()) attr.textContent = 'Imagery © Esri, Maxar, Earthstar Geographics · Globe: OpenGlobus';

  const C = (lon, lat, h = 0) => { const v = ell.lonLatToCartesian(new LonLat(lon, lat, h)); return [v.x, v.y, v.z]; };
  const basis = (lon, lat) => {
    const p = C(lon, lat, 0);
    return { p, up: nrm(sub(C(lon, lat, 1000), p)), n: nrm(sub(C(lon, lat + .01, 0), p)), e: nrm(sub(C(lon + .01, lat, 0), p)) };
  };

  /* ---------- camera pose ---------- */
  const S = { ...INTRO };
  let eye = [0, 0, 0];
  function applyPose() {
    if (!cam) return;
    const b = basis(S.lon, S.lat), t = S.tilt * D2R, h = S.heading * D2R;
    const fwd = add(mul(b.n, Math.cos(h)), mul(b.e, Math.sin(h)));
    const d = sub(mul(b.up, Math.cos(t)), mul(fwd, Math.sin(t)));
    eye = add(b.p, mul(d, S.range));
    const camUp = add(mul(fwd, Math.cos(t)), mul(b.up, Math.sin(t)));
    cam.set(new Vec3(...eye), new Vec3(...b.p), new Vec3(...camUp));
    cam.update();
  }

  // keep the target in afternoon light wherever the camera is: put the sub-solar point ~50° east of it (equinox)
  const clock = globe && globe.renderer && globe.renderer.handler && globe.renderer.handler.defaultClock;
  function setSun() {
    if (!clock || !clock.setDate) return;
    const sub = S.lon + 50, hrs = (((12 - sub / 15) % 24) + 24) % 24;
    clock.setDate(new Date(Date.UTC(2026, 2, 20) + hrs * 3600e3));
  }

  /* ---------- projection to frame pixels ---------- */
  const proj = { sx: 1, sy: 1, ox: 0, oy: 0 };
  function measure() {
    if (!cam) return;
    proj.sx = host.clientWidth / (cam.width || host.clientWidth);
    proj.sy = host.clientHeight / (cam.height || host.clientHeight);
    proj.ox = host.offsetLeft; proj.oy = host.offsetTop;
  }
  function project(p) {
    const v = cam.project3v(new Vec3(p[0], p[1], p[2]));
    return [v.x * proj.sx + proj.ox, v.y * proj.sy + proj.oy];
  }
  // 1 when the point faces the camera, fading to 0 toward the horizon
  function facing(p, up) { const toEye = nrm(sub(eye, p)); return sstep(.02, .16, dot(toEye, up)); }


  /* ---------- dotted shell: the concept site's particle planet, wrapped round the real globe ----------
     ~11k points on a shell a little above the ground (a random skin plus latitude rings, as in the particle hero),
     gathering in from a scattered cloud on load. Product sites are dense clusters in their colour with a pulse
     radiating out of them: the active elements. Visible from orbit and during flights, it dissolves as the camera
     lands so the ground and its labels take over. */
  const dots = (() => {
    const cv = root.querySelector('.hg-dots'); if (!cv || !ell) return null;
    const ctx = cv.getContext('2d');
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const SHELL = 60e3, pts = [];
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    for (let i = 0; i < 16000; i++) {
      let z = rnd() * 2 - 1; if (rnd() < .18) z = Math.round(z * 6) / 6 + (rnd() - .5) * .004;
      pts.push({ lon: rnd() * 360 - 180, lat: Math.asin(z) * R2D, site: -1 });
    }
    CH.forEach((ch, ci) => {
      for (let i = 0; i < 700; i++) {
        const r = (rnd() ** 1.6) * 4.5, a = rnd() * 6.283;
        pts.push({ lon: ch.lon + Math.cos(a) * r / Math.cos(ch.lat * D2R), lat: ch.lat + Math.sin(a) * r, site: ci, d: r });
      }
    });
    const n = pts.length, P = new Float32Array(n * 3), Sc = new Float32Array(n * 3), cols = CH.map((c) => hex(c.c));
    pts.forEach((p, i) => {
      const c = C(p.lon, p.lat, SHELL); P.set(c, i * 3);
      const k = 1.25 + rnd() * .9; Sc.set([c[0] * k + (rnd() - .5) * 4e6, c[1] * k + (rnd() - .5) * 4e6, c[2] * k + (rnd() - .5) * 4e6], i * 3);
      p.seed = rnd();
    });
    const g = { v: reduce ? 1 : 0 };
    if (gs && !reduce) gs.to(g, { v: 1, duration: 3.2, ease: 'expo.out', delay: .3 });
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
    size(); addEventListener('resize', size);
    return (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      // fully on above ~2500 km, gone below ~350 km
      const vis = sstep(3.5e5, 2.5e6, S.range);
      if (vis < .01) return;
      const m = cam.frustums[0].projectionViewMatrix._m, hw = host.clientWidth / 2, hh = host.clientHeight / 2;
      const ox = host.offsetLeft, oy = host.offsetTop, gv = g.v, ig = 1 - gv, act = cur;
      for (let i = 0; i < n; i++) {
        const j = i * 3, p = pts[i];
        const x = P[j] * gv + Sc[j] * ig, y = P[j + 1] * gv + Sc[j + 1] * ig, z = P[j + 2] * gv + Sc[j + 2] * ig;
        // back side of the shell is hidden (sphere about the origin)
        const fx = (eye[0] - x) * x + (eye[1] - y) * y + (eye[2] - z) * z; if (fx < 0 && gv > .6) continue;
        const cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw <= 0) continue;
        const sx = (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw) * hw + ox, sy = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw) * hh + oy;
        if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue;
        const rim = clamp(fx / (Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z) * 6.4e6));
        let a, r, col;
        if (p.site < 0) {
          a = (.42 + .5 * (1 - rim) ** 2) * (.65 + .35 * Math.sin(t * 1.4 + p.seed * 40)); r = 1.6; col = '236,255,244';
        } else {
          const on = p.site === act ? 1 : .45, wave = .5 + .5 * Math.sin(t * 3.2 - p.d * 2.4 + p.seed);
          a = (.5 + .5 * wave) * on; r = 1.8 + wave * 1.8 * on; col = cols[p.site].join(',');
        }
        a *= vis * Math.min(1, .25 + gv);
        ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`;
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }
    };
  })();

  /* ---------- chapter overlays ---------- */
  let ov = null; // { pins:[], area, arc, rings, tl }
  const el = (tag, cls, parent) => { const n = document.createElementNS(NS, tag); if (cls) n.setAttribute('class', cls); parent && parent.appendChild(n); return n; };

  function buildOverlay(ch) {
    const H = ch.range * .17;
    const o = { ch, k: { a: 0 }, pins: [], area: null, arc: null, rings: [], tags: [] };
    ch.pins.forEach((pd, i) => {
      const b = basis(pd.lon, pd.lat), top = add(b.p, mul(b.up, H * pd.h));
      const node = document.createElement('div'); node.className = 'hg-pin'; node.style.setProperty('--c', ch.c);
      node.innerHTML = `<div class="hg-pin__card"><div class="hg-pin__meta">${pd.meta || 'Application'}</div><div class="hg-pin__name"></div></div>` +
        (pd.tags ? `<div class="hg-pin__tags">${pd.tags.map(([k, v, f]) => `<span class="hg-tagchip${f ? ' hg-tagchip--feature' : ''}"><small>${k}</small><b></b></span>`).join('')}</div>` : '');
      pinsEl.appendChild(node);
      const ray = el('line', 'hg-ray', G.rays), dot = el('circle', 'hg-dot', G.rays), ring = el('circle', 'hg-dot-ring', G.rays);
      dot.setAttribute('r', 2.4); ring.setAttribute('r', 7);
      o.pins.push({ pd, b, top, node, ray, dot, ring, grow: { v: 0 }, show: { v: 0 }, idx: i });
    });
    // area
    if (ch.area) {
      const pts = densify(ch.area.pts, 6).map(([lo, la]) => C(lo, la, 0));
      const g = el('g', 'hg-area', G.areas);
      const clipId = 'hgClip' + Math.random().toString(36).slice(2, 7);
      const clip = el('clipPath', null, g); clip.id = clipId; const clipP = el('path', null, clip);
      const tint = el('path', 'hg-area__tint', g), fill = el('path', 'hg-area__fill', g), line = el('path', 'hg-area__line', g);
      const scan = el('line', 'hg-area__scan', g); scan.setAttribute('clip-path', `url(#${clipId})`);
      line.setAttribute('pathLength', '1'); line.style.strokeDasharray = '1'; line.style.strokeDashoffset = '1';
      tint.style.opacity = 0; fill.style.opacity = 0; scan.style.opacity = 0;
      const vtx = ch.area.pts.map(([lo, la]) => { const c = el('rect', 'hg-area__vtx', g); c.setAttribute('width', 6); c.setAttribute('height', 6); c.style.opacity = 0; return { c, p: C(lo, la, 0) }; });
      const lats = ch.area.pts.map((q) => q[1]), lons = ch.area.pts.map((q) => q[0]);
      const box = { lo0: Math.min(...lons) - .01, lo1: Math.max(...lons) + .01, la0: Math.min(...lats), la1: Math.max(...lats) };
      const topV = ch.area.pts.reduce((m, q) => (q[0] > m[0] ? q : m)); // east-most vertex carries the tag
      const tag = document.createElement('div'); tag.className = 'hg-tag'; tag.innerHTML = '<span></span>'; tag.style.opacity = 0; pinsEl.appendChild(tag);
      const cen = [lons.reduce((a, b) => a + b) / lons.length, lats.reduce((a, b) => a + b) / lats.length];
      o.area = { pts, g, clipP, tint, fill, line, scan, vtx, box, tag, tagP: C(topV[0], topV[1], 0), scanT: { v: 0 }, cen, up: basis(cen[0], cen[1]).up, cP: C(cen[0], cen[1], 0) };
    }
    // workflow arc across three ground nodes
    if (ch.flows && ch.flowAt) {
      const nodes = ch.flowAt.map((k) => (k === 'area' ? o.area.cen : [ch.pins[k].lon, ch.pins[k].lat]));
      const segs = [];
      for (let i = 0; i < nodes.length - 1; i++) segs.push(arcPts(nodes[i], nodes[i + 1], ch.range * .07));
      const paths = segs.map(() => { const p = el('path', 'hg-arc', G.arcs); p.style.opacity = 0; return p; });
      const pulse = el('circle', 'hg-pulse', G.arcs); pulse.setAttribute('r', 3.5); pulse.style.opacity = 0;
      const stepTags = ch.flows[0].map((s, i) => {
        const t = document.createElement('div'); t.className = 'hg-tag hg-tag--step'; t.innerHTML = '<span></span>'; t.style.opacity = 0; pinsEl.appendChild(t);
        const b = basis(nodes[i][0], nodes[i][1]); return { t, p: b.p, up: b.up, text: s };
      });
      o.arc = { segs, paths, pulse, stepTags, prog: { v: 0 }, draw: { v: 0 } };
    }
    // landing rings around the target
    const tb = basis(ch.lon, ch.lat);
    for (let i = 0; i < 3; i++) { const r = el('path', 'hg-ring', G.rings); r.style.opacity = 0; o.rings.push({ r, s: { v: 0 } }); }
    o.tb = tb;
    return o;
  }

  function densify(pts, n) {
    const out = [];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); });
    return out;
  }
  function arcPts(a, b, hMax) {
    const out = [];
    for (let i = 0; i <= 28; i++) { const t = i / 28; out.push(C(lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.sin(Math.PI * t) * hMax)); }
    return out;
  }
  const pathD = (pts2) => pts2.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('') ;

  function drawOverlay() {
    if (!ov || !cam) return;
    const vis = ov.k.a;
    for (const p of ov.pins) {
      const f = facing(p.b.p, p.b.up) * vis;
      const g = project(p.b.p), topP = add(p.b.p, mul(sub(p.top, p.b.p), p.grow.v)), t = project(topP);
      p.ray.setAttribute('x1', g[0]); p.ray.setAttribute('y1', g[1]); p.ray.setAttribute('x2', t[0]); p.ray.setAttribute('y2', t[1]);
      p.ray.style.opacity = f * Math.min(1, p.grow.v * 3);
      p.dot.setAttribute('cx', g[0]); p.dot.setAttribute('cy', g[1]); p.dot.style.opacity = f;
      p.ring.setAttribute('cx', g[0]); p.ring.setAttribute('cy', g[1]); p.ring.style.opacity = f * .5;
      p.node.style.transform = `translate3d(${t[0]}px, ${t[1]}px, 0)`;
      p.node.style.opacity = f * p.show.v;
    }
    const A = ov.area;
    if (A) {
      const f = facing(A.cP, A.up) * vis;
      const d = pathD(A.pts.map(project)) + 'Z';
      A.clipP.setAttribute('d', d); A.tint.setAttribute('d', d); A.fill.setAttribute('d', d); A.line.setAttribute('d', d);
      A.g.style.opacity = f;
      A.vtx.forEach((v) => { const q = project(v.p); v.c.setAttribute('x', q[0] - 3); v.c.setAttribute('y', q[1] - 3); });
      // scan line: a parallel of latitude sweeping the area's box, clipped to the polygon
      const la = lerp(A.box.la0, A.box.la1, A.scanT.v), s0 = project(C(A.box.lo0, la)), s1 = project(C(A.box.lo1, la));
      A.scan.setAttribute('x1', s0[0]); A.scan.setAttribute('y1', s0[1]); A.scan.setAttribute('x2', s1[0]); A.scan.setAttribute('y2', s1[1]);
      const tq = project(A.tagP); A.tag.style.transform = `translate3d(${tq[0]}px, ${tq[1]}px, 0)`; A.tag.style.visibility = f > .05 ? '' : 'hidden';
    }
    const R = ov.arc;
    if (R) {
      const segs2 = R.segs.map((s) => s.map(project));
      R.paths.forEach((p, i) => p.setAttribute('d', pathD(segs2[i])));
      // pulse travels along all segments in order
      const total = R.segs.length, u = R.prog.v * total, si = Math.min(total - 1, Math.floor(u)), lt = u - si;
      const pts = segs2[si], fi = lt * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(fi)), w = fi - j;
      R.pulse.setAttribute('cx', lerp(pts[j][0], pts[j + 1][0], w)); R.pulse.setAttribute('cy', lerp(pts[j][1], pts[j + 1][1], w));
      R.stepTags.forEach((s) => { const q = project(s.p); s.t.style.transform = `translate3d(${q[0]}px, ${q[1]}px, 0)`; s.t.style.visibility = facing(s.p, s.up) * vis > .05 ? '' : 'hidden'; });
      G.arcs.style.opacity = facing(ov.tb.p, ov.tb.up) * vis;
    }
    // landing rings: ground circles growing out of the target
    for (const r of ov.rings) {
      if (r.s.v <= 0 || r.s.v >= 1) { r.r.style.opacity = 0; continue; }
      const rad = ov.ch.range * .5 * r.s.v, pts = [];
      for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283; pts.push(project(add(ov.tb.p, add(mul(ov.tb.n, Math.cos(a) * rad), mul(ov.tb.e, Math.sin(a) * rad))))); }
      r.r.setAttribute('d', pathD(pts)); r.r.style.opacity = (1 - r.s.v) * .8 * vis;
    }
  }

  function killOverlay(o) {
    if (!o) return;
    o.tl && o.tl.kill();
    o.pins.forEach((p) => { p.node.remove(); p.ray.remove(); p.dot.remove(); p.ring.remove(); });
    if (o.area) { o.area.g.remove(); o.area.tag.remove(); }
    if (o.arc) { o.arc.paths.forEach((p) => p.remove()); o.arc.pulse.remove(); o.arc.stepTags.forEach((s) => s.t.remove()); }
    o.rings.forEach((r) => r.r.remove());
    G.arcs.style.opacity = '';
  }

  function revealOverlay(o) {
    o.k.a = 1;
    const tl = gs.timeline();
    o.tl = tl;
    o.rings.forEach((r, i) => tl.fromTo(r.s, { v: 0.001 }, { v: 1, duration: 2.4, ease: 'power2.out' }, i * .32));
    o.pins.forEach((p, i) => {
      const at = .25 + i * .22;
      tl.to(p.grow, { v: 1, duration: 1.1, ease: 'expo.out' }, at)
        .to(p.show, { v: 1, duration: .5, ease: 'power2.out' }, at + .45)
        .add(() => {
          scramble(p.node.querySelector('.hg-pin__name'), p.pd.t, .6);
          p.node.querySelectorAll('.hg-tagchip b').forEach((b, k) => scramble(b, p.pd.tags[k][1], .6, .25 + k * .15));
        }, at + .45)
        .fromTo(p.node.querySelector('.hg-pin__card'), { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: .7, ease: 'expo.out', clearProps: 'clipPath' }, at + .45);
      const chips = p.node.querySelectorAll('.hg-tagchip');
      if (chips.length) tl.fromTo(chips, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: .5, stagger: .12, ease: 'power3.out' }, at + .75);
    });
    const A = o.area;
    if (A) {
      tl.to(A.line.style, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, .6)
        .to(A.vtx.map((v) => v.c), { opacity: 1, duration: .3, stagger: .08 }, .7)
        .to(A.tint, { opacity: 1, duration: 1 }, 1.6).to(A.fill, { opacity: 1, duration: 1.2, color: '#cef657' }, 1.8)
        .to(A.tag, { opacity: 1, duration: .4 }, 1.7).add(() => scramble(A.tag.querySelector('span'), o.ch.area.label, .6), 1.7)
        .set(A.scan, { opacity: 1 }, 2)
        .fromTo(A.scanT, { v: 0 }, { v: 1, duration: 2.2, ease: 'sine.inOut', repeat: -1, yoyo: true }, 2);
    }
    const R = o.arc;
    if (R) {
      tl.to(R.paths, { opacity: 1, duration: .5, stagger: .3 }, 2.2)
        .set(R.pulse, { opacity: 1 }, 2.4)
        .fromTo(R.prog, { v: 0 }, { v: 1, duration: 3.2, ease: 'power1.inOut', repeat: -1, repeatDelay: .4 }, 2.4);
      R.stepTags.forEach((s, i) => tl.to(s.t, { opacity: 1, duration: .3 }, 2.4 + i * 1.6 / (R.stepTags.length - 1) * 1)
        .add(() => scramble(s.t.querySelector('span'), s.text, .5), 2.4 + i * 1.6 / (R.stepTags.length - 1)));
    }
    return tl;
  }

  function hideOverlay(o) {
    if (!o) return Promise.resolve();
    return new Promise((res) => gs.to(o.k, { a: 0, duration: .55, ease: 'power2.in', onComplete: () => { killOverlay(o); res(); } }));
  }

  /* ---------- stack panel ---------- */
  const row = (k) => stack && stack.querySelector(`[data-row="${k}"] .hg-stack__v`);
  let flowTimer = 0;
  function fillStack(ch, i) {
    if (!stack) return;
    stack.style.setProperty('--c', ch.c);
    scramble(stack.querySelector('.hg-stack__idx'), `0${i + 1} / 0${CH.length}`, .5);
    scramble(stack.querySelector('.hg-stack__place'), ch.place, .8);
    const plat = (a) => `<div class="hg-plat"><small>Platform</small>${a.join(' · ')}</div>`;
    const chip = (t, cls = '', dotC) => `<span class="hg-chip ${cls}">${dotC ? `<i style="--c:${dotC}"></i>` : ''}<b>${t}</b></span>`;
    const sets = {
      product: chip(ch.name, 'hg-chip--product') + chip('Overview · Area · Reports', 'hg-chip--sub'),
      apps: ch.apps ? ch.apps.map((a) => chip(a, '', ch.c)).join('') : chip('…', 'hg-chip--more'),
      features: ch.feats.map((f) => chip(f, '', ch.c)).join('') + plat(PLAT_FEAT),
      data: ch.models.map((m) => chip(m, '', ch.c)).join('') + plat(PLAT_DATA),
      flows: ch.flows.map((f) => `<div class="hg-flow">${f.map((s) => `<span>${s}</span>`).join('<em>→</em>')}</div>`).join(''),
    };
    Object.entries(sets).forEach(([k, html], ri) => {
      const v = row(k); if (!v) return;
      v.innerHTML = html;
      const items = v.querySelectorAll('.hg-chip, .hg-flow, .hg-plat');
      if (gs && !reduce) gs.fromTo(items, { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: .5, stagger: .05, delay: .15 + ri * .12, ease: 'power3.out' });
      v.querySelectorAll('.hg-chip b').forEach((b, bi) => scramble(b, b.textContent, .5, .15 + ri * .12 + bi * .05));
    });
    // workflow steps light up in turn
    clearInterval(flowTimer);
    let step = 0;
    const tick = () => { stack.querySelectorAll('.hg-flow').forEach((f) => { const s = f.querySelectorAll('span'); s.forEach((x, j) => x.classList.toggle('is-on', j === step % s.length)); }); step++; };
    tick(); if (!reduce) flowTimer = setInterval(tick, 1070);
  }

  /* ---------- flights ---------- */
  function fly(to, dur) {
    const from = { ...S };
    const a = unit(from.lon, from.lat), b = unit(to.lon, to.lat), w = Math.acos(clamp(dot(a, b), -1, 1));
    const hop = Math.min(1.5e7, w * 1.05e7), hd = angDelta(from.heading, to.heading);
    const lr0 = Math.log(from.range), lr1 = Math.log(to.range);
    const o = { t: 0 };
    dur = dur ?? (2.6 + w * 1.1);
    if (reduce || !gs) { Object.assign(S, to); return Promise.resolve(); }
    return new Promise((res) => {
      curFlight = gs.to(o, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate() {
        const t = o.t, u = slerp(a, b, w, t);
        [S.lon, S.lat] = toLL(u);
        S.range = Math.exp(lerp(lr0, lr1, t)) + hop * Math.sin(Math.PI * t) ** 1.4;
        S.tilt = lerp(from.tilt, to.tilt, t) * (1 - Math.sin(Math.PI * t) ** .7 * .92);
        S.heading = from.heading + hd * t;
      }, onComplete: res });
      // a scan line sweeps the frame while we travel
      gs.fromTo(flash, { opacity: 1, '--sy': '-5%' }, { '--sy': '105%', duration: Math.min(1.6, dur * .55), ease: 'power2.inOut', delay: dur * .08 });
      gs.to(flash, { opacity: 0, duration: .4, delay: dur * .08 + Math.min(1.6, dur * .55) - .2 });
    });
  }
  let curFlight = null;

  /* ---------- tour ---------- */
  const DWELL = 8.5;
  let run = 0, cur = -1, dwelling = false, progTween = null;
  async function play(i, { autoplay = true } = {}) {
    const my = ++run;
    cur = i; dwelling = false;
    curFlight && curFlight.kill(); progTween && progTween.kill();
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', k === i); const b = t.querySelector('b'); if (k !== i && gs) gs.to(b, { scaleX: 0, duration: .4 }); });
    const ch = CH[i];
    const old = ov; ov = null;
    await hideOverlay(old);
    if (my !== run) return;
    fillStack(ch, i);
    await fly({ lon: ch.lon, lat: ch.lat, range: ch.range, tilt: ch.tilt, heading: ch.heading });
    if (my !== run) return;
    dwelling = true;
    ov = buildOverlay(ch);
    if (gs && !reduce) revealOverlay(ov); else { ov.k.a = 1; ov.pins.forEach((p) => { p.grow.v = 1; p.show.v = 1; p.node.querySelector('.hg-pin__name').textContent = p.pd.t; p.node.querySelectorAll('.hg-tagchip b').forEach((b, k) => (b.textContent = p.pd.tags[k][1])); }); }
    if (!autoplay || reduce || !gs) return;
    const bar = tabs[i] && tabs[i].querySelector('b');
    await new Promise((res) => { progTween = gs.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: DWELL, ease: 'none', onComplete: res }); });
    if (my !== run) return;
    play((i + 1) % CH.length);
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => play(k)));

  /* ---------- frame loop (gsap ticker runs before the OpenGlobus frame) ---------- */
  let last = performance.now(), roN = 0, inView = true;
  const ro = { lat: root.querySelector('[data-ro="lat"]'), lon: root.querySelector('[data-ro="lon"]'), alt: root.querySelector('[data-ro="alt"]') };
  const fmt = (v, p, n, s) => `${Math.abs(v).toFixed(4).padStart(p, '0')}° ${v >= 0 ? n : s}`;
  function frameTick() {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!inView) return;
    if (dwelling && !reduce) { S.heading += dt * 1.6; S.range *= 1 - dt * .006; }
    if (cam) { applyPose(); setSun(); measure(); drawOverlay(); dots && dots(now / 1000); }
    stars(now / 1000, (S.lon + S.heading * .3) / 360);
    if (++roN % 4 === 0 && ro.lat) {
      ro.lat.textContent = fmt(S.lat, 7, 'N', 'S'); ro.lon.textContent = fmt(S.lon, 8, 'E', 'W');
      const km = Math.round(S.range / 1000).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      ro.alt.textContent = `Range ${km} km`;
    }
  }
  if (gs) gs.ticker.add(frameTick); else (function loop() { frameTick(); requestAnimationFrame(loop); })();

  // pause the WebGL frame while the hero is off screen
  if (globe) new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    const h = globe.renderer.handler;
    if (inView) { last = performance.now(); h.start && h.start(); } else h.stop && h.stop();
  }, { threshold: 0, rootMargin: '400% 0px 400% 0px' }).observe(root);   // render (and stream tiles) well before it scrolls in

  /* ---------- intro ---------- */
  const mods = [...root.querySelectorAll('.hg-boot__mods b')];
  if (gs && !reduce) {
    gs.from('.hg-tabs button', { autoAlpha: 0, y: 10, duration: 1, stagger: .05, delay: .9, ease: 'expo.out' });
    gs.from('.hg-tick', { autoAlpha: 0, scale: 0, duration: .8, stagger: .08, delay: .2, ease: 'expo.out' });
  } else mods.forEach((m) => (m.style.opacity = 1));

  setTimeout(() => host.classList.add('is-ready'), 250);
  if (reduce) { play(0, { autoplay: false }); return; }
  // slow drift in from deep orbit, then the tour starts at Protect
  const o = { t: 0 };
  gs.to(o, { t: 1, duration: 2.8, ease: 'power2.out', onUpdate() { S.lon = lerp(INTRO.lon - 40, INTRO.lon, o.t); S.range = lerp(4.2e7, INTRO.range, o.t); }, onComplete: () => play(0) });
}
