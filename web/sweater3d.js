// The sweater: a chart drawn as knitted stitches, wrapped round a body that never fits anybody.
import * as THREE from "three";

const PX = matchMedia("(max-width: 700px)").matches ? 12 : 20, PY = Math.round(PX * 0.94), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One V-shaped stitch, once in colour and once as a height map. */
function stitch(hex, height) {
  const c = document.createElement("canvas"); c.width = PX + 4; c.height = Math.ceil(PY * 1.75);
  const g = c.getContext("2d"), w = PX, h = c.height, col = new THREE.Color(hex), shade = (k) => { const q = col.clone().multiplyScalar(k); return `rgb(${[q.r, q.g, q.b].map((v) => Math.round(255 * clamp(new THREE.Color(v, v, v).convertLinearToSRGB().r))).join()})`; };
  g.translate(2, 0);
  for (const side of [-1, 1]) {
    g.save(); g.translate(w / 2 + (side * w) / 4, h / 2); g.rotate(side * 0.42);
    const light = g.createLinearGradient(-w * 0.26, 0, w * 0.26, 0);
    if (height) { light.addColorStop(0, "#333"); light.addColorStop(0.5, "#fff"); light.addColorStop(1, "#333"); } else { light.addColorStop(0, shade(0.42)); light.addColorStop(0.45, shade(1.12)); light.addColorStop(1, shade(0.5)); }
    g.fillStyle = light; g.beginPath(); g.ellipse(0, 0, w * 0.27, h * 0.47, 0, 0, TAU); g.fill();
    if (!height) { g.strokeStyle = shade(1.5); g.globalAlpha = 0.28; g.lineWidth = PX / 18; for (const k of [-0.1, 0.03, 0.14]) { g.beginPath(); g.moveTo(w * (k - 0.06), -h * 0.36); g.quadraticCurveTo(w * (k + 0.08), 0, w * (k - 0.03), h * 0.36); g.stroke(); } }
    g.restore();
  }
  return c;
}
function knitCloth(rows, yarn) {
  const W = rows[0].length, make = () => { const c = document.createElement("canvas"); c.width = W * PX; c.height = rows.length * PY; return c; }, colour = make(), bump = make(), a = colour.getContext("2d"), b = bump.getContext("2d");
  b.fillStyle = "#111"; b.fillRect(0, 0, bump.width, bump.height);
  const tiles = new Map(), bumpTile = stitch("#ffffff", true), tile = (i) => tiles.get(i) ?? tiles.set(i, stitch(yarn[i], false)).get(i);
  // Fill the gaps with a darker version of the yarn, then lay the stitches from the top down so each tucks under the next.
  rows.forEach((r, y) => r.forEach((c, x) => { a.fillStyle = `#${new THREE.Color(yarn[c]).multiplyScalar(0.3).getHexString()}`; a.fillRect(x * PX, (rows.length - 1 - y) * PY, PX, PY); }));
  for (let y = rows.length - 1; y >= 0; y--) for (let x = 0; x < W; x++) { const px = x * PX - 2, py = (rows.length - 1 - y) * PY - PY * 0.38; a.drawImage(tile(rows[y][x]), px, py); b.drawImage(bumpTile, px, py); }
  return [colour, bump].map((c, k) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
}

const HEIGHT = 2.5, half = (v) => mix(0.98, 1.06, smooth(clamp(v / 0.6))) - 0.36 * smooth(clamp((v - 0.8) / 0.2)) - 0.03 * Math.cos(v * 9), depth = (v) => mix(0.46, 0.5, v) * (1 - 0.86 * smooth(clamp((v - 0.72) / 0.28)));
// Equal steps of u are equal lengths of cloth, so a stitch is as wide in the middle as at the sides.
const round = (() => { const n = 1440, at = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1.03 * Math.sign(c) * Math.abs(c) ** 0.72, 0.48 * Math.sign(s) * Math.abs(s) ** 0.9]; }, sum = [0]; let p = at(-Math.PI / 2); for (let i = 1; i <= n; i++) { const q = at((i / n) * TAU - Math.PI / 2); sum.push(sum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } return (u) => { const want = (u - Math.floor(u)) * sum[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (sum[m] > want) b = m; else a = m; } return (Math.floor(u) + (a + (want - sum[a]) / (sum[b] - sum[a])) / n) * TAU - Math.PI / 2; }; })();
/** A point on the body. `u` runs once round from the middle of the back, `v` from hem to shoulder. */
export function onBody(u, v, out = 0) {
  const a = round(u), c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** 0.72, z = Math.sign(s) * Math.abs(s) ** 0.9;
  const sag = 0.02 * Math.sin(a * 5 + v * 7) * (1 - v) + 0.012 * Math.sin(a * 11 - v * 13), w = half(v) + sag, d = depth(v) + sag;
  const drop = 0.34 * smooth(clamp((v - 0.72) / 0.28)) * Math.abs(x) ** 1.4, hem = 0.05 * Math.sin(a * 2 + 0.6) * (1 - v) ** 3;
  return new THREE.Vector3(x * (w + out), -HEIGHT / 2 + v * HEIGHT - drop + hem, z * (d + out));
}
/** A sheet of points made into a mesh, with u and v kept for the cloth. */
function sheet(nu, nv, at, uv = (u, v) => [u, v]) {
  const pos = [], tex = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); pos.push(p.x, p.y, p.z); tex.push(...uv(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Sweater3D {
  constructor(canvas) {
    this.canvas = canvas; this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); this.gl.setPixelRatio(Math.min(2, devicePixelRatio)); this.gl.toneMapping = THREE.NeutralToneMapping; this.gl.toneMappingExposure = 0.98; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.eye = new THREE.PerspectiveCamera(30, 1, 0.1, 40); this.eye.position.set(0, 0.12, 6.9);
    const key = new THREE.DirectionalLight("#fff1d8", 2.9); key.position.set(2.6, 3.4, 4.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.002; Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.4, bottom: -2.4 });
    const rim = new THREE.DirectionalLight("#ff6ad5", 1.5); rim.position.set(-4, 1.5, -3); const cool = new THREE.DirectionalLight("#66e0ff", 0.9); cool.position.set(-3.5, -1, 3);
    this.scene.add(key, rim, cool, new THREE.HemisphereLight("#fff6ff", "#7a4b7a", 1.05));
    this.hang = new THREE.Group(); this.scene.add(this.hang); this.turn = 0; this.spin = 0; this.sway = 0; this.lean = 0; this.leanSpeed = 0; this.last = performance.now(); this.t = 0; this.knit = 1; this.blinkers = []; this.wobblers = []; this.eyes = [];
    this.#hanger(); this.#needles(); this.#drag(); new ResizeObserver(() => this.#fit()).observe(canvas.parentElement); this.#fit(); this.gl.setAnimationLoop(() => this.#frame());
  }
  #hanger() {
    const wood = new THREE.MeshStandardMaterial({ color: "#8d5a2b", roughness: 0.45 }), wire = new THREE.MeshStandardMaterial({ color: "#d9d9e0", metalness: 1, roughness: 0.25 });
    const bar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.62, 0.78, 0], [-0.34, 1, 0], [0, 1.12, 0], [0.34, 1, 0], [0.62, 0.78, 0]].map((p) => new THREE.Vector3(...p))), 40, 0.036, 10), wood);
    const hook = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 1.2, 0], [0, 1.52, 0], [0.12, 1.66, 0], [0.03, 1.8, 0], [-0.1, 1.72, 0]].map((p) => new THREE.Vector3(...p))), 40, 0.018, 8), wire);
    this.hang.add(bar, hook);
  }
  #needles() {
    this.tools = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: "#ff5fc4", metalness: 0.3, roughness: 0.3 });
    for (const s of [-1, 1]) { const n = new THREE.Group(), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 12), steel), tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 12), steel), knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), steel); tip.position.y = 0.62; knob.position.y = -0.6; n.add(rod, tip, knob); n.userData.side = s; this.tools.add(n); }
    this.tools.visible = false; this.hang.add(this.tools);
  }
  #cloth(map, bumpMap, side = THREE.DoubleSide) {
    const m = new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 3.2, roughness: 0.95, sheen: 0.22, sheenRoughness: 0.6, sheenColor: new THREE.Color("#ffffff"), side });
    m.onBeforeCompile = (s) => { s.uniforms.uKnit = this.knitUniform; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float grown;varying float vGrown;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrown=grown;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uKnit;varying float vGrown;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(vGrown>uKnit)discard;"); };
    return m;
  }
  knitUniform = { value: 1 };
  /** Puts a new sweater on the hanger. `from` is how much of it is already there, 0 to 1, so only the new part is knitted. */
  wear({ rows: pattern, yarn, decor, bands }, from = 0) {
    // The collar and shoulders hide the top of the cloth, so a plain yoke goes up there and the newest band stays in sight.
    const last = bands.at(-1), rows = [...pattern, ...Array.from({ length: Math.round(pattern.length * 0.16) }, (_, y) => pattern[0].map((_, x) => (y % 4 === 2 && (x + (y % 8 ? 3 : 0)) % 6 === 0 ? last.main : last.ground)))];
    this.part = pattern.length / rows.length; if (from < 1) from *= this.part;
    for (const o of this.worn ?? []) { this.hang.remove(o); o.traverse((q) => { q.geometry?.dispose(); if (q.material) for (const m of [q.material].flat()) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } }); }
    this.worn = []; this.blinkers = []; this.wobblers = []; this.eyes = []; this.rows = pattern;
    const [map, bump] = knitCloth(rows, yarn), grown = (g, f) => { const uv = g.attributes.uv, a = new Float32Array(uv.count); for (let i = 0; i < uv.count; i++) a[i] = f(uv.getX(i), uv.getY(i)); g.setAttribute("grown", new THREE.BufferAttribute(a, 1)); return g; };
    const add = (o) => { this.hang.add(o); this.worn.push(o); return o; }, cloth = this.#cloth(map, bump);
    // The chart fills the front once and the back once.
    const body = new THREE.Mesh(grown(sheet(120, 90, (u, v) => onBody(u, v), (u, v) => [0.5 - 2 * (u - 0.5), v]), (_, v) => v * 0.86), cloth); body.castShadow = body.receiveShadow = true; add(body);
    const plain = (i, k) => { const two = [0, 1, 2, 3, 4, 5].map((y) => Array.from({ length: 96 }, (_, x) => (x % 4 < 2 ? i : k))); const [m, b] = knitCloth(two, yarn); m.repeat.set(1, 1); return this.#cloth(m, b); };
    // Sleeves. One is longer. It is always one of them.
    for (const s of [-1, 1]) {
      const long = s > 0 ? 1.16 : 0.94, path = new THREE.CatmullRomCurve3([[0.5, 0.6, 0], [0.92, 0.44, 0.02], [1.25, -0.14, 0.09], [1.4 + 0.05 * s, -0.88 * long, 0.2]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), wide = (t) => mix(0.29, 0.19, t ** 0.8) * (1 + 0.045 * Math.sin(t * 31)) * (0.86 + 0.14 * smooth(clamp(t / 0.16))), frames = path.computeFrenetFrames(60);
      const ring = (u, t, r) => { const k = Math.min(60, Math.round(t * 60)), p = path.getPointAt(t), a = u * TAU; return p.addScaledVector(frames.normals[k], Math.cos(a) * r).addScaledVector(frames.binormals[k], Math.sin(a) * r); };
      const sleeve = new THREE.Mesh(grown(sheet(40, 60, (u, t) => ring(u, t, wide(t)), (u, t) => [u * 0.62 * s, 0.84 - t * 0.8]), (_, v) => 0.86 + 0.1 * (1 - (v - 0.04) / 0.8)), cloth); sleeve.castShadow = sleeve.receiveShadow = true; add(sleeve);
      const cuff = new THREE.Mesh(grown(sheet(40, 8, (u, t) => ring(u, 1, 0.2 + 0.035 * Math.sin(t * Math.PI)).add(path.getTangentAt(1).multiplyScalar(t * 0.24 - 0.03)), (u, t) => [u * 0.4, t]), () => 0.96), plain(last.main, last.second)); cuff.castShadow = true; add(cuff);
    }
    const rib = (r, d, y, h, i, k, g, puff) => { const m = new THREE.Mesh(grown(sheet(80, 10, (u, t) => { const a = u * TAU, q = puff * Math.sin(t * Math.PI); return new THREE.Vector3(Math.cos(a) * (r + q), y + t * h + 0.05 * Math.sin(a) * (h > 0.2 ? 0 : -1), Math.sin(a) * (d + q)); }, (u, t) => [u, t]), () => g), plain(i, k)); m.castShadow = m.receiveShadow = true; return add(m); };
    rib(0.99, 0.47, -HEIGHT / 2 - 0.17, 0.24, bands[0].main, bands[0].second, 0.01, 0.05); rib(0.3, 0.2, 0.98, 0.17, last.main, last.second, 0.99, 0.05);
    this.#sew(decor, yarn, bands, add); this.knit = from * 0.86; if (from >= 1 || calm) this.knit = 1; this.knitUniform.value = this.knit; this.leanSpeed += 0.6;
  }
  #sew(d, yarn, bands, add) {
    const place = (o, u, v, out) => { const p = onBody(u, v, out); o.position.copy(p); o.userData.grown = v * 0.86; o.visible = false; this.sewn.push(o); add(o); return o; }; this.sewn = [];
    const facing = (o, u, v) => { const p = onBody(u, v), q = onBody(u, v, 0.2); o.lookAt(q.sub(p).add(o.position)); };
    const bulbs = ["#ff2b2b", "#34ff5e", "#ffe14a", "#4aa8ff", "#ff5fe0"], bulbShape = new THREE.SphereGeometry(0.045, 14, 12).scale(0.8, 1.35, 0.8);
    for (let i = 0; i < d.lights; i++) { const t = (i + 0.5) / d.lights, u = 0.5 + 0.23 * Math.sin(t * 15), v = 0.1 + 0.68 * t, c = bulbs[i % 5], b = place(new THREE.Mesh(bulbShape, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: 0.25 })), u, v, 0.05); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.#halo(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.setScalar(0.34); b.add(glow); this.blinkers.push({ b, glow, at: i * 0.37 }); }
    for (let i = 0; i < d.pompoms; i++) { const u = 0.5 + 0.2 * Math.cos(i * 2.4), v = 0.16 + 0.62 * ((i * 0.618) % 1), r = 0.1 + 0.03 * ((i * 7) % 3) / 2, p = place(this.#pompom(r, yarn[bands[i % bands.length].second], yarn[bands[(i + 1) % bands.length].main]), u, v, r * 0.6); this.wobblers.push({ o: p, home: p.position.clone(), v: new THREE.Vector3(), k: 60 }); }
    const gold = new THREE.MeshStandardMaterial({ color: "#ffc933", metalness: 1, roughness: 0.22, emissive: "#5a3a00", emissiveIntensity: 0.5 });
    for (let i = 0; i < d.bells; i++) { const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16), gold), slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.16), new THREE.MeshBasicMaterial({ color: "#2a1600" })); slot.position.set(0, -0.035, 0); ball.castShadow = true; g.add(ball, slot); const p = place(g, 0.3 + (0.4 * (i + 0.5)) / d.bells, 0.035, 0.09); this.wobblers.push({ o: p, home: p.position.clone(), v: new THREE.Vector3(), k: 40 }); }
    for (let i = 0; i < d.tinsel; i++) { const n = 260, base = 0.24 + (0.52 * (i + 0.5)) / d.tinsel, blade = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.018, 0.17), new THREE.MeshStandardMaterial({ color: ["#e8e8f4", "#ff4d6d", "#46e06b", "#ffcf3f"][i % 4], metalness: 1, roughness: 0.18, side: THREE.DoubleSide, emissive: "#555", emissiveIntensity: 0.35 }), n), m = new THREE.Object3D(); for (let k = 0; k < n; k++) { const t = k / n, u = 0.26 + 0.48 * t, v = base + 0.05 * Math.sin(t * Math.PI) * -1; m.position.copy(onBody(u, v, 0.05)); m.rotation.set(k * 2.1, k * 1.3, k * 3.7); m.updateMatrix(); blade.setMatrixAt(k, m.matrix); } blade.userData.grown = base * 0.86; blade.visible = false; this.sewn.push(blade); add(blade); }
    for (let i = 0; i < d.eyes; i++) { const u = 0.5 + (i % 2 ? 0.075 : -0.075) + (i > 1 ? (i > 3 ? 0.14 : -0.14) : 0), v = i > 1 ? 0.3 : 0.6, g = new THREE.Group(), r = i > 1 ? 0.11 : 0.15; const white = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16).scale(1, 1, 0.45), new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: 0.1, clearcoat: 1 })), black = new THREE.Mesh(new THREE.CircleGeometry(r * 0.48, 24), new THREE.MeshBasicMaterial({ color: "#111" })); white.castShadow = true; black.position.z = r * 0.47; g.add(white, black); place(g, u, v, 0.05); facing(g, u, v); this.eyes.push({ black, r, x: 0, y: -1, vx: 0, vy: 0 }); }
    if (d.carrot) { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.62, 18, 8), new THREE.MeshStandardMaterial({ color: "#ff7a1a", roughness: 0.7 })); c.rotation.x = Math.PI / 2; c.position.z = 0.3; c.castShadow = true; g.add(c); place(g, 0.5, 0.5, 0.02); }
  }
  #halo() { if (this.halo) return this.halo; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.3, "rgba(255,255,255,.28)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (this.halo = new THREE.CanvasTexture(c)); }
  #pompom(r, a, b) {
    const n = 420, m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.008, r * 0.5, 2, 5).translate(0, r * 0.72, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), n), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Vector3(), ca = new THREE.Color(a), cb = new THREE.Color(b);
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, k = Math.sqrt(1 - y * y), t = i * 2.39996; q.set(Math.cos(t) * k, y, Math.sin(t) * k); o.quaternion.setFromUnitVectors(up, q); o.scale.setScalar(0.92 + 0.16 * Math.sin(i * 12.9)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, (Math.floor(t * 0.7) % 2 ? ca : cb).clone().multiplyScalar(0.8 + 0.3 * Math.abs(Math.sin(i)))); }
    m.castShadow = true; return m;
  }
  #drag() {
    let at = null; const c = this.canvas; c.style.touchAction = "pan-y";
    c.addEventListener("pointerdown", (e) => { at = e.clientX; c.setPointerCapture(e.pointerId); this.spin = 0; }); c.addEventListener("pointermove", (e) => { if (at === null) return; const d = (e.clientX - at) * 0.011; this.turn += d; this.spin = d * 60; this.leanSpeed += d * 0.9; at = e.clientX; }); for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => (at = null));
    c.tabIndex = 0; c.addEventListener("keydown", (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { this.spin = k * 2.4; e.preventDefault(); } }); this.held = () => at !== null;
  }
  #fit() { const { clientWidth: w, clientHeight: h } = this.canvas.parentElement; if (!w || !h) return; this.gl.setSize(w, h, false); this.eye.aspect = w / h; this.eye.position.z = Math.max(6.9, 6.7 / (w / h)); this.eye.updateProjectionMatrix(); }
  /** Rows on show right now, for the counter. */
  get done() { return Math.round(clamp(this.knit / 0.86 / (this.part ?? 1)) * (this.rows?.length ?? 0)); }
  #frame() {
    const at = performance.now(), dt = Math.min(0.05, (at - this.last) / 1000), t = (this.t += dt); this.last = at;
    if (this.knit < 1) { this.knit = Math.min(1, this.knit + dt * (this.knit < 0.86 ? 0.15 : 0.12)); this.knitUniform.value = this.knit; this.onknit?.(this.done); }
    if (!this.held()) { this.turn += this.spin * dt; this.spin *= Math.exp(-dt * 1.6); if (Math.abs(this.spin) < 0.05 && this.knit >= 1 && !calm) this.turn += (0.42 * Math.sin(t * 0.32) - Math.atan2(Math.sin(this.turn), Math.cos(this.turn))) * dt * 0.5; }
    this.leanSpeed += (-this.lean * 22 - this.leanSpeed * 1.7) * dt; this.lean += this.leanSpeed * dt; this.hang.rotation.set(0, this.turn, this.lean * 0.12); this.hang.position.set(0, -0.12, 0);
    for (const o of this.sewn ?? []) { if (!o.visible && this.knit >= 1) { o.visible = true; o.userData.pop = 0; } if (o.userData.pop < 1) { o.userData.pop = Math.min(1, o.userData.pop + dt * 2.4); const p = o.userData.pop - 1; o.scale.setScalar(Math.max(0.001, 1 + 2.7 * p ** 3 + 1.7 * p ** 2)); } }
    for (const { b, glow, at: when } of this.blinkers) { const on = calm ? 1 : smooth(clamp(0.5 + 1.4 * Math.sin((t * 0.9 + when) * TAU * 0.5))); b.material.emissiveIntensity = 0.35 + 2.4 * on; glow.material.opacity = 0.12 + 0.75 * on; }
    for (const w of this.wobblers) { const push = w.home.clone().sub(w.o.position).multiplyScalar(w.k); w.v.addScaledVector(push, dt); w.v.x += -(this.spin * 0.9 + this.leanSpeed * 1.4) * dt * 3; w.v.multiplyScalar(Math.exp(-dt * 3.2)); w.o.position.addScaledVector(w.v, dt); }
    for (const e of this.eyes) { e.vx += -(this.spin * 2.2 + this.leanSpeed * 5) * dt * 6; e.vy -= 14 * dt; e.vx *= Math.exp(-dt * 2); e.vy *= Math.exp(-dt * 2); e.x += e.vx * dt; e.y += e.vy * dt; const l = Math.hypot(e.x, e.y); if (l > 1) { e.x /= l; e.y /= l; const n = e.vx * e.x + e.vy * e.y; e.vx -= 1.5 * n * e.x; e.vy -= 1.5 * n * e.y; } e.black.position.x = e.x * e.r * 0.46; e.black.position.y = e.y * e.r * 0.46; }
    this.tools.visible = this.knit < 0.86; if (this.tools.visible) { const v = this.knit / 0.86, x = 0.5 + 0.2 * Math.sin(t * 2.3), p = onBody(x, v, 0.12); this.tools.position.copy(p); for (const n of this.tools.children) { const s = n.userData.side, k = Math.sin(t * 17 + s); n.position.set(s * 0.3, -0.18 + 0.03 * k, 0.12 + 0.03 * s); n.rotation.set(0.2, 0, s * (0.75 + 0.13 * k)); } }
    this.gl.render(this.scene, this.eye);
  }
}
