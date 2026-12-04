// Allenamento comandi in VR: un banco di prova accanto a quello di montaggio, con un cubo, una vite e un cacciavite.
// Ogni esercizio insegna un tasto del controller Meta Quest e si completa da solo quando lo studente lo usa.

const STEPS = [
  { id: 'start', title: 'Allenamento comandi', hl: ['trigger'], tip: 'Punta e premi il GRILLETTO', btn: 'Inizia ▶',
    text: 'Prima di montare il PC impariamo a usare i controller. Il disegno qui a destra mostra i tasti: quello che serve adesso è colorato di giallo.\n\nPunta il raggio azzurro sul pulsante verde «Inizia» e premi il GRILLETTO, il tasto sotto il dito indice.' },
  { id: 'grab', title: 'Prendere con il raggio', hl: ['trigger'], tip: 'Tieni premuto il GRILLETTO sul cubo',
    text: 'Punta il raggio sul cubo rosso e TIENI PREMUTO il grilletto: il cubo viene nella tua mano e ti segue.\n\nPortalo sul quadrato verde e poi LASCIA il grilletto.' },
  { id: 'grip', title: 'Prendere con la mano', hl: ['grip'], tip: "Tocca il cubo e stringi l'IMPUGNATURA",
    text: "Da vicino è più comodo: avvicina la mano al cubo finché lo tocchi, poi STRINGI il tasto laterale, l'IMPUGNATURA (dito medio).\n\nSollevalo e lascialo andare dove vuoi sul banco." },
  { id: 'rotate', title: 'Ruotare un pezzo', hl: ['A', 'X'], tip: 'Tieni il cubo e premi A o X',
    text: 'Molti pezzi entrano in un solo verso (la CPU, la RAM...). Prendi il cubo e, MENTRE LO TIENI, premi A (mano destra) o X (mano sinistra): gira di un quarto di giro.\n\nMettilo sul quadrato verde con la freccia gialla nello stesso verso di quella disegnata.' },
  { id: 'move', title: 'Avvicinarsi e allontanarsi', hl: ['stickL'], tipL: 'Levetta: avanti / indietro', tipR: ' ',
    text: 'Spingi la LEVETTA SINISTRA in avanti: ti avvicini. Tirala indietro: ti allontani. A destra e a sinistra ti sposti di lato.\n\nProva: allontanati un po\' e poi torna vicino al banco.\n(Senza levette: pulsanti «Avvicinati» e «Allontanati» del menu.)' },
  { id: 'turn', title: 'Girarsi', hl: ['stickR'], tipL: ' ', tipR: 'Levetta: destra / sinistra',
    text: 'Spingi la LEVETTA DESTRA verso destra o verso sinistra: ti giri di uno scatto.\n\nGirati una volta a destra e una volta a sinistra, così torni davanti al pannello. Puoi anche girarti davvero con il corpo!' },
  { id: 'height', title: 'Altezza del banco', hl: ['stickR'], tipL: ' ', tipR: 'Levetta: su / giù', btn: 'Va bene ✔',
    text: "Il banco deve stare all'altezza della pancia, anche se sei seduto. Spingi la LEVETTA DESTRA in su o in giù: il banco sale o scende.\n\nQuando è comodo, premi «Va bene»." },
  { id: 'recenter', title: 'Se ti perdi', hl: ['B', 'Y'], tip: 'Premi B o Y',
    text: 'Se ti ritrovi lontano o girato dalla parte sbagliata, premi B (mano destra) o Y (mano sinistra): il banco torna subito davanti a te.\n\nProva adesso: premi B o Y.' },
  { id: 'driver', title: 'Il cacciavite', hl: ['trigger', 'grip'], tip: 'Prendi il cacciavite',
    text: "Prendi il cacciavite con il grilletto (o con l'impugnatura): adesso è nella tua mano.\n\nPorta la PUNTA sulla vite della tavoletta di legno. Quando l'anello della vite diventa VERDE il cacciavite è agganciato." },
  { id: 'screw', title: 'Avvitare', hl: ['trigger'], tip: 'Tieni il GRILLETTO o gira il polso',
    text: 'Per avvitare ci sono due modi:\n• TIENI PREMUTO il grilletto: il cacciavite gira da solo;\n• oppure GIRA IL POLSO verso destra, torna indietro e gira ancora: funziona a cricchetto, tornando indietro non svita.\n\nContinua finché la vite è entrata tutta.' },
  { id: 'drop', title: 'Posare il cacciavite', hl: ['grip'], tip: "Stringi e lascia l'IMPUGNATURA",
    text: "Per posare il cacciavite STRINGI e poi LASCIA l'impugnatura (il tasto laterale). Torna da solo sul banco." },
  { id: 'menu', title: 'Il menu', hl: ['trigger'], tip: 'Punta il menu e premi il GRILLETTO',
    text: "Sotto il banco, vicino alle tue mani, ci sono i pulsanti del MENU: Suggerimento, Ruota pezzo, Gira il banco (per vedere il retro), i comandi per muoverti, l'Allenamento.\n\nProva: punta il raggio su «Suggerimento» e premi il grilletto." },
  { id: 'hands', title: 'Pronto!', hl: ['hand'], tip: ' ', btn: 'Vai al montaggio! ▶',
    text: "Puoi anche appoggiare i controller e usare le MANI: avvicina pollice e indice (un «pizzico») e vale come il grilletto. Per muoverti senza levette usa i pulsanti del menu.\n\nSopra le tue mani c'è sempre un piccolo aiuto. Premi «Vai al montaggio!»." },
];

export function createTutorial(ctx) {
  const { THREE, MD, M, stage, TABLE, vrButton, holdPoint, haptic, goTo, onEnd } = ctx;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const GX = 2.1;                                   // il banco di prova è 2 m a destra di quello di montaggio
  const T = TABLE;
  const tut = { active: false, i: 0, GX, anchor: V(GX, 0, 0.55), steps: STEPS };
  const gym = new THREE.Group(); gym.visible = false; stage.add(gym);
  const L = (x, y, z) => V(GX + x, y, z);            // coordinate del banco di prova

  // banco di prova
  const k = new MD.Kit();
  k.box(1.0, 0.04, 0.62, M.wood, GX, T - 0.02, 0); k.box(0.94, 0.003, 0.56, M.mat, GX, T + 0.0015, 0);
  for (const [x, z] of [[-0.46, -0.27], [0.46, -0.27], [-0.46, 0.27], [0.46, 0.27]]) k.box(0.04, T - 0.04, 0.04, M.steel, GX + x, (T - 0.04) / 2, z);
  k.box(0.14, 0.04, 0.09, M.wood, GX + 0.28, T + 0.02, 0.06);         // tavoletta della vite
  k.build(gym);

  // pannello delle istruzioni
  const pc = document.createElement('canvas'); pc.width = 1280; pc.height = 800;
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.6), new THREE.MeshBasicMaterial({ map: ptex, transparent: true }));
  panel.position.copy(L(0, T + 0.52, -0.36)); gym.add(panel);
  const buttons = new THREE.Group(); buttons.position.copy(L(0, T + 0.175, -0.33)); gym.add(buttons);
  let btnKey = '';
  function makeButtons() {
    const st = STEPS[tut.i]; const key = (st.btn || '') + tut.i; if (key === btnKey) return; btnKey = key;
    for (const m of [...buttons.children]) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); buttons.remove(m); }
    const list = [];
    if (st.btn) list.push([st.btn, 'next', '#1f9d55']);
    if (tut.i < STEPS.length - 1) list.push(['Salta allenamento', 'skip', '#55606f']);
    list.forEach(([label, id, color], j) => { const m = vrButton(label, 'tut:' + id, color); m.scale.setScalar(1.6); m.position.x = (j - (list.length - 1) / 2) * 0.215; buttons.add(m); });
  }

  // cubo con la freccia e quadrato verde
  const cube = new THREE.Group();
  const cubeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), M.red); cube.add(cubeMesh);
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, 0.024); arrowShape.lineTo(0.017, 0.002); arrowShape.lineTo(0.007, 0.002); arrowShape.lineTo(0.007, -0.022); arrowShape.lineTo(-0.007, -0.022); arrowShape.lineTo(-0.007, 0.002); arrowShape.lineTo(-0.017, 0.002); arrowShape.closePath();
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: 0xffc94c })); arrow.rotation.x = -Math.PI / 2; arrow.position.y = 0.0305; cube.add(arrow);
  const cubeHome = L(-0.26, T + 0.03, 0.1);
  const zc = document.createElement('canvas'); zc.width = zc.height = 256; { const z = zc.getContext('2d'); z.fillStyle = 'rgba(61,220,132,0.45)'; z.fillRect(0, 0, 256, 256); z.strokeStyle = '#3ddc84'; z.lineWidth = 14; z.strokeRect(7, 7, 242, 242); z.fillStyle = '#ffc94c'; z.beginPath(); z.moveTo(128, 40); z.lineTo(200, 128); z.lineTo(156, 128); z.lineTo(156, 216); z.lineTo(100, 216); z.lineTo(100, 128); z.lineTo(56, 128); z.closePath(); z.fill(); }
  const ztex = new THREE.CanvasTexture(zc); ztex.colorSpace = THREE.SRGBColorSpace;
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: ztex, transparent: true, depthWrite: false })); zone.rotation.x = -Math.PI / 2; zone.position.copy(L(0, T + 0.004, 0.06)); gym.add(zone);
  gym.add(cube);
  const cubeS = { rot: 2, held: null, how: '' };
  cubeMesh.userData.tut = arrow.userData.tut = 'cube';
  function cubeQ() { return new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), cubeS.rot * Math.PI / 2); }
  function resetCube() { cubeS.rot = 2; cubeS.held = null; cube.position.copy(cubeHome); cube.quaternion.copy(cubeQ()); }

  // vite e cacciavite di prova
  const screw = MD.buildScrew(M); const screwBase = L(0.28, T + 0.04, 0.06); gym.add(screw);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.012, 28), new THREE.MeshBasicMaterial({ color: 0xffc94c, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(screwBase).add(V(0, 0.0005, 0)); gym.add(ring);
  const screwS = { progress: 0, done: false, engaged: false, lastAng: null };
  function placeScrewT() { screw.position.copy(screwBase).add(V(0, 0.007 * (1 - screwS.progress), 0)); screw.rotation.y = -screwS.progress * 4 * Math.PI; }
  const driver = MD.buildScrewdriver(M); gym.add(driver);
  const driverHome = { p: L(0.12, T + 0.014, 0.2), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)) };
  driver.traverse(o => { if (o.isMesh) o.userData.tut = 'driver'; });
  const drv = { hand: null, anim: null };
  function resetDriver() { drv.hand = null; driver.position.copy(driverHome.p); driver.quaternion.copy(driverHome.q); }

  const picks = [cubeMesh, arrow, driver, buttons];
  const ray = new THREE.Raycaster(); const tmpM = new THREE.Matrix4(); const cPos = V(), cDir = V();
  function setRay(c) { tmpM.identity().extractRotation(c.matrixWorld); cPos.setFromMatrixPosition(c.matrixWorld); cDir.set(0, 0, -1).applyMatrix4(tmpM); ray.ray.origin.copy(cPos); ray.ray.direction.copy(cDir); }
  // cosa c'è sotto il raggio (o null)
  tut.cast = c => {
    if (!tut.active) return null; setRay(c);
    const h = ray.intersectObjects(picks, true)[0]; if (!h) return null;
    const o = h.object; if (o.userData.action) return { kind: 'button', button: o, d: h.distance };
    return { kind: 'tut', what: o.userData.tut, d: h.distance };
  };

  // ---------- stato e messaggi ----------
  let feedback = '', fbTone = '', dirty = true;
  const prog = {};
  function say(t, tone = 'hint') { if (t === feedback) return; feedback = t; fbTone = tone; dirty = true; }
  tut.say = say;
  function cur() { return STEPS[tut.i]; }
  function go(i) {
    tut.i = Math.max(0, Math.min(STEPS.length - 1, i)); feedback = ''; dirty = true; btnKey = '';
    for (const key in prog) delete prog[key];
    const id = cur().id;
    if (id === 'screw' && screwS.done) return go(tut.i + 1);
    if (id === 'grab' || id === 'grip' || id === 'rotate') { if (!cubeS.held) resetCube(); }
    if (id === 'driver') { screwS.progress = 0; screwS.done = false; placeScrewT(); if (!drv.hand) resetDriver(); }
    makeButtons();
  }
  function success(msg, to) {
    say('✔ ' + msg, 'ok'); ctx.controllers.forEach(c => haptic(c, 0.7, 120));
    const at = tut.i; setTimeout(() => { if (tut.active && tut.i === at) go(to ?? at + 1); }, 1400);
  }
  tut.go = go; tut.screwState = screwS;
  tut.start = () => { tut.active = true; gym.visible = true; resetCube(); resetDriver(); screwS.progress = 0; screwS.done = false; placeScrewT(); go(0); goTo('gym'); };
  tut.stop = (finished, mark = true) => {
    if (cubeS.held) cubeS.held = null; if (drv.hand) drv.hand = null;
    tut.active = false; gym.visible = false; if (mark) try { localStorage.setItem('pcvr-tutorial', '1'); } catch (e) { /* niente */ }
    goTo('main'); if (mark) onEnd(finished);
  };

  // ---------- eventi dall'app ----------
  tut.event = (type, v) => {
    if (!tut.active) return; const id = cur().id;
    if (type === 'move' && id === 'move') {
      if (v > 0) prog.fwd = (prog.fwd || 0) + v; else prog.back = (prog.back || 0) - v;
      if (prog.back > 0.25 && !prog.saidBack) { prog.saidBack = true; say('Bene, ti sei allontanato. Ora torna vicino al banco: levetta in avanti.'); }
      if (prog.fwd > 0.25 && prog.back > 0.25) success('Perfetto, ti muovi benissimo!');
    }
    if (type === 'turn' && id === 'turn') { prog[v > 0 ? 'r' : 'l'] = true; if (prog.r && prog.l) success('Ottimo, sai girarti!'); else say('Bene! Ora girati dall\'altra parte.'); }
    if (type === 'height' && id === 'height') say('Il banco si muove: quando è comodo premi «Va bene».');
    if (type === 'recenter' && id === 'recenter') success('Ecco: il banco è tornato davanti a te.');
    if (type === 'menu' && id === 'menu') { if (v === 'hint') success('Esatto: il menu funziona così.'); else say('Questo è un altro pulsante del menu. Ora prova «Suggerimento».'); }
  };
  tut.hint = () => say(cur().tip && cur().tip.trim() ? 'Suggerimento: ' + cur().tip.toLowerCase() + '.' : 'Leggi il pannello e premi il pulsante verde.');
  tut.button = id => {
    if (id === 'skip') return tut.stop(false);
    if (id === 'next') { if (tut.i === STEPS.length - 1) return tut.stop(true); success(cur().id === 'start' ? 'Bravo, hai usato il grilletto!' : 'Fatto!'); }
  };

  // ---------- tasti premuti sul banco di prova (true = gestito qui) ----------
  function nearCube(c) { return holdPoint(c).distanceTo(cube.position) < 0.075; }
  function nearDriver(c) { const p = holdPoint(c); const mid = driver.position.clone().add(V(0, 0.08, 0).applyQuaternion(driver.quaternion)); return p.distanceTo(mid) < 0.1; }
  tut.press = (c, btn) => {
    if (!tut.active) return false;
    if (drv.hand === c) { if (btn === 'trigger') c.userData.turning = true; return true; }
    if (cubeS.held) return true;
    let what = null;
    if (btn === 'grip') { if (nearCube(c)) what = 'cube'; else if (!drv.hand && nearDriver(c)) what = 'driver'; }
    if (!what) { const h = tut.cast(c); if (!h) return false; if (h.kind === 'button') { haptic(c, 0.3, 30); tut.button(h.button.userData.action.slice(4)); return true; } what = h.what; }
    const id = cur().id;
    if (what === 'cube') {
      if (id === 'grip' && btn !== 'grip') { say("Questa volta usa l'IMPUGNATURA (tasto laterale, dito medio): prima tocca il cubo con la mano."); return true; }
      cubeS.held = c; cubeS.how = btn; haptic(c, 0.4, 40); return true;
    }
    if (what === 'driver') {
      if (!['driver', 'screw', 'drop', 'menu', 'hands'].includes(id) && tut.i < 8) { say('Il cacciavite servirà tra poco: prima finisci questo esercizio.'); return true; }
      drv.hand = c; haptic(c, 0.4, 40); return true;
    }
    return true;
  };
  tut.release = (c, btn) => {
    if (!tut.active) return false;
    if (drv.hand === c) {
      if (btn === 'trigger') c.userData.turning = false;
      if (btn === 'grip' && !screwS.engaged) { drv.hand = null; driver.position.copy(driverHome.p); driver.quaternion.copy(driverHome.q); if (cur().id === 'drop') success('Cacciavite posato. Ricorda: impugnatura per lasciarlo.'); }
      return true;
    }
    if (cubeS.held === c) {
      if (btn !== cubeS.how && !(cubeS.how === 'trigger' && btn === 'grip')) return true;
      cubeS.held = null; const p = cube.position; const id = cur().id;
      const inZone = Math.hypot(p.x - zone.position.x, p.z - zone.position.z) < 0.07 && p.y < T + 0.2;
      if (inZone) cube.position.set(zone.position.x, T + 0.03, zone.position.z);
      else if (Math.abs(p.x - GX) < 0.46 && Math.abs(p.z) < 0.28) cube.position.y = T + 0.03; else resetCube();
      cube.quaternion.copy(cubeQ());
      if (id === 'grab') { if (inZone) success('Bravo! Così si prendono e si posano i pezzi.'); else say('Quasi: il cubo va lasciato sopra il quadrato verde. Riprova.'); }
      if (id === 'grip') { if (cubeS.how === 'grip') success("Bene! Con l'impugnatura prendi le cose vicine."); }
      if (id === 'rotate') { if (inZone && cubeS.rot % 4 === 0) success('Perfetto: stesso verso della freccia disegnata!'); else if (inZone) say('Il posto è giusto ma la freccia no: riprendi il cubo e premi A o X finché punta come quella disegnata.'); else say('Mettilo sul quadrato verde, con la freccia nel verso giusto.'); }
      return true;
    }
    return false;
  };
  tut.rotate = c => { if (cubeS.held === c) { cubeS.rot = (cubeS.rot + 1) % 4; haptic(c, 0.3, 30); return true; } if (cur().id === 'rotate') say('Prima prendi il cubo (tieni premuto il grilletto), POI premi A o X.'); return false; };
  tut.holding = c => cubeS.held === c || drv.hand === c;

  // ---------- ogni fotogramma ----------
  tut.tick = (dt, controllers, now) => {
    if (!tut.active) return;
    if (cubeS.held) { cube.position.copy(holdPoint(cubeS.held)); cube.quaternion.copy(cubeQ()); }
    const c = drv.hand;
    if (c) {
      tmpM.identity().extractRotation(c.matrixWorld); cDir.set(0, 0, -1).applyMatrix4(tmpM); cPos.setFromMatrixPosition(c.matrixWorld);
      const tipL = stage.worldToLocal(cPos.clone().addScaledVector(cDir, 0.17));
      const head = screw.position.clone().add(V(0, 0.0035, 0));
      const eng = !screwS.done && tipL.distanceTo(head) < 0.03;
      if (eng && !screwS.engaged) { haptic(c, 0.5, 60); if (cur().id === 'driver') success('Agganciato! Vedi? L\'anello è diventato verde.'); }
      screwS.engaged = eng;
      if (eng) {
        driver.position.copy(head).add(V(0, 0.001, 0)); driver.quaternion.identity();
        const xr = V(1, 0, 0).applyMatrix4(tmpM); stage.worldToLocal(xr.add(stage.getWorldPosition(V())));
        const ang = Math.atan2(-xr.z, xr.x);
        if (screwS.lastAng !== null) { let da = ang - screwS.lastAng; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; if (da < 0) turn(-da / (2 * Math.PI)); }
        screwS.lastAng = ang;
        if (c.userData.turning) turn(dt * 1.2);
      } else {
        screwS.lastAng = null;
        driver.position.copy(tipL); const back = stage.worldToLocal(cPos.clone()).sub(tipL).normalize(); driver.quaternion.setFromUnitVectors(V(0, 1, 0), back);
      }
    } else screwS.engaged = false;
    ring.visible = !screwS.done; ring.material.color.setHex(screwS.engaged ? 0x3ddc84 : 0xffc94c); ring.material.opacity = 0.6 + 0.4 * Math.sin(now * 5);
    makeButtons(); paint();
  };
  function turn(t) {
    if (screwS.done || t <= 0 && screwS.progress <= 0) return;
    screwS.progress = Math.max(0, Math.min(1, screwS.progress + t / 2)); placeScrewT();
    const id = cur().id;
    if (screwS.progress >= 1) { screwS.done = true; screwS.engaged = false; if (id === 'screw' || id === 'driver') success('Vite stretta! Così farai con tutte le viti del PC.', STEPS.findIndex(x => x.id === 'drop')); }
    else if (id === 'screw' && !prog.turnSaid && screwS.progress > 0.15) { prog.turnSaid = true; say('Gira, gira... la vite sta entrando!'); }
  }

  // ---------- disegno del pannello ----------
  function paint() {
    if (!dirty) return; dirty = false;
    const d = pc.getContext('2d'), st = cur();
    d.clearRect(0, 0, 1280, 800); d.fillStyle = 'rgba(14,22,36,0.96)'; d.beginPath(); d.roundRect(0, 0, 1280, 800, 40); d.fill();
    d.fillStyle = '#4cc2ff'; d.font = '700 30px system-ui'; d.fillText(`ALLENAMENTO COMANDI · ${tut.i + 1} di ${STEPS.length}`, 48, 62);
    d.fillStyle = '#26344a'; d.fillRect(48, 80, 640, 10); d.fillStyle = '#3ddc84'; d.fillRect(48, 80, 640 * (tut.i + 1) / STEPS.length, 10);
    d.fillStyle = '#fff'; d.font = '700 54px system-ui'; d.fillText(st.title, 48, 152);
    d.fillStyle = '#dbe3ee'; d.font = '400 35px system-ui'; let y = 212;
    for (const line of wrap(d, st.text, 680)) { d.fillText(line, 48, y); y += 45; }
    if (feedback) { d.font = '700 31px system-ui'; d.fillStyle = { ok: '#3ddc84', hint: '#ffc94c' }[fbTone] || '#9fdcff'; y = Math.max(y + 14, 650); for (const line of wrap(d, feedback, 680).slice(0, 3)) { d.fillText(line, 48, y); y += 40; } }
    drawControllers(d, 760, 40, st.hl || []);
    ptex.needsUpdate = true;
  }
  function wrap(d, text, w) { const out = []; for (const para of text.split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (d.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; }

  // schema dei due controller (disegnato qui, non è un'immagine scaricata)
  function drawControllers(d, x0, y0, hl) {
    d.fillStyle = 'rgba(255,255,255,0.04)'; d.beginPath(); d.roundRect(x0, y0, 480, 720, 30); d.fill();
    if (hl.includes('hand')) { drawHand(d, x0 + 240, y0 + 330); return; }
    d.fillStyle = '#9fb0c6'; d.font = '600 24px system-ui'; d.textAlign = 'center'; d.fillText('SINISTRO', x0 + 125, y0 + 44); d.fillText('DESTRO', x0 + 355, y0 + 44); d.textAlign = 'left';
    drawPad(d, x0 + 125, y0 + 330, 'L', hl); drawPad(d, x0 + 355, y0 + 330, 'R', hl);
  }
  function drawPad(d, cx, cy, side, hl) {
    const s = side === 'L' ? 1 : -1, Y = '#ffc94c', G = '#3a4658', on = k => hl.includes(k);
    // anello
    d.lineWidth = 20; d.strokeStyle = '#2b3545'; d.beginPath(); d.ellipse(cx - s * 10, cy - 150, 88, 70, 0, 0, Math.PI * 2); d.stroke();
    // corpo
    d.fillStyle = '#323d4f'; d.beginPath(); d.roundRect(cx - 52, cy - 130, 104, 300, 50); d.fill();
    // grilletto (davanti, sotto l'anello) e impugnatura (lato interno)
    d.setLineDash([8, 6]); d.lineWidth = 5;
    d.strokeStyle = on('trigger') ? Y : '#6b7a90'; d.fillStyle = on('trigger') ? 'rgba(255,201,76,0.45)' : 'rgba(255,255,255,0.05)';
    d.beginPath(); d.roundRect(cx - 26, cy - 118, 52, 40, 12); d.fill(); d.stroke();
    d.strokeStyle = on('grip') ? Y : '#6b7a90'; d.fillStyle = on('grip') ? 'rgba(255,201,76,0.45)' : 'rgba(255,255,255,0.05)';
    d.beginPath(); d.roundRect(cx + s * 30 - 14, cy + 10, 28, 110, 12); d.fill(); d.stroke(); d.setLineDash([]);
    // levetta
    const sk = side === 'L' ? 'stickL' : 'stickR', sx = cx + s * 16, sy = cy - 56;
    d.fillStyle = on(sk) ? Y : G; d.beginPath(); d.arc(sx, sy, 27, 0, Math.PI * 2); d.fill(); d.fillStyle = on(sk) ? '#b8860b' : '#222b38'; d.beginPath(); d.arc(sx, sy, 15, 0, Math.PI * 2); d.fill();
    if (on(sk)) { d.fillStyle = Y; for (const [ax, ay, r] of [[0, -1, 0], [0, 1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) { d.save(); d.translate(sx + ax * 44, sy + ay * 44); d.rotate(r); d.beginPath(); d.moveTo(0, -9); d.lineTo(8, 5); d.lineTo(-8, 5); d.closePath(); d.fill(); d.restore(); } }
    // tasti A/B o X/Y
    const [lo, hi] = side === 'L' ? ['X', 'Y'] : ['A', 'B'];
    for (const [key, bx, by] of [[hi, cx - s * 24, cy - 8], [lo, cx - s * 18, cy + 36]]) {
      d.fillStyle = on(key) ? Y : G; d.beginPath(); d.arc(bx, by, 19, 0, Math.PI * 2); d.fill();
      d.fillStyle = on(key) ? '#111' : '#c7d1de'; d.font = '700 22px system-ui'; d.textAlign = 'center'; d.fillText(key, bx, by + 8); d.textAlign = 'left';
    }
    // etichette
    d.font = '600 21px system-ui'; d.textAlign = 'center';
    const lab = (text, k, x, y) => { d.fillStyle = on(k) ? Y : '#8d9bb0'; d.font = (on(k) ? '700 ' : '600 ') + '24px system-ui'; d.fillText(text, x, y); };
    lab('Grilletto (indice)', 'trigger', cx, cy - 238);
    lab('Impugnatura (medio)', 'grip', cx, cy + 210);
    lab('Levetta', sk, cx, cy + 244);
    lab(side === 'L' ? 'X  e  Y' : 'A  e  B', on(lo) ? lo : hi, cx, cy + 278);
    d.textAlign = 'left';
  }
  function drawHand(d, cx, cy) {
    d.fillStyle = '#e8c4a0'; d.strokeStyle = '#8a6a50'; d.lineWidth = 4;
    d.beginPath(); d.roundRect(cx - 70, cy - 10, 140, 160, 50); d.fill(); d.stroke();             // palmo
    for (const [x, h] of [[-48, 120], [-16, 140], [16, 132], [46, 104]]) { d.beginPath(); d.roundRect(cx + x - 15, cy - h, 30, h + 20, 15); d.fill(); d.stroke(); }
    d.save(); d.translate(cx - 70, cy + 40); d.rotate(-0.9); d.beginPath(); d.roundRect(-15, -110, 30, 120, 15); d.fill(); d.stroke(); d.restore();
    d.strokeStyle = '#ffc94c'; d.lineWidth = 6; d.beginPath(); d.arc(cx - 96, cy - 92, 30, 0, Math.PI * 2); d.stroke();
    d.fillStyle = '#ffc94c'; d.font = '700 28px system-ui'; d.textAlign = 'center'; d.fillText('pollice + indice = grilletto', cx, cy + 230); d.textAlign = 'left';
  }

  // aiuto sopra la mano durante l'allenamento
  tut.tipFor = (c, side) => {
    const st = cur(); if (drv.hand === c) return screwS.engaged ? 'Tieni il GRILLETTO o gira il polso' : 'Porta la punta sulla vite';
    if (cubeS.held === c) return st.id === 'rotate' ? 'Premi A / X per ruotare' : 'Lascia il tasto sul quadrato verde';
    return (side === 'left' ? st.tipL : st.tipR) ?? st.tip;
  };
  tut.isVisibleObj = o => gym.visible && o.parent === gym;
  return tut;
}
