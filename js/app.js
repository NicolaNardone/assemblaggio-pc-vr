import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import * as MD from './models.js';
import { PARTS, STEP_TEXT, QUIZ } from './data.js';
import { createSim } from './sim.js';
import { createTutorial } from './tutorial.js';

const { MM, TABLE, CASE_POS, MB, ATX_HOLES, L, slotV } = MD;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const E = (x = 0, y = 0, z = 0) => new THREE.Euler(x, y, z);
const AX = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1), nx: V(-1, 0, 0) };
const $ = s => document.querySelector(s);

/* ================= renderer, scena, luci ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
$('#app').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1c2633);
const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.8;
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4652, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(0.8, 3, 2.2); scene.add(sun);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 30);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = 0.12; controls.maxDistance = 2.6;
camera.position.set(0.05, 1.42, 0.95); controls.target.set(0, 0.98, -0.05);
const stage = new THREE.Group(); scene.add(stage);
const M = MD.makeMaterials();
stage.add(MD.buildRoom(M));

const C = v => v.clone().add(CASE_POS);                  // da coordinate del case a coordinate del banco
const BMB = (u, v, h = 0) => C(MB(u, v, h));

/* ================= case, monitor, strumenti ================= */
const CS = MD.buildCase(M); stage.add(CS.group);
const monitor = MD.buildMonitor(M); monitor.position.set(0.42, TABLE, -0.33); monitor.rotation.y = -0.35; stage.add(monitor);
monitor.traverse(o => { if (o.isMesh) o.userData.kind = 'info', o.userData.info = 'monitor'; });

/* ================= pezzi ================= */
const parts = {};
function addPart(id, obj, info, homeP, homeE, target, opt = {}) {
  stage.add(obj); obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const rec = { id, obj, info, home: { p: homeP.clone(), q: new THREE.Quaternion().setFromEuler(homeE) }, target, box, center: box.getCenter(V()), size: box.getSize(V()),
    rot: opt.rot || 0, rotN: opt.rotN || 1, rotAxis: opt.rotAxis || AX.z, state: 'home', ...opt };
  obj.position.copy(homeP); obj.quaternion.copy(rec.home.q);
  obj.traverse(o => { if (o.isMesh) o.userData.ref = rec; });
  parts[id] = rec; return rec;
}
const T = TABLE;
const mobo = MD.buildMobo(M);
addPart('mobo', mobo.group, 'mobo', V(-0.70, T + 0.012, 0.08), E(-Math.PI / 2, 0, 0), C(MB(0, 0)));
addPart('cpu', MD.buildCPU(M), 'cpu', V(-0.36, T + 0.004, 0.33), E(-Math.PI / 2, 0, 0), BMB(...L.socket, 0.0045), { rotN: 4, rot: 2 });
addPart('cooler', MD.buildCooler(M), 'cooler', V(-0.16, T + 0.064, 0.24), E(-Math.PI / 2, 0, 0), BMB(...L.socket, 0.0093));
addPart('cfan', MD.buildCoolerFan(M), 'cooler', V(-0.03, T + 0.013, 0.32), E(0, 0, Math.PI / 2), parts.cooler.target.clone().add(V(0.0375, 0, 0.095)), { rotN: 2, rotAxis: AX.y });
const ram1 = addPart('ram1', MD.buildRAM(M, '1/2'), 'ram', V(0.1, T + 0.004, 0.14), E(0, 0, Math.PI / 2), null, { rotN: 2 });
const ram2 = addPart('ram2', MD.buildRAM(M, '2/2'), 'ram', V(0.1, T + 0.004, 0.2), E(0, 0, Math.PI / 2), null, { rotN: 2, rot: 1 });
const DIMM = ['A1', 'A2', 'B1', 'B2'].map((n, i) => ({ name: n, p: BMB(L.dimm[i], L.dimmV, 0.0015), ok: i % 2 === 1, taken: null }));
ram1.slots = ram2.slots = DIMM;
addPart('ssd', MD.buildSSD(M), 'ssd', V(0.21, T + 0.002, 0.33), E(-Math.PI / 2, 0, 0), BMB(L.m2[0], L.m2[1], 0.0035));
addPart('hdd', MD.buildHDD(M), 'hdd', V(0.34, T + 0.014, 0.29), E(), C(V(0.135, 0.025, 0)));
addPart('psu', MD.buildPSU(M), 'psu', V(0.61, T + 0.044, 0.25), E(), C(V(-0.152, 0.051, 0)));
const gpuObj = MD.buildGPU(M);
addPart('gpu', gpuObj, 'gpu', V(0.43, T + 0.043, -0.05), E(), BMB(92.5, slotV(L.x16k), 0));
addPart('panel', MD.buildSidePanel(M), 'sidepanel', V(-0.5, T + 0.004, -0.22), E(-Math.PI / 2, 0, 0), C(V(0, 0.23, 0.108)));
// strumenti (si prendono ma non si montano)
addPart('driver', MD.buildScrewdriver(M), 'screwdriver', V(0.05, T + 0.014, 0.37), E(0, 0, -Math.PI / 2), null, { tool: true });
addPart('paste', MD.buildPaste(M), 'paste', V(-0.2, T + 0.007, 0.40), E(0, 0, Math.PI / 2), null, { tool: true });
// pasta termica sulla CPU
const pasteBlob = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 16, 10), M.paste); pasteBlob.visible = false; pasteBlob.scale.set(1, 1, 0.5);
pasteBlob.position.copy(BMB(...L.socket, 0.0089)); stage.add(pasteBlob);
// ghost (sagoma luminosa dove va il pezzo)
const ghostMat = M.ghost; const ghosts = [];
function showGhost(p, target, rot = 0) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(p.size.x + 0.004, p.size.y + 0.004, p.size.z + 0.004), ghostMat);
  const q = rotQ(p, rot); g.position.copy(target).add(p.center.clone().applyQuaternion(q)); g.quaternion.copy(q); stage.add(g); ghosts.push(g);
}
function clearGhosts() { for (const g of ghosts) { stage.remove(g); g.geometry.dispose(); } ghosts.length = 0; }
function rotQ(p, rot = p.rot) { return new THREE.Quaternion().setFromAxisAngle(p.rotAxis, rot * Math.PI * 2 / p.rotN); }

/* ================= viti e distanziali ================= */
const screwProto = MD.buildScrew(M), standoffProto = MD.buildStandoff(M);
let screws = [];
function makeScrews(list) {
  for (const s of screws) stage.remove(s.obj);
  screws = list.map(({ p, axis }) => {
    const obj = screwProto.clone(); const q = new THREE.Quaternion().setFromUnitVectors(AX.y, axis);
    obj.quaternion.copy(q); stage.add(obj);
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.0045, 0.0062, 24), new THREE.MeshBasicMaterial({ color: 0xffc94c, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false }));
    marker.quaternion.setFromUnitVectors(AX.z, axis); marker.position.copy(p).addScaledVector(axis, 0.0005); marker.renderOrder = 5; stage.add(marker);
    const s = { obj, p: p.clone(), axis: axis.clone(), q, progress: 0, done: false, marker };
    obj.traverse(o => { if (o.isMesh) o.userData.screw = s; }); marker.userData.screw = s;
    placeScrew(s); return s;
  });
}
function placeScrew(s) {
  const turns = S.fastScrews ? 2 : 6;
  s.obj.position.copy(s.p).addScaledVector(s.axis, (1 - s.progress) * 0.006);
  s.obj.quaternion.copy(s.q).multiply(new THREE.Quaternion().setFromAxisAngle(AX.y, -s.progress * turns * Math.PI * 2));
}
const SCREWS = {
  mobo: () => ATX_HOLES.map(([u, v]) => ({ p: BMB(u, v, 0), axis: AX.z })),
  cooler: () => L.coolerScrews.map(([u, v]) => ({ p: BMB(u, v, 0.0195), axis: AX.z })),
  ssd: () => [{ p: BMB(...L.m2Screw, 0.0043), axis: AX.z }],
  hdd: () => [0.09, 0.18].map(x => ({ p: C(V(x, 0.025, 0.0556)), axis: AX.z })),
  psu: () => [[0.016, -0.06], [0.016, 0.06], [0.086, -0.06], [0.086, 0.06]].map(([y, z]) => ({ p: C(V(-0.2240, y, z)), axis: AX.nx })),
  gpu: () => [-0.006, -0.026].map(y => ({ p: parts.gpu.target.clone().add(V(gpuObj.userData.bx - 0.005, y, 0.1152)), axis: AX.z })),
  panel: () => [0.43, 0.03].map(y => ({ p: C(V(-0.208, y, 0.1102)), axis: AX.z })),
};
const standoffs = [];
function addStandoff(hole) {
  const s = standoffProto.clone(); s.quaternion.setFromUnitVectors(AX.y, AX.z);
  const base = C(V(hole.position.x, hole.position.y, -0.0968)); s.position.copy(base).addScaledVector(AX.z, 0.006); stage.add(s);
  standoffs.push({ obj: s, base, t: 0 }); hole.userData.done = true; hole.visible = false;
}

/* ================= cavi ================= */
const gpuT = () => parts.gpu.target;
const PSUF = i => parts.psu.target.clone().add(V(0.074, 0.025 - (i % 3) * 0.022, -0.04 + Math.floor(i / 3) * 0.05));
const CABLES = {
  fan: { info: 'cableFan', r: 0.0014, mat: M.cableBlack, head: [0.0105, 0.0055, 0.008], start: () => parts.cfan.target.clone().add(V(0.012, -0.058, -0.02)),
    plug: () => BMB(...L.fan, 0.007), q: E(), loose: () => parts.cfan.target.clone().add(V(0.02, -0.075, 0.02)), mids: () => [BMB(152, 22, 0.03)], when: () => parts.cfan.state === 'installed' },
  c24: { info: 'cable24', r: 0.0085, mat: M.sleeve, head: [0.0118, 0.054, 0.02], start: () => PSUF(0), plug: () => BMB(...L.atx24, 0.014), q: E(),
    loose: () => C(V(-0.02, 0.135, 0.05)), mids: () => [C(V(0.03, 0.09, -0.04)), C(V(0.048, 0.2, -0.085)), BMB(L.atx24[0] + 12, L.atx24[1] + 5, 0.045)], when: () => parts.psu.state === 'installed' },
  eps: { info: 'cableEps', r: 0.0055, mat: M.sleeve, head: [0.0205, 0.0118, 0.02], start: () => PSUF(1), plug: () => BMB(...L.eps, 0.013), q: E(),
    loose: () => C(V(0.03, 0.12, 0.07)), mids: () => [C(V(0.03, 0.09, -0.05)), C(V(0.048, 0.4, -0.085)), C(V(-0.12, 0.449, -0.085)), BMB(L.eps[0], -6, 0.03)], when: () => parts.psu.state === 'installed' },
  pcie: { info: 'cablePcie', r: 0.0055, mat: M.sleeve, head: [0.0205, 0.0118, 0.02], start: () => PSUF(2), plug: () => gpuT().clone().add(V(gpuObj.userData.x1 - 0.03, -0.001, 0.1215)), q: E(),
    loose: () => C(V(0.08, 0.12, 0.07)), mids: () => [C(V(0.0, 0.13, 0.03)), gpuT().clone().add(V(gpuObj.userData.x1 - 0.02, 0.01, 0.16))], when: () => parts.psu.state === 'installed' },
  sataP: { info: 'cableSataP', r: 0.003, mat: M.cableBlack, head: [0.0225, 0.0075, 0.012], start: () => PSUF(4), plug: () => parts.hdd.target.clone().add(V(-0.0755, -0.006, -0.0035)), q: E(0, -Math.PI / 2, 0),
    loose: () => C(V(-0.01, 0.07, 0.07)), mids: () => [C(V(0.0, 0.05, 0.05)), C(V(0.035, 0.02, 0.0))], when: () => parts.psu.state === 'installed' && parts.hdd.state === 'installed' },
  sataD: { info: 'cableSataD', r: 0.0022, mat: M.red, head: [0.0105, 0.0075, 0.012], start: () => parts.hdd.target.clone().add(V(-0.08, -0.006, -0.03)), plug: () => BMB(L.sata1[0] + 5, L.sata1[1], 0.004), q: E(0, Math.PI / 2, 0),
    loose: () => C(V(0.0, 0.12, 0.0)), mids: () => [C(V(0.03, 0.06, -0.03)), C(V(0.07, 0.15, -0.075)), BMB(L.sata1[0] + 25, L.sata1[1], 0.01)], when: () => parts.hdd.state === 'installed' },
  fp: { info: 'cableFp', r: 0.0025, mat: M.cableBlack, head: [0.0135, 0.006, 0.012], start: () => C(V(0.2, 0.44, -0.06)), plug: () => BMB(...L.fpanel, 0.0065), q: E(),
    loose: () => C(V(0.15, 0.125, 0.0)), mids: () => [C(V(0.19, 0.25, -0.08)), C(V(0.1, 0.122, -0.075)), BMB(L.fpanel[0], L.fpanel[1] + 4, 0.03)], when: () => true },
};
for (const [id, c] of Object.entries(CABLES)) {
  c.id = id; c.connected = false;
  const head = new THREE.Group(); const k = new MD.Kit();
  k.box(c.head[0], c.head[1], c.head[2], id === 'sataD' ? M.black : M.black, 0, 0, c.head[2] / 2);
  if (id === 'fp') for (let i = 0; i < 4; i++) k.box(0.0026, 0.0055, 0.003, [M.red, M.white, M.blue, M.yellow][i], -0.004 + i * 0.0028, 0, c.head[2] + 0.0015);
  k.build(head); head.quaternion.setFromEuler(c.q); stage.add(head); c.headObj = head;
  head.traverse(o => { if (o.isMesh) o.userData.cable = c; });
  c.tube = new THREE.Mesh(new THREE.BufferGeometry(), c.mat); stage.add(c.tube);
  c.headPos = null;
}
function cablePoints(c) {
  const s = c.start(), h = c.headObj.position.clone();
  const back = V(0, 0, 1).applyEuler(c.q).multiplyScalar(0.02).add(h);            // il cavo esce dal retro del connettore
  if (c.connected) return [s, ...c.mids(), back, h];
  const mid = s.clone().lerp(back, 0.5); mid.y += 0.03;
  return [s, mid, back, h];
}
function updateCable(c) {
  const vis = c.when(); c.headObj.visible = c.tube.visible = vis; if (!vis) return;
  if (!c.headPos) { c.headPos = c.loose(); c.headObj.position.copy(c.headPos); }
  const curve = new THREE.CatmullRomCurve3(cablePoints(c), false, 'centripetal');
  c.tube.geometry.dispose(); c.tube.geometry = new THREE.TubeGeometry(curve, 48, c.r, 6, false); c.curve = curve;
}
function connectCable(c) { c.connected = true; c.headObj.position.copy(c.plug()); updateCable(c); }

/* ================= procedura ================= */
const STEPS = [
  { id: 'intro', type: 'info', view: 'overview' },
  { id: 'standoff', type: 'standoff', view: 'board' },
  { id: 'mobo', type: 'place', parts: ['mobo'], view: 'overview' },
  { id: 'moboScrews', type: 'screws', screws: 'mobo', view: 'board' },
  { id: 'leverOpen', type: 'lever', open: true, view: 'socket' },
  { id: 'cpu', type: 'place', parts: ['cpu'], view: 'socket' },
  { id: 'leverClose', type: 'lever', open: false, view: 'socket' },
  { id: 'paste', type: 'paste', view: 'socket' },
  { id: 'cooler', type: 'place', parts: ['cooler'], view: 'socketFar' },
  { id: 'coolerScrews', type: 'screws', screws: 'cooler', view: 'socketFar' },
  { id: 'coolerFan', type: 'place', parts: ['cfan'], view: 'socketFar' },
  { id: 'fan', type: 'cable', cable: 'fan', view: 'socketFar' },
  { id: 'ram', type: 'place', parts: ['ram1', 'ram2'], view: 'ram', hiddenGhost: true },
  { id: 'ssd', type: 'place', parts: ['ssd'], view: 'm2' },
  { id: 'ssdScrew', type: 'screws', screws: 'ssd', view: 'm2' },
  { id: 'hdd', type: 'place', parts: ['hdd'], view: 'lower' },
  { id: 'hddScrews', type: 'screws', screws: 'hdd', view: 'lower' },
  { id: 'psu', type: 'place', parts: ['psu'], view: 'lower' },
  { id: 'psuScrews', type: 'screws', screws: 'psu', view: 'rear' },
  { id: 'slots', type: 'covers', view: 'slots' },
  { id: 'gpu', type: 'place', parts: ['gpu'], view: 'board' },
  { id: 'gpuScrews', type: 'screws', screws: 'gpu', view: 'slots' },
  { id: 'c24', type: 'cable', cable: 'c24', view: 'board' },
  { id: 'eps', type: 'cable', cable: 'eps', view: 'board' },
  { id: 'pcie', type: 'cable', cable: 'pcie', view: 'board' },
  { id: 'sataP', type: 'cable', cable: 'sataP', view: 'lower' },
  { id: 'sataD', type: 'cable', cable: 'sataD', view: 'board' },
  { id: 'fp', type: 'cable', cable: 'fp', view: 'board' },
  { id: 'panel', type: 'place', parts: ['panel'], view: 'overview' },
  { id: 'panelScrews', type: 'screws', screws: 'panel', view: 'overview' },
  { id: 'power', type: 'power', view: 'overview' },
  { id: 'done', type: 'sim', view: 'overview' },
];
const NOT_YET = {
  gpu: 'La scheda video si monta quasi alla fine: è grande e coprirebbe lo slot M.2 e i connettori. Prima la scheda madre e i pezzi piccoli.',
  psu: 'L\'alimentatore si monta dopo i pezzi sulla scheda madre: i suoi cavi grossi darebbero fastidio mentre lavori.',
  panel: 'Il pannello si chiude per ultimo, quando tutto è montato e collegato.',
  cpu: 'La CPU va nel socket della scheda madre: prima la scheda madre deve essere nel case e il socket aperto.',
  cooler: 'Il dissipatore va sopra la CPU, dopo la pasta termica.',
  ram: 'La RAM va negli slot della scheda madre: un passo alla volta!',
};
const VIEWS = {
  overview: [[0.05, 1.42, 0.95], [0, 0.98, -0.05]],
  board: [[-0.05, 1.14, 0.2], [-0.09, 1.06, -0.23]],
  socket: [[-0.1, 1.24, 0.02], [-0.12, 1.155, -0.23]],
  socketFar: [[0.0, 1.3, 0.2], [-0.11, 1.12, -0.21]],
  ram: [[0.0, 1.24, 0.08], [-0.03, 1.15, -0.23]],
  m2: [[-0.08, 1.15, 0.12], [-0.13, 1.07, -0.23]],
  lower: [[0.12, 1.05, 0.42], [0.0, 0.87, -0.15]],
  rear: [[-0.85, 1.05, -0.05], [-0.22, 0.88, -0.15]],
  slots: [[0.12, 1.1, 0.3], [-0.2, 0.99, -0.16]],
};

/* ================= stato ================= */
const S = { step: 0, fastScrews: true, help: false, held: null, tool: null, toolHeld: null, card: null, cardTab: 'simple', msg: null, msgTone: '', autoView: true, booted: false, vrTurn: 0, vrH: 0, fakeVR: false, lever: false };
const isVR = () => renderer.xr.isPresenting || S.fakeVR;
window.pcApp = { S, parts, CABLES, STEPS, get screws() { return screws; } };
const cur = () => STEPS[S.step];

function setMsg(text, tone = '') { S.msg = text; S.msgTone = tone; renderUI(); }
function enterStep() {
  const st = cur(); clearGhosts(); S.help = false;
  if (st.type === 'screws') makeScrews(SCREWS[st.screws]()); else if (screws.length && screws.every(s => s.done)) { for (const s of screws) stage.remove(s.marker); screws = []; }
  if (st.type === 'place') for (const id of st.parts) { const p = parts[id]; if (p.target && !st.hiddenGhost) showGhost(p, p.target, 0); }
  if (st.type === 'paste') showGhost({ size: V(0.03, 0.03, 0.01), center: V(0, 0, 0.005), rotAxis: AX.z, rotN: 1 }, BMB(...L.socket, 0.009));
  if (st.type === 'cable') { const c = CABLES[st.cable]; const g = new THREE.Mesh(new THREE.BoxGeometry(c.head[0] + 0.006, c.head[1] + 0.006, c.head[2] + 0.004), ghostMat); g.position.copy(c.plug()).add(V(0, 0, c.head[2] / 2).applyEuler(c.q)); g.quaternion.setFromEuler(c.q); stage.add(g); ghosts.push(g); }
  CS.holes.forEach(h => { h.visible = st.type === 'standoff' && !h.userData.done || (S.step < 2 && !h.userData.done); });
  if (S.autoView && !renderer.xr.isPresenting) {
    const wc = p => p.home.p.clone().add(p.center.clone().applyQuaternion(p.home.q));
    if (st.type === 'place') frameOn(st.parts.flatMap(id => { const p = parts[id]; return [wc(p), ...(p.slots ? p.slots.map(s => s.p) : [p.target.clone().add(p.center)])]; }));
    else if (st.type === 'paste') frameOn([wc(parts.paste), BMB(...L.socket, 0.01)]);
    else if (st.type === 'cable') { const c = CABLES[st.cable]; updateCable(c); frameOn([c.headObj.position.clone(), c.plug(), c.start()]); }
    else if (st.type === 'screws' && st.screws !== 'psu') frameOn(screws.map(x => x.p), st.screws === 'cooler' ? V(0, 0.1, 1) : V(0.06, 0.1, 1), 0.58);
    else flyTo(st.view);
  }
  S.msg = null; renderUI(); sim.onStep?.(st.id);
}
function nextStep() { if (S.step < STEPS.length - 1) { S.step++; enterStep(); } }
function stepDone(note) {
  const t = STEP_TEXT[cur().id][0].replace(/^\d+\.\s*/, '');
  nextStep(); setMsg((note ? note + ' ' : '') + '✔ Fatto: ' + t + '.', 'ok');
}

/* ================= azioni ================= */
function install(p, target, rot) {
  p.state = 'installed'; p.anim = { from: p.obj.position.clone(), fq: p.obj.quaternion.clone(), to: target.clone(), tq: rotQ(p, rot), t: 0 };
}
function sendHome(p) { p.state = 'home'; p.anim = { from: p.obj.position.clone(), fq: p.obj.quaternion.clone(), to: p.home.p.clone(), tq: p.home.q.clone(), t: 0 }; }

function partPos(p) { return p.obj.position; }
function dropPart(p) {
  const st = cur(); const pos = partPos(p);
  if (p.tool) {
    if (p.id === 'paste' && st.type === 'paste' && pos.distanceTo(BMB(...L.socket, 0.01)) < 0.06) {
      pasteBlob.visible = true; pasteBlob.scale.set(0.2, 0.2, 0.1); pasteBlob.userData.grow = 0; sendHome(p);
      stepDone('Una goccia grande come un pisello: la pressione del dissipatore la spalmerà.'); return;
    }
    sendHome(p); return;
  }
  // slot multipli (RAM)
  if (p.slots) {
    let best = null, bd = 0.03; for (const s of p.slots) { const d = pos.distanceTo(s.p); if (d < bd && !s.taken) { bd = d; best = s; } }
    if (!best) { sendHome(p); return; }
    if (p.rot !== 0) { sendHome(p); return setMsg('Il modulo è al contrario: la tacca nei contatti non coincide con il dentino dello slot. Non spingere: si rompe lo slot! Premi "Ruota" (giro di 180°) e riprova.', 'err'); }
    if (!best.ok) { sendHome(p); return setMsg(`Slot ${best.name}: funzionerebbe, ma non è il posto giusto. Con 2 moduli si usano A2 e B2 (il 2° e il 4° slot partendo dalla CPU): così ogni modulo sta su un canale diverso (A e B) e la CPU legge da tutti e due insieme. È il dual channel: il doppio della banda (89,6 GB/s invece di 44,8).`, 'err'); }
    best.taken = p; install(p, best.p, 0); p.slot = best;
    if (DIMM.filter(s => s.taken).length === 2) stepDone('Dual channel attivo: canale A (A2) + canale B (B2).');
    else setMsg(`Modulo inserito in ${best.name}: i ganci si chiudono con un "clic". Ora l'altro modulo.`, 'ok');
    return;
  }
  const d = p.target ? pos.distanceTo(p.target) : 1;
  const x1 = p.id === 'gpu' ? p.target.clone().add(V((60.5 - 92.5) * MM, -(slotV(3) - slotV(L.x16k)) * MM, 0)) : null;   // la scheda infilata nello slot x1
  if (x1 && pos.distanceTo(x1) < d && pos.distanceTo(x1) < 0.05) { sendHome(p); return setMsg('Questo è lo slot PCIe x1, troppo corto per la scheda video: va nello slot PCIe x16, quello lungo e rinforzato in metallo.', 'err'); }
  if (d < (p.id === 'mobo' || p.id === 'panel' ? 0.09 : 0.06)) {
    if (p.rot !== 0) {
      sendHome(p);
      if (p.id === 'cpu') return setMsg('La CPU è girata male: il triangolino dorato della CPU deve stare sullo stesso angolo del triangolino del socket (in basso a sinistra). La CPU AM5 entra in un solo verso grazie a due tacche sui lati: se la forzi pieghi i contatti del socket e la scheda madre è da buttare. Premi "Ruota".', 'err');
      if (p.id === 'cfan') return setMsg('La ventola è girata: soffierebbe l\'aria calda verso il davanti del case, contro il flusso delle altre ventole. Le frecce sul telaio della ventola mostrano dove va l\'aria. Premi "Ruota".', 'err');
      return setMsg('Orientamento sbagliato: premi "Ruota".', 'err');
    }
    install(p, p.target, 0);
    if (p.id === 'mobo') CS.holes.forEach(h => h.visible = false);
    if (p.id === 'cooler') pasteBlob.userData.spread = true;
    stepDone({ mobo: 'Le prese I/O combaciano con l\'apertura sul retro.', cpu: 'La CPU è caduta al suo posto da sola, senza forzare.', gpu: 'Clic! Il gancio dello slot PCIe ha bloccato la scheda.', cooler: 'La pasta si è spalmata in uno strato sottilissimo.' }[p.id]);
    return;
  }
  sendHome(p);
}
function tryGrab(p) {
  const st = cur();
  if (p.state === 'installed') { showCard(p.info); return false; }
  if (p.tool) {
    if (p.id === 'paste' && st.type !== 'paste') { showCard('paste'); setMsg('La pasta termica serve più avanti, dopo aver chiuso il socket con la CPU.', 'err'); return false; }
    return true;
  }
  if (st.type === 'place' && st.parts.includes(p.id)) return true;
  showCard(p.info);
  setMsg('Non ancora: ' + (NOT_YET[p.id] || NOT_YET[p.info] || 'ogni pezzo ha il suo momento.') + ' Adesso: «' + STEP_TEXT[st.id][0].replace(/^\d+\.\s*/, '') + '».', 'err');
  return false;
}
function clickHole(h) {
  if (cur().type !== 'standoff') return;
  if (!h.userData.ok) return setMsg('Qui la scheda madre ATX non ha un foro (è un foro per altri formati). Un distanziale in questo punto toccherebbe le piste sul retro della scheda: cortocircuito! Scegli un altro foro.', 'err');
  if (h.userData.done) return;
  addStandoff(h); const n = standoffs.length;
  if (n === 9) stepDone('9 distanziali, uno per ogni foro ATX.'); else setMsg(`Distanziale avvitato (${n} di 9).`, 'ok');
}
function clickLever() {
  const st = cur();
  if (st.type !== 'lever') { showCard('mobo'); return setMsg(S.lever ? 'Prima metti la CPU, poi chiudi la leva.' : 'La leva del socket si apre solo quando serve, per inserire la CPU.', ''); }
  if (st.open) { S.lever = true; stepDone('La leva è alzata e la piastra è aperta.'); }
  else { S.lever = false; stepDone('La piastra preme la CPU sui contatti: la leva è agganciata.'); }
}
function clickCover(c) {
  if (cur().type !== 'covers') return showCard('case');
  if (c.userData.k !== 1 && c.userData.k !== 2) return setMsg('Non questa: togli le 2 coperture all\'altezza dello slot PCIe x16 (la 2ª e la 3ª dall\'alto). La scheda video è spessa 2 slot.', 'err');
  if (c.userData.gone) return; c.userData.gone = true; c.userData.fly = 0;
  if (CS.covers[1].userData.gone && CS.covers[2].userData.gone) stepDone('Le aperture per le uscite video sono libere.');
  else setMsg('Copertura tolta: ora l\'altra.', 'ok');
}
function dropCable(c) {
  const pos = c.headObj.position; const st = cur();
  if (pos.distanceTo(c.plug()) < 0.045) { connectCable(c); stepDone(c.id === 'fp' ? 'Ora il pulsante del case può "parlare" con la scheda madre.' : 'Connettore inserito fino al clic del gancetto.'); return; }
  // ha provato una presa sbagliata?
  for (const o of Object.values(CABLES)) if (o !== c && o.when() && pos.distanceTo(o.plug()) < 0.04) {
    let m = 'Non entra: la forma dei pin e il numero dei contatti sono diversi apposta, per non sbagliare.';
    if (c.id === 'eps' && o.id === 'pcie') m = 'Attenzione! L\'EPS (CPU) e il PCIe 8 pin si somigliano, ma hanno chiavi diverse: l\'EPS non entra nella scheda video. Va in alto a sinistra, su CPU_PWR1.';
    if (c.id === 'pcie' && o.id === 'eps') m = 'Attenzione! Il PCIe 8 pin somiglia all\'EPS della CPU, ma ha chiavi diverse e non entra: va sulla scheda video.';
    c.headPos = c.loose(); c.headObj.position.copy(c.headPos); updateCable(c);
    return setMsg(m, 'err');
  }
  c.headPos = c.loose(); c.headObj.position.copy(c.headPos); updateCable(c);
}

/* ================= accensione ================= */
function pressPower() {
  if (S.booted) return setMsg('Il PC è già acceso.', 'ok');
  const P = id => parts[id].state === 'installed', K = id => CABLES[id].connected;
  const leds = { CPU: false, DRAM: false, VGA: false, BOOT: false };
  let m = null;
  if (!P('psu')) m = 'Non succede niente: manca l\'alimentatore, nessuno dà corrente al PC.';
  else if (!K('fp')) m = 'Non succede niente! Il pulsante del case non è collegato all\'alimentatore: chiude un contatto sulla scheda madre tramite il cavo F_PANEL. Manca il cavo del pannello frontale.';
  else if (!K('c24')) m = 'Niente: senza il cavo ATX 24 pin la scheda madre non riceve corrente e non può dire all\'alimentatore di accendersi (segnale PS_ON#).';
  else if (!K('eps')) { m = 'Le ventole girano, ma lo schermo resta nero e il LED CPU è rosso: manca il cavo EPS 8 pin, la CPU non riceve energia.'; leds.CPU = true; }
  else if (!P('ram1') || !P('ram2')) { m = 'LED DRAM acceso: manca la RAM, la CPU non ha dove caricare niente.'; leds.DRAM = true; }
  else if (!K('pcie')) { m = 'LED VGA acceso: la scheda video non ha il suo cavo PCIe 8 pin (lo slot da solo dà al massimo 75 W, lei ne vuole 115).'; leds.VGA = true; }
  else if (!K('fan')) m = 'Sullo schermo: "CPU Fan Error!". La scheda madre non sente la ventola su CPU_FAN: senza ventola la CPU surriscalderebbe.';
  else if (STEPS[S.step].type !== 'power' && STEPS[S.step].type !== 'sim') m = 'Quasi! Prima finisci il montaggio: chiudi il case. Con il case chiuso l\'aria segue il percorso giusto e i componenti sono protetti.';
  for (const [k, on] of Object.entries(leds)) setLed(k, on ? 0xff2a2a : null);
  if (m) { setMsg(m, 'err'); if (leds.CPU || leds.DRAM || leds.VGA) setTimeout(() => Object.keys(leds).forEach(k => setLed(k, null)), 4000); return; }
  S.booted = true; nextStep(); sim.boot();
}
function setLed(n, color) { const m = mobo.leds[n].material; if (color == null) { m.color.setHex(0x331111); m.emissive.setHex(0); } else { m.color.setHex(color); m.emissive.setHex(color); m.emissiveIntensity = 2; } }

/* ================= "fai tu" (per il prof) ================= */
function autoStep() {
  const st = cur();
  if (st.type === 'info' || st.type === 'sim') return nextStep();
  if (st.type === 'standoff') { CS.holes.filter(h => h.userData.ok && !h.userData.done).forEach(addStandoff); return stepDone(); }
  if (st.type === 'place') {
    for (const id of st.parts) { const p = parts[id]; if (p.state === 'installed') continue; p.rot = 0; if (p.slots) { const s = DIMM.find(s => s.ok && !s.taken); s.taken = p; p.slot = s; install(p, s.p, 0); } else install(p, p.target, 0); if (id === 'cooler') pasteBlob.userData.spread = true; if (id === 'mobo') CS.holes.forEach(h => h.visible = false); }
    return stepDone();
  }
  if (st.type === 'screws') { screws.forEach(s => { s.progress = 1; s.done = true; placeScrew(s); s.marker.visible = false; }); return stepDone(); }
  if (st.type === 'lever') return clickLever();
  if (st.type === 'paste') { pasteBlob.visible = true; pasteBlob.userData.grow = 0; return stepDone(); }
  if (st.type === 'covers') { CS.covers.slice(1, 3).forEach(c => { if (!c.userData.gone) { c.userData.gone = true; c.userData.fly = 0; } }); return stepDone(); }
  if (st.type === 'cable') { connectCable(CABLES[st.cable]); return stepDone(); }
  if (st.type === 'power') return pressPower();
}
function autoAll() { let n = 0; while (cur().type !== 'power' && n++ < 60) autoStep(); for (const p of Object.values(parts)) if (p.anim) p.anim.t = 0.999; }

/* ================= viti: avvitare ================= */
function turnScrew(s, turnsDelta) {
  if (s.done) return;
  const need = S.fastScrews ? 2 : 6;
  s.progress = Math.max(0, Math.min(1, s.progress + turnsDelta / need)); placeScrew(s);
  if (s.progress >= 1) {
    s.done = true; s.marker.visible = false; const left = screws.filter(x => !x.done).length;
    if (!left) stepDone('Tutte le viti sono strette.'); else setMsg(`Vite stretta! Ne mancano ${left}.`, 'ok');
  }
}

/* ================= scheda del pezzo ================= */
function showCard(id) { if (!PARTS[id]) return; S.card = id; renderCard(); drawVRPanel(); }
function renderCard() {
  const el = $('#card'); const d = PARTS[S.card]; el.hidden = !d; if (!d) return;
  $('#cardName').textContent = d.name;
  document.querySelectorAll('#cardTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.cardTab));
  const body = $('#cardBody');
  if (S.cardTab === 'specs') body.innerHTML = '<table>' + d.specs.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('') + '</table>';
  else body.innerHTML = `<p>${S.cardTab === 'simple' ? d.simple : d.tech}</p>`;
}

/* ================= UI HTML ================= */
function renderUI() {
  const st = cur(); const [title, body] = STEP_TEXT[st.id];
  const n = STEPS.filter(s => !['info', 'sim'].includes(s.type)).length, i = Math.min(n, STEPS.slice(0, S.step).filter(s => !['info', 'sim'].includes(s.type)).length);
  $('#stepNum').textContent = st.type === 'info' ? 'Introduzione' : st.type === 'sim' ? 'Simulazione' : `Passo ${i + 1} di ${n}`;
  $('#bar i').style.width = (i / n * 100) + '%';
  $('#stepTitle').textContent = title.replace(/^\d+\.\s*/, ''); $('#stepBody').textContent = body;
  const msg = $('#msg'); msg.hidden = !S.msg; msg.textContent = S.msg || ''; msg.className = S.msgTone;
  $('#btnNext').hidden = st.type !== 'info';
  $('#btnRotate').disabled = !S.held || S.held.rotN < 2;
  $('#btnTool').textContent = S.tool ? 'Posa il cacciavite' : 'Prendi il cacciavite';
  $('#btnScrewMode').textContent = 'Viti: ' + (S.fastScrews ? 'rapide' : 'realistiche');
  $('#btnSim').hidden = st.type !== 'sim';
  drawVRPanel();
}
$('#btnNext').onclick = () => nextStep();
$('#btnHint').onclick = () => hint();
$('#btnRotate').onclick = () => rotateHeld();
$('#btnAuto').onclick = () => autoStep();
$('#btnAll').onclick = () => { autoAll(); setMsg('Montaggio completato in automatico (modalità prof). Premi il pulsante di accensione sul case.', 'ok'); };
$('#btnTool').onclick = () => toggleTool();
$('#btnScrewMode').onclick = () => { S.fastScrews = !S.fastScrews; screws.forEach(placeScrew); renderUI(); };
$('#btnReset').onclick = () => location.reload();
$('#btnSim').onclick = () => sim.openPanel();
$('#btnQuiz').onclick = () => startQuiz();
document.querySelectorAll('#views button').forEach(b => b.onclick = () => flyTo(b.dataset.view));
document.querySelectorAll('#cardTabs button').forEach(b => b.onclick = () => { S.cardTab = b.dataset.tab; renderCard(); drawVRPanel(); });
$('#cardClose').onclick = () => { S.card = null; renderCard(); drawVRPanel(); };
function hint() {
  const st = cur(); clearGhosts();
  if (st.type === 'place') for (const id of st.parts) { const p = parts[id]; if (p.slots) DIMM.filter(s => s.ok && !s.taken).forEach(s => showGhost(p, s.p, 0)); else if (p.state !== 'installed') showGhost(p, p.target, 0); }
  if (st.type === 'standoff') { S.help = true; CS.holes.forEach(h => { if (h.userData.ok && !h.userData.done) h.children[0].material.color.setHex(0x3ddc84); }); }
  if (st.type === 'covers') CS.covers.slice(1, 3).forEach(c => c.material = M.ghost);
  if (st.type === 'cable' || st.type === 'paste') enterStep();
  const tips = { cpu: 'Il triangolino della CPU va in basso a sinistra, come quello stampato sul socket.', ram: 'Slot A2 e B2: il 2° e il 4° partendo dalla CPU (quelli grigi). Tacca allineata al dentino.', standoff: 'I fori giusti sono quelli verdi: corrispondono ai 9 fori della scheda ATX.', screws: 'Prendi il cacciavite, poi tieni premuto sulla vite e gira in tondo in senso orario (o usa la rotellina).', cable: 'Trascina il connettore fino alla sagoma luminosa.', power: 'Il pulsante è sopra il case, in alto a destra.' };
  if (isVR()) Object.assign(tips, { screws: 'Prendi il cacciavite, porta la punta sulla vite (l\'anello diventa verde), poi tieni premuto il grilletto o gira il polso.', cable: 'Prendi lo spinotto con il grilletto e portalo sulla sagoma luminosa.', power: 'Il pulsante è sopra il case, in alto a destra: puntalo e premi il grilletto.' });
  setMsg(tips[st.id] || tips[st.type] || 'Segui la sagoma luminosa.', 'hint');
}
function rotateHeld() { const p = S.held; if (!p || p.rotN < 2) return; p.rot = (p.rot + 1) % p.rotN; renderUI(); }
function toggleTool() {
  const d = parts.driver;
  if (S.tool) { S.tool = null; sendHome(d); } else { S.tool = 'driver'; d.state = 'held'; d.anim = null; }
  renderUI();
}

/* ================= camera ================= */
let fly = null;
// inquadra un gruppo di punti (pezzo sul banco + posto dove va)
function frameOn(pts, dir = V(0.12, 0.62, 1), minD = 0.3) {
  if (renderer.xr.isPresenting) return;
  const box = new THREE.Box3().setFromPoints(pts), c = box.getCenter(V()), r = Math.max(0.09, box.getSize(V()).length() / 2 + 0.04);
  const d = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
  dir = dir.clone().normalize();
  fly = { t: 0, p0: camera.position.clone(), p1: c.clone().addScaledVector(dir, Math.max(minD, d)), t0: controls.target.clone(), t1: c };
}
function flyTo(name) {
  const v = VIEWS[name]; if (!v || renderer.xr.isPresenting) return;
  fly = { t: 0, p0: camera.position.clone(), p1: V(...v[0]), t0: controls.target.clone(), t1: V(...v[1]) };
}

/* ================= input con il mouse ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let pointer = null;    // { x, y, id, hit, dragging, kind }
const pickRoots = () => [...Object.values(parts).map(p => p.obj), CS.group, ...Object.values(CABLES).map(c => c.headObj), ...screws.map(s => s.obj), ...screws.map(s => s.marker), monitor];
function hitAt(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  return firstHit(ray.intersectObjects(pickRoots(), true));
}
function firstHit(hits) {
  // le viti da stringere hanno la precedenza se sono appena dietro un altro oggetto (più facili da prendere)
  const sh = hits.find(h => h.object.userData.screw && !h.object.userData.screw.done);
  if (sh && hits.length && sh.distance - hits[0].distance < 0.05) return { kind: 'screw', screw: sh.object.userData.screw, point: sh.point };
  for (const h of hits) {
    const o = h.object; if (!o.visible || ghosts.includes(o)) continue;
    let vis = true; o.traverseAncestors(a => { if (!a.visible) vis = false; }); if (!vis) continue;
    if (o.userData.screw && !o.userData.screw.done) return { kind: 'screw', screw: o.userData.screw, point: h.point };
    if (o.userData.cable) return { kind: 'cable', cable: o.userData.cable, point: h.point };
    if (o.userData.ref) { const p = o.userData.ref; if (p === parts.driver && S.tool) continue; if (p.id === 'mobo' && (o.parent === mobo.lever || o === mobo.lever.children[0])) return { kind: 'lever', point: h.point }; return { kind: 'part', part: p, point: h.point }; }
    if (o.userData.kind === 'hole') { if (!o.visible) continue; return { kind: 'hole', hole: o, point: h.point }; }
    if (o.userData.kind) return { kind: o.userData.kind, obj: o, point: h.point };
  }
  return null;
}
const dragPlane = new THREE.Plane(), tmpV = V(), camDir = V();
function planeThrough(p) { camera.getWorldDirection(camDir); dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), stage.localToWorld(p.clone())); }
function rayOnPlane(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(dragPlane, V()) && stage.worldToLocal(ray.ray.intersectPlane(dragPlane, V())); }

renderer.domElement.addEventListener('pointerdown', e => {
  if (renderer.xr.isPresenting) return;
  const h = hitAt(e.clientX, e.clientY);
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, hit: h, dragging: false, t: performance.now() };
  if (!h) return;
  if (h.kind === 'screw' && S.tool) { controls.enabled = false; pointer.turning = true; pointer.ang = screenAngle(h.screw, e.clientX, e.clientY); return; }
  if (h.kind === 'part' || h.kind === 'cable') controls.enabled = false;
});
addEventListener('pointermove', e => {
  if (renderer.xr.isPresenting) return;
  if (!pointer) { hover(e.clientX, e.clientY); if (S.tool) toolFollow(e.clientX, e.clientY); return; }
  const h = pointer.hit;
  if (pointer.turning) {
    const s = h.screw, a = screenAngle(s, e.clientX, e.clientY); let d = a - pointer.ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    pointer.ang = a; turnScrew(s, d / (2 * Math.PI) * screwSign(s)); pointer.moved = true; return;
  }
  if (S.tool) toolFollow(e.clientX, e.clientY);
  if (!h) return;
  if (!pointer.dragging && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6) {
    if (h.kind === 'part' && h.part.id === 'driver') { toggleTool(); showCard('screwdriver'); pointer.hit = null; controls.enabled = true; return; }
    if (h.kind === 'part') { if (!tryGrab(h.part)) { pointer.hit = null; controls.enabled = true; return; } startHold(h.part); pointer.dragging = true; }
    else if (h.kind === 'cable') { if (cur().type !== 'cable' || cur().cable !== h.cable.id || h.cable.connected) { showCard(h.cable.info); pointer.hit = null; controls.enabled = true; return; } pointer.dragging = true; planeThrough(h.cable.plug()); }
  }
  if (pointer.dragging) {
    const p = rayOnPlane(e.clientX, e.clientY); if (!p) return;
    if (h.kind === 'part') moveHeld(p);
    else { const c = h.cable; c.headObj.position.copy(p.distanceTo(c.plug()) < 0.03 ? c.plug() : p); updateCable(c); }
  }
});
addEventListener('pointerup', e => {
  if (renderer.xr.isPresenting || !pointer) return;
  const h = pointer.hit, wasDrag = pointer.dragging; controls.enabled = true;
  if (pointer.turning) { if (!pointer.moved && performance.now() - pointer.t < 250) { /* tocco breve */ } pointer = null; return; }
  pointer = null;
  if (!h) return;
  if (wasDrag) { if (h.kind === 'part') releaseHeld(); else dropCable(h.cable); return; }
  click(h);
});
renderer.domElement.addEventListener('wheel', e => {
  if (!S.tool) return; const h = hitAt(e.clientX, e.clientY); if (h?.kind !== 'screw') return;
  e.preventDefault(); e.stopImmediatePropagation(); turnScrew(h.screw, (e.deltaY > 0 ? 1 : -1) * 0.125);
}, { passive: false, capture: true });
function click(h) {
  if (h.kind === 'part') {
    const p = h.part;
    if (p.id === 'driver') { showCard('screwdriver'); toggleTool(); return; }
    showCard(p.info); if (p.state !== 'installed' && !p.tool) { const st = cur(); if (!(st.type === 'place' && st.parts.includes(p.id))) tryGrab(p); }
    return;
  }
  if (h.kind === 'screw') { if (!S.tool) setMsg('Serve il cacciavite: le viti non si stringono con le dita! Tocca il cacciavite sul banco per prenderlo.', 'err'); return; }
  if (h.kind === 'hole') return clickHole(h.hole);
  if (h.kind === 'lever') return clickLever();
  if (h.kind === 'cover') return clickCover(h.obj);
  if (h.kind === 'power') return pressPower();
  if (h.kind === 'cable') return showCard(h.cable.info);
  if (h.kind === 'info') return showCard(h.obj.userData.info);
}
function screenAngle(s, x, y) { const p = stage.localToWorld(s.p.clone()).project(camera); const sx = (p.x + 1) / 2 * innerWidth, sy = (1 - p.y) / 2 * innerHeight; return Math.atan2(y - sy, x - sx); }
function screwSign(s) { camera.getWorldDirection(camDir); return s.axis.dot(camDir) < 0 ? 1 : -1; }   // orario visto dalla testa = stringere
// tenere premuto sulla vite gira piano (per la LIM)
function holdTurn(dt) { if (pointer?.turning && performance.now() - pointer.t > 400) turnScrew(pointer.hit.screw, dt * 0.6); }

const tip = $('#tip');
function hover(x, y) {
  const h = hitAt(x, y); let name = null;
  if (h?.kind === 'part') name = PARTS[h.part.info]?.name; else if (h?.kind === 'cable') name = PARTS[h.cable.info].name; else if (h?.kind === 'screw') name = 'Vite'; else if (h?.kind === 'hole') name = 'Foro per distanziale'; else if (h?.kind === 'lever') name = 'Leva del socket'; else if (h?.kind === 'cover') name = 'Copertura slot'; else if (h?.kind === 'power') name = 'Pulsante di accensione';
  renderer.domElement.style.cursor = h && h.kind !== 'info' ? 'pointer' : '';
  tip.hidden = !name; if (name) { tip.textContent = name; tip.style.left = (x + 16) + 'px'; tip.style.top = (y + 12) + 'px'; }
}
// il cacciavite segue il mouse e si allinea alla vite sotto il cursore
function toolFollow(x, y) {
  const d = parts.driver.obj; const h = pointer?.turning ? pointer.hit : hitAt(x, y);
  if (h?.kind === 'screw') { const s = h.screw; d.position.copy(s.obj.position).addScaledVector(s.axis, 0.0036); d.quaternion.setFromUnitVectors(AX.y, s.axis); return; }
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const p = stage.worldToLocal(ray.ray.at(Math.min(0.45, camera.position.distanceTo(controls.target) * 0.7), V()));
  d.position.copy(p); camera.getWorldDirection(camDir); d.quaternion.setFromUnitVectors(AX.y, camDir.clone().negate().add(V(0.3, 0.4, 0)).normalize());
}

/* ================= tenere un pezzo (mouse e VR) ================= */
function startHold(p) { S.held = p; p.state = 'held'; p.anim = null; if (p.id === 'paste') planeThrough(BMB(...L.socket, 0.012)); else if (p.target || p.slots) planeThrough((p.target || p.slots[1].p).clone().add(p.center.clone().applyQuaternion(carryQ(p)))); else planeThrough(p.obj.position); hideCardOnHold(); renderUI(); }
function hideCardOnHold() {}
function carryQ(p) { return p.tool ? p.home.q.clone() : rotQ(p); }
function moveHeld(p) {
  const h = S.held; if (!h) return;
  const q = carryQ(h); h.obj.quaternion.slerp(q, 0.35);
  let pos = p.clone().sub(h.center.clone().applyQuaternion(q));
  // calamita vicino al posto giusto
  const tg = h.slots ? h.slots.filter(s => !s.taken).map(s => s.p) : h.target ? [h.target] : [];
  let best = null, bd = h.slots ? 0.006 : 0.025; for (const t of tg) { const d = pos.distanceTo(t); if (d < bd) { bd = d; best = t; } } if (best) pos = best.clone();
  if (h.id === 'paste') { const c = BMB(...L.socket, 0.012); if (pos.distanceTo(c) < 0.05) { pos = c; h.obj.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(AX.x, Math.PI / 2)); } }
  h.obj.position.copy(pos);
}
function releaseHeld() { const p = S.held; if (!p) return; S.held = null; dropPart(p); renderUI(); }
addEventListener('keydown', e => {
  if (e.key === 'r' || e.key === 'R') rotateHeld();
  if (e.key === 'Escape' && S.tool) toggleTool();
});

/* ================= VR ================= */
const vrUI = new THREE.Group(); vrUI.visible = false; stage.add(vrUI);
const panelCanvas = document.createElement('canvas'); panelCanvas.width = 1024; panelCanvas.height = 700;
const panelTex = new THREE.CanvasTexture(panelCanvas); panelTex.colorSpace = THREE.SRGBColorSpace;
const vrPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.424), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true }));
vrPanel.position.set(-0.6, TABLE + 0.52, -0.3); vrPanel.rotation.y = 0.5; vrUI.add(vrPanel);
function wrap(ctx, text, maxW) { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }
let vrDirty = true;
function drawVRPanel() { vrDirty = true; }
function paintVRPanel() {
  if (!isVR() || !vrDirty) return; vrDirty = false;
  const ctx = panelCanvas.getContext('2d'); ctx.clearRect(0, 0, 1024, 700);
  ctx.fillStyle = 'rgba(14,22,36,0.95)'; ctx.beginPath(); ctx.roundRect(0, 0, 1024, 700, 36); ctx.fill();
  if (sim.active && sim.diagram) { ctx.drawImage(sim.diagram, 12, 12, 1000, 586); ctx.fillStyle = '#fff'; ctx.font = '600 30px system-ui'; wrap(ctx, sim.caption(), 980).slice(0, 3).forEach((l, i) => ctx.fillText(l, 22, 632 + i * 32)); panelTex.needsUpdate = true; return; }
  const st = cur(); const [title, body] = STEP_TEXT[st.id];
  let y = 70;
  ctx.fillStyle = '#4cc2ff'; ctx.font = '600 30px system-ui'; ctx.fillText($('#stepNum').textContent, 44, 50);
  ctx.fillStyle = '#fff'; ctx.font = '700 50px system-ui'; ctx.textBaseline = 'top'; ctx.fillText(title.replace(/^\d+\.\s*/, ''), 44, y); y += 70;
  ctx.fillStyle = '#d6deea'; ctx.font = '400 30px system-ui'; for (const l of wrap(ctx, body, 940).slice(0, 4)) { ctx.fillText(l, 44, y); y += 37; }
  y += 8; for (const g of guideVRLines) { ctx.font = (g.now ? '700 ' : '400 ') + '31px system-ui'; ctx.fillStyle = g.now ? '#ffc94c' : '#9fb0c6'; const ls = wrap(ctx, (g.now ? '▶ ' : '•  ') + g.t, 930).slice(0, 2); for (const l of ls) { ctx.fillText(l, 44, y); y += 37; } }
  if (S.msg) { y += 10; ctx.fillStyle = { ok: '#3ddc84', err: '#ff6b6b', hint: '#ffc94c' }[S.msgTone] || '#9fdcff'; ctx.font = '600 32px system-ui'; for (const l of wrap(ctx, S.msg, 940).slice(0, 6)) { ctx.fillText(l, 44, y); y += 40; } }
  if (S.card && PARTS[S.card] && y < 520) { const d = PARTS[S.card]; y += 14; ctx.fillStyle = '#ffc94c'; ctx.font = '700 30px system-ui'; ctx.fillText(d.name, 44, y); y += 40; ctx.fillStyle = '#c7d1de'; ctx.font = '400 28px system-ui'; for (const l of wrap(ctx, S.cardTab === 'tech' ? d.tech : d.simple, 940).slice(0, Math.floor((680 - y) / 34))) { ctx.fillText(l, 44, y); y += 34; } }
  ctx.textBaseline = 'alphabetic'; panelTex.needsUpdate = true;
}
const menu = new THREE.Group(); menu.rotation.order = 'YXZ'; vrUI.add(menu);
function vrButton(label, id, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const ctx = c.getContext('2d');
  ctx.fillStyle = color || '#1d2a40'; ctx.beginPath(); ctx.roundRect(4, 4, 504, 152, 36); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#fff'; let fz = 56; do { ctx.font = `700 ${fz}px system-ui`; fz -= 4; } while (ctx.measureText(label).width > 470 && fz > 22);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 256, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.0375), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.userData.action = id; return m;
}
let menuKey = '';
function buildVRMenu() {
  const simOn = sim.active;
  const moveRows = [['▲ Avvicinati', 'fwd'], ['▼ Allontanati', 'back'], ['↺ Girati', 'turnL'], ['Girati ↻', 'turnR'], ['Banco su', 'up'], ['Banco giù', 'down'], ['Ricentra', 'recenter', '#23756a'], [tut.active ? 'Fine allenamento' : 'Allenamento', 'tutorial', '#8a6d1f']];
  const list = simOn ? [['Avanti ▶', 'simNext', '#2a7fd4'], ['Auto', 'simAuto'], [sim.disk === 'nvme' ? 'Disco: SSD' : 'Disco: HDD', 'simDisk'], ['Tempi', 'simTimes'], ['Quiz', 'quiz'], ['Esci VR', 'vrexit', '#7c5cff'], ...moveRows]
    : [['Ruota pezzo', 'rotate', '#2a7fd4'], ['Suggerimento', 'hint'], ['Avanti', 'next'], ['Fai tu (prof)', 'auto'], ['Gira il banco', 'turn'], ['Semplice / Tecnico', 'tab'], ['Viti ' + (S.fastScrews ? 'rapide' : 'lente'), 'screwmode'], ['Esci VR', 'vrexit', '#7c5cff'], ...moveRows];
  const key = JSON.stringify(list); if (key === menuKey) return; menuKey = key;
  for (const m of [...menu.children]) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); menu.remove(m); }
  const cols = 4; list.forEach(([label, id, color], i) => { const m = vrButton(label, id, color); m.position.set(((i % cols) - (cols - 1) / 2) * 0.13, -Math.floor(i / cols) * 0.045, 0); menu.add(m); });
}
function vrAction(a) {
  if (a === 'vrexit') { if (S.fakeVR) return; return renderer.xr.getSession()?.end(); }
  if (a.startsWith('tut:')) return tut.button(a.slice(4));
  // movimento (anche per chi usa le mani al posto dei controller)
  if (a === 'fwd' || a === 'back') { const d = a === 'fwd' ? 0.25 : -0.25; moveUser(d, 0); tut.event('move', d); return; }
  if (a === 'turnL' || a === 'turnR') return turnUser(a === 'turnR' ? 1 : -1);
  if (a === 'up' || a === 'down') { setHeight(S.vrH + (a === 'up' ? 0.05 : -0.05)); tut.event('height'); return; }
  if (a === 'recenter') return recenter();
  if (a === 'tutorial') { if (tut.active) tut.stop(false); else tut.start(); return; }
  if (tut.active) {
    if (tut.steps[tut.i].id === 'menu') return tut.event('menu', a);
    if (a === 'hint') return tut.hint();
    if (a === 'rotate') { const c = controllers.find(c => tut.holding(c)); tut.rotate(c || null); return; }
    return tut.say('Questo pulsante serve durante il montaggio. Finisci l\'allenamento o premi «Salta allenamento».');
  }
  if (a === 'rotate') { const c = controllers.find(c => c.userData.held); if (c) rotateHeld(); else setMsg('Prendi prima un pezzo, poi premi Ruota (o il tasto A/X).', 'hint'); return; }
  if (a === 'hint') return hint();
  if (a === 'next') return cur().type === 'info' ? nextStep() : setMsg('Completa il passo per andare avanti (o "Fai tu").', 'hint');
  if (a === 'auto') return autoStep();
  if (a === 'turn') { S.vrTurn = S.vrTurn ? 0 : Math.PI; placed = false; placeStage(); return; }
  if (a === 'tab') { S.cardTab = S.cardTab === 'tech' ? 'simple' : 'tech'; renderCard(); drawVRPanel(); return; }
  if (a === 'screwmode') { S.fastScrews = !S.fastScrews; screws.forEach(placeScrew); renderUI(); return; }
  if (a === 'quiz') return startQuiz();
  if (a.startsWith('sim')) return sim.vrAction(a);
}
const handFactory = new XRHandModelFactory();
const controllers = [0, 1].map(i => {
  const c = renderer.xr.getController(i);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x9fdcff })); line.scale.z = 1.5; c.add(line); c.userData.line = line;
  const grip = renderer.xr.getControllerGrip(i); c.userData.grip = grip;
  scene.add(grip);
  const hand = renderer.xr.getHand(i); hand.add(handFactory.createHandModel(hand, 'spheres')); scene.add(hand);
  c.addEventListener('connected', e => { c.userData.src = e.data; setPad(c, e.data.hand ? null : e.data.handedness); });
  c.addEventListener('disconnected', () => { c.userData.src = null; setPad(c, null); });
  c.addEventListener('selectstart', () => vrPress(c, 'trigger'));
  c.addEventListener('selectend', () => vrRelease(c, 'trigger'));
  c.addEventListener('squeezestart', () => vrPress(c, 'grip'));
  c.addEventListener('squeezeend', () => vrRelease(c, 'grip'));
  scene.add(c); return c;
});
/* ---- controller Meta Quest 2 disegnati qui (nessun modello scaricato): i tasti da usare si illuminano ---- */
const padMat = {
  body: new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.6 }),
  key: new THREE.MeshStandardMaterial({ color: 0x3b414b, roughness: 0.4 }),
  hl: new THREE.MeshBasicMaterial({ color: 0xffc94c }),
};
const keyTex = {};
function keyLabel(ch) {
  if (!keyTex[ch]) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const d = cv.getContext('2d'); d.font = '700 46px system-ui'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.lineWidth = 8; d.strokeStyle = '#111'; d.strokeText(ch, 32, 35); d.fillStyle = '#fff'; d.fillText(ch, 32, 35); keyTex[ch] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.008), keyTex[ch]); m.rotation.x = -Math.PI / 2; return m;
}
function buildPad(side) {
  // coordinate dello spazio del raggio: -z = dove punti, +y = in alto; la faccia col pollice è vicino all'origine
  const g = new THREE.Group(), keys = {}, s = side === 'left' ? 1 : -1;
  const add = (parent, geo, mat, x, y, z, rx = 0, key) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); if (key) { keys[key] = m; m.userData.mat = mat; } return m; };
  add(g, new THREE.CylinderGeometry(0.017, 0.014, 0.1, 16), padMat.body, 0, -0.048, 0.068, -0.6435);                       // manico
  add(g, new THREE.TorusGeometry(0.04, 0.0055, 8, 36), padMat.body, -s * 0.004, 0.014, -0.014, -0.35);                      // anello
  add(g, new THREE.BoxGeometry(0.012, 0.009, 0.022), padMat.key, 0, -0.021, 0.012, 0.55, 'trigger');                       // grilletto (sotto, dito indice)
  add(g, new THREE.BoxGeometry(0.011, 0.038, 0.012), padMat.key, s * 0.006, -0.058, 0.055, -0.6435, 'grip');                // impugnatura (davanti al manico, dito medio)
  // faccia col pollice, inclinata verso chi la guarda
  const face = new THREE.Group(); face.position.set(0, -0.004, 0.035); face.rotation.x = 0.35; g.add(face);
  add(face, new THREE.CylinderGeometry(0.025, 0.027, 0.018, 24), padMat.body, 0, 0, 0);
  add(face, new THREE.CylinderGeometry(0.022, 0.022, 0.002, 24), padMat.dark, 0, 0.0095, 0);
  add(face, new THREE.CylinderGeometry(0.0075, 0.0085, 0.008, 16), padMat.key, s * 0.009, 0.013, -0.003, 0, 'stick');       // levetta
  const [lo, hi] = side === 'left' ? ['X', 'Y'] : ['A', 'B'];
  for (const [k, x, z] of [[lo, -s * 0.010, 0.010], [hi, -s * 0.012, -0.005]]) {
    add(face, new THREE.CylinderGeometry(0.005, 0.005, 0.004, 14), padMat.key, x, 0.0115, z, 0, k);
    const l = keyLabel(k); l.position.set(x, 0.0152, z); l.renderOrder = 2; face.add(l);
  }
  g.userData.keys = keys; g.userData.side = side; return g;
}
function setPad(c, side) {
  if (c.userData.pad) { c.remove(c.userData.pad); c.userData.pad = null; }
  if (side) { c.userData.pad = buildPad(side); c.add(c.userData.pad); }
}
// quali tasti accendere: quelli dell'esercizio, oppure quelli utili in quel momento
function litKeys(c) {
  const src = c.userData.src; if (!src) return [];
  const left = src.handedness === 'left';
  if (tut.active) {
    const hl = tut.steps[tut.i].hl || [], out = [];
    for (const k of hl) {
      if (k === 'trigger' || k === 'grip') out.push(k);
      if (k === (left ? 'X' : 'A')) out.push(k); if (k === (left ? 'Y' : 'B')) out.push(k);
      if (k === (left ? 'stickL' : 'stickR')) out.push('stick');
    }
    if (tut.holding(c) && hl.includes(left ? 'X' : 'A')) return [left ? 'X' : 'A'];
    return out;
  }
  if (S.toolHand === c) return c.userData.engaged ? ['trigger'] : [];
  if (c.userData.held?.kind === 'part' && c.userData.held.p.rotN > 1) return [left ? 'X' : 'A'];
  return [];
}
function updatePads(now) {
  const glow = 0.55 + 0.45 * Math.sin(now * 6); padMat.hl.color.setRGB(1, 0.6 + 0.19 * glow, 0.12 + 0.18 * glow);
  for (const c of controllers) {
    const pad = c.userData.pad; if (!pad) continue;
    const lit = litKeys(c);
    for (const [k, m] of Object.entries(pad.userData.keys)) { const on = lit.includes(k); m.material = on ? padMat.hl : m.userData.mat; m.scale.setScalar(on ? 1.25 : 1); }
  }
}
function haptic(c, v, ms) { try { c?.userData.src?.gamepad?.hapticActuators?.[0]?.pulse(v, ms); } catch (e) { /* non tutti i controller vibrano */ } }
const cPos = V(), cDir = V(), tmpM = new THREE.Matrix4();
function castFrom(c, menuOnly = false) {
  tmpM.identity().extractRotation(c.matrixWorld); cPos.setFromMatrixPosition(c.matrixWorld); cDir.set(0, 0, -1).applyMatrix4(tmpM);
  ray.ray.origin.copy(cPos); ray.ray.direction.copy(cDir);
  const b = ray.intersectObjects(menu.children, false)[0]; if (b) return { kind: 'button', button: b.object, d: b.distance };
  if (menuOnly) return null;
  const hs = ray.intersectObjects(pickRoots(), true); const h = firstHit(hs); if (h) h.d = ray.ray.origin.distanceTo(h.point); return h;
}
function holdPoint(c) { cPos.setFromMatrixPosition(c.matrixWorld); tmpM.identity().extractRotation(c.matrixWorld); cDir.set(0, 0, -1).applyMatrix4(tmpM); return stage.worldToLocal(cPos.clone().addScaledVector(cDir, 0.06)); }
function nearestGrab(c) {
  const p = holdPoint(c); let best = null, bd = 0.09;
  for (const r of Object.values(parts)) { if (r.state === 'installed' || r.obj === parts.driver.obj && S.tool) continue; const w = r.obj.position.clone().add(r.center.clone().applyQuaternion(r.obj.quaternion)); const d = w.distanceTo(p) - Math.max(r.size.x, r.size.y, r.size.z) * 0.35; if (d < bd) { bd = d; best = { kind: 'part', part: r }; } }
  for (const cb of Object.values(CABLES)) if (cb.headObj.visible && !cb.connected) { const d = cb.headObj.position.distanceTo(p); if (d < Math.min(bd, 0.05)) { bd = d; best = { kind: 'cable', cable: cb }; } }
  return best;
}
function vrPress(c, btn) {
  if (tut.active) {
    // vince quello che il raggio tocca per primo: un pulsante del menu o un oggetto del banco di prova
    const mh = btn === 'trigger' && !tut.holding(c) ? castFrom(c, true) : null, th = mh ? tut.cast(c) : null;
    if (mh && (!th || mh.d <= th.d)) { haptic(c, 0.3, 30); vrAction(mh.button.userData.action); return; }
    tut.press(c, btn); return;
  }
  if (c.userData.held) return;
  // cacciavite in mano: il grilletto gira la vite agganciata
  if (S.toolHand === c) { if (btn === 'trigger') c.userData.turning = true; return; }
  let h = btn === 'grip' ? nearestGrab(c) : null;
  if (!h) h = castFrom(c);
  if (!h) return;
  if (h.kind === 'button') { haptic(c, 0.3, 30); return vrAction(h.button.userData.action); }
  if (h.kind === 'part') {
    const p = h.part;
    if (p.id === 'driver') { S.tool = 'driver'; S.toolHand = c; p.state = 'held'; p.anim = null; showCard('screwdriver'); haptic(c, 0.4, 40); renderUI(); return; }
    if (!tryGrab(p)) { haptic(c, 0.8, 150); return; } showCard(p.info); haptic(c, 0.4, 40);
    c.userData.held = { kind: 'part', p, fly: 0 }; S.held = p; p.state = 'held'; p.anim = null; renderUI(); return;
  }
  if (h.kind === 'cable') { const cb = h.cable; if (cur().type !== 'cable' || cur().cable !== cb.id || cb.connected) { showCard(cb.info); return; } c.userData.held = { kind: 'cable', cb }; haptic(c, 0.4, 40); return; }
  if (h.kind === 'screw') { setMsg('Prendi il cacciavite (grilletto o impugnatura sul cacciavite), poi appoggia la punta sulla vite.', 'hint'); return; }
  click(h);
}
function vrRelease(c, btn) {
  if (tut.active && tut.release(c, btn)) return;
  if (S.toolHand === c) { if (btn === 'trigger') c.userData.turning = false; if (btn === 'grip' && !c.userData.engaged) { S.tool = null; S.toolHand = null; sendHome(parts.driver); renderUI(); } return; }
  const h = c.userData.held; if (!h) return; c.userData.held = null;
  if (h.kind === 'part') { S.held = h.p; releaseHeld(); }
  else dropCable(h.cb);
}
/* ---- muoversi nel laboratorio: si sposta il mondo (stage), non la persona ---- */
function headPose() {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  const p = V(), q = new THREE.Quaternion(); cam.getWorldPosition(p); cam.getWorldQuaternion(q);
  const f = V(0, 0, -1).applyQuaternion(q); return { p, f, yaw: Math.atan2(-f.x, -f.z) };
}
function moveUser(fwd, side) {   // metri in avanti e a destra rispetto a dove guardi
  const { yaw } = headPose(); const f = V(-Math.sin(yaw), 0, -Math.cos(yaw)), r = V(Math.cos(yaw), 0, -Math.sin(yaw));
  stage.position.addScaledVector(f, -fwd).addScaledVector(r, -side);
}
function turnUser(s) {           // scatto di 30°: s = +1 a destra, -1 a sinistra
  const { p } = headPose(); const a = s * Math.PI / 6; const o = stage.position.clone().sub(p).applyAxisAngle(AX.y, a);
  stage.position.set(p.x + o.x, stage.position.y, p.z + o.z); stage.rotation.y += a; tut.event('turn', s);
}
function setHeight(h) { S.vrH = Math.max(-0.5, Math.min(0.35, h)); stage.position.y = S.vrH; }
function recenter() { placed = false; placeStage(); tut.event('recenter'); }
const padPrev = [{}, {}];
function vrInput(c, i, dt) {
  const src = c.userData.src, gp = src?.gamepad; if (!gp || src.hand) return;
  const pv = padPrev[i], ax = gp.axes[2] ?? 0, ay = gp.axes[3] ?? 0;
  const ab = !!gp.buttons[4]?.pressed, by = !!gp.buttons[5]?.pressed;
  // A / X: ruota il pezzo che tieni
  if (ab && !pv.ab) { if (tut.active) tut.rotate(c); else if (c.userData.held?.kind === 'part') { rotateHeld(); haptic(c, 0.3, 30); } }
  // B / Y: il banco torna davanti a te
  if (by && !pv.by) { recenter(); haptic(c, 0.4, 50); }
  if (src.handedness === 'left') {
    // levetta sinistra: avanti / indietro / di lato
    const fx = Math.abs(ax) > 0.2 ? ax : 0, fy = Math.abs(ay) > 0.2 ? ay : 0;
    if (fx || fy) { const sp = 0.7 * dt; moveUser(-fy * sp, fx * sp); if (fy) tut.event('move', -fy * sp); }
  } else {
    // levetta destra: girarsi a scatti (destra/sinistra) e altezza del banco (su/giù)
    if (Math.abs(ax) > 0.7 && !pv.snap) { pv.snap = true; turnUser(Math.sign(ax)); haptic(c, 0.2, 20); } else if (Math.abs(ax) < 0.3) pv.snap = false;
    if (Math.abs(ay) > 0.3 && Math.abs(ax) < 0.5) { setHeight(S.vrH - ay * 0.3 * dt); tut.event('height'); }
  }
  pv.ab = ab; pv.by = by;
}
/* ---- piccolo aiuto scritto sopra ogni mano ---- */
const handTips = controllers.map(() => {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 96; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.02), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false })); m.renderOrder = 10; m.visible = false; scene.add(m);
  return { m, cv, tx, text: null };
});
function contextTip(c, side, isHand) {
  if (isHand) return S.toolHand === c ? (c.userData.engaged ? 'Pizzica e tieni: avvita' : 'Porta la punta sulla vite') : c.userData.held ? 'Apri le dita per posare' : 'Pizzica (pollice + indice) per prendere';
  if (S.toolHand === c) return c.userData.engaged ? 'Tieni il GRILLETTO o gira il polso' : 'Punta sulla vite · Impugnatura: posa';
  const h = c.userData.held;
  if (h?.kind === 'part') return h.p.rotN > 1 ? 'A / X: ruota · Lascia il tasto: posa' : 'Portalo sulla sagoma luminosa';
  if (h?.kind === 'cable') return 'Porta lo spinotto sulla sagoma';
  if (sim.active) return side === 'left' ? 'Levetta: muoviti' : 'Grilletto sul menu: avanti';
  return side === 'left' ? 'Levetta: muoviti · Y: ricentra' : 'Grilletto: prendi · B: ricentra';
}
function updateHandTips() {
  const hp = headPose().p;
  controllers.forEach((c, i) => {
    const t = handTips[i], src = c.userData.src; if (!src) { t.m.visible = false; return; }
    const text = ((tut.active ? tut.tipFor(c, src.handedness) : contextTip(c, src.handedness, !!src.hand)) || '').trim();
    if (text !== t.text) {
      t.text = text; const d = t.cv.getContext('2d'); d.clearRect(0, 0, 768, 96);
      let fz = 46; do { d.font = `700 ${fz}px system-ui`; fz -= 2; } while (d.measureText(text).width > 730 && fz > 24);
      const w = d.measureText(text).width + 32; d.fillStyle = 'rgba(10,18,32,0.88)'; d.beginPath(); d.roundRect(384 - w / 2, 8, w, 80, 24); d.fill();
      d.strokeStyle = '#ffc94c'; d.lineWidth = 3; d.stroke(); d.fillStyle = '#fff'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(text, 384, 50); t.tx.needsUpdate = true;
    }
    t.m.visible = !!text;
    const base = V(); (src.hand ? c : c.userData.grip).getWorldPosition(base);
    t.m.position.copy(base).add(V(0, 0.085, 0)); t.m.lookAt(hp);
  });
}
let lastRoll = null;
function vrTick(dt) {
  buildVRMenu();
  let hov = null;
  controllers.forEach((c, i) => {
    vrInput(c, i, dt);
    if (tut.active) {
      if (tut.holding(c)) { c.userData.line.visible = false; return; }
      c.userData.line.visible = true; const r = tut.cast(c) || castFrom(c, true); c.userData.line.scale.z = r ? r.d : 1.5; if (r?.kind === 'button') hov = r.button; return;
    }
    const h = c.userData.held;
    if (h?.kind === 'part') { const p = holdPoint(c); moveHeld(p); c.userData.line.visible = false; return; }
    if (h?.kind === 'cable') { const p = holdPoint(c); const cb = h.cb; cb.headObj.position.copy(p.distanceTo(cb.plug()) < 0.03 ? cb.plug() : p); updateCable(cb); c.userData.line.visible = false; return; }
    if (S.toolHand === c) { vrScrewdriver(c, dt); c.userData.line.visible = false; return; }
    c.userData.line.visible = true;
    const r = castFrom(c); c.userData.line.scale.z = r ? r.d : 1.5; if (r?.kind === 'button') hov = r.button;
  });
  menu.children.forEach(m => m.scale.setScalar(m === hov ? 1.08 : 1));
  tut.tick(dt, controllers, clock.elapsedTime);
  vrPanel.visible = !tut.active;
  updateHandTips(); updatePads(clock.elapsedTime);
  paintVRPanel();
}
function vrScrewdriver(c, dt) {
  const d = parts.driver.obj; tmpM.identity().extractRotation(c.matrixWorld); cDir.set(0, 0, -1).applyMatrix4(tmpM); cPos.setFromMatrixPosition(c.matrixWorld);
  const tipW = cPos.clone().addScaledVector(cDir, 0.17), tipL = stage.worldToLocal(tipW.clone());
  let s = null, bd = 0.03; for (const x of screws) if (!x.done) { const dd = x.obj.position.distanceTo(tipL); if (dd < bd) { bd = dd; s = x; } }
  if (s && !c.userData.engaged) haptic(c, 0.5, 60);
  c.userData.engaged = s;
  if (s) {
    d.position.copy(s.obj.position).addScaledVector(s.axis, 0.0036); d.quaternion.setFromUnitVectors(AX.y, s.axis);
    // torsione del polso attorno all'asse della vite + grilletto
    const xr = V(1, 0, 0).applyMatrix4(tmpM); stage.worldToLocal(xr.add(stage.getWorldPosition(V()))); xr.sub(s.axis.clone().multiplyScalar(xr.dot(s.axis)));
    const ref = Math.abs(s.axis.y) < 0.9 ? AX.y : AX.x; const e1 = ref.clone().sub(s.axis.clone().multiplyScalar(ref.dot(s.axis))).normalize(), e2 = s.axis.clone().cross(e1);
    const ang = Math.atan2(xr.dot(e2), xr.dot(e1));
    if (lastRoll !== null && lastRoll.s === s) { let da = ang - lastRoll.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; if (da < 0) turnScrew(s, -da / (2 * Math.PI)); }   // a cricchetto: tornare indietro col polso non svita
    lastRoll = { s, a: ang };
    if (c.userData.turning) turnScrew(s, dt * 1.2);
  } else {
    lastRoll = null;
    d.position.copy(tipL); const back = stage.worldToLocal(cPos.clone()).sub(tipL).normalize(); d.quaternion.setFromUnitVectors(AX.y, back);
  }
}
let xrOK = false;
navigator.xr?.isSessionSupported('immersive-vr').then(ok => { xrOK = ok; $('#btnVR').hidden = !ok; $('#vrBig').hidden = !ok; }).catch(() => {});
async function enterVR() {
  $('#vrBig').hidden = true;
  try { const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] }); renderer.xr.setFoveation(1); await renderer.xr.setSession(session); }
  catch (e) { setMsg('Non riesco ad avviare la realtà virtuale (' + (e.message || e.name) + '). Riprova con il pulsante "Entra in VR" in alto.', 'err'); }
}
$('#btnVR').onclick = enterVR; $('#vrGo').onclick = enterVR; $('#vrNo').onclick = () => { $('#vrBig').hidden = true; };
/* ---- dove si mette il banco: davanti a dove guardi (montaggio o banco di prova) ---- */
let placed = false, anchorName = 'main';
function goTo(name) { anchorName = name; placed = false; if (isVR()) placeStage(); }
function placeStage() {
  const hp = headPose(); if (renderer.xr.isPresenting && hp.p.y < 0.3) return false;
  const turn = anchorName === 'gym' ? 0 : S.vrTurn;
  const A = anchorName === 'gym' ? tut.anchor.clone() : V(0, 0, 0.62).applyAxisAngle(AX.y, turn);   // dove stai tu, nelle coordinate del banco
  const phi = hp.yaw + turn; const w = A.clone().applyAxisAngle(AX.y, phi);
  stage.rotation.y = phi; stage.position.set(hp.p.x - w.x, S.vrH, hp.p.z - w.z);
  // menu sotto le mani e pannello a sinistra, sempre dalla parte dove stai
  const at = (x, y, z) => A.clone().add(V(x, 0, z).applyAxisAngle(AX.y, turn)).setY(y);
  menu.position.copy(at(-0.05, TABLE + 0.17, -0.15)); menu.rotation.set(-0.9, turn, 0);
  vrPanel.position.copy(at(-0.6, TABLE + 0.52, -0.92)); vrPanel.rotation.set(0, 0.5 + turn, 0);
  placed = true; return true;
}
const tut = createTutorial({ THREE, MD, M, stage, TABLE, vrButton, holdPoint, haptic, goTo, controllers,
  onEnd: done => { setMsg(done ? 'Allenamento finito: adesso tocca al PC vero! Segui il pannello a sinistra.' : 'Allenamento chiuso. Puoi rifarlo quando vuoi dal pulsante «Allenamento» del menu.', 'ok'); drawVRPanel(); } });
renderer.xr.addEventListener('sessionstart', () => {
  vrUI.visible = true; placed = false; anchorName = 'main'; menuKey = ''; drawVRPanel(); $('#ui').classList.add('vr');
  let seen = null; try { seen = localStorage.getItem('pcvr-tutorial'); } catch (e) { /* niente */ }
  if (!seen) tut.start();
});
renderer.xr.addEventListener('sessionend', () => { if (tut.active) tut.stop(false, false); vrUI.visible = false; stage.position.set(0, 0, 0); stage.rotation.y = 0; S.vrTurn = 0; handTips.forEach(t => t.m.visible = false); $('#ui').classList.remove('vr'); flyTo('overview'); });
// collaudo senza visore: la telecamera fa da testa e i controller si muovono a mano
window.pcApp.fakeVR = on => {
  S.fakeVR = on; vrUI.visible = on; controls.enabled = !on; $('#ui').classList.toggle('vr', on); placed = false; anchorName = 'main';
  controllers.forEach((c, i) => { c.visible = on; c.userData.src = on ? { handedness: i ? 'right' : 'left', gamepad: { axes: [0, 0, 0, 0], buttons: [0, 1, 2, 3, 4, 5].map(() => ({ pressed: false })), hapticActuators: [] } } : null; setPad(c, on ? (i ? 'right' : 'left') : null); });
  if (!on) { if (tut.active) tut.stop(false, false); stage.position.set(0, 0, 0); stage.rotation.y = 0; handTips.forEach(t => t.m.visible = false); }
};
window.pcApp.vr = { controllers, press: vrPress, release: vrRelease, tut, headPose, menu, stage };

/* ================= quiz ================= */
let quiz = null;
function startQuiz() { quiz = { i: 0, ok: 0, order: [...QUIZ.keys()].sort(() => Math.random() - 0.5) }; showQuiz(); }
function showQuiz() {
  const el = $('#quiz'); el.hidden = false; const q = QUIZ[quiz.order[quiz.i]];
  el.querySelector('.q').textContent = `Domanda ${quiz.i + 1} di ${QUIZ.length}: ${q.q}`;
  const box = el.querySelector('.a'); box.innerHTML = ''; el.querySelector('.fb').textContent = '';
  q.a.forEach((t, j) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => answer(j, b); box.appendChild(b); });
  if (renderer.xr.isPresenting) { S.msg = q.q + '\n' + q.a.map((t, j) => `${'ABC'[j]}) ${t}`).join('\n'); drawVRPanel(); }
}
function answer(j, b) {
  const q = QUIZ[quiz.order[quiz.i]]; const el = $('#quiz'); const ok = j === q.ok; if (ok) quiz.ok++;
  el.querySelectorAll('.a button').forEach((x, k) => { x.disabled = true; if (k === q.ok) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
  el.querySelector('.fb').textContent = ok ? 'Giusto!' : 'Non proprio: la risposta giusta è evidenziata in verde.';
  setTimeout(() => { quiz.i++; if (quiz.i < QUIZ.length) showQuiz(); else { el.querySelector('.q').textContent = `Fine! Risposte giuste: ${quiz.ok} su ${QUIZ.length}.`; el.querySelector('.a').innerHTML = ''; el.querySelector('.fb').textContent = quiz.ok >= 7 ? 'Ottimo lavoro, tecnico!' : 'Rivedi le schede dei pezzi e riprova.'; } }, 1600);
}
$('#quizClose').onclick = () => { $('#quiz').hidden = true; };

/* ================= simulazione ================= */
const sim = createSim({ THREE, stage, scene, parts, CABLES, CS, mobo, monitor, gpuObj, BMB, C, L, slotV, M, setLed, setMsg, renderUI, drawVRPanel, S, isVR, flyTo });


/* ================= guida visiva: freccia gialla + mini-passi ================= */
const guideMat = new THREE.MeshBasicMaterial({ color: 0xffc94c, depthTest: false, transparent: true });
const guideEdge = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, depthTest: false, transparent: true, opacity: 0.85 });
const guideArrow = new THREE.Group(); stage.add(guideArrow); guideArrow.visible = false;
{
  const edge1 = new THREE.Mesh(new THREE.ConeGeometry(0.0145, 0.028, 20), guideEdge); edge1.rotation.x = Math.PI; edge1.position.y = 0.014;
  const edge2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.034, 12), guideEdge); edge2.position.y = 0.044;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.024, 20), guideMat); cone.rotation.x = Math.PI; cone.position.y = 0.013;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.032, 12), guideMat); shaft.position.y = 0.043;
  for (const [m, o] of [[edge1, 20], [edge2, 20], [cone, 21], [shaft, 21]]) { m.renderOrder = o; guideArrow.add(m); }
}
const pickBox = new THREE.BoxHelper(undefined, 0xffc94c); pickBox.material.depthTest = false; pickBox.material.transparent = true; pickBox.renderOrder = 19; pickBox.visible = false; scene.add(pickBox);
S.guide = true;
// --- il pezzo su cui agire LAMPEGGIA: un "guscio" giallo sopra ogni sua superficie ---
const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
const glowCache = new Map(); let glowOn = [];
function glowOf(obj) {
  if (!glowCache.has(obj)) {
    const list = []; const meshes = []; obj.traverse(o => { if (o.isMesh && !o.userData.glow) meshes.push(o); });
    for (const m of meshes) { const g = new THREE.Mesh(m.geometry, glowMat); g.userData.glow = true; g.raycast = () => {}; g.renderOrder = 5; g.visible = false; m.add(g); list.push(g); }
    glowCache.set(obj, list);
  }
  return glowCache.get(obj);
}
function setBlink(objs) {
  const want = new Set(); objs.filter(Boolean).forEach(o => glowOf(o).forEach(g => want.add(g)));
  glowOn.forEach(g => { if (!want.has(g)) g.visible = false; }); want.forEach(g => g.visible = true); glowOn = [...want];
}
// --- distanziali: un distanziale "fantasma" vola dal vassoio al foro e si avvita, in ciclo ---
const demoMat = new THREE.MeshStandardMaterial({ color: 0xffd23c, metalness: 0.6, roughness: 0.35, emissive: 0x6a4a00, transparent: true, opacity: 0.85 });
const demoStandoff = standoffProto.clone(); demoStandoff.traverse(o => { if (o.isMesh) { o.material = demoMat; o.raycast = () => {}; } });
demoStandoff.visible = false; demoStandoff.scale.setScalar(1.5); stage.add(demoStandoff);
const TRAY = V(-0.27, TABLE + 0.012, 0.32);
const UPQ = new THREE.Quaternion(), INQ = new THREE.Quaternion().setFromUnitVectors(AX.y, AX.z);
function demoStandoffAt(hole, now) {
  if (!hole) { demoStandoff.visible = false; return; }
  // parte dal vassoio se è vicino, altrimenti da un punto davanti e di lato al foro (così si vede arrivare anche da vicino)
  const base = C(V(hole.position.x, hole.position.y, -0.0968)), end = base.clone().addScaledVector(AX.z, 0.006), over = base.clone().addScaledVector(AX.z, 0.03);
  const from = isVR() ? TRAY : base.clone().add(V(-0.07, 0.05, 0.07));
  const T = 3.2, k = (now % T) / T; demoStandoff.visible = true; let spin = 0;
  if (k < 0.12) { demoStandoff.position.copy(from); demoStandoff.quaternion.copy(UPQ); demoMat.opacity = 0.85 * k / 0.12; }
  else if (k < 0.55) {   // vola ad arco dal vassoio a davanti al foro, girandosi
    const t = (k - 0.12) / 0.43, e = t * t * (3 - 2 * t);
    demoStandoff.position.lerpVectors(from, over, e).y += Math.sin(Math.PI * e) * (isVR() ? 0.12 : 0.02); demoStandoff.quaternion.slerpQuaternions(UPQ, INQ, e); demoMat.opacity = 0.85;
  } else if (k < 0.85) {  // entra nel foro avvitandosi
    const t = (k - 0.55) / 0.3; demoStandoff.position.lerpVectors(over, end, t); spin = t * Math.PI * 6;
    demoStandoff.quaternion.copy(INQ).multiply(new THREE.Quaternion().setFromAxisAngle(AX.y, spin)); demoMat.opacity = 0.85;
  } else { demoStandoff.position.copy(end); demoStandoff.quaternion.copy(INQ); demoMat.opacity = 0.85 * (1 - (k - 0.85) / 0.15); }
}
const wposL = o => stage.worldToLocal(o.getWorldPosition(V()));
function partTop(p) { const b = new THREE.Box3().setFromObject(p.obj); const c = b.getCenter(V()); c.y = b.max.y; return stage.worldToLocal(c); }
function leverTip() { return stage.worldToLocal(mobo.lever.localToWorld(V(0, 0.06, 0))); }
const ORIENT = { cpu: 'il triangolino dorato della CPU va dalla stessa parte del triangolino sul socket', ram1: 'la tacca del modulo deve stare sul dentino dello slot', ram2: 'la tacca del modulo deve stare sul dentino dello slot', cfan: 'le frecce della ventola devono puntare verso il retro del case' };
// tra più bersagli, quello più al centro di dove stai guardando
let stickyPick = null;
function mostVisible(list, posOf) {
  if (stickyPick && list.includes(stickyPick)) return stickyPick;   // resta sullo stesso finché non è fatto
  const h = headPose(); let best = null, bd = -2;
  for (const x of list) { const w = stage.localToWorld(posOf(x).clone()); const d = w.sub(h.p).normalize().dot(h.f); if (d > bd) { bd = d; best = x; } }
  return fly ? best : (stickyPick = best);   // mentre la telecamera si sposta non si fissa la scelta
}
function guideInfo() {
  const st = cur(), vr = isVR();
  const click = vr ? 'Punta il raggio e premi il grilletto' : 'Clicca';
  const take = vr ? 'prendilo con il grilletto e tienilo premuto' : 'trascinalo tenendo premuto il tasto del mouse';
  const G = (lines, at, target = null, box = null, blink = box) => ({ lines, at, target, box, blink });
  switch (st.type) {
    case 'info': return G(['Premi «Avanti» per iniziare', 'Se vuoi, prima clicca un pezzo sul banco per leggere cos\'è'], 0);
    case 'standoff': { const next = mostVisible(CS.holes.filter(h => h.userData.ok && !h.userData.done), wposL);
      const g = G([`${click} sul foro VERDE che lampeggia (lo indica la freccia)`, `Guarda il distanziale dorato: ${vr ? 'parte dal vassoio sul banco' : 'arriva da sinistra'}, entra nel foro e si avvita. Col tuo clic succede lo stesso`, `Distanziali messi: ${standoffs.length} di 9`, 'I cerchi grigi sono fori per schede di altre misure: lasciali vuoti'], 0, next && wposL(next)); g.hole = next; return g; }
    case 'lever': return G([`${click} sulla leva di metallo accanto al socket (la indica la freccia)`, st.open ? 'La leva si alza e la piastra si apre da sola' : 'La leva si abbassa e blocca la CPU'], 0, leverTip(), null, mobo.lever);
    case 'paste': { const p = parts.paste, held = S.held === p;
      return G([`Prendi la siringa della pasta termica: ${take}`, 'Portala sopra il centro della CPU e lascia: esce una goccia'], held ? 1 : 0, held ? BMB(...L.socket, 0.01) : partTop(p), held ? null : p.obj, p.obj); }
    case 'place': {
      const p = st.parts.map(id => parts[id]).find(q => q.state !== 'installed'); if (!p) return null;
      const name = PARTS[p.info]?.name || 'il pezzo', held = S.held === p;
      const lines = [`Prendi «${name}»: ${take}`];
      if (p.rotN > 1) lines.push(`Controlla il verso: ${ORIENT[p.id] || 'deve essere girato come la sagoma'}. Se non va, premi «Ruota» (${vr ? 'tasto A o X' : 'tasto R'})`);
      lines.push('Portalo sulla sagoma azzurra indicata dalla freccia e lascialo');
      let at = held ? lines.length - 1 : 0; if (held && p.rotN > 1 && p.rot !== 0) at = 1;
      let target = null;
      if (held) { const t = p.slots ? (p.slots.find(sl => sl.ok && !sl.taken) || p.slots[1]).p : p.target; target = t.clone().add(p.center.clone().applyQuaternion(rotQ(p, 0))); }
      return G(lines, at, held ? target : partTop(p), held ? null : p.obj, p.obj);
    }
    case 'screws': {
      const left = screws.filter(x => !x.done), next = mostVisible(left, x => x.obj.position), tot = screws.length, tool = !!S.tool;
      return G([vr ? 'Prendi il cacciavite rosso sul banco (grilletto)' : 'Clicca «Prendi il cacciavite» (qui sotto) oppure il cacciavite rosso sul banco',
        vr ? 'Porta la punta sulla vite indicata e tieni premuto il grilletto (o gira il polso)' : 'Tieni premuto sulla vite indicata e muovi il mouse in tondo, in senso orario (oppure gira la rotellina)',
        `Viti strette: ${tot - left.length} di ${tot}`], tool ? 1 : 0, tool ? next && next.obj.position.clone() : partTop(parts.driver), tool ? null : parts.driver.obj, tool ? next && next.obj : parts.driver.obj);
    }
    case 'covers': { const k = CS.covers.slice(1, 3), next = k.find(c => !c.userData.gone);
      return G([`${click} sulle 2 piastrine di metallo indicate, sul retro del case`, `Piastrine tolte: ${k.filter(c => c.userData.gone).length} di 2`], 0, next && wposL(next), null, next); }
    case 'cable': { const c = CABLES[st.cable];
      const drag = (pointer?.dragging && pointer.hit?.kind === 'cable') || controllers.some(x => x.userData.held?.kind === 'cable');
      return G([`Prendi lo spinotto alla fine del cavo: ${take}`, 'Portalo sulla presa luminosa indicata dalla freccia e lascialo'], drag ? 1 : 0, drag ? c.plug() : c.headObj.position.clone(), drag ? null : c.headObj, c.headObj); }
    case 'power': return G([`${click} sul pulsante di accensione, sopra il case in alto a destra`], 0, wposL(CS.btn), null, CS.btn);
    default: return null;
  }
}
let guideKey = '', guideVRLines = [];
function updateGuide(now) {
  const g = sim.active ? null : guideInfo();
  // lista dei mini-passi (pannello a sinistra e pannello VR)
  const key = g ? g.lines.join('|') + g.at : '';
  if (key !== guideKey) {
    guideKey = key; const ol = $('#guide'); ol.innerHTML = '';
    if (g) g.lines.forEach((t, i) => { const li = document.createElement('li'); li.textContent = t; if (i === g.at) li.className = 'now'; else if (i < g.at && !/:\s*\d+ di \d+$/.test(t)) li.className = 'done'; ol.appendChild(li); });
    ol.hidden = !g; guideVRLines = g ? g.lines.map((t, i) => ({ t, now: i === g.at })) : []; drawVRPanel();
  }
  // freccia e riquadro
  const show = S.guide && g && g.target;
  guideArrow.visible = !!show; pickBox.visible = !!(S.guide && g && g.box);
  if (show) {
    // la freccia arriva dalla parte di chi guarda (e un po' dall'alto), con la punta sul bersaglio
    const eye = stage.worldToLocal(headPose().p); const dir = eye.sub(g.target).normalize().add(V(0, 0.9, 0)).normalize();
    guideArrow.quaternion.setFromUnitVectors(AX.y, dir);
    guideArrow.position.copy(g.target).addScaledVector(dir, 0.004 + 0.008 * (1 + Math.sin(now * 5)));
    guideArrow.scale.setScalar(Math.max(0.55, Math.min(3, stage.worldToLocal(headPose().p).distanceTo(g.target) * 2.2)));   // più grande se la guardi da lontano
  }
  if (pickBox.visible) { pickBox.setFromObject(g.box); }
  guideMat.opacity = 0.75 + 0.25 * Math.sin(now * 5); pickBox.material.opacity = 0.5 + 0.5 * Math.sin(now * 5);
  // lampeggio del pezzo da usare (acceso/spento ben visibile, circa 2 volte al secondo)
  setBlink(S.guide && g && g.blink ? [g.blink] : []);
  glowMat.opacity = 0.55 * Math.pow(0.5 + 0.5 * Math.sin(now * 7), 2);
  // distanziali: il foro giusto pulsa più grande e un distanziale dimostrativo mostra cosa succede
  const hole = S.guide && g && g.hole;
  CS.holes.forEach(h => { const r = h.children[0]; if (r) r.scale.setScalar(h === hole ? 1.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 7)) : 1); });
  demoStandoffAt(hole || null, now);
  // fori: quelli giusti verdi quando la guida è accesa
  if (cur().type === 'standoff' && !S.help) CS.holes.forEach(h => { if (!h.userData.done) h.children[0].material.color.setHex(S.guide && h.userData.ok ? 0x3ddc84 : 0x8a96a6); });
}
window.pcApp.guide = { arrow: guideArrow, info: () => guideInfo() };
$('#btnGuide').onclick =() => { S.guide = !S.guide; $('#btnGuide').textContent = 'Guida: ' + (S.guide ? 'sì' : 'no'); };
/* ================= ciclo ================= */
const clock = new THREE.Clock();
const perf = window.pcPerf = { ms: 0, calls: 0, tris: 0 };
function frame(forceDt) {
  const dt = forceDt ?? Math.min(clock.getDelta(), 0.05);
  if (isVR()) { if (!placed) placeStage(); vrTick(dt); }
  else {
    if (fly) { fly.t = Math.min(1, fly.t + dt / 0.9); const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 2) / 2; camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.t >= 1) fly = null; }
    controls.update(); holdTurn(dt);
  }
  // animazioni dei pezzi
  for (const p of Object.values(parts)) if (p.anim) {
    const a = p.anim; a.t = Math.min(1, a.t + dt / 0.45); const e = 1 - Math.pow(1 - a.t, 3);
    p.obj.position.lerpVectors(a.from, a.to, e); p.obj.quaternion.slerpQuaternions(a.fq, a.tq, e); if (a.t >= 1) p.anim = null;
  }
  // leva e piastra del socket
  const lt = S.lever ? 1 : 0; mobo.lever.rotation.x += (lt * 1.75 - mobo.lever.rotation.x) * Math.min(1, dt * 6); mobo.plate.rotation.x += (-lt * 1.9 - mobo.plate.rotation.x) * Math.min(1, dt * 5);
  // distanziali che si avvitano
  for (const s of standoffs) if (s.t < 1) { s.t = Math.min(1, s.t + dt * 2); s.obj.position.copy(s.base).addScaledVector(AX.z, 0.006 * (1 - s.t)); s.obj.rotation.z = s.t * 12; }
  // pasta termica
  if (pasteBlob.visible) { const u = pasteBlob.userData; if (u.grow !== undefined && u.grow < 1) { u.grow = Math.min(1, u.grow + dt * 1.5); pasteBlob.scale.set(u.grow, u.grow, u.grow * 0.5); } if (u.spread) pasteBlob.scale.lerp(V(5.2, 5.2, 0.12), Math.min(1, dt * 3)); }
  // coperture degli slot che volano via
  for (const c of CS.covers) if (c.userData.gone && c.visible) { c.userData.fly += dt; c.position.z += dt * 0.5; c.position.x -= dt * 0.1; if (c.userData.fly > 0.6) c.visible = false; }
  // marker delle viti pulsanti
  const pulse = 0.6 + 0.4 * Math.sin(clock.elapsedTime * 5); for (const s of screws) if (!s.done) s.marker.material.opacity = pulse;
  ghostMat.opacity = 0.16 + 0.14 * Math.sin(clock.elapsedTime * 3);
  for (const c of Object.values(CABLES)) { const v = c.when(); if (v !== c.headObj.visible || (v && !c.curve)) updateCable(c); }
  if (S.tool && !renderer.xr.isPresenting && !pointer) { /* segue già il mouse */ }
  sim.tick(dt, clock.elapsedTime);
  updateGuide(clock.elapsedTime);
  renderer.render(scene, camera);
  perf.calls = renderer.info.render.calls; perf.tris = renderer.info.render.triangles;
}
renderer.setAnimationLoop(() => frame());
window.pcApp.frames = (n = 30) => { for (let i = 0; i < n; i++) frame(0.05); };   // per il collaudo
// sposta il centro della vista 3D nello spazio libero tra i pannelli
function frameView() {
  camera.aspect = innerWidth / innerHeight;
  const l = $('#step').getBoundingClientRect(); const r = innerWidth > 1100 ? 396 : innerWidth > 900 ? 316 : 0;   // spazio del pannello a destra (fisso: la scena non salta)
  const off = Math.round(((l.right + 8) - r) / 2);
  if (Math.abs(off) > 4 && innerWidth > 700) camera.setViewOffset(innerWidth, innerHeight, -off, 0, innerWidth, innerHeight); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); frameView(); });
window.pcApp.autoAll = autoAll; window.pcApp.hitAt = hitAt; window.pcApp.autoStep = autoStep; window.pcApp.pressPower = pressPower; window.pcApp.sim = sim; window.pcApp.dropPart = dropPart; window.pcApp.camera = camera; window.pcApp.controls = controls;
enterStep(); showCard('case'); frameView();
