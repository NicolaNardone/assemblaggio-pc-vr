// Modelli 3D costruiti nel codice (nessun file esterno). Unità: metri; 1 mm = 0.001.
// Sistema del case: x = dal retro (−) al davanti (+), y = in alto, z = verso il lato aperto (lo studente).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MM = 0.001;
export const TABLE = 0.80;                          // altezza del piano del banco
export const CASE_POS = new THREE.Vector3(0, TABLE, -0.15);
// Scheda madre ATX 305 × 244 mm: origine = angolo in alto sul retro, faccia superiore del PCB.
// Il bordo I/O sta a 1,65 mm dalla parete posteriore interna (indicazione Protocase per l'ATX).
export const BOARD = { x0: -0.2204, y0: 0.435, z: -0.0872, w: 244, h: 305 };
export const MB = (u, v, h = 0) => new THREE.Vector3(BOARD.x0 + u * MM, BOARD.y0 - v * MM, BOARD.z + h);
// 9 fori ATX (u = mm dal bordo posteriore, v = mm dal bordo superiore)
export const ATX_HOLES = [[6.35, 6.35], [160.02, 6.35], [237.65, 6.35], [6.35, 154.94], [160.02, 154.94], [237.65, 154.94], [6.35, 298.65], [160.02, 298.65], [237.65, 298.65]];
export const DECOY_HOLES = [[60, 298.65], [237.65, 60], [110, 238]];
// Posizioni dei componenti sulla scheda (mm)
export const L = {
  socket: [100, 80], dimm: [165, 174.5, 184, 193.5], dimmV: 81, m2: [33, 163], m2Screw: [113, 163],
  slot0: 172, pitch: 20.32, x16k: 1, eps: [30, 9], fan: [148, 8], atx24: [237, 121], sata1: [239, 207],
  fpanel: [225, 297], chipset: [178, 236], leds: [226, 152], coolerScrews: [[46, 80], [154, 80]],
};
export const slotV = k => L.slot0 + k * L.pitch;

/* ---------------- materiali ---------------- */
export function makeMaterials() {
  const std = (color, rough = 0.6, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  return {
    steel: std(0x2b2f35, 0.45, 0.6), steelLight: std(0x9aa3ad, 0.35, 0.85), black: std(0x15171a, 0.7, 0.1),
    blackGloss: std(0x0d0e10, 0.35, 0.2), plastic: std(0x2a2d31, 0.6, 0.05), grey: std(0x7d848c, 0.5, 0.2),
    gold: std(0xd8b04a, 0.3, 1), copper: std(0xc46a3c, 0.35, 1), alu: std(0xc9cfd6, 0.35, 0.9),
    brass: std(0xc9a14a, 0.35, 0.9), white: std(0xe9ecef, 0.6, 0), pcbGreen: std(0x1e5a3a, 0.6, 0.1),
    pcbBlack: std(0x1a1d21, 0.65, 0.1), slotBlack: std(0x1b1c1f, 0.55, 0.05), slotGrey: std(0x8f969e, 0.55, 0.05),
    beige: std(0xd8c9a6, 0.7, 0), red: std(0xc0392b, 0.5, 0.05), yellow: std(0xe2b93b, 0.55, 0.05),
    blue: std(0x2f6fd6, 0.5, 0.05), cableBlack: std(0x1c1d20, 0.75, 0), sleeve: std(0x2a2c30, 0.85, 0),
    rubber: std(0x111214, 0.9, 0), fan: std(0x1d1f23, 0.55, 0.05), mat: std(0x3d5263, 0.9, 0),
    wood: std(0x8d6b4a, 0.75, 0), wall: std(0xd9dde2, 0.95, 0), floor: std(0x6e7681, 0.9, 0),
    paste: std(0x9da3a8, 0.35, 0.4), glass: new THREE.MeshPhysicalMaterial({ color: 0x9fb4c8, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, depthWrite: false }),
    ghost: new THREE.MeshBasicMaterial({ color: 0x4cc2ff, transparent: true, opacity: 0.25, depthWrite: false }),
    ledOff: std(0x331111, 0.4, 0), screen: new THREE.MeshBasicMaterial({ color: 0x050608 }),
  };
}

/* ---------------- utilità geometriche ---------------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
export class Kit {
  constructor() { this.map = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s); g.applyMatrix4(_m);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.map.has(mat)) this.map.set(mat, []); this.map.get(mat).push(g); return this;
  }
  box(w, h, d, mat, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
  // cilindro con asse lungo y (ruotare per altri assi)
  cyl(r, h, mat, x, y, z, rx, ry, rz, seg = 14) { return this.add(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, rx, ry, rz); }
  build(parent) {
    for (const [mat, list] of this.map) { const g = mergeGeometries(list); list.forEach(x => x.dispose()); const m = new THREE.Mesh(g, mat); parent.add(m); }
    this.map.clear(); return parent;
  }
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.canvas = c; return t;
}
function labelPlane(w, h, tex, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.1, transparent: true }));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m;
}
function fanGeo(k, mat, matHub, r, depth, x, y, z, axis = 'z', blades = 9) {
  // ventola: telaio quadrato + mozzo + pale; restituisce il gruppo delle pale (rotante)
  const rot = axis === 'x' ? [0, Math.PI / 2, 0] : axis === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const s = r * 2 + 0.006, t = 0.004;
  const frame = new Kit();
  [[0, s / 2 - t / 2, s, t], [0, -s / 2 + t / 2, s, t], [s / 2 - t / 2, 0, t, s], [-s / 2 + t / 2, 0, t, s]].forEach(([a, b, w, h]) => frame.box(w, h, depth, mat, a, b, 0));
  const g = new THREE.Group(); frame.build(g);
  const rotor = new THREE.Group(); const bk = new Kit();
  bk.cyl(r * 0.36, depth * 0.8, matHub, 0, 0, 0, Math.PI / 2, 0, 0, 20);
  for (let i = 0; i < blades; i++) { const a = i / blades * Math.PI * 2; bk.box(r * 0.62, r * 0.2, 0.0015, mat, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, 0, 0.5, 0, a); }
  bk.build(rotor); g.add(rotor); g.userData.rotor = rotor;
  g.position.set(x, y, z); g.rotation.set(...rot); return g;
}

/* ---------------- stanza e banco ---------------- */
export function buildRoom(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(8, 0.02, 8, M.floor, 0, -0.01, 0);
  k.box(1.7, 0.04, 0.95, M.wood, 0.05, TABLE - 0.02, -0.02);                 // piano
  k.box(1.62, 0.003, 0.86, M.mat, 0.05, TABLE + 0.0015, -0.02);              // tappetino antistatico
  for (const [x, z] of [[-0.75, -0.44], [0.85, -0.44], [-0.75, 0.4], [0.85, 0.4]]) k.box(0.05, TABLE - 0.04, 0.05, M.steel, x, (TABLE - 0.04) / 2, z);
  k.box(8, 3, 0.1, M.wall, 0, 1.5, -1.6); k.box(0.1, 3, 8, M.wall, -3.2, 1.5, 0);
  k.build(g);
  // vaschetta dei distanziali sul banco
  const tray = new Kit(); tray.box(0.07, 0.008, 0.045, M.plastic, -0.27, TABLE + 0.007, 0.32);
  for (let i = 0; i < 9; i++) tray.cyl(0.0028, 0.0064, M.brass, -0.295 + (i % 5) * 0.012, TABLE + 0.013, 0.31 + Math.floor(i / 5) * 0.018, Math.PI / 2, 0, 0, 6);
  tray.build(g);
  return g;
}

/* ---------------- case ---------------- */
export function buildCase(M) {
  const g = new THREE.Group(); g.position.copy(CASE_POS);
  const k = new Kit(), W = 0.46, H = 0.46, ZB = -0.105, ZF = 0.105, t = 0.0012;
  k.box(W, H, 0.008, M.steel, 0, H / 2, ZB - 0.004 + 0.0);                // vassoio scheda madre (retro)
  k.box(W, 0.008, ZF - ZB, M.steel, 0, 0.004, 0);                         // fondo
  k.box(W, 0.008, ZF - ZB, M.steel, 0, H - 0.004, 0);                     // tetto
  k.box(0.02, H, ZF - ZB, M.black, W / 2 - 0.01, H / 2, 0);              // frontale in plastica
  for (const x of [-0.19, 0.19]) for (const z of [-0.08, 0.08]) k.cyl(0.012, 0.012, M.rubber, x, -0.006, z);  // piedini
  // parete posteriore con aperture: I/O, slot, alimentatore, ventola
  const RX = -0.2232;
  const rear = (y0, y1, z0, z1) => k.box(t, y1 - y0, z1 - z0, M.steel, RX, (y0 + y1) / 2, (z0 + z1) / 2);
  rear(0.0, 0.006, ZB, ZF); rear(0.092, 0.118, ZB, ZF); rear(0.445, H, ZB, ZF);
  rear(0.006, 0.092, ZB, -0.076); rear(0.006, 0.092, 0.076, ZF);           // ai lati dell'alimentatore
  rear(0.118, 0.272, ZB, -0.086); rear(0.118, 0.272, 0.036, ZF);           // ai lati degli slot
  rear(0.272, 0.445, ZB, -0.0882); rear(0.272, 0.445, -0.0428, -0.031); rear(0.272, 0.445, 0.093, ZF);   // I/O e ventola
  rear(0.272, 0.287, -0.031, 0.093); rear(0.411, 0.445, -0.031, 0.093);
  k.box(0.012, 0.16, 0.006, M.steel, RX - 0.004, 0.195, 0.024);             // barra delle viti degli slot
  // copertura alimentatore (shroud) e gabbia HDD
  k.box(0.40, 0.003, ZF - ZB - 0.01, M.steel, 0.018, 0.103, 0.0);
  k.box(0.004, 0.097, ZF - ZB - 0.01, M.steel, -0.03, 0.054, 0);           // divisorio
  for (const z of [-0.0545, 0.0545]) k.box(0.15, 0.05, 0.002, M.steel, 0.135, 0.031, z);
  k.box(0.15, 0.002, 0.11, M.steel, 0.135, 0.011, 0);
  // passacavi (gommini) a destra della scheda madre e sopra lo shroud
  for (const y of [0.37, 0.27, 0.18]) k.box(0.016, 0.055, 0.002, M.rubber, 0.047, y, ZB + 0.0085);
  k.box(0.05, 0.002, 0.014, M.rubber, 0.13, 0.1046, -0.08);
  k.box(0.05, 0.014, 0.002, M.rubber, -0.12, 0.452, ZB + 0.0085);
  k.build(g);
  // ventole: 2 frontali (aspirazione), 1 posteriore (espulsione)
  const fans = [];
  for (const y of [0.17, 0.31]) { const f = fanGeo(null, M.fan, M.black, 0.058, 0.025, 0.2, y, 0.0, 'x'); g.add(f); fans.push(f.userData.rotor); }
  const rf = fanGeo(null, M.fan, M.black, 0.058, 0.025, -0.206, 0.349, 0.031, 'x'); g.add(rf); fans.push(rf.userData.rotor);
  // pulsante di accensione (in alto davanti)
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 24), M.steelLight.clone());
  btn.position.set(0.185, H + 0.002, 0.03); btn.userData = { kind: 'power', info: 'case' }; g.add(btn);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0012, 8, 32), new THREE.MeshBasicMaterial({ color: 0x223344 }));
  ring.rotation.x = Math.PI / 2; ring.position.set(0.185, H + 0.0035, 0.03); g.add(ring);
  // coperture degli slot (7), rimovibili
  const covers = [];
  for (let kk = 0; kk < 7; kk++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0184, 0.118), M.steelLight);
    c.position.set(RX + 0.0012, BOARD.y0 - slotV(kk) * MM - 0.006, -0.026); c.userData = { kind: 'cover', k: kk, info: 'case' }; g.add(c); covers.push(c);
  }
  // fori del vassoio (indicatori) per i distanziali
  const holes = [];
  const holeGeo = new THREE.RingGeometry(0.0026, 0.0056, 24), hitGeo = new THREE.CircleGeometry(0.009, 16).translate(0.0011, 0.0007, 0);
  [...ATX_HOLES.map(h => [...h, true]), ...DECOY_HOLES.map(h => [...h, false])].forEach(([u, v, ok]) => {
    const p = MB(u, v); const m = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.add(new THREE.Mesh(holeGeo, new THREE.MeshBasicMaterial({ color: 0xcfe8ff })));
    m.position.set(p.x, p.y, ZB + 0.0082); m.userData = { kind: 'hole', ok, u, v }; g.add(m); holes.push(m);
  });
  // area cliccabile per le informazioni sul case
  const hit = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, H / 2, ZB - 0.002); hit.userData = { kind: 'info', info: 'case' }; g.add(hit);
  return { group: g, fans, btn, covers, holes, ring };
}

/* ---------------- scheda madre ---------------- */
function moboTexture() {
  const S = 4;
  return canvasTex(BOARD.w * S, BOARD.h * S, (c, w, h) => {
    c.fillStyle = '#20262c'; c.fillRect(0, 0, w, h);
    // piste
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.strokeStyle = 'rgba(120,140,150,0.16)'; c.lineWidth = 2;
    for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, l = 40 + rnd() * 220; c.beginPath(); c.moveTo(x, y); if (rnd() > 0.5) { c.lineTo(x + l, y); c.lineTo(x + l + 20, y + 20); } else { c.lineTo(x, y + l); c.lineTo(x + 20, y + l + 20); } c.stroke(); }
    // fasci di piste CPU-RAM e CPU-PCIe
    c.strokeStyle = 'rgba(170,190,200,0.20)'; c.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(130 * S, (55 + i * 2) * S); c.lineTo(162 * S, (55 + i * 2) * S); c.stroke(); }
    for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo((85 + i * 2) * S, 116 * S); c.lineTo((85 + i * 2) * S, 188 * S); c.stroke(); }
    c.fillStyle = '#d9dee4'; c.textBaseline = 'middle';
    const t = (s, u, v, size = 10, rot = 0) => { c.save(); c.translate(u * S, v * S); c.rotate(rot); c.font = `600 ${size}px Arial`; c.fillText(s, 0, 0); c.restore(); };
    t('B650 ATX', 105, 285, 40); t('AM5', 72, 124, 20);
    ['A1', 'A2', 'B1', 'B2'].forEach((n, i) => t('DDR5_' + n, L.dimm[i] - 3, 160, 12, -Math.PI / 2));
    t('M2_1  (PCIe 4.0 x4, 2280)', 40, 178, 18); t('PCIE_X16', 48, 201, 20); t('PCIE_X1', 48, slotV(3) + 9, 16);
    t('ATX_24P', 222, 88, 16); t('CPU_PWR1 (EPS)', 18, 22, 16); t('CPU_FAN', 140, 16, 14);
    t('SATA1', 222, L.sata1[1], 12); t('SATA2-4', 222, L.sata1[1] + 17, 12); t('F_PANEL', 212, 287, 16);
    t('PWR  RST', 215, 303, 11); t('CPU DRAM VGA BOOT', 205, 166, 11);
    t('BIOS', 136, 255, 14);
    // fori ATX: anelli metallici
    for (const [u, v] of ATX_HOLES) { c.fillStyle = '#b9bec4'; c.beginPath(); c.arc(u * S, v * S, 4 * S, 0, 7); c.fill(); c.fillStyle = '#0b0c0d'; c.beginPath(); c.arc(u * S, v * S, 1.9 * S, 0, 7); c.fill(); }
    // contorno socket e triangolino
    c.strokeStyle = '#d9dee4'; c.lineWidth = 3; c.strokeRect(66 * S, 42 * S, 68 * S, 76 * S);
    c.fillStyle = '#e8c35a'; c.beginPath(); c.moveTo(68 * S, 116 * S); c.lineTo(68 * S, 106 * S); c.lineTo(78 * S, 116 * S); c.fill();
  });
}

export function buildMobo(M) {
  const g = new THREE.Group(); const pos = MB(0, 0); g.position.copy(pos);
  const P = (u, v) => [u * MM, -v * MM];
  const k = new Kit();
  k.box(0.244, 0.305, 0.0016, M.pcbBlack, 0.122, -0.1525, -0.0008);
  const tex = moboTexture();
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.244, 0.305), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.15 }));
  top.position.set(0.122, -0.1525, 0.0002); g.add(top);
  // blocco I/O posteriore (porte USB, rete, audio) + copertura
  k.box(0.024, 0.122, 0.034, M.steelLight, 0.008, -0.079, 0.017);
  k.box(0.03, 0.06, 0.03, M.blackGloss, 0.036, -0.05, 0.016);                  // copertura I/O
  // VRM: dissipatori in alto e sul retro
  k.box(0.09, 0.018, 0.03, M.grey, ...P(95, 23), 0.015); k.box(0.02, 0.1, 0.03, M.grey, ...P(34, 90), 0.015);
  for (let i = 0; i < 9; i++) { k.box(0.086, 0.0012, 0.004, M.black, ...P(95, 15 + i * 2), 0.031); }
  for (let i = 0; i < 6; i++) k.cyl(0.004, 0.009, M.alu, ...P(54 + i * 11, 37), 0.0045, Math.PI / 2, 0, 0);
  for (let i = 0; i < 5; i++) k.box(0.006, 0.006, 0.004, M.black, ...P(48, 45 + i * 13), 0.002);
  // socket AM5: telaio di ritenzione e corpo
  const [su, sv] = L.socket;
  k.box(0.058, 0.07, 0.0035, M.steelLight, ...P(su, sv), 0.00175);
  k.box(0.046, 0.046, 0.0045, M.beige, ...P(su, sv), 0.0022);
  for (const [a, b] of [[-27, -45], [27, -45], [-27, 45], [27, 45]]) k.cyl(0.0035, 0.008, M.steel, ...P(su + a, sv + b), 0.004, Math.PI / 2, 0, 0);
  // slot DIMM
  L.dimm.forEach((u, i) => {
    const m = i % 2 ? M.slotGrey : M.slotBlack;
    k.box(0.0062, 0.142, 0.0085, m, ...P(u, L.dimmV), 0.00425);
    k.box(0.006, 0.006, 0.012, M.white, ...P(u, L.dimmV - 73), 0.006); k.box(0.006, 0.006, 0.012, M.white, ...P(u, L.dimmV + 73), 0.006);
  });
  // slot PCIe x16 (rinforzato) e x1
  const v16 = slotV(L.x16k);
  k.box(0.089, 0.0065, 0.011, M.steelLight, ...P(92.5, v16), 0.0055); k.box(0.006, 0.008, 0.012, M.white, ...P(139, v16), 0.006);
  k.box(0.025, 0.0065, 0.011, M.slotBlack, ...P(60.5, slotV(3)), 0.0055);
  // M.2: connettore e distanziale
  k.box(0.006, 0.022, 0.0045, M.slotBlack, ...P(L.m2[0] - 3, L.m2[1]), 0.00225); k.cyl(0.0025, 0.003, M.brass, ...P(L.m2Screw[0], L.m2Screw[1]), 0.0015, Math.PI / 2, 0, 0, 6);
  // chipset con dissipatore
  k.box(0.055, 0.052, 0.011, M.grey, ...P(...L.chipset), 0.0055);
  for (let i = 0; i < 6; i++) k.box(0.055, 0.002, 0.003, M.black, ...P(L.chipset[0], 214 + i * 8.5), 0.012);
  // connettori: 24 pin, EPS, CPU_FAN, SATA, F_PANEL
  k.box(0.0098, 0.052, 0.014, M.white, ...P(...L.atx24), 0.007);
  k.box(0.0185, 0.0098, 0.013, M.black, ...P(...L.eps), 0.0065);
  k.box(0.010, 0.0052, 0.007, M.white, ...P(...L.fan), 0.0035);
  for (let i = 0; i < 4; i++) k.box(0.01, 0.0072, 0.0075, M.black, ...P(L.sata1[0], L.sata1[1] + i * 8.5), 0.004);
  k.box(0.0128, 0.0052, 0.0065, M.black, ...P(...L.fpanel), 0.003);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.box(0.0007, 0.0007, 0.006, M.gold, ...P(L.fpanel[0] - 5.08 + i * 2.54, L.fpanel[1] - 1.27 + j * 2.54), 0.006);
  // batteria CMOS e chip BIOS
  k.cyl(0.01, 0.0035, M.steelLight, ...P(110, 275), 0.002, Math.PI / 2, 0, 0, 24);
  k.box(0.008, 0.005, 0.0015, M.black, ...P(140, 262), 0.0008);
  k.build(g);
  // LED di diagnostica (controllabili)
  const leds = {}; ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((n, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.0015), new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0x000000 }));
    m.position.set(...P(L.leds[0] - 18 + i * 6.5 + 2, L.leds[1] + 10), 0.001); g.add(m); leds[n] = m;
  });
  // leva e piastra di ritenzione del socket (animate)
  const lever = new THREE.Group(); lever.position.set(...P(su + 31, sv + 34), 0.004);
  const lk = new Kit(); lk.cyl(0.0012, 0.068, M.steelLight, 0, 0.034, 0); lk.box(0.007, 0.004, 0.004, M.steelLight, 0.002, 0.068, 0.0); lk.build(lever); g.add(lever);
  const plate = new THREE.Group(); plate.position.set(...P(su, sv - 30), 0.0045);
  const pk = new Kit();
  [[0, -0.0035, 0.05, 0.007], [0, -0.0565, 0.05, 0.007], [-0.0215, -0.03, 0.007, 0.06], [0.0215, -0.03, 0.007, 0.06]].forEach(([x, y, w, h]) => pk.box(w, h, 0.0012, M.steelLight, x, y, 0.0006));
  pk.build(plate); g.add(plate);
  // triangolino sul telaio
  const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.007), new THREE.Vector2(0.007, 0)])), M.gold);
  tri.position.set(...P(su - 26, sv + 32), 0.0036); g.add(tri);
  return { group: g, leds, lever, plate };
}

/* ---------------- CPU ---------------- */
export function buildCPU(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.04, 0.04, 0.0012, M.pcbGreen, 0, 0, 0.0006);
  // IHS "a polpo" dell'AM5: corpo centrale + 8 alette
  k.box(0.034, 0.03, 0.0032, M.alu, 0, 0, 0.0028); k.box(0.026, 0.036, 0.0032, M.alu, 0, 0, 0.0028);
  for (const [x, y] of [[-0.017, -0.012], [-0.017, 0.012], [0.017, -0.012], [0.017, 0.012]]) k.box(0.004, 0.006, 0.0012, M.alu, x, y, 0.0018);
  k.build(g);
  const tex = canvasTex(256, 256, (c) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, 256, 256); c.fillStyle = '#3a3f45'; c.font = 'bold 30px Arial'; c.fillText('AMD', 30, 70); c.font = 'bold 26px Arial'; c.fillText('RYZEN 5', 30, 120); c.font = '22px Arial'; c.fillText('7600', 30, 160); c.fillText('100-000001015', 30, 200); });
  g.add(labelPlane(0.026, 0.026, tex, 0.001, 0.001, 0.00445));
  const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.006), new THREE.Vector2(0.006, 0)])), M.gold);
  tri.position.set(-0.0195, -0.0195, 0.00125); g.add(tri);
  return g;
}

/* ---------------- dissipatore (senza ventola) e ventola ---------------- */
export function buildCooler(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.04, 0.04, 0.006, M.copper, 0, 0, 0.003);
  k.box(0.116, 0.012, 0.004, M.steelLight, 0, 0, 0.008);                           // staffa
  for (let i = 0; i < 4; i++) { const y = -0.0135 + i * 0.009; k.cyl(0.003, 0.15, M.copper, 0, y, 0.08, Math.PI / 2, 0, 0, 10); }
  for (let i = 0; i < 52; i++) k.box(0.05, 0.125, 0.0004, M.alu, 0, 0, 0.045 + i * 0.002);
  k.box(0.052, 0.127, 0.004, M.blackGloss, 0, 0, 0.152);
  k.build(g);
  return g;
}
export function buildCoolerFan(M) {
  const f = fanGeo(null, M.fan, M.black, 0.058, 0.025, 0, 0, 0, 'x', 7);
  const g = new THREE.Group(); g.add(f); g.userData.rotor = f.userData.rotor; return g;
}

/* ---------------- RAM ---------------- */
export const RAM_NOTCH = 0.0092;     // la tacca non è al centro
export function buildRAM(M, label) {
  const g = new THREE.Group(), k = new Kit(), Lg = 0.13335;
  k.box(0.0012, Lg, 0.03125, M.pcbGreen, 0, 0, 0.0156);
  // contatti dorati con la tacca spostata
  const nl = RAM_NOTCH, gap = 0.0016;
  k.box(0.0013, Lg / 2 + nl - gap - 0.002, 0.004, M.gold, 0, (-Lg / 2 + 0.002 + nl - gap) / 2, 0.0022);
  k.box(0.0013, Lg / 2 - nl - gap - 0.002, 0.004, M.gold, 0, (Lg / 2 - 0.002 + nl + gap) / 2, 0.0022);
  k.box(0.0066, Lg - 0.002, 0.029, M.blackGloss, 0, 0, 0.0195);
  k.box(0.0068, Lg - 0.002, 0.003, M.grey, 0, 0, 0.0345);
  k.build(g);
  const tex = canvasTex(512, 128, (c) => { c.fillStyle = '#0f1012'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#e8eaed'; c.font = 'bold 44px Arial'; c.fillText('DDR5 16GB', 24, 58); c.font = '28px Arial'; c.fillStyle = '#9aa3ad'; c.fillText('5600 MT/s  CL36  1.25V  ' + label, 24, 104); });
  g.add(labelPlane(0.11, 0.0275, tex, 0.0034, 0, 0.02, 0, Math.PI / 2, Math.PI / 2));
  return g;
}

/* ---------------- SSD M.2 ---------------- */
export function buildSSD(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.08, 0.022, 0.0008, M.pcbBlack, 0.04, 0, 0.0004);
  k.box(0.004, 0.019, 0.0009, M.gold, 0.002, 0, 0.0004);
  k.box(0.012, 0.012, 0.0012, M.black, 0.016, 0, 0.0014); k.box(0.014, 0.016, 0.0012, M.black, 0.038, 0, 0.0014); k.box(0.014, 0.016, 0.0012, M.black, 0.058, 0, 0.0014);
  k.build(g);
  const tex = canvasTex(512, 140, (c) => { c.fillStyle = '#16181b'; c.fillRect(0, 0, 512, 140); c.fillStyle = '#e8eaed'; c.font = 'bold 40px Arial'; c.fillText('SAMSUNG  990 PRO', 20, 55); c.font = '28px Arial'; c.fillStyle = '#c5ccd3'; c.fillText('NVMe M.2 SSD  1TB', 20, 105); });
  g.add(labelPlane(0.06, 0.0164, tex, 0.042, 0, 0.0021));
  return g;
}

/* ---------------- HDD 3,5" ---------------- */
export function buildHDD(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.147, 0.0261, 0.1016, M.steelLight, 0, 0, 0);
  k.box(0.12, 0.002, 0.09, M.pcbGreen, 0.005, -0.0135, 0);
  k.box(0.004, 0.0065, 0.0105, M.black, -0.0735, -0.006, -0.03);    // porta dati SATA
  k.box(0.004, 0.0065, 0.0215, M.black, -0.0735, -0.006, -0.0035);  // porta alimentazione SATA
  k.build(g);
  const tex = canvasTex(512, 360, (c) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, 512, 360); c.fillStyle = '#1aa36b'; c.fillRect(0, 0, 512, 70); c.fillStyle = '#fff'; c.font = 'bold 44px Arial'; c.fillText('BarraCuda', 24, 50); c.fillStyle = '#222'; c.font = 'bold 40px Arial'; c.fillText('2TB  ST2000DM008', 24, 130); c.font = '28px Arial'; c.fillText('7200 RPM  SATA 6Gb/s  256MB', 24, 180); c.fillText('+5V 0.55A  +12V 0.45A', 24, 230); });
  g.add(labelPlane(0.12, 0.084, tex, 0.005, 0.01315, 0, -Math.PI / 2, 0, 0));
  return g;
}

/* ---------------- alimentatore ---------------- */
export function buildPSU(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.14, 0.086, 0.15, M.black, 0, 0, 0);
  k.add(new THREE.TorusGeometry(0.055, 0.002, 6, 40), M.steelLight, 0, -0.0435, 0, Math.PI / 2, 0, 0);
  k.add(new THREE.TorusGeometry(0.035, 0.002, 6, 32), M.steelLight, 0, -0.0435, 0, Math.PI / 2, 0, 0);
  k.box(0.002, 0.07, 0.13, M.plastic, 0.0705, 0, 0);                   // pannello connettori modulari
  for (let i = 0; i < 6; i++) k.box(0.004, 0.009, 0.018, M.black, 0.072, 0.025 - (i % 3) * 0.022, -0.04 + Math.floor(i / 3) * 0.05);
  k.box(0.002, 0.024, 0.03, M.black, -0.0705, 0.022, 0.045); k.box(0.002, 0.012, 0.008, M.red, -0.0708, 0.022, 0.02);   // presa IEC e interruttore
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.box(0.002, 0.006, 0.012, M.rubber, -0.0705, -0.025 + j * 0.012, -0.055 + i * 0.016);
  k.build(g);
  const tex = canvasTex(512, 300, (c) => { c.fillStyle = '#141518'; c.fillRect(0, 0, 512, 300); c.fillStyle = '#e8eaed'; c.font = 'bold 70px Arial'; c.fillText('750W', 30, 110); c.fillStyle = '#d8b04a'; c.font = 'bold 36px Arial'; c.fillText('80 PLUS GOLD', 30, 170); c.fillStyle = '#9aa3ad'; c.font = '28px Arial'; c.fillText('ATX 3.x  •  FULLY MODULAR', 30, 230); });
  g.add(labelPlane(0.12, 0.07, tex, 0, 0, 0.0752));
  return g;
}

/* ---------------- scheda video ---------------- */
// origine: centro dello slot PCIe x16 sulla superficie della scheda madre
export function buildGPU(M) {
  const g = new THREE.Group(), k = new Kit();
  const bx = -0.2228 - MB(92.5, 0).x;          // x della staffa rispetto all'origine
  const x1 = bx + 0.24, xc = (bx + x1) / 2;
  k.box(0.24 - 0.004, 0.0016, 0.106, M.pcbBlack, xc + 0.002, 0, 0.058);
  k.box(0.089, 0.0017, 0.008, M.gold, 0, 0, 0.004);                                   // connettore a pettine
  k.box(0.232, 0.034, 0.104, M.blackGloss, xc + 0.004, -0.018, 0.058);                // copertura del dissipatore
  k.box(0.23, 0.002, 0.104, M.steel, xc + 0.004, 0.0018, 0.058);                      // backplate
  k.box(0.0012, 0.0405, 0.12, M.steelLight, bx, -0.016, 0.054);                       // staffa (2 slot)
  k.box(0.01, 0.0405, 0.0012, M.steelLight, bx - 0.005, -0.016, 0.1145);              // linguetta
  for (let i = 0; i < 3; i++) k.box(0.0015, 0.012, 0.02, M.black, bx - 0.0007, -0.026 + i * 0.0001, 0.03 + i * 0.026);   // uscite video
  k.box(0.0185, 0.0098, 0.013, M.black, x1 - 0.03, -0.001, 0.115);                    // presa 8 pin
  k.build(g);
  const fans = [];
  for (const x of [xc - 0.055, xc + 0.06]) { const f = fanGeo(null, M.fan, M.black, 0.044, 0.012, x, -0.036, 0.058, 'y', 9); g.add(f); fans.push(f.userData.rotor); }
  const tex = canvasTex(512, 120, (c) => { c.fillStyle = '#0d0e10'; c.fillRect(0, 0, 512, 120); c.fillStyle = '#76b900'; c.fillRect(0, 0, 10, 120); c.fillStyle = '#e8eaed'; c.font = 'bold 48px Arial'; c.fillText('GeForce RTX 4060', 30, 74); });
  g.add(labelPlane(0.12, 0.028, tex, xc, -0.0182, 0.1106));
  g.userData.fans = fans; g.userData.bx = bx; g.userData.x1 = x1;
  return g;
}

/* ---------------- pannello laterale ---------------- */
export function buildSidePanel(M) {
  const g = new THREE.Group(), k = new Kit();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.004), M.glass));
  [[0, 0.222, 0.45, 0.006], [0, -0.222, 0.45, 0.006], [0.222, 0, 0.006, 0.45], [-0.222, 0, 0.006, 0.45]].forEach(([x, y, w, h]) => k.box(w, h, 0.005, M.black, x, y, 0));
  k.build(g); return g;
}

/* ---------------- strumenti ---------------- */
export function buildScrewdriver(M) {
  // origine sulla punta, il manico verso +y
  const g = new THREE.Group(), k = new Kit();
  k.cyl(0.0007, 0.006, M.steelLight, 0, 0.003, 0, 0, 0, 0, 8);
  k.cyl(0.0028, 0.095, M.steelLight, 0, 0.0525, 0, 0, 0, 0, 10);
  k.cyl(0.013, 0.095, M.red, 0, 0.145, 0, 0, 0, 0, 12); k.cyl(0.0135, 0.03, M.black, 0, 0.115, 0, 0, 0, 0, 12);
  k.build(g); return g;
}
export function buildPaste(M) {
  const g = new THREE.Group(), k = new Kit();   // punta verso −y
  k.cyl(0.006, 0.07, M.white, 0, 0.035, 0, 0, 0, 0, 12); k.add(new THREE.ConeGeometry(0.006, 0.012, 12), M.grey, 0, -0.006, 0, Math.PI, 0, 0);
  k.cyl(0.004, 0.02, M.grey, 0, 0.08, 0); k.cyl(0.009, 0.002, M.grey, 0, 0.091, 0, 0, 0, 0, 12);
  k.build(g); return g;
}
export function buildScrew(M) {
  // vite 6-32: testa bombata + filetto; asse +y = verso l'esterno
  const g = new THREE.Group(), k = new Kit();
  k.add(new THREE.SphereGeometry(0.0034, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.steelLight, 0, 0.0005, 0, 0, 0, 0);
  k.cyl(0.0034, 0.001, M.steelLight, 0, 0.0005, 0, 0, 0, 0, 14);
  k.cyl(0.0017, 0.006, M.steelLight, 0, -0.003, 0, 0, 0, 0, 8);
  k.box(0.0044, 0.0012, 0.0009, M.steelLight, 0, 0.0033, 0); k.box(0.0009, 0.0012, 0.0044, M.steelLight, 0, 0.0033, 0);   // croce in rilievo: un solo materiale = 1 draw call per vite
  k.build(g); return g;
}
export function buildStandoff(M) {
  const g = new THREE.Group(), k = new Kit();
  k.cyl(0.0028, 0.0064, M.brass, 0, 0.0032, 0, 0, 0, 0, 6); k.cyl(0.0017, 0.004, M.brass, 0, -0.002, 0, 0, 0, 0, 8);
  k.build(g); return g;
}

/* ---------------- monitor ---------------- */
export function buildMonitor(M) {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.2, 0.012, 0.16, M.black, 0, 0.006, 0); k.box(0.04, 0.16, 0.02, M.black, 0, 0.09, -0.03);
  k.box(0.44, 0.27, 0.02, M.blackGloss, 0, 0.29, -0.01);
  k.build(g);
  const tex = canvasTex(1024, 600, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.246), new THREE.MeshBasicMaterial({ map: tex }));
  scr.position.set(0, 0.29, 0.0005); g.add(scr);
  g.userData.tex = tex; return g;
}
