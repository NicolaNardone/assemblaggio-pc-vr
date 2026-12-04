// Simulazione: accensione, POST, avvio del sistema, caricamento di un programma e ciclo fetch-decode-execute.
import { TIMES } from './data.js';

export function createSim(ctx) {
  const { THREE, stage, parts, CABLES, CS, mobo, monitor, gpuObj, BMB, C, L, slotV, setLed, S, isVR, flyTo } = ctx;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const $ = s => document.querySelector(s);
  const sim = { active: false, disk: 'nvme', auto: false, i: -1, t: 0 };

  /* ---------- pacchetti di dati (una sola InstancedMesh) ---------- */
  const N = 90;
  const pk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  pk.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pk.frustumCulled = false; pk.visible = false; stage.add(pk);
  const col = new THREE.Color(); for (let i = 0; i < N; i++) pk.setColorAt(i, col.set(0xffffff));
  let flows = [];
  const mkFlow = (pts, color, n = 8, speed = 0.5) => ({ curve: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), color, n, speed });
  const curvePts = (c, rev) => { const p = c.curve ? c.curve.getPoints(24) : []; return rev ? p.reverse() : p; };
  const CPU = () => BMB(...L.socket, 0.012);
  const P = {
    flash: () => [BMB(140, 262, 0.004), BMB(125, 215, 0.003), BMB(98, 150, 0.003), BMB(100, 95, 0.006), CPU()],
    cpuRam: () => [CPU(), BMB(128, 66, 0.004), BMB(160, 60, 0.004), BMB(L.dimm[1], 60, 0.03)],
    cpuRam2: () => [CPU(), BMB(128, 96, 0.004), BMB(170, 100, 0.004), BMB(L.dimm[3], 100, 0.03)],
    ssdCpu: () => [BMB(75, 163, 0.006), BMB(90, 150, 0.004), BMB(97, 118, 0.004), CPU()],
    hddCpu: () => [...curvePts(CABLES.sataD), BMB(225, 212, 0.004), BMB(L.chipset[0], L.chipset[1], 0.014), BMB(140, 190, 0.004), BMB(104, 120, 0.004), CPU()],
    cpuGpu: () => [CPU(), BMB(97, 130, 0.004), BMB(92, slotV(L.x16k) - 4, 0.004), parts.gpu.target.clone().add(V(0.02, -0.005, 0.05))],
    gpuMon: () => [parts.gpu.target.clone().add(V(gpuObj.userData.bx - 0.01, -0.02, 0.05)), C(V(-0.27, 0.2, -0.02)), C(V(-0.2, 0.12, -0.2)), C(V(0.25, 0.1, -0.24)), monitor.position.clone().add(V(0, 0.25, -0.04))],
  };
  function setFlows(list) { flows = list; pk.visible = list.length > 0; }

  /* ---------- evidenziazione dei componenti ---------- */
  const hiMat = new THREE.LineBasicMaterial({ color: 0xffc94c, toneMapped: false });
  const his = [];
  const R = {
    btn: () => [C(V(0.185, 0.462, 0.03)), V(0.03, 0.012, 0.03)], psu: () => [parts.psu.target, V(0.146, 0.09, 0.155)],
    cpu: () => [BMB(...L.socket, 0.085), V(0.1, 0.135, 0.17)], ram: () => [BMB(184, L.dimmV, 0.02), V(0.04, 0.145, 0.04)],
    flash: () => [BMB(140, 262, 0.003), V(0.016, 0.012, 0.008)], ssd: () => [BMB(73, 163, 0.004), V(0.086, 0.026, 0.008)],
    hdd: () => [parts.hdd.target, V(0.152, 0.03, 0.106)], chip: () => [BMB(...L.chipset, 0.007), V(0.06, 0.056, 0.016)],
    gpu: () => [parts.gpu.target.clone().add(V(0.025, -0.017, 0.058)), V(0.245, 0.044, 0.122)], mon: () => [monitor.position.clone().add(V(0, 0.29, 0)), V(0.45, 0.28, 0.03), monitor.rotation.y],
  };
  function highlight(ids) {
    for (const h of his) { stage.remove(h); h.geometry.dispose(); } his.length = 0;
    for (const id of ids) { const [c, s, ry] = R[id](); const h = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.x, s.y, s.z)), hiMat); h.position.copy(c); if (ry) h.rotation.y = ry; stage.add(h); his.push(h); }
  }

  /* ---------- monitor ---------- */
  const mtex = monitor.userData.tex, mc = mtex.userData.canvas, mx = mc.getContext('2d');
  let screen = { mode: 'off', t: 0 };
  const POST = ['UEFI BIOS — Scheda madre ATX B650', '', 'CPU: AMD Ryzen 5 7600 6-Core Processor', '     velocità 3800 MHz (boost fino a 5100 MHz)', 'Memoria: 32768 MB DDR5 — 2 × 16 GB, dual channel (A2 + B2)', '     training della memoria... OK', 'M.2_1: Samsung SSD 990 PRO 1TB (NVMe, PCIe 4.0 x4)', 'SATA1: ST2000DM008 2TB (SATA 6 Gb/s)', 'PCIe x16: NVIDIA GeForce RTX 4060 8 GB', 'CPU_FAN: 1150 giri/min   CPU: 38 °C', '', 'POST completato. Avvio da: M.2_1 (NVMe)...'];
  function drawScreen(dt) {
    screen.t += dt; const W = 1024, H = 600, m = screen.mode;
    mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H); mx.textBaseline = 'top';
    if (m === 'logo') { mx.fillStyle = '#e8eaed'; mx.font = 'bold 90px Arial'; mx.fillText('B650', 380, 200); mx.font = '30px Arial'; mx.fillText('Premi CANC per entrare nel setup', 290, 330); }
    if (m === 'post') { mx.fillStyle = '#d6dde5'; mx.font = '26px Consolas, monospace'; const n = Math.min(POST.length, Math.floor(screen.t * 3)); POST.slice(0, n).forEach((l, i) => mx.fillText(l, 40, 40 + i * 40)); }
    if (m === 'boot') { mx.fillStyle = '#9fdcff'; mx.font = '36px Arial'; mx.fillText('Avvio del sistema operativo', 290, 380); for (let i = 0; i < 8; i++) { const a = screen.t * 5 + i * 0.8; mx.fillStyle = `rgba(255,255,255,${(i + 1) / 8})`; mx.beginPath(); mx.arc(512 + Math.cos(a) * 40, 260 + Math.sin(a) * 40, 7, 0, 7); mx.fill(); } }
    if (['desktop', 'loading', 'running'].includes(m)) {
      const g = mx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#16467a'); g.addColorStop(1, '#2b7fb8'); mx.fillStyle = g; mx.fillRect(0, 0, W, H);
      mx.fillStyle = '#0d1b2a'; mx.fillRect(0, H - 50, W, 50);
      [['Calcolatrice', 60], ['Documenti', 180], ['Browser', 300]].forEach(([n, y]) => { mx.fillStyle = '#ffffffcc'; mx.fillRect(50, y, 70, 70); mx.fillStyle = '#fff'; mx.font = '20px Arial'; mx.fillText(n, 30, y + 78); });
      if (m === 'loading') { mx.fillStyle = '#f3f5f7'; mx.fillRect(300, 180, 440, 200); mx.fillStyle = '#222'; mx.font = '28px Arial'; mx.fillText('Calcolatrice — caricamento...', 330, 210); mx.fillStyle = '#ccd'; mx.fillRect(330, 290, 380, 24); mx.fillStyle = '#2a7fd4'; mx.fillRect(330, 290, 380 * Math.min(1, screen.p || 0), 24); }
      if (m === 'running') { mx.fillStyle = '#f3f5f7'; mx.fillRect(300, 120, 440, 330); mx.fillStyle = '#2a7fd4'; mx.fillRect(300, 120, 440, 44); mx.fillStyle = '#fff'; mx.font = 'bold 26px Arial'; mx.fillText('Calcolatrice', 316, 130); mx.fillStyle = '#111'; mx.font = 'bold 70px Arial'; mx.fillText(screen.result ? '7 + 5 = 12' : '7 + 5 = ?', 340, 250); }
    }
    mtex.needsUpdate = true;
  }
  function setScreen(mode, extra = {}) { screen = { mode, t: 0, ...extra }; }

  /* ---------- schema (canvas condiviso: HTML e VR) ---------- */
  const dc = document.createElement('canvas'); dc.width = 1024; dc.height = 600; const d = dc.getContext('2d'); sim.diagram = dc;
  const B = {
    PSU: [30, 30, 210, 90, 'Alimentatore'], BTN: [30, 160, 210, 80, 'Pulsante (F_PANEL)'], FLASH: [30, 290, 210, 80, 'Chip BIOS / UEFI'], MON: [30, 430, 210, 80, 'Monitor'],
    CPU: [330, 150, 270, 220, 'CPU'], CHIP: [330, 440, 270, 80, 'Chipset B650'],
    RAM: [690, 30, 300, 100, 'RAM DDR5 (2 canali)'], SSD: [690, 170, 300, 80, 'SSD NVMe'], GPU: [690, 290, 300, 80, 'Scheda video'], HDD: [690, 440, 300, 80, 'Hard disk'],
  };
  const LINKS = { 'PSU-CPU': '24 pin + EPS', 'BTN-PSU': 'PS_ON#', 'FLASH-CPU': 'SPI', 'CPU-RAM': 'DDR5 89,6 GB/s', 'CPU-SSD': 'PCIe 4.0 x4', 'CPU-GPU': 'PCIe 4.0 x8', 'CPU-CHIP': 'PCIe 4.0 x4', 'CHIP-HDD': 'SATA 6 Gb/s', 'GPU-MON': 'DisplayPort' };
  const ctr = k => { const [x, y, w, h] = B[k]; return [x + w / 2, y + h / 2]; };
  function edgePts(a, b) {
    const [ax, ay, aw, ah] = B[a], [bx, by, bw, bh] = B[b], [cx, cy] = ctr(a), [ex, ey] = ctr(b);
    const clip = (x, y, w, h, tx, ty, ox, oy) => { const dx = tx - ox, dy = ty - oy; const sx = dx ? (w / 2) / Math.abs(dx) : 1e9, sy = dy ? (h / 2) / Math.abs(dy) : 1e9; const s = Math.min(sx, sy); return [ox + dx * s, oy + dy * s]; };
    return [clip(ax, ay, aw, ah, ex, ey, cx, cy), clip(bx, by, bw, bh, cx, cy, ex, ey)];
  }
  function drawBlocks(active, actLinks, t) {
    d.clearRect(0, 0, 1024, 600); d.fillStyle = '#0e1624'; d.fillRect(0, 0, 1024, 600);
    for (const [k, lab] of Object.entries(LINKS)) {
      const [a, b] = k.split('-'); const [[x1, y1], [x2, y2]] = edgePts(a, b); const on = actLinks.includes(k) || actLinks.includes(b + '-' + a);
      d.strokeStyle = on ? '#ffc94c' : '#3a4a60'; d.lineWidth = on ? 6 : 3; d.beginPath(); d.moveTo(x1, y1); d.lineTo(x2, y2); d.stroke();
      d.fillStyle = on ? '#ffe7a6' : '#7d8ea5'; d.font = '600 18px system-ui'; d.fillText(lab, (x1 + x2) / 2 + 6, (y1 + y2) / 2 - 6);
      if (on) { const rev = actLinks.includes(b + '-' + a); for (let i = 0; i < 4; i++) { let f = (t * 0.6 + i / 4) % 1; if (rev) f = 1 - f; d.fillStyle = '#fff'; d.beginPath(); d.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 7, 0, 7); d.fill(); } }
    }
    for (const [k, [x, y, w, h, lab]] of Object.entries(B)) {
      const on = active.includes(k); d.fillStyle = on ? '#2a7fd4' : '#1a2537'; d.beginPath(); d.roundRect(x, y, w, h, 14); d.fill(); d.strokeStyle = on ? '#9fdcff' : '#33445c'; d.lineWidth = 3; d.stroke();
      d.fillStyle = '#fff'; d.font = '700 24px system-ui'; d.textBaseline = 'middle'; d.fillText(lab, x + 14, y + (k === 'CPU' ? 30 : h / 2)); d.textBaseline = 'alphabetic';
    }
    d.fillStyle = '#c7d1de'; d.font = '18px system-ui'; ['core + cache L1/L2/L3', 'controller della RAM', 'linee PCIe 5.0'].forEach((s, i) => d.fillText(s, 346, 225 + i * 28));
  }
  // gara di caricamento: stessi 400 MB, tempi reali, rallentati ×4
  const LOAD = [
    { k: 'nvme', name: 'SSD NVMe', bw: 7450, lat: 0.06e-3 }, { k: 'sata', name: 'SSD SATA', bw: 560, lat: 0.1e-3 }, { k: 'hdd', name: 'Hard disk', bw: 220, lat: 10e-3 },
  ].map(o => ({ ...o, time: 400 / o.bw + 100 * o.lat }));
  const fmtS = s => s < 0.1 ? s.toFixed(3).replace('.', ',') + ' s' : s.toFixed(2).replace('.', ',') + ' s';
  function drawRace(t) {
    d.clearRect(0, 0, 1024, 600); d.fillStyle = '#0e1624'; d.fillRect(0, 0, 1024, 600);
    d.fillStyle = '#fff'; d.font = '700 30px system-ui'; d.fillText('Caricare un programma da 400 MB (≈100 file)', 30, 50);
    d.fillStyle = '#9fb0c6'; d.font = '20px system-ui'; d.fillText('Tempo reale = 400 MB ÷ velocità + 100 file × tempo di accesso. Qui rallentato 4 volte.', 30, 84);
    LOAD.forEach((o, i) => {
      const y = 130 + i * 120, f = Math.min(1, t / 4 / o.time), sel = (sim.disk === o.k);
      d.fillStyle = sel ? '#ffc94c' : '#fff'; d.font = '700 26px system-ui'; d.fillText(o.name + (sel ? '  ← il nostro disco' : ''), 30, y);
      d.fillStyle = '#26344a'; d.fillRect(30, y + 14, 760, 40); d.fillStyle = sel ? '#ffc94c' : '#2a7fd4'; d.fillRect(30, y + 14, 760 * f, 40);
      d.fillStyle = '#fff'; d.font = '600 24px system-ui'; d.fillText(f >= 1 ? 'fatto in ' + fmtS(o.time) : fmtS(Math.min(o.time, t / 4)), 810, y + 44);
      d.fillStyle = '#9fb0c6'; d.font = '18px system-ui'; d.fillText(`${o.bw} MB/s, accesso ${o.lat >= 1e-3 ? o.lat * 1e3 + ' ms' : o.lat * 1e6 + ' µs'}`, 30, y + 80);
    });
    d.fillStyle = '#c7d1de'; d.font = '20px system-ui'; d.fillText('Poi dalla RAM: 400 MB ÷ 89,6 GB/s ≈ 0,0045 s. La RAM è il "tavolo di lavoro" veloce.', 30, 540);
  }
  // CPU: RAM, cache, core
  const CB = { RAM: [20, 70, 300, 420], L3: [350, 80, 140, 400], L2: [505, 120, 120, 320], L1I: [640, 140, 130, 120], L1D: [640, 300, 130, 120], PC: [800, 100, 200, 50], IR: [800, 170, 200, 50], DEC: [800, 240, 200, 70], ALU: [800, 330, 200, 60], R1: [800, 410, 200, 50] };
  const ROWS = [['1000', 'LOAD R1, [2000]'], ['1004', 'ADD R1, 5'], ['1008', 'STORE R1, [2004]'], ['100C', 'OUT [2004]'], ['...', ''], ['2000', '7'], ['2004', '0']];
  const rowPos = a => { const i = ROWS.findIndex(r => r[0] === a); return [170, 145 + i * 48]; };
  const cc = k => { const [x, y, w, h] = CB[k]; return [x + w / 2, y + h / 2]; };
  function drawCPU(st, t) {
    d.clearRect(0, 0, 1024, 600); d.fillStyle = '#0e1624'; d.fillRect(0, 0, 1024, 600);
    d.fillStyle = '#7d8ea5'; d.font = '600 18px system-ui'; d.fillText('MEMORIA CENTRALE', 30, 60); d.fillText('CACHE (dentro la CPU)', 350, 60); d.fillText('CORE', 800, 60);
    const box = (k, lab, sub, on, filled) => { const [x, y, w, h] = CB[k]; d.fillStyle = on ? '#2a7fd4' : filled ? '#1f3550' : '#1a2537'; d.beginPath(); d.roundRect(x, y, w, h, 12); d.fill(); d.strokeStyle = on ? '#9fdcff' : '#33445c'; d.lineWidth = 3; d.stroke(); d.fillStyle = '#fff'; d.font = '700 20px system-ui'; d.fillText(lab, x + 10, y + 26); if (sub) { d.font = '16px system-ui'; d.fillStyle = '#c7d1de'; d.fillText(sub, x + 10, y + 48); } };
    box('RAM', 'RAM', 'indirizzo  contenuto', st.on.includes('RAM'));
    ROWS.forEach(([a, c], i) => { const y = 120 + i * 48; const hi = st.row === a; d.fillStyle = hi ? '#ffc94c' : '#22324a'; d.fillRect(32, y, 276, 40); d.fillStyle = hi ? '#111' : '#e8eaed'; d.font = '600 20px Consolas, monospace'; d.fillText(a, 42, y + 27); d.fillText(a === '2004' ? String(st.m2004) : c, 112, y + 27); });
    box('L3', 'L3', '32 MB', st.on.includes('L3'), st.cached); box('L2', 'L2', '1 MB', st.on.includes('L2'), st.cached); box('L1I', 'L1 istr.', '32 KB', st.on.includes('L1I'), st.cached); box('L1D', 'L1 dati', '32 KB', st.on.includes('L1D'), st.cachedD);
    box('PC', 'PC = ' + st.pc, '', st.on.includes('PC')); box('IR', 'IR: ' + (st.ir || '—'), '', st.on.includes('IR')); box('DEC', 'Decodifica', st.dec || 'unità di controllo', st.on.includes('DEC')); box('ALU', 'ALU', st.alu || 'calcoli', st.on.includes('ALU')); box('R1', 'R1 = ' + st.r1, '', st.on.includes('R1'));
    if (st.path?.length > 1) {
      const pts = st.path.map(k => k.startsWith('#') ? rowPos(k.slice(1)) : cc(k)); const segs = pts.length - 1; const f = Math.min(1, t / 2.2) * segs; const i = Math.min(segs - 1, Math.floor(f)), u = f - i;
      d.strokeStyle = 'rgba(255,201,76,0.5)'; d.lineWidth = 3; d.setLineDash([8, 8]); d.beginPath(); pts.forEach(([x, y], j) => j ? d.lineTo(x, y) : d.moveTo(x, y)); d.stroke(); d.setLineDash([]);
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
      const lab = st.token || ''; d.font = '700 18px system-ui'; const w = d.measureText(lab).width + 20;
      d.fillStyle = '#ffc94c'; d.beginPath(); d.roundRect(x - w / 2, y - 16, w, 32, 10); d.fill(); d.fillStyle = '#111'; d.fillText(lab, x - w / 2 + 10, y + 6);
    }
    d.fillStyle = '#0a1220'; d.fillRect(0, 520, 1024, 80);
    d.fillStyle = st.hit === false ? '#ff6b6b' : st.hit ? '#3ddc84' : '#9fdcff'; d.font = '700 26px system-ui'; d.fillText(st.badge || '', 20, 556);
    d.fillStyle = '#fff'; d.font = '600 22px system-ui'; const tt = `Tempo trascorso: ${st.ns.toFixed(1).replace('.', ',')} ns  (≈ ${Math.round(st.ns * 5)} cicli a 5 GHz)`; d.fillText(tt, 1004 - d.measureText(tt).width, 588);
    d.fillStyle = '#9fb0c6'; d.font = '18px system-ui'; d.fillText('1 ns = un miliardesimo di secondo', 20, 588);
  }

  /* ---------- i passi della simulazione ---------- */
  const cpuState = { pc: '1000', ir: '', r1: '—', row: null, on: [], path: null, token: '', ns: 0, cached: false, cachedD: false, m2004: 0, dec: '', alu: '', hit: null, badge: '' };
  const STEPS = [
    { title: 'Premi il pulsante', mode: 'blocks', on: ['BTN', 'PSU'], links: ['BTN-PSU', 'PSU-CPU'], hi: ['btn', 'psu'],
      text: 'Il pulsante chiude un contatto sul connettore F_PANEL. La scheda madre, sempre alimentata dai 5 V di standby (+5VSB), collega a massa il filo PS_ON# del 24 pin: l\'alimentatore si accende. Quando le tensioni sono stabili invia PWR_OK e la CPU può partire. Senti le ventole?',
      enter: () => { sim.fans = true; setScreen('logo'); }, flows: () => [mkFlow(curvePts(CABLES.fp), 0xffe066, 6, 0.6), mkFlow(curvePts(CABLES.c24), 0xff8a3d, 10, 0.5), mkFlow(curvePts(CABLES.eps), 0xff8a3d, 8, 0.5)] },
    { title: 'POST: il BIOS controlla tutto', mode: 'blocks', on: ['FLASH', 'CPU', 'RAM', 'GPU'], links: ['FLASH-CPU', 'CPU-RAM', 'CPU-GPU', 'GPU-MON'], hi: ['flash', 'cpu', 'ram', 'gpu'],
      text: 'La CPU esegue il primo programma: il firmware UEFI (il "BIOS"), salvato in un chip di memoria flash sulla scheda madre. È il POST (Power-On Self-Test): controlla CPU, RAM e scheda video. I LED di diagnostica si accendono uno dopo l\'altro: CPU → DRAM → VGA → BOOT. Guarda il monitor.',
      enter: () => { setScreen('post'); ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((n, i) => { setTimeout(() => setLed(n, 0xffb020), 400 + i * 700); setTimeout(() => setLed(n, null), 1000 + i * 700); }); }, flows: () => [mkFlow(P.flash(), 0x9fdcff, 6, 0.5), mkFlow(P.cpuRam(), 0x3ddc84, 6, 0.6), mkFlow(P.cpuRam2(), 0x3ddc84, 6, 0.6), mkFlow(P.cpuGpu(), 0xc58cff, 5, 0.5)] },
    { title: 'Si avvia il sistema operativo', mode: 'blocks', on: ['SSD', 'CPU', 'RAM'], links: ['CPU-SSD', 'CPU-RAM'], hi: ['ssd', 'ram'],
      text: 'Il firmware cerca un disco avviabile (l\'SSD NVMe), copia in RAM il boot loader, che a sua volta carica il sistema operativo. Da qui in poi comanda il sistema operativo: gestisce file, memoria e programmi.',
      enter: () => setScreen('boot'), flows: () => [mkFlow(P.ssdCpu(), 0x4cc2ff, 8, 0.7), mkFlow(P.cpuRam(), 0x4cc2ff, 6, 0.7)] },
    { title: 'Apri un programma', mode: 'blocks', on: ['SSD', 'HDD'], links: [], hi: ['ssd', 'hdd', 'mon'],
      text: 'Fai doppio clic su "Calcolatrice". Il programma (file eseguibile e librerie: diciamo 400 MB) per ora è solo sul disco. La CPU non può eseguirlo da lì: è troppo lento. Prima va copiato in RAM, la memoria centrale. Scegli da quale disco caricarlo: SSD NVMe o hard disk.',
      enter: () => setScreen('desktop'), flows: () => [] },
    { title: 'Dal disco alla RAM', mode: 'race', hi: () => sim.disk === 'nvme' ? ['ssd', 'cpu', 'ram'] : ['hdd', 'chip', 'cpu', 'ram'],
      text: () => sim.disk === 'nvme'
        ? 'Lettura dall\'SSD NVMe: i dati viaggiano sulle 4 linee PCIe 4.0 dello slot M.2, collegate direttamente alla CPU. Il controller della memoria (dentro la CPU) li scrive in RAM con il DMA, l\'accesso diretto alla memoria: i core intanto possono fare altro. 400 MB ÷ 7450 MB/s ≈ 0,054 s + 100 file × 0,06 ms ≈ 0,06 s.'
        : 'Lettura dall\'hard disk: i piatti girano, la testina deve spostarsi sulla traccia giusta e aspettare che il dato passi sotto (≈ 10 ms ogni volta). I dati passano sul cavo SATA, entrano nel chipset B650, poi sul collegamento PCIe 4.0 x4 arrivano alla CPU, che li scrive in RAM (DMA). 400 MB ÷ 220 MB/s ≈ 1,8 s + 100 file × 10 ms = 1 s → circa 2,8 s: quasi 50 volte più lento dell\'NVMe.',
      enter: () => setScreen('loading', { p: 0 }), flows: () => sim.disk === 'nvme' ? [mkFlow(P.ssdCpu(), 0x4cc2ff, 12, 0.9), mkFlow(P.cpuRam(), 0x4cc2ff, 8, 0.9), mkFlow(P.cpuRam2(), 0x4cc2ff, 8, 0.9)] : [mkFlow(P.hddCpu(), 0xff8a3d, 8, 0.18), mkFlow(P.cpuRam(), 0xff8a3d, 4, 0.3), mkFlow(P.cpuRam2(), 0xff8a3d, 4, 0.3)] },
    { title: 'Il programma è in RAM', mode: 'cpu', hi: ['ram'], cpu: { on: ['RAM'], badge: 'Istruzioni e dati, ognuno con il suo indirizzo' },
      text: 'Ora istruzioni e dati del programma sono in RAM, ognuno con il suo indirizzo (a sinistra). Il registro PC (Program Counter) contiene l\'indirizzo della prossima istruzione: 1000. Adesso la CPU ripete sempre lo stesso ciclo: FETCH (preleva), DECODE (decodifica), EXECUTE (esegue).',
      enter: () => setScreen('running'), flows: () => [] },
    // istruzione 1
    { title: 'FETCH: preleva l\'istruzione', mode: 'cpu', hi: ['ram', 'cpu'], cpu: { on: ['PC', 'L1I', 'L2', 'L3', 'RAM', 'IR'], path: ['PC', 'L1I', 'L2', 'L3', '#1000', 'L3', 'L2', 'L1I', 'IR'], token: 'indirizzo 1000 → istruzione', row: '1000', ns: 75, hit: false, badge: 'CACHE MISS: L1, L2 e L3 vuote → si va in RAM (≈ 75 ns)', after: { ir: 'LOAD R1,[2000]', cached: true } },
      text: 'La CPU cerca l\'istruzione all\'indirizzo 1000 (il valore del PC). Prima guarda nella cache L1: non c\'è (cache miss). Nemmeno in L2 e L3. Deve chiederla alla RAM: circa 75 ns, cioè circa 375 cicli di clock passati ad aspettare! Insieme all\'istruzione arriva un\'intera "riga di cache" da 64 byte (16 istruzioni vicine), che resta copiata in L3, L2 e L1.',
      flows: () => [mkFlow(P.cpuRam().reverse(), 0x3ddc84, 6, 0.8)] },
    { title: 'DECODE: capisce cosa fare', mode: 'cpu', hi: ['cpu'], cpu: { on: ['IR', 'DEC'], path: ['IR', 'DEC'], token: 'LOAD R1,[2000]', ns: 0.6, dec: 'carica in R1 il dato di 2000', badge: 'L\'unità di controllo decodifica il codice binario' },
      text: 'L\'istruzione è un numero binario. L\'unità di controllo la decodifica: "LOAD R1, [2000]" significa "carica nel registro R1 il dato che sta all\'indirizzo 2000". Il PC passa all\'istruzione successiva: 1004.', flows: () => [] },
    { title: 'EXECUTE: esegue', mode: 'cpu', hi: ['ram', 'cpu'], cpu: { on: ['DEC', 'L1D', 'L2', 'L3', 'RAM', 'R1'], path: ['DEC', 'L1D', 'L2', 'L3', '#2000', 'L3', 'L2', 'L1D', 'R1'], token: 'dato di 2000 = 7', row: '2000', ns: 75, hit: false, badge: 'CACHE MISS sui dati → RAM (≈ 75 ns)', after: { r1: 7, pc: '1004', cachedD: true } },
      text: 'Per eseguire la LOAD serve un dato: anche lui non è in cache (miss), quindi si va in RAM, altri 75 ns. Il valore 7 arriva nel registro R1. I registri sono le "mani" della CPU: piccolissimi e velocissimi.', flows: () => [mkFlow(P.cpuRam2().reverse(), 0x3ddc84, 6, 0.8)] },
    // istruzione 2
    { title: 'FETCH: questa volta è in cache!', mode: 'cpu', hi: ['cpu'], cpu: { on: ['PC', 'L1I', 'IR'], path: ['PC', 'L1I', 'IR'], token: 'ADD R1, 5', row: '1004', ns: 1, hit: true, badge: 'CACHE HIT in L1: solo ≈ 1 ns!', after: { ir: 'ADD R1, 5' } },
      text: 'L\'istruzione 1004 è già nella cache L1: era nella stessa riga da 64 byte arrivata prima. Cache hit: circa 1 ns invece di 75! È il principio di località: i programmi usano spesso dati e istruzioni vicini tra loro.', flows: () => [] },
    { title: 'DECODE + EXECUTE: la somma', mode: 'cpu', hi: ['cpu'], cpu: { on: ['DEC', 'ALU', 'R1'], path: ['IR', 'DEC', 'ALU', 'R1'], token: '7 + 5 = 12', ns: 1, dec: 'somma 5 a R1', alu: '7 + 5 = 12', badge: 'L\'ALU fa il calcolo in un ciclo', after: { r1: 12, pc: '1008' } },
      text: '"ADD R1, 5": somma 5 al registro R1. Il calcolo lo fa l\'ALU (unità aritmetico-logica) in circa un ciclo di clock (0,2 ns a 5 GHz). Ora R1 = 12.', flows: () => [] },
    // istruzione 3
    { title: 'STORE: salva il risultato', mode: 'cpu', hi: ['cpu'], cpu: { on: ['PC', 'L1I', 'IR', 'DEC', 'R1', 'L1D'], path: ['PC', 'L1I', 'IR', 'DEC', 'R1', 'L1D'], token: '12 → indirizzo 2004', row: '1008', ns: 2, hit: true, dec: 'scrivi R1 in 2004', badge: 'Fetch da L1 (hit) + scrittura nella cache L1 dati', after: { ir: 'STORE R1,[2004]', pc: '100C', m2004: '0  (12 è in L1)' } },
      text: 'Fetch dalla L1 (hit), decodifica, esecuzione: "STORE R1, [2004]" scrive 12 all\'indirizzo 2004. La scrittura va subito nella cache L1 dati; la cache la ricopierà in RAM più tardi (write-back), senza far aspettare la CPU.', flows: () => [] },
    // istruzione 4
    { title: 'OUT: il risultato sullo schermo', mode: 'cpu', hi: ['cpu', 'gpu', 'mon'], cpu: { on: ['PC', 'L1I', 'IR', 'DEC', 'L1D'], path: ['PC', 'L1I', 'IR', 'DEC', 'L1D'], token: 'mostra 12', row: '100C', ns: 2, hit: true, dec: 'manda il valore allo schermo', badge: 'Il risultato va alla scheda video, poi al monitor', after: { ir: 'OUT [2004]', pc: '1010' } },
      text: 'L\'ultima istruzione chiede di mostrare il risultato: il sistema operativo passa il compito alla scheda video (via PCIe), che disegna i pixel e li manda al monitor. Sullo schermo compare 7 + 5 = 12. In tutto ≈ 157 ns: i due accessi alla RAM ne hanno presi 150!',
      enter: () => { screen.result = true; }, flows: () => [mkFlow(P.cpuGpu(), 0xc58cff, 8, 0.6), mkFlow(P.gpuMon(), 0xc58cff, 10, 0.5)] },
    { title: 'Tempi a confronto', mode: 'blocks', on: ['CPU', 'RAM', 'SSD', 'HDD'], links: [], hi: [],
      text: 'Ecco perché un computer ha tanti tipi di memoria: più è veloce, più è piccola e costosa. Registri e cache dentro la CPU (nanosecondi), RAM (decine di nanosecondi), SSD (decine di microsecondi), hard disk (millisecondi). Apri la tabella "Tempi" per il confronto completo.',
      enter: () => showTimes(true), flows: () => [] },
  ];
  sim.steps = STEPS;

  function go(i) {
    if (sim.pendingAfter) { Object.assign(cpuState, sim.pendingAfter); sim.pendingAfter = null; }
    sim.i = Math.max(0, Math.min(STEPS.length - 1, i)); sim.t = 0; const st = STEPS[sim.i];
    if (st.cpu) { Object.assign(cpuState, { on: st.cpu.on || [], path: st.cpu.path || null, token: st.cpu.token || '', row: st.cpu.row || null, hit: st.cpu.hit ?? null, badge: st.cpu.badge || '', dec: st.cpu.dec || '', alu: st.cpu.alu || '' }); cpuState.ns += st.cpu.ns || 0; sim.pendingAfter = st.cpu.after || null; }
    st.enter?.(); setFlows(st.flows()); highlight(typeof st.hi === 'function' ? st.hi() : st.hi || []);
    renderPanel(); ctx.drawVRPanel();
  }
  function txt(st) { return typeof st.text === 'function' ? st.text() : st.text; }
  sim.caption = () => sim.i >= 0 ? STEPS[sim.i].title + ' — ' + txt(STEPS[sim.i]) : '';

  /* ---------- pannello HTML ---------- */
  const panel = $('#simPanel'); $('#simCanvasBox').appendChild(dc);
  function renderPanel() {
    if (sim.i < 0) return; const st = STEPS[sim.i];
    $('#simTitle').textContent = `${sim.i + 1}/${STEPS.length} · ${st.title}`; $('#simText').textContent = txt(st);
    $('#simAuto').textContent = sim.auto ? '⏸ Pausa' : '▶ Auto';
    $('#diskNvme').classList.toggle('on', sim.disk === 'nvme'); $('#diskHdd').classList.toggle('on', sim.disk === 'hdd');
    $('#simPrev').disabled = sim.i === 0; $('#simNext').disabled = sim.i === STEPS.length - 1;
  }
  sim.openPanel = () => { panel.hidden = false; if (sim.i < 0) go(0); };
  $('#simClose').onclick = () => { panel.hidden = true; };
  $('#simNext').onclick = () => go(sim.i + 1);
  $('#simPrev').onclick = () => { if (STEPS[sim.i].cpu || STEPS[sim.i - 1]?.cpu) return restart(Math.max(0, sim.i - 1)); go(sim.i - 1); };
  $('#simAuto').onclick = () => { sim.auto = !sim.auto; renderPanel(); };
  $('#simRestart').onclick = () => restart(4);
  $('#diskNvme').onclick = () => { sim.disk = 'nvme'; restart(Math.min(sim.i, 4)); };
  $('#diskHdd').onclick = () => { sim.disk = 'hdd'; restart(Math.min(sim.i, 4)); };
  $('#simTimes').onclick = () => showTimes(true);
  $('#timesClose').onclick = () => showTimes(false);
  function restart(i) { sim.pendingAfter = null; Object.assign(cpuState, { pc: '1000', ir: '', r1: '—', ns: 0, cached: false, cachedD: false, m2004: 0 }); screen.result = false; for (let k = 0; k < i; k++) { const st = STEPS[k]; if (st.cpu) { cpuState.ns += st.cpu.ns || 0; Object.assign(cpuState, st.cpu.after || {}); } } go(i); }
  sim.vrAction = a => {
    if (a === 'simNext') go(sim.i + 1 < STEPS.length ? sim.i + 1 : sim.i);
    if (a === 'simAuto') { sim.auto = !sim.auto; renderPanel(); }
    if (a === 'simDisk') { sim.disk = sim.disk === 'nvme' ? 'hdd' : 'nvme'; restart(Math.min(sim.i, 4)); }
    if (a === 'simTimes') { sim.showTimesVR = !sim.showTimesVR; ctx.drawVRPanel(); }
  };

  /* ---------- tabella dei tempi ---------- */
  const human = s => { if (s < 60) return s.toFixed(s < 10 ? 1 : 0).replace('.', ',') + ' secondi'; if (s < 3600) return (s / 60).toFixed(1).replace('.', ',') + ' minuti'; if (s < 86400) return (s / 3600).toFixed(1).replace('.', ',') + ' ore'; if (s < 86400 * 365) return Math.round(s / 86400) + ' giorni'; return (s / 86400 / 365).toFixed(1) + ' anni'; };
  const fmtLat = s => s < 1e-6 ? (s * 1e9).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' ns' : s < 1e-3 ? (s * 1e6).toLocaleString('it-IT') + ' µs' : (s * 1e3).toLocaleString('it-IT') + ' ms';
  function buildTimes() {
    const rows = TIMES.map(t => { const w = Math.max(2, (Math.log10(t.lat) + 10) / 8.2 * 100); return `<tr><td><b>${t.name}</b><br><small>${t.note}</small></td><td class="num">${fmtLat(t.lat)}</td><td><div class="lbar"><i style="width:${w}%"></i></div></td><td>${human(t.lat * 1e9)}</td></tr>`; }).join('');
    $('#timesBody').innerHTML = `<table><tr><th>Memoria</th><th>Tempo di accesso tipico</th><th>scala logaritmica</th><th>Se 1 ns durasse 1 secondo...</th></tr>${rows}</table>
      <p>Caricare 400 MB: <b>hard disk ≈ ${fmtS(LOAD[2].time)}</b> · SSD SATA ≈ ${fmtS(LOAD[1].time)} · <b>SSD NVMe ≈ ${fmtS(LOAD[0].time)}</b> · copia da RAM ≈ 0,0045 s</p>
      <p class="small">Valori tipici indicativi. Le velocità di SSD NVMe (7450 MB/s), hard disk (220 MB/s) e RAM (2 × 44,8 GB/s) sono quelle dei componenti montati. Nella scala logaritmica ogni tacca è 10 volte più lenta della precedente.</p>`;
  }
  buildTimes();
  function showTimes(on) { $('#times').hidden = !on; }
  function drawTimesVR() {
    d.clearRect(0, 0, 1024, 600); d.fillStyle = '#0e1624'; d.fillRect(0, 0, 1024, 600); d.fillStyle = '#fff'; d.font = '700 30px system-ui'; d.fillText('Tempi di accesso (se 1 ns durasse 1 secondo)', 24, 46);
    TIMES.forEach((t, i) => { const y = 90 + i * 62, w = Math.max(6, (Math.log10(t.lat) + 10) / 8.2 * 420); d.fillStyle = '#fff'; d.font = '600 24px system-ui'; d.fillText(t.name, 24, y + 26); d.fillStyle = '#2a7fd4'; d.fillRect(300, y + 4, w, 30); d.fillStyle = '#ffc94c'; d.font = '600 22px system-ui'; d.fillText(fmtLat(t.lat) + ' → ' + human(t.lat * 1e9), 300 + w + 10, y + 28); });
  }

  /* ---------- accensione e ciclo ---------- */
  sim.boot = () => { sim.active = true; sim.openPanel(); flyTo('overview'); ctx.renderUI(); };
  const fanRotors = () => [...CS.fans, parts.cfan.obj.userData.rotor];
  sim.tick = (dt, time) => {
    if (sim.fans) { const s = dt * 40; fanRotors().forEach(r => r && (r.rotation.z += s)); }
    if (screen.mode !== 'off') drawScreen(dt);
    if (!sim.active || sim.i < 0) return;
    sim.t += dt; const st = STEPS[sim.i];
    if (screen.mode === 'loading') { const o = LOAD.find(o => o.k === sim.disk); screen.p = sim.t / 4 / o.time; if (screen.p > 1.2 && sim.i === 4) setScreen('running'); }
    if (sim.pendingAfter && sim.t > 2.3) { Object.assign(cpuState, sim.pendingAfter); sim.pendingAfter = null; }
    // pacchetti 3D
    const m = new THREE.Matrix4(); let k = 0;
    for (const f of flows) for (let j = 0; j < f.n && k < N; j++, k++) { const u = (time * f.speed + j / f.n) % 1; const p = f.curve.getPointAt(u); m.makeTranslation(p.x, p.y, p.z); pk.setMatrixAt(k, m); pk.setColorAt(k, col.setHex(f.color)); }
    for (; k < N; k++) { m.makeScale(0, 0, 0); pk.setMatrixAt(k, m); }
    pk.instanceMatrix.needsUpdate = true; pk.instanceColor.needsUpdate = true;
    // schema
    if (isVR() && sim.showTimesVR) drawTimesVR();
    else if (st.mode === 'blocks') drawBlocks(st.on || [], st.links || [], time);
    else if (st.mode === 'race') drawRace(sim.t);
    else drawCPU(cpuState, sim.t);
    if (isVR() && (sim.vrFrame = (sim.vrFrame || 0) + 1) % 4 === 0) ctx.drawVRPanel();
    if (sim.auto && sim.t > (st.mode === 'race' ? Math.max(7, LOAD[2].time * 4 + 1.5) : 7) && sim.i < STEPS.length - 1) go(sim.i + 1);
  };
  return sim;
}
