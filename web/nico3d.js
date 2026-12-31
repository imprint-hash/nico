// Nico himself, built from simple shapes. x and y follow the drawing in art/face-a.png.
import * as THREE from 'three';
const at = (px, py, z = 0) => new THREE.Vector3((px - 680) / 200, (700 - py) / 200, z);

function fuzz() { // a soft felt-like surface
  const n = 256, d = new Uint8Array(n * n * 4); let s = 7;
  for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; const v = 110 + (s % 90); d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function createNico() {
  const felt = fuzz();
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...o });
  const M = {
    skin: mat('#f0ab86', { roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: 0.5 }),
    ear: mat('#e88870'), nose: mat('#e4606a', { roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    wool: mat('#e9e3dc', { roughness: 0.95, bumpMap: felt, bumpScale: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') }),
    red: mat('#a50d13', { roughness: 0.85, bumpMap: felt, bumpScale: 0.6, sheen: 0.25, sheenColor: new THREE.Color('#ff5a4a') }),
    eye: mat('#ffffff', { roughness: 0.12, clearcoat: 1 }), iris: mat('#24120c', { roughness: 0.08, clearcoat: 1 }), spark: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    brow: mat('#4a3228', { roughness: 0.7 }), fake: mat('#1d1d20', { roughness: 0.6 }), tape: mat('#e9c75a', { roughness: 0.5, transparent: true, opacity: 0.94, side: THREE.DoubleSide }),
    mouth: mat('#5a0f14', { roughness: 0.8 }), tongue: mat('#d8606a', { roughness: 0.35 }), tooth: mat('#fffdf6', { roughness: 0.2, clearcoat: 0.6 })
  };
  const root = new THREE.Group(), head = new THREE.Group(); root.add(head);
  const ball = (m, p, sx, sy = sx, sz = sx, to = head) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), m); b.position.copy(p); b.scale.set(sx, sy, sz); b.castShadow = b.receiveShadow = true; to.add(b); return b; };
  // A tube that can be fat in one place and thin in another.
  const sausage = (m, pts, radius, to = head, flat = 1) => {
    const c = new THREE.CatmullRomCurve3(pts), N = 110, R = 32, g = new THREE.TubeGeometry(c, N, 1, R, false), pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const o = c.getPointAt(i / N), r = Math.max(radius(i / N), 0.001); for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(pos, k).sub(o).multiplyScalar(r); v.z *= flat; pos.setXYZ(k, o.x + v.x, o.y + v.y, o.z + v.z); } }
    g.computeVertexNormals(); const t = new THREE.Mesh(g, m); t.castShadow = t.receiveShadow = true; to.add(t); return t;
  };
  const pill = t => Math.max(0, Math.sin(Math.PI * t)) ** 0.45;

  // Head: an egg, narrower at the top.
  const eg = new THREE.SphereGeometry(1, 96, 72), ep = eg.attributes.position;
  for (let i = 0; i < ep.count; i++) { const y = ep.getY(i), k = 1 - 0.1 * y - 0.03 * y * y; ep.setXYZ(i, ep.getX(i) * k, y, ep.getZ(i) * k); }
  // Puff the cheeks out of the egg itself and paint them, so there is no seam.
  const tint = new Float32Array(ep.count * 3), base = new THREE.Color('#f0ab86'), pink = new THREE.Color('#ea7a68'), mix = new THREE.Color(), size = new THREE.Vector3(1.62, 2.2, 1.4), mid = new THREE.Vector3(0, 0.45, 0), v = new THREE.Vector3();
  const cheeks = [[at(468, 530, 1.05), 0.34], [at(905, 490, 1.05), 0.26]];
  for (let i = 0; i < ep.count; i++) {
    v.fromBufferAttribute(ep, i).multiply(size).add(mid); let glow = 0;
    for (const [c, up] of cheeks) { const g = Math.exp(-v.distanceToSquared(c) / 0.24); glow += g; v.add(v.clone().sub(mid).setY(0).normalize().multiplyScalar(g * up)); }
    ep.setXYZ(i, v.x, v.y, v.z); mix.copy(base).lerp(pink, Math.min(1, glow)); tint.set([mix.r, mix.g, mix.b], i * 3);
  }
  eg.setAttribute('color', new THREE.BufferAttribute(tint, 3)); eg.computeVertexNormals();
  const egg = new THREE.Mesh(eg, mat('#ffffff', { vertexColors: true, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: 0.5 })); egg.castShadow = egg.receiveShadow = true; head.add(egg);
  for (const [x, y, r, s] of [[292, 555, 0.2, -1], [1042, 490, -0.2, 1]]) {
    const e = new THREE.Group(); e.position.copy(at(x, y, -0.15)); e.rotation.set(0, s * -0.25, r); head.add(e);
    ball(M.skin, new THREE.Vector3(0, 0, -0.06), 0.4, 0.5, 0.16, e);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.12, 24, 64), M.ear); rim.scale.set(1, 1.28, 1); rim.castShadow = true; e.add(rim); ball(M.ear, new THREE.Vector3(0, 0, 0.0), 0.3, 0.4, 0.09, e);
  }
  // Eyes that look in slightly different directions, even when he is trying hard.
  const eyes = [[566, 392, 0.44, 0.5, 0.1], [798, 388, 0.385, 0.33, -0.1]].map(([x, y, w, h, stray]) => {
    const e = new THREE.Group(); e.position.copy(at(x, y, 0.93)); head.add(e); const white = ball(M.eye, new THREE.Vector3(), w, h, 0.4, e);
    const p = new THREE.Group(); e.add(p); ball(M.iris, new THREE.Vector3(), 0.135, 0.165, 0.05, p); ball(M.spark, new THREE.Vector3(0.045, 0.06, 0.045), 0.035, 0.035, 0.02, p);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.skin); lid.scale.set(w * 1.06, h * 1.06, 0.43); lid.rotation.x = -1.2; e.add(lid);
    return { e, p, w, h, stray, lid, white };
  });
  const browL = new THREE.Group(), browR = new THREE.Group(); head.add(browL, browR);
  sausage(M.brow, [at(492, 300, 0.9), at(510, 228, 0.88), at(560, 188, 0.86), at(622, 226, 1.0)], t => 0.17 * pill(t) * (0.55 + 0.55 * t), browL);
  sausage(M.brow, [at(735, 262, 1.2), at(780, 286, 1.22), at(850, 292, 1.05)], t => 0.11 * pill(t) * (1.15 - 0.4 * t), browR);
  const nose = ball(M.nose, at(694, 545, 1.62), 0.8, 0.62, 0.62);

  // Beard: a pile of clouds.
  const beard = new THREE.Group(); head.add(beard);
  for (const [x, y, z, r, q] of [[680, 985, 0.62, 1.42, 1.16], [390, 850, 0.42, 0.68, 0.72], [1000, 850, 0.42, 0.74, 0.8], [325, 700, 0.2, 0.44], [1040, 680, 0.15, 0.46], [350, 960, 0.05, 0.72, 0.62], [1040, 930, 0.0, 0.62, 0.7], [365, 585, 0.05, 0.3], [1000, 560, 0.05, 0.28], [985, 1050, 0.2, 0.42], [520, 735, 0.85, 0.66], [850, 735, 0.85, 0.66], [420, 660, 0.6, 0.5], [950, 640, 0.6, 0.45]]) ball(M.wool, at(x, y, z), r, q ?? r, r * 0.95, beard);
  sausage(M.wool, [at(610, 610, 1.42), at(520, 625, 1.36), at(430, 660, 1.05)], t => 0.36 * pill(t) * (0.65 + 0.4 * t));
  sausage(M.wool, [at(770, 610, 1.42), at(850, 610, 1.36), at(935, 570, 1.02)], t => 0.36 * pill(t) * (0.7 + 0.25 * t));

  // Mouth: flat on top, round below, one tooth.
  const jaw = new THREE.Group(); jaw.position.copy(at(682, 690, 1.62)); head.add(jaw);
  const cut = new THREE.Shape(); cut.moveTo(-0.62, 0.12); cut.quadraticCurveTo(0, -0.12, 0.62, -0.02); cut.bezierCurveTo(0.52, -0.95, -0.55, -0.95, -0.62, 0.12);
  const hole = new THREE.Mesh(new THREE.ExtrudeGeometry(cut, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 6, curveSegments: 40 }), M.mouth); jaw.add(hole);
  const tongue = ball(M.tongue, new THREE.Vector3(0, -0.52, 0.12), 0.33, 0.17, 0.1, jaw);
  const box = new THREE.Shape(); box.moveTo(-0.2, 0.05); box.lineTo(0.24, 0.02); box.lineTo(0.2, -0.32); box.quadraticCurveTo(0, -0.4, -0.23, -0.32); box.closePath();
  const tooth = new THREE.Mesh(new THREE.ExtrudeGeometry(box, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 8 }), M.tooth); tooth.position.set(0, -0.05, 0.16); tooth.castShadow = true; head.add(tooth); tooth.position.add(jaw.position);

  // The disguise.
  const fake = new THREE.Group(); fake.position.copy(at(832, 655, 1.86)); head.add(fake); const P = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  sausage(M.fake, [P(0, 0.02, 0.02), P(-0.32, -0.12, 0.02), P(-0.74, -0.16, 0.02)], t => 0.17 * pill(t) * (0.7 + 0.45 * t), fake, 0.6);
  sausage(M.fake, [P(-0.02, 0.02, 0.02), P(0.34, -0.03, -0.1), P(0.62, -0.02, -0.26), P(0.76, 0.2, -0.36)], t => 0.17 * (1 - t * 0.85) * Math.min(1, Math.sqrt(t * 14)), fake, 0.6);
  const strip = new THREE.PlaneGeometry(0.25, 0.72, 6, 24), sp = strip.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i); sp.setZ(i, 0.17 - y * y * 0.75 + 0.012 * Math.sin(y * 31 + sp.getX(i) * 9)); }
  strip.computeVertexNormals(); const tape = new THREE.Mesh(strip, M.tape); tape.position.set(0.27, 0.1, 0); tape.rotation.z = -0.18; tape.castShadow = true; fake.add(tape);

  // A hat that does not fit.
  const hat = new THREE.Group(); hat.position.copy(at(775, 178, -0.05)); hat.rotation.z = -0.42; head.add(hat);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.2, 32, 80), M.wool); brim.rotation.x = Math.PI / 2; brim.scale.set(1.05, 1.05, 1.15); brim.castShadow = true; hat.add(brim);
  const flop = new THREE.Group(); hat.add(flop);
  sausage(M.red, [P(0, -0.05, 0), P(0.02, 0.42, 0), P(0.3, 0.78, 0), P(0.72, 0.62, 0.03), P(0.95, 0.12, 0.06)], t => 0.55 * (1 - t) ** 0.75 + 0.07, flop); ball(M.wool, P(1.0, -0.06, 0.07), 0.32, 0.32, 0.32, flop);

  // Coat and collar stay still while the head moves.
  ball(M.red, new THREE.Vector3(0, -4.35, -0.6), 3.4, 2.5, 1.7, root);
  for (const s of [-1, 1]) ball(M.red, new THREE.Vector3(s * 2.85, -3.7, -0.5), 1.05, 1.9, 1.15, root).rotation.z = s * 0.32;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.52, 40, 120), M.wool); collar.position.set(0, -2.3, -0.35); collar.rotation.x = Math.PI / 2 + 0.4; collar.scale.set(1.08, 0.78, 1); collar.castShadow = collar.receiveShadow = true; root.add(collar);

  const look = { x: 0, y: 0 }, now = { x: 0, y: 0 }; let level = 0, open = 0.75, blink = 2;
  return { root, head,
    lookAt(x, y) { look.x = x; look.y = y; },
    talk(l) { level = l; }, // 0 silent, 1 loud; null puts the grin back
    update(t, dt) {
      const k = 1 - Math.exp(-dt * 7); now.x += (look.x - now.x) * k; now.y += (look.y - now.y) * k;
      head.rotation.y = now.x * 0.28 + Math.sin(t * 0.7) * 0.025; head.rotation.x = -now.y * 0.14 + Math.sin(t * 1.1) * 0.012; head.rotation.z = Math.sin(t * 0.9) * 0.02; head.position.y = Math.sin(t * 1.6) * 0.025;
      const want = level == null || level === 0 ? 0.82 : 0.35 + level * 0.85; open += (want - open) * (1 - Math.exp(-dt * 22)); jaw.scale.y = open; tongue.scale.y = 0.17 / Math.max(0.6, open);
      if (t > blink + 0.16) blink = t + 1.6 + Math.random() * 3.2; const shut = t > blink ? Math.sin(((t - blink) / 0.16) * Math.PI) : 0;
      for (const [i, e] of eyes.entries()) {
        const x = Math.max(-1, Math.min(1, now.x * 0.6 + (i ? -0.42 : 0.42) + e.stray)) * e.w * 0.52, y = Math.max(-1, Math.min(1, now.y * 0.7)) * e.h * 0.45;
        e.p.position.set(x, y, 0.4 * Math.sqrt(Math.max(0, 1 - (x / e.w) ** 2 - (y / e.h) ** 2)) - 0.01); e.lid.rotation.x = -1.25 + shut * 2.3;
      }
      browL.position.y = Math.sin(t * 1.3) * 0.03 + (level || 0) * 0.12; browR.position.y = -(level || 0) * 0.05; fake.rotation.z = 0.02 + Math.sin(t * 2.1) * 0.02 - (level || 0) * 0.1; flop.rotation.z = Math.sin(t * 1.5) * 0.04 - now.x * 0.08; nose.scale.set(0.8 + (level || 0) * 0.02, 0.62, 0.62);
    } };
}
