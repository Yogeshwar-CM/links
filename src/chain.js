import {
  WebGLRenderer, Scene, OrthographicCamera, DirectionalLight, Color, Group, Mesh, InstancedMesh,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, PlaneGeometry, BoxGeometry,
  TubeGeometry, TorusGeometry, ExtrudeGeometry, Shape, Curve, Vector3, Matrix4, Quaternion, CanvasTexture,
  PMREMGenerator, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, BackSide, DoubleSide,
} from "three";

/* One steel link: a tube that follows a stadium shape. */
class Stadium extends Curve {
  constructor(s, r) { super(); this.s = s; this.r = r; }
  getPoint(t, o = new Vector3()) {
    const { s, r } = this, arc = Math.PI * r, total = 2 * s + 2 * arc;
    let d = t * total;
    if (d < s) return o.set(r, -s / 2 + d, 0);
    d -= s;
    if (d < arc) { const a = d / r; return o.set(Math.cos(a) * r, s / 2 + Math.sin(a) * r, 0); }
    d -= arc;
    if (d < s) return o.set(-r, s / 2 - d, 0);
    d -= s;
    const a = Math.PI + d / r;
    return o.set(Math.cos(a) * r, -s / 2 + Math.sin(a) * r, 0);
  }
}
class Shackle extends Curve {
  constructor(w, h) { super(); this.w = w; this.h = h; }
  getPoint(t, o = new Vector3()) {
    const { w, h } = this, arc = Math.PI * w, total = 2 * h + arc;
    let d = t * total;
    if (d < h) return o.set(-w, d, 0);
    d -= h;
    if (d < arc) { const a = Math.PI - d / w; return o.set(Math.cos(a) * w, h + Math.sin(a) * w, 0); }
    d -= arc;
    return o.set(w, h - d, 0);
  }
}

function roundedRect(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/* A small photo studio for the metal to reflect: dark room, bright panels, warm floor. */
function studio(renderer, warm) {
  const sc = new Scene();
  sc.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: 0x17120f, side: BackSide })));
  const panel = (w, h, x, y, z, k, col = 0xffffff) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(col).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(9, 3.2, -3, 8, 5, 9);
  panel(2, 9, -9, 1, 4, 5);
  panel(1.2, 8, 8, 2, 6, 7);
  panel(5, 1.2, 3, 3, 9, 5);
  panel(18, 9, 0, -9, 3, 1.5, warm);
  const p = new PMREMGenerator(renderer), t = p.fromScene(sc, 0.015).texture;
  p.dispose();
  return t;
}

const G = 2900, DT = 1 / 120;

export function create(canvas, { handle, rect, still = false, dpr = Math.min(devicePixelRatio || 1, 2), onReady }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!still });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = studio(renderer, 0xff5a1f);
  const cam = new OrthographicCamera(0, 1, 0, -1, 1, 1200);
  cam.position.z = 600;
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  const ground = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.29, depthWrite: false }));
  ground.receiveShadow = true; scene.add(ground);
  // An invisible card the size of the list, so the ends of the chain vanish behind it.
  const card = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ colorWrite: false }));
  card.renderOrder = -1; scene.add(card);

  const steel = new MeshStandardMaterial({ color: 0xe9ebee, metalness: 1, roughness: 0.17 });
  const lock = new Group(), shackle = new Group(), bodyG = new Group();
  lock.add(shackle, bodyG); scene.add(lock);

  let W = 0, H = 0, S = 1, box = null, links = null, strands = [], raf = 0, last = 0, acc = 0, quiet = 0, dead = false;
  let phase = "held", tOpen = 0, pop = 0, onSnap = null, onGone = null, gone = false;
  const C = { x: 0, y: 0, px: 0, py: 0 };           // where the padlock hangs
  const swing = { a: 0, v: 0, tilt: 0 };
  const mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0 };

  const LW = 11.5, LS = 21, LR = 5.4;               // link: half width, straight part, wire
  let pitch = 30;

  function buildLock() {
    const body = new Mesh(
      new ExtrudeGeometry(roundedRect(112, 92, 17), { depth: 26, bevelEnabled: true, bevelThickness: 7, bevelSize: 7, bevelSegments: 6, curveSegments: 20 }),
      new MeshPhysicalMaterial({ color: 0x1d1713, roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }));
    body.position.z = -13; body.castShadow = true;
    const c = document.createElement("canvas"); c.width = 1008; c.height = 828;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    let size = 190; const txt = "@" + handle;
    const font = () => { g.font = `900 ${size}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`; };
    font(); while (g.measureText(txt).width > 860) { size -= 4; font(); }
    g.fillText(txt, 504, 728);
    g.fillStyle = "#000";
    g.beginPath(); g.arc(504, 300, 74, 0, 7); g.fill();
    g.beginPath(); g.moveTo(478, 330); g.lineTo(530, 330); g.lineTo(552, 474); g.lineTo(456, 474); g.fill();
    const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
    const label = new Mesh(new PlaneGeometry(112, 92), new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    label.position.z = 20.4;
    const ring = new Mesh(new TorusGeometry(21, 3.4, 16, 48), steel);
    ring.position.set(0, 7, 20);
    const plate = new Mesh(new PlaneGeometry(1, 1), steel); plate.visible = false;
    bodyG.add(body, label, ring, plate);
    bodyG.position.y = -96;
    const bar = new Mesh(new TubeGeometry(new Shackle(33, 50), 64, 8.6, 18, false), steel);
    bar.castShadow = true;
    shackle.add(bar); shackle.position.y = -73;
  }

  function layout() {
    const r = rect();
    W = r.width; H = r.height; box = r.card;
    S = Math.max(0.72, Math.min(1, box.w / 520));
    pitch = (LS + 2 * LW - 2 * LR) * S;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    cam.right = W; cam.bottom = -H; cam.updateProjectionMatrix();
    ground.scale.set(W * 1.2, H * 1.2, 1); ground.position.set(W / 2, -H / 2, 0);
    card.scale.set(box.w, box.h, 1); card.position.set(box.x + box.w / 2, -(box.y + box.h / 2), 0);
    const cx = box.x + box.w / 2, cy = -(box.y + box.h / 2);
    sun.position.set(cx - 190, cy + 330, 420); sun.target.position.set(cx, cy, 0);
    const sc = sun.shadow.camera, half = Math.max(box.w, box.h) * 0.5 + 230;
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 10; sc.far = 1400; sc.updateProjectionMatrix();

    C.x = C.px = box.x + box.w / 2; C.y = C.py = box.y + box.h * 0.43;
    const y1 = box.y + Math.min(118, box.h * 0.2), y2 = box.y + box.h - Math.min(56, box.h * 0.1);
    const L = box.x, R = box.x + box.w;
    strands = [
      strand([L, y1, -1], [R, y2, 1], 0),
      strand([R, y1, 1], [L, y2, -1], 1),
    ];
    const count = strands.reduce((n, s) => n + s.n.length - 1, 0);
    if (links) { scene.remove(links); links.geometry.dispose(); links.dispose(); }
    links = new InstancedMesh(new TubeGeometry(new Stadium(LS, LW), 56, LR, 14, true), steel, count);
    links.castShadow = links.receiveShadow = true; links.frustumCulled = false;
    scene.add(links);
    lock.scale.setScalar(S * 1.2);
  }

  function strand(a, b, k) {
    const mid = { x: C.x, y: C.y }, pts = [];
    const leg = (p, side) => {                      // from the card edge to the padlock
      const ex = p[0] + side * 11 * S, dx = mid.x - ex, dy = mid.y - p[1];
      const n = Math.max(3, Math.ceil(Math.hypot(dx, dy) * 1.02 / pitch)), out = [];
      out.push({ x: ex - side * pitch * 0.9, y: p[1] - 5, z: -58 * S, pin: true });
      for (let i = 0; i < n; i++) out.push({ x: ex + dx * i / n, y: p[1] + dy * i / n - (still ? 0 : Math.sin(Math.PI * i / n) * 46), z: i ? 17 * S : -12 * S, pin: i === 0 });
      return out;
    };
    const l = leg(a, a[2]), r = leg(b, b[2]).reverse();
    pts.push(...l, { x: mid.x, y: mid.y, z: (16 + k * 9) * S, hub: true }, ...r);
    pts.forEach((p) => { p.px = p.x; p.py = p.y; p.pz = p.z; });
    return { n: pts, c: l.length, cut: false, k };
  }

  function step() {
    const g = G * S * DT * DT;
    for (const s of strands) {
      for (const p of s.n) {
        if (p.pin || (p.hub && phase !== "falling")) continue;
        const damp = phase === "falling" ? 0.999 : 0.988;
        let vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
        const mx = p.x - mouse.x, my = p.y - mouse.y, d = Math.hypot(mx, my), reach = 62;
        if (d < reach) { const f = (1 - d / reach) * 0.16; vx += mouse.vx * f; vy += mouse.vy * f; }
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
      }
    }
    if (phase !== "falling") {                       // the hub is a heavy point both chains share
      const vx = (C.x - C.px) * 0.985, vy = (C.y - C.py) * 0.985; C.px = C.x; C.py = C.y; C.x += vx; C.y += vy + g;
    }
    for (let it = 0; it < 16; it++) {
      for (const s of strands) {
        const N = s.n;
        for (let i = 0; i < N.length - 1; i++) {
          if (s.cut && i === s.c) continue;
          const a = N[i], b = N[i + 1];
          if (a.pin && b.pin) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4;
          if (d <= pitch && phase !== "falling") { if (d > pitch * 0.72) continue; }
          const target = d > pitch ? pitch : pitch * (phase === "falling" ? 1 : 0.72);
          const wa = a.pin ? 0 : a.hub && phase !== "falling" ? 0.12 : 1, wb = b.pin ? 0 : b.hub && phase !== "falling" ? 0.12 : 1;
          const f = (d - target) / d / (wa + wb);
          a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
        }
        if (phase !== "falling") { const h = N[s.c]; const mx = (h.x - C.x) * 0.5, my = (h.y - C.y) * 0.5; C.x += mx; C.y += my; h.x = C.x; h.y = C.y; }
      }
    }
    if (phase !== "falling") for (const s of strands) { s.n[s.c].x = C.x; s.n[s.c].y = C.y; }
    // the padlock swings under the hub
    const ax = (C.x - C.px) / DT, len = 115 * S;
    const mx = mouse.x - C.x, my = mouse.y - (C.y + len);
    if (phase !== "falling") {
      if (Math.abs(mx) < 88 * S && Math.abs(my) < 76 * S) swing.v += mouse.vx * 0.012;
      swing.v += (-Math.sin(swing.a) * G / 260 - swing.v * 2.4 - ax * 0.012) * DT;
    } else {
      const vx = C.x - C.px, vy = C.y - C.py; C.px = C.x; C.py = C.y; C.x += vx; C.y += vy + g;
    }
    swing.a += swing.v * DT;
    mouse.vx *= 0.9; mouse.vy *= 0.9;
  }

  const m4 = new Matrix4(), pos = new Vector3(), q = new Quaternion(), q2 = new Quaternion(), dir = new Vector3(), up = new Vector3(0, 1, 0), scl = new Vector3();
  function draw() {
    let k = 0;
    scl.setScalar(S);
    for (const s of strands) {
      const N = s.n;
      for (let i = 0; i < N.length - 1; i++, k++) {
        const a = N[i], b = N[i + 1];
        if (s.cut && i === s.c) { m4.makeScale(0, 0, 0); links.setMatrixAt(k, m4); continue; }
        pos.set((a.x + b.x) / 2, -(a.y + b.y) / 2, (a.z + b.z) / 2);
        dir.set(b.x - a.x, a.y - b.y, b.z - a.z).normalize();
        q.setFromUnitVectors(up, dir);
        q2.setFromAxisAngle(up, (i % 2 ? Math.PI / 2 : 0) + 0.62 + Math.sin(i * 0.7 + s.k) * 0.16 + (s.roll || 0) * i);
        m4.compose(pos, q.multiply(q2), scl); links.setMatrixAt(k, m4);
      }
    }
    links.instanceMatrix.needsUpdate = true;
    lock.position.set(C.x, -C.y, 34 * S);
    lock.rotation.set(-0.05, swing.tilt + swing.v * 0.05, swing.a);
    shackle.position.y = -73 + pop * 24;
    shackle.rotation.y = pop * 0.75;
    renderer.render(scene, cam);
  }

  function energy() {
    let e = Math.abs(swing.v) * 6 + Math.abs(C.x - C.px) + Math.abs(C.y - C.py);
    for (const s of strands) for (const p of s.n) if (!p.pin) e = Math.max(e, (Math.abs(p.x - p.px) + Math.abs(p.y - p.py)) * 1.0);
    return e;
  }

  function frame(t) {
    raf = 0; if (dead) return;
    const dt = Math.min(0.034, (t - last) / 1000 || 0.016); last = t; acc += dt;
    if (phase === "opening" || phase === "falling") sequence(dt);
    const tx = Math.max(-0.42, Math.min(0.42, (mouse.x - C.x) / 1500));
    const wantTilt = mouse.x > -999 ? tx : 0; swing.tilt += (wantTilt - swing.tilt) * Math.min(1, dt * 7);
    while (acc >= DT) { step(); acc -= DT; }
    draw();
    quiet = energy() < 0.06 && Math.abs(wantTilt - swing.tilt) < 0.002 ? quiet + 1 : 0;
    if (!gone && (phase !== "held" || quiet < 24)) wake();
  }
  function wake() { if (!raf && !dead && !gone) { raf = requestAnimationFrame(frame); } }
  function kick() { if (!raf) { last = performance.now(); quiet = 0; } wake(); }

  function sequence(dt) {
    tOpen += dt;
    const u = Math.min(1, tOpen / 0.16); pop = 1 - Math.pow(1 - u, 3);
    if (phase === "opening" && tOpen > 0.3) {
      phase = "falling";
      const sc = sun.shadow.camera, far = sc.right * 1.75; sc.left = sc.bottom = -far; sc.right = sc.top = far; sc.updateProjectionMatrix();
      strands.forEach((s) => {
        s.cut = true; s.roll = 0;
        s.n.forEach((p, i) => { p.z = 40 * S; const near = Math.max(0, 1 - Math.abs(i - s.c) / 5); p.px -= (i <= s.c ? -1 : 1) * near * 4 * S; p.py += near * 5 * S; });
        // keep the hidden ends in front once they let go
      });
      swing.v = 2.6; C.px = C.x - 0.7; C.py = C.y + 3.2 * S;
      if (onSnap) onSnap({ x: C.x, y: C.y + 112 * S });
    }
    if (phase === "falling") {
      const when = [0.52, 0.66, 0.74, 0.86];
      strands.forEach((s, k) => [0, 1].forEach((e) => {
        if (tOpen > when[k * 2 + e]) { const N = s.n, ends = e ? N.slice(-2) : N.slice(0, 2); ends.forEach((p) => { if (p.pin) { p.pin = false; p.px = p.x + (e ? -1 : 1) * 0.6; p.py = p.y; } }); }
      }));
      const low = Math.min(C.y - 60, ...strands.flatMap((s) => s.n.map((p) => p.y)));
      if (low > H + 60 || tOpen > 3.2) { gone = true; renderer.clear(); if (onGone) onGone(); }
    }
  }

  buildLock(); layout();
  if (still) { for (let i = 0; i < 900; i++) step(); }
  draw(); canvas.classList.add("in"); if (!still) kick(); if (onReady) onReady();

  return {
    move(x, y) { if (phase !== "held" || still) return; if (mouse.x > -999) { mouse.vx = Math.max(-16, Math.min(16, x - mouse.x)) * 0.5; mouse.vy = Math.max(-16, Math.min(16, y - mouse.y)) * 0.5; } mouse.x = x; mouse.y = y; kick(); },
    leave() { mouse.x = mouse.y = -1e4; if (!still) kick(); },
    rattle() {
      if (phase !== "held" || still) return;
      swing.v += (Math.random() < 0.5 ? -1 : 1) * 4.2; C.py += 5 * S;
      strands.forEach((s) => s.n.forEach((p) => { if (!p.pin) { p.px += (Math.random() - 0.5) * 7; p.py += Math.random() * 6; } }));
      kick();
    },
    open(cb = {}) { if (phase !== "held") return; onSnap = cb.snap; onGone = cb.gone; phase = "opening"; tOpen = 0; C.py = C.y + 2.5; mouse.x = mouse.y = -1e4; kick(); },
    resize() { if (phase !== "held") return; layout(); for (let i = 0; i < 400; i++) step(); draw(); },
    busy: () => !!raf,
    destroy() { dead = true; cancelAnimationFrame(raf); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
