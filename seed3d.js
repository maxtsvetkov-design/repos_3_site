/* ================================================================================================
   Nabat — mangrove propagule → seedling (Three.js, physically based)
   Hero: the propagule (Rhizophora hypocotyl + fruit cap) floats behind the title, turning with scroll.
   Collage: the cap lets go, roots reach out of the tip, two leaf pairs unfold.
   Orbit: the seedling travels to the top of the planet's circle and sinks below its horizon.
   Geometry and textures are procedural (no model download); lighting is image-based (RoomEnvironment).
   ================================================================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

if (document.body.classList.contains('br')) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const hero = $('.x-hero'), collage = $('.x-collage'), orbit = $('.x-orbit'), frame = $('.x-orbit__frame');

  /* ---------- renderer / scene ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'x-seed'; canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .75;
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 50);
  camera.position.set(0, 0, 5);

  const key = new THREE.DirectionalLight(0xfff1dc, 2.6); key.position.set(-2.5, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x63d487, 3.2); rim.position.set(3, 1.2, -2.5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9fc7ff, .6); fill.position.set(2, -2, 2); scene.add(fill);
  const counter = new THREE.DirectionalLight(0xb9ffd1, 1); scene.add(counter);
  const keyWarm = new THREE.Color(0xffd5a4), keyDay = new THREE.Color(0xf1ffdc), keyCool = new THREE.Color(0xb9dcff);
  const rimGreen = new THREE.Color(0x63d487), rimCool = new THREE.Color(0x73c7d7);

  const horizon = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e3);   // keeps y >= -constant visible
  const clip = [horizon];

  /* ---------- procedural textures ---------- */
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const tex = (w, h, draw, color = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.wrapS = THREE.RepeatWrapping; return t;
  };
  // hypocotyl: reddish-brown radicle tip → olive → glossy green → bronze collar, with pale lenticels
  const hypoMap = tex(512, 2048, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#3b2414'); gr.addColorStop(.06, '#5c3a1e'); gr.addColorStop(.16, '#5f6a24');
    gr.addColorStop(.4, '#4d7424'); gr.addColorStop(.75, '#3f6a22'); gr.addColorStop(.93, '#5d6a2a'); gr.addColorStop(1, '#6b4c2a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {           // fibre streaks
      g.strokeStyle = `rgba(${rand() < .5 ? '20,40,10' : '120,140,60'},${.05 + rand() * .07})`; g.lineWidth = .6 + rand() * 1.6;
      const x = rand() * w, y = rand() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - .5) * 6, y + 60 + rand() * 260); g.stroke();
    }
    for (let i = 0; i < 2600; i++) {          // lenticels
      const x = rand() * w, y = rand() * h, r = .8 + rand() * 2.2;
      g.fillStyle = `rgba(${200 + rand() * 30},${190 + rand() * 30},${130 + rand() * 30},${.25 + rand() * .45})`;
      g.beginPath(); g.ellipse(x, y, r * .6, r * 1.5, 0, 0, Math.PI * 2); g.fill();
    }
  });
  const hypoBump = tex(512, 2048, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) { const x = rand() * w, y = rand() * h, r = .8 + rand() * 2.4; g.fillStyle = `rgba(255,255,255,${.4 + rand() * .5})`; g.beginPath(); g.ellipse(x, y, r * .6, r * 1.5, 0, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(0,0,0,${.15 + rand() * .2})`; g.lineWidth = 1 + rand() * 2; const x = rand() * w, y = rand() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 80 + rand() * 300); g.stroke(); }
  }, false);
  const fruitMap = tex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#4a3018'); gr.addColorStop(.5, '#6e4a26'); gr.addColorStop(1, '#3d2a16');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rand() < .5 ? '30,18,8' : '150,110,60'},${rand() * .25})`; g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3); }
  });
  const dew = [
    [-.42, .24, .020], [.22, .29, .013], [.48, .39, .018],
    [-.2, .43, .012], [.08, .53, .023], [-.5, .57, .014],
    [.4, .65, .015], [-.22, .72, .019], [.16, .8, .011]
  ];
  const leafMap = tex(512, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#163d17'); gr.addColorStop(.5, '#2f6a26'); gr.addColorStop(1, '#163d17');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(190,220,120,.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(170,210,110,.25)';
    for (let y = h * .92; y > h * .05; y -= 46) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * .22, y - 30, w / 2 + s * w * .48, y - 90); g.stroke(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rand() < .5 ? '10,30,10' : '90,140,60'},${rand() * .08})`; g.fillRect(rand() * w, rand() * h, 2, 2); }
    // Soft, focused light beneath each droplet approximates a water caustic.
    dew.forEach(([x, v, r]) => {
      g.save(); g.translate((x * .5 + .5) * w, (1 - v) * h);
      g.scale(r * w / .34, r * h);
      const glow = g.createRadialGradient(.2, .2, 0, 0, 0, 1.4);
      glow.addColorStop(0, 'rgba(217,255,190,.48)'); glow.addColorStop(.5, 'rgba(189,248,157,.18)'); glow.addColorStop(1, 'rgba(189,248,157,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 1.4, 0, Math.PI * 2); g.fill();
      g.restore();
    });
  });
  // height canvas → tangent-space normal map (Sobel)
  const normalFrom = (src, k = 2.5) => {
    const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), o = g.createImageData(w, h), H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      let nx = -dx * k, ny = dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * w + x) * 4; o.data[i] = (nx * .5 + .5) * 255; o.data[i + 1] = (ny * .5 + .5) * 255; o.data[i + 2] = (nz * .5 + .5) * 255; o.data[i + 3] = 255;
    }
    g.putImageData(o, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  };
  const leafHeight = tex(512, 1024, (g, w, h) => {
    g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8e8e8'; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#b8b8b8';
    for (let y = h * .92; y > h * .05; y -= 46) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * .22, y - 30, w / 2 + s * w * .48, y - 90); g.stroke(); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${rand() < .5 ? '0,0,0' : '255,255,255'},${rand() * .12})`; g.fillRect(rand() * w, rand() * h, 2, 2); }
  }, false);
  const hypoNormal = normalFrom(hypoBump.image, 3), leafNormal = normalFrom(leafHeight.image, 2);
  hypoMap.wrapT = hypoBump.wrapT = hypoNormal.wrapT = THREE.ClampToEdgeWrapping;

  /* ---------- materials ---------- */
  const mHypo = new THREE.MeshPhysicalMaterial({ map: hypoMap, normalMap: hypoNormal, normalScale: new THREE.Vector2(.9, .9), roughness: .48, clearcoat: .45, clearcoatRoughness: .35, sheen: .4, sheenColor: new THREE.Color(0x9fbf6a), clippingPlanes: clip });
  const mFruit = new THREE.MeshPhysicalMaterial({ map: fruitMap, roughness: .82, bumpMap: hypoBump, bumpScale: .8, transparent: true, clippingPlanes: clip });
  const mSepal = new THREE.MeshPhysicalMaterial({ color: 0x5f5a2a, roughness: .6, clearcoat: .2, side: THREE.DoubleSide, transparent: true, clippingPlanes: clip });
  const mLeaf = new THREE.MeshPhysicalMaterial({ map: leafMap, normalMap: leafNormal, normalScale: new THREE.Vector2(.8, .8), roughness: .32, clearcoat: .8, clearcoatRoughness: .2, sheen: .25, sheenColor: new THREE.Color(0x8fd16a), side: THREE.DoubleSide, clippingPlanes: clip });
  const mDew = new THREE.MeshPhysicalMaterial({ color: 0xd9f4e3, roughness: .04, metalness: .05, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .68, depthWrite: false, clippingPlanes: clip });
  const mStem = new THREE.MeshPhysicalMaterial({ color: 0x4a7a2a, roughness: .45, clearcoat: .4, clippingPlanes: clip });
  const mRoot = new THREE.MeshPhysicalMaterial({ color: 0xcdbb94, roughness: .75, sheen: .3, clippingPlanes: clip });

  /* ---------- geometry ---------- */
  const L = 1.55;                                   // hypocotyl length (world units)
  const bend = (t) => .05 * Math.sin(t * Math.PI) + .015 * Math.sin(t * 7.0);
  const hypoGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120, y = -L + t * L;
      // pointed radicle, club-shaped lower third, slender collar under the fruit
      const base = t < .3 ? Math.pow(Math.sin(Math.PI / 2 * t / .3), .55) : 1 - .6 * ((q) => q * q * (3 - 2 * q))((t - .3) / .7);
      const r = .068 * base * (1 + .12 * Math.exp(-Math.pow((t - .24) / .12, 2)));
      pts.push(new THREE.Vector2(Math.max(r, .0005), y));
    }
    pts.push(new THREE.Vector2(0, 0));
    const g = new THREE.LatheGeometry(pts, 72); g.userData.profile = pts;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + L) / L; p.setX(i, p.getX(i) + bend(t)); }
    g.computeVertexNormals(); return g;
  })();
  const fruitGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector2(.022 + .07 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .05)), .8) * (1 - .35 * t), t * .26)); }
    pts.push(new THREE.Vector2(0, .27));
    return new THREE.LatheGeometry(pts, 48);
  })();
  const sepalGeo = (() => {
    const g = new THREE.PlaneGeometry(1, 1, 6, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + .5, v = p.getY(i) + .5, w = .045 * Math.pow(Math.sin(Math.PI * (1 - v * .95)), .7) * (1 - .6 * v);
      p.setXYZ(i, (u - .5) * 2 * w, v * .16, -.06 * v * v - .02 * Math.pow((u - .5) * 2, 2));
    }
    g.computeVertexNormals(); return g;
  })();
  const leafPoint = (len, x, v) => {
    const w = len * .34 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.02)), .75) * (1 - .25 * v);
    return new THREE.Vector3(x * w, v * len, .18 * len * x * x - .22 * len * v * v);
  };
  const leafGeo = (len, across, along, offset = 0) => {
    const g = new THREE.PlaneGeometry(1, 1, across, along), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const point = leafPoint(len, p.getX(i) * 2, p.getY(i) + .5);
      p.setXYZ(i, point.x, point.y, point.z + offset);
    }
    g.computeVertexNormals(); g.userData.len = len; return g;
  };
  const dropGeo = new THREE.SphereGeometry(1, 16, 12);
  const rootCurves = [...Array(7)].map((_, k) => {
    const a = k / 7 * Math.PI * 2 + rand() * .5, s = .7 + rand() * .5, y0 = -L * (.86 + rand() * .1);
    const r0 = .05, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector3(Math.cos(a) * (r0 + t * .32 * s) + bend(.1), y0 - t * t * .38 * s - t * .05, Math.sin(a) * (r0 + t * .32 * s))); }
    return new THREE.CatmullRomCurve3(pts);
  });

  /* ---------- assemble ---------- */
  const plant = new THREE.Group(); scene.add(plant);
  const body = new THREE.Group(); plant.add(body);
  body.position.y = L * .5 - .06;                    // centre the propagule on the origin
  const hypocotyl = new THREE.Mesh(hypoGeo, mHypo); body.add(hypocotyl);
  const top = new THREE.Vector3(bend(1), -.004, 0);

  const fruit = new THREE.Group(); fruit.position.copy(top).add(new THREE.Vector3(0, -.01, 0)); body.add(fruit);
  fruit.add(new THREE.Mesh(fruitGeo, mFruit)); fruit.visible = false;
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Mesh(sepalGeo, mSepal); s.position.y = .03;
    s.rotation.set(0, k * Math.PI / 2 + .4, 0); s.rotateX(2.35); fruit.add(s);
  }

  const shoot = new THREE.Group(); shoot.position.copy(top); body.add(shoot);
  const budGeo = new THREE.SphereGeometry(.026, 24, 16); budGeo.scale(1, 1.9, 1); budGeo.translate(0, .02, 0);
  const bud = new THREE.Mesh(budGeo, mStem); shoot.add(bud);
  const stemGeo = new THREE.CylinderGeometry(.012, .02, .2, 16, 1, true); stemGeo.translate(0, .1, 0);
  const stem = new THREE.Mesh(stemGeo, mStem); shoot.add(stem);
  const leaves = [];
  const addPair = (y, len, rot) => [0, Math.PI].forEach((a) => {
    const piv = new THREE.Group(); piv.position.y = y; piv.rotation.y = a + rot; shoot.add(piv);
    const m = new THREE.Mesh(leafGeo(len, 32, 64), mLeaf); piv.add(m); leaves.push({ piv, m, y });
    const drops = new THREE.InstancedMesh(dropGeo, mDew, dew.length), transform = new THREE.Object3D();
    dew.forEach(([x, v, r], i) => {
      const point = leafPoint(len, x, v);
      const dx = leafPoint(len, x + .001, v).sub(point);
      const dy = leafPoint(len, x, v + .001).sub(point);
      const normal = dx.cross(dy).normalize();
      transform.position.copy(point).addScaledVector(normal, len * r * .2);
      transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      transform.scale.set(len * r, len * r, len * r * .58);
      transform.updateMatrix(); drops.setMatrixAt(i, transform.matrix);
    });
    drops.instanceMatrix.needsUpdate = true; m.add(drops);
  });
  addPair(.12, .42, 0); addPair(.2, .3, Math.PI / 2);

  /* ---------- polygon read-out (collage screen): low-poly wire over the living surface ---------- */
  const mWire = new THREE.LineBasicMaterial({ color: 0x63d487, transparent: true, opacity: 0, depthWrite: false, clippingPlanes: clip });
  const wireHypo = (() => {
    const pts = []; const pa = hypoGeo.userData.profile;
    for (let i = 0; i < pa.length; i += 6) pts.push(pa[i].clone().multiplyScalar(1).setX(pa[i].x * 1.06)); pts.push(pa[pa.length - 1]);
    const g = new THREE.LatheGeometry(pts, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + L) / L; p.setX(i, p.getX(i) + bend(t)); }
    return g;
  })();
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(wireHypo), mWire); body.add(wire);
  const anchors = wireHypo.attributes.position;           // the polygon vertices the connectors leave from
  const leafWires = leaves.map(({ m }) => {
    const line = new THREE.LineSegments(new THREE.WireframeGeometry(leafGeo(m.geometry.userData.len, 10, 20, .004)), mWire);
    m.add(line); return line;
  });

  const mHover = new THREE.LineBasicMaterial({ color: 0xcaffd9, transparent: true, opacity: .95, depthWrite: false, clippingPlanes: clip });
  const hoverTargets = [hypocotyl, ...leaves.map(({ m }) => m)];
  const hoverWires = [wire, ...leafWires].map((line) => {
    const source = line.geometry.attributes.position;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(source.count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setDrawRange(0, 0);
    const highlight = new THREE.LineSegments(geometry, mHover);
    highlight.frustumCulled = false; line.parent.add(highlight);
    return { source, highlight };
  });

  const roots = rootCurves.map((c) => {
    const g = new THREE.TubeGeometry(c, 40, .0075, 8, false), m = new THREE.Mesh(g, mRoot);
    g.setDrawRange(0, 0); body.add(m); return m;
  });
  const ROOT_IDX = 40 * 8 * 6;

  /* ---------- scroll choreography ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const docTop = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  let M = {};
  const measure = () => {
    const vh = innerHeight, sp = collage.parentElement.classList.contains('pin-spacer') ? collage.parentElement : collage;
    const op = orbit.parentElement.classList.contains('pin-spacer') ? orbit.parentElement : orbit;
    const c0 = docTop(sp), c1 = c0 + sp.offsetHeight;
    M = { vh, wA: c0 - vh * .35, wB: c0 + vh * .1, wC: c1 - vh * 1.3, wD: c1 - vh * .85, cA: vh * .12, cB: docTop(sp) + sp.offsetHeight - vh * .9, oA: docTop(op) - vh * .75, oB: docTop(op) + vh * .25 };
  };
  const size = () => {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measure();
  };
  size(); addEventListener('resize', size);
  if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', measure);
  addEventListener('load', () => setTimeout(measure, 300));

  // screen px → world point on the z = 0 plane
  const v3 = new THREE.Vector3();
  const toWorld = (px, py) => {
    v3.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1, .5).unproject(camera);
    const d = v3.sub(camera.position).normalize(), k = -camera.position.z / d.z;
    return camera.position.clone().add(d.multiplyScalar(k));
  };

  let px = 0, py = 0, sx = 0, sy = 0;
  const pointer = new THREE.Vector2(), raycaster = new THREE.Raycaster();
  const localHit = new THREE.Vector3(), edgeA = new THREE.Vector3(), edgeB = new THREE.Vector3();
  let pointerActive = false, dragging = false, dragX = 0, dragY = 0, turnX = 0, turnY = 0, targetX = 0, targetY = 0;
  const hitSeed = () => {
    if (!pointerActive) return null;
    plant.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(hoverTargets, false).find((hit) =>
      hit.object.scale.x > .03 && horizon.distanceToPoint(hit.point) >= 0
    ) || null;
  };
  const updateHover = (hit) => {
    const selected = hit ? hoverTargets.indexOf(hit.object) : -1;
    hoverWires.forEach(({ source, highlight }, index) => {
      if (index !== selected) { highlight.geometry.setDrawRange(0, 0); return; }
      localHit.copy(hit.point); highlight.parent.worldToLocal(localHit);
      const positions = highlight.geometry.attributes.position;
      const radius = index === 0 ? .17 : hit.object.geometry.userData.len * .28;
      let count = 0;
      for (let i = 0; i < source.count; i += 2) {
        edgeA.fromBufferAttribute(source, i); edgeB.fromBufferAttribute(source, i + 1);
        if (edgeA.distanceToSquared(localHit) > radius * radius && edgeB.distanceToSquared(localHit) > radius * radius) continue;
        positions.setXYZ(count++, edgeA.x, edgeA.y, edgeA.z);
        positions.setXYZ(count++, edgeB.x, edgeB.y, edgeB.z);
      }
      positions.needsUpdate = true; highlight.geometry.setDrawRange(0, count);
    });
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      pointer.set(px * 2, -py * 2);
      pointerActive = !e.target.closest('a, button, input, textarea, select, [contenteditable="true"]');
      if (dragging) {
        targetY = clamp((e.clientX - dragX) * .006, -.65, .65);
        targetX = clamp((e.clientY - dragY) * .004, -.3, .3);
      }
    }, { passive: true });
    addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('a, button, input, textarea, select, [contenteditable="true"]') || !pointerActive || !hitSeed()) return;
      dragging = true; dragX = e.clientX; dragY = e.clientY;
      e.preventDefault();
    });
    const endDrag = () => { dragging = false; targetX = 0; targetY = 0; };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', () => { pointerActive = false; endDrag(); });
    addEventListener('blur', () => { pointerActive = false; endDrag(); });
    document.addEventListener('pointerleave', () => { if (!dragging) pointerActive = false; });
  }

  const lc = document.createElement('canvas'); lc.className = 'x-seed-links'; lc.setAttribute('aria-hidden', 'true'); document.body.appendChild(lc);
  const lx = lc.getContext('2d'), tiles = [...document.querySelectorAll('.x-collage .x-tile')];
  const pv = new THREE.Vector3();
  function links(a) {
    mWire.opacity = .55 * a;
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (lc.width !== W * dpr || lc.height !== H * dpr) { lc.width = W * dpr; lc.height = H * dpr; }
    lx.setTransform(dpr, 0, 0, dpr, 0, 0); lx.clearRect(0, 0, W, H);
    if (a < .01) return;
    body.updateMatrixWorld(true);
    // project every polygon vertex once
    const P = [];
    for (let i = 0; i < anchors.count; i++) {
      pv.fromBufferAttribute(anchors, i); body.localToWorld(pv);
      const z = pv.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()));
      pv.project(camera); P.push([(pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H, z]);
    }
    const t = performance.now() / 1000;
    lx.lineWidth = 1;
    tiles.forEach((el, k) => {
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || r.width < 2) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // nearest front-facing vertex to the photo's centre
      let best = null, bd = 1e9;
      for (const q of P) { const d = Math.hypot(q[0] - cx, q[1] - cy) + q[2] * 40; if (d < bd) { bd = d; best = q; } }
      if (!best) return;
      const ex = Math.min(r.right, Math.max(r.left, best[0])), ey = Math.min(r.bottom, Math.max(r.top, best[1]));
      const g = lx.createLinearGradient(best[0], best[1], ex, ey);
      g.addColorStop(0, `rgba(99,212,135,${.95 * a})`); g.addColorStop(1, `rgba(99,212,135,${.35 * a})`);
      lx.strokeStyle = g; lx.setLineDash([]); lx.beginPath(); lx.moveTo(best[0], best[1]); lx.lineTo(ex, ey); lx.stroke();
      // travelling pulse along the connector
      const f = (t * .45 + k * .17) % 1, fx = best[0] + (ex - best[0]) * f, fy = best[1] + (ey - best[1]) * f;
      lx.fillStyle = `rgba(221,248,231,${a})`; lx.beginPath(); lx.arc(fx, fy, 1.6, 0, Math.PI * 2); lx.fill();
      // vertex node (square) and image anchor (ring)
      lx.fillStyle = `rgba(99,212,135,${a})`; lx.fillRect(best[0] - 2.5, best[1] - 2.5, 5, 5);
      lx.strokeStyle = `rgba(99,212,135,${a})`; lx.beginPath(); lx.arc(ex, ey, 3.5, 0, Math.PI * 2); lx.stroke();
    });
  }

  let visible = true, intro = 0;
  const sA = new THREE.Vector3(), sB = new THREE.Vector3();
  const clock = new THREE.Clock();
  function frameLoop() {
    requestAnimationFrame(frameLoop);
    const dt = Math.min(.05, clock.getDelta()), T = clock.elapsedTime, y = scrollY;
    const grow = reduce ? ss(M.cA, M.cB, y) : ss(M.cA, M.cB, y);
    const sink = ss(M.oA, M.oB, y);
    const on = y < M.oB + M.vh * .2;
    if (on !== visible) { visible = on; canvas.style.visibility = on ? 'visible' : 'hidden'; lc.style.visibility = canvas.style.visibility; }
    if (!on) return;
    intro = Math.min(1, intro + dt * .7);
    sx += (px - sx) * .05; sy += (py - sy) * .05;
    turnX += (targetX - turnX) * (reduce ? 1 : .12); turnY += (targetY - turnY) * (reduce ? 1 : .12);

    /* growth: cap lets go, roots reach out, leaves unfold */
    const cap = ss(0, .35, grow);
    fruit.position.y = top.y - .01 + cap * .5; fruit.rotation.z = cap * 1.2; fruit.rotation.x = cap * .6;

    const sh = ss(.2, .75, grow);
    stem.scale.set(1, Math.max(.001, sh), 1);
    leaves.forEach(({ piv, m, y: ly }, i) => {
      const k = ss(.3 + (i > 1 ? .18 : 0), .8 + (i > 1 ? .15 : 0), grow);
      piv.position.y = ly * sh; m.scale.setScalar(Math.max(.001, k));
      piv.rotation.x = 0; m.rotation.x = -.15 - k * .95;                       // folded upright → spread
    });
    const rg = ss(.25, .95, grow);
    roots.forEach((r, i) => r.geometry.setDrawRange(0, Math.floor(ROOT_IDX * clamp(rg * 1.25 - i * .04)) - (Math.floor(ROOT_IDX * clamp(rg * 1.25 - i * .04)) % 6)));

    /* Rotate the HDR environment and sweep colored lights through the seedling's scroll journey. */
    const lit = ss(0, 1, grow * .85 + sink * .3) * (.35 + .65 * intro);
    const lightProgress = reduce ? 0 : ss(0, Math.max(M.oB, M.vh), y);
    const daylight = ss(0, .55, lightProgress), twilight = ss(.55, 1, lightProgress);
    const angle = -2.2 + lightProgress * 2.8;
    renderer.toneMappingExposure = .6 + .6 * lit;
    scene.environmentIntensity = .22 + .6 * lit;
    scene.environmentRotation.y = lightProgress * 2.8;
    key.color.copy(keyWarm).lerp(keyDay, daylight).lerp(keyCool, twilight);
    key.intensity = 1.1 + 2 * lit; key.position.set(Math.sin(angle) * 3.4, 1.5 + 2 * lit, Math.cos(angle) * 3.4);
    counter.position.set(-key.position.x, 1.8, -key.position.z);
    counter.intensity = .9 + .5 * lit;
    rim.color.copy(rimGreen).lerp(rimCool, twilight);
    rim.position.set(Math.sin(angle + 2.6) * 3.5, 1.2, Math.cos(angle + 2.6) * 3.5);
    rim.intensity = 5 - 2 * lit; fill.intensity = .1 + .6 * lit;
    bud.scale.setScalar(1 - ss(.1, .35, grow) * .6);

    /* placement: behind the hero title → onto the planet → under its horizon */
    let tx = 0, ty = 0, sc = 1;
    const bob = reduce ? 0 : Math.sin(T * .8) * .03;
    ty = bob - .02 + grow * .05;
    sc = .9 + .15 * grow;
    if (sink > 0 && frame) {
      const r = frame.getBoundingClientRect(), orb = parseFloat(getComputedStyle(frame).getPropertyValue('--orb')) || 18;
      const R = orb / 100 * Math.sqrt((r.width * r.width + r.height * r.height) / 2);
      const topY = r.top + r.height / 2 - R, h = toWorld(r.left + r.width / 2, topY);
      const stand = ss(0, .55, sink), under = ss(.5, 1, sink);
      const s2 = THREE.MathUtils.lerp(sc, .62, stand), seat = h.y + .84 * s2 - under * 1.9 * s2;   // root crown on the horizon, then down
      ty = THREE.MathUtils.lerp(ty, seat, stand); tx = THREE.MathUtils.lerp(tx, h.x, stand);
      sc = THREE.MathUtils.lerp(sc, .62, stand);
      horizon.constant = -h.y;
    } else horizon.constant = 1e3;
    plant.position.set(tx + sx * .12, ty - sy * .08, 0);
    plant.scale.setScalar(sc * (.85 + .15 * intro));

    /* turning with the scroll; the propagule leans, the seedling stands */
    const spin = (reduce ? 0 : T * .18) + y * .0032;
    plant.rotation.set(sy * .1 + turnX, spin + sx * .4 + turnY, (.22 - .2 * grow) * (1 - sink) + sx * -.05);
    updateHover(hitSeed());
    canvas.style.opacity = String(intro);
    renderer.render(scene, camera);
    // publish the propagule's screen axis (tip → collar) for the hero dot field in fx.js
    body.updateMatrixWorld(true);
    sA.set(0, -L, 0); body.localToWorld(sA).project(camera); sB.set(0, 0, 0); body.localToWorld(sB).project(camera);
    window.__nabatSeed = { ax: (sA.x + 1) / 2 * innerWidth, ay: (1 - sA.y) / 2 * innerHeight, bx: (sB.x + 1) / 2 * innerWidth, by: (1 - sB.y) / 2 * innerHeight };
    links(ss(M.wA, M.wB, y) * (1 - ss(M.wC, M.wD, y)));
  }
  frameLoop();
}
