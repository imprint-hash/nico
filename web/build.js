// Turns Nico's list of shapes into real 3D toys.
import * as THREE from '/vendor/three.module.js';
import { RoundedBoxGeometry } from '/vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from '/vendor/RoomEnvironment.js';
export { THREE };
const LOOK = { matte: { roughness: 0.62 }, shiny: { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.2 }, gold: { metalness: 1, roughness: 0.24 }, metal: { metalness: 0.9, roughness: 0.3 }, wool: { roughness: 1, sheen: 1, sheenRoughness: 0.6 }, glass: { roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1 }, glow: { roughness: 0.4, emissiveIntensity: 1.3 } };
export function material(color, look = 'matte') {
  const c = new THREE.Color(look === 'gold' ? '#f0b53c' : color), o = { color: c, ...LOOK[look] }; if (look === 'wool') o.sheenColor = c.clone().lerp(new THREE.Color('#fff'), 0.5); if (look === 'glow') o.emissive = c; return new THREE.MeshPhysicalMaterial(o);
}
function card(text, color, w, h) {
  const c = document.createElement('canvas'), k = 256; c.width = k * Math.max(1, w / h); c.height = k; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, c.width, k);
  const q = new THREE.Color(color), dark = q.r * 0.3 + q.g * 0.6 + q.b * 0.1 > 0.35; g.fillStyle = dark ? '#2b0f0e' : '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = k * 0.6; do { g.font = `${s}px "Bagel Fat One", sans-serif`; s -= 4; } while (s > 12 && g.measureText(text).width > c.width * 0.86); g.fillText(text, c.width / 2, k / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function shape(p) {
  const [x, y, z] = p.size; let g, m = material(p.color, p.look);
  if (p.shape === 'box') g = new RoundedBoxGeometry(x, y, z, 6, Math.min(x, y, z) * 0.22);
  else if (p.shape === 'ball') { g = new THREE.SphereGeometry(0.5, 48, 36); g.scale(x, y, z); }
  else if (p.shape === 'dome') { g = new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(x, y * 2, z); g.translate(0, -y / 2, 0); }
  else if (p.shape === 'tube') { const r = Math.min(0.06, y * 0.25) / Math.max(x, 0.1), h = y / 2; g = new THREE.LatheGeometry([[0, -h], [0.5 - r, -h], [0.5 - r * 0.3, -h + y * 0.02 + r * 0.1], [0.5, -h + Math.min(y * 0.2, 0.05)], [0.5, h - Math.min(y * 0.2, 0.05)], [0.5 - r * 0.3, h - y * 0.02 - r * 0.1], [0.5 - r, h], [0, h]].map(a => new THREE.Vector2(...a)), 64); g.scale(x, 1, z); }
  else if (p.shape === 'cone') { g = new THREE.CylinderGeometry(0.03, 0.5, y, 64, 1); g.scale(x, 1, z); }
  else if (p.shape === 'ring') { const t = Math.min(Math.max(z, 0.04), x * 0.45); g = new THREE.TorusGeometry((x - t) / 2, t / 2, 24, 72); g.scale(1, y / x || 1, 1); }
  else if (p.shape === 'pill') { const r = Math.min(x, z) / 2; g = new THREE.CapsuleGeometry(r, Math.max(0.001, y - 2 * r), 16, 32); }
  else if (p.shape === 'rope') g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.path.map(a => new THREE.Vector3(...a))), 80, Math.min(0.16, Math.max(0.025, x / 2)), 14, false);
  else if (p.shape === 'sign') { g = new RoundedBoxGeometry(x, y, Math.max(0.04, z), 4, 0.02); const face = new THREE.MeshPhysicalMaterial({ map: card(p.text || '', p.color, x, y), roughness: 0.7 }); m = [m, m, m, m, face, m]; }
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p.shape !== 'rope') { o.position.set(...p.at); o.rotation.set(...p.turn.map(d => d * Math.PI / 180)); } return o;
}
export function assemble(parts) { const g = new THREE.Group(); for (const p of parts) g.add(shape(p)); return g; }
export function seat(g, w, h) { // fit inside w by h, standing on the floor, in the middle
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(w / (s.x || 1), h / (s.y || 1)); const o = new THREE.Group(); g.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); o.add(g); o.scale.setScalar(k); return o;
}
export function studio(canvas, bg, small = false) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !bg }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const s = new THREE.Scene(); if (bg) s.background = new THREE.Color(bg); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; s.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(small ? 512 : 2048, small ? 512 : 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.radius = 8; key.shadow.normalBias = 0.02; s.add(key); const back = new THREE.DirectionalLight('#ffb59a', 1.6); back.position.set(4, 3, -4); s.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor); return { r, s };
}
