// Dati dei componenti, testi della procedura e quiz.
// Le schede tecniche sono quelle dei modelli reali indicati (CPU, GPU, SSD, HDD);
// per case, scheda madre, RAM, dissipatore e alimentatore si usano valori standard
// (ATX, JEDEC, PCI-SIG) di un modello realistico, senza marca.

export const PARTS = {
  case: {
    name: 'Case ATX mid-tower',
    simple: 'È la "casa" del computer: una scatola di metallo che tiene fermi tutti i pezzi, li protegge dalla polvere e fa passare l\'aria per raffreddarli. Il metallo è anche collegato a terra: protegge da scariche elettriche.',
    tech: 'Telaio in acciaio con vassoio per scheda madre ATX (fori per i distanziali), 7 slot di espansione sul retro, vano alimentatore in basso sotto una copertura (shroud), gabbia per dischi da 3,5", pannello laterale in vetro temperato. Il flusso d\'aria va da davanti (aspirazione) verso dietro e in alto (espulsione).',
    specs: [['Formato', 'Mid-tower per schede ATX / micro-ATX / mini-ITX'], ['Slot di espansione', '7 (passo 20,32 mm = 0,8")'], ['Alimentatore', 'ATX, montato in basso'], ['Dischi', '1 × 3,5" (HDD) + M.2 sulla scheda madre'], ['Pannello laterale', 'Vetro temperato']],
  },
  standoff: {
    name: 'Distanziali (standoff)',
    simple: 'Piccole colonnine di ottone che tengono la scheda madre sollevata dal metallo del case. Se la scheda toccasse il metallo, la corrente andrebbe dove non deve: cortocircuito!',
    tech: 'Si avvitano solo nei fori che corrispondono ai fori della scheda madre (9 per l\'ATX). Un distanziale in più, in un punto dove la scheda non ha il foro, tocca le piste sul retro del circuito stampato e può causare un cortocircuito.',
    specs: [['Materiale', 'Ottone'], ['Filettatura', '6-32 UNC (vite americana standard dei PC)'], ['Altezza tipica', '6 mm circa'], ['Quantità per ATX', '9']],
  },
  mobo: {
    name: 'Scheda madre ATX con chipset AMD B650',
    simple: 'È la "città" dove vivono tutti i pezzi: ha le prese (socket e slot) per collegare processore, memoria, dischi e scheda video, e le "strade" (piste di rame) che li collegano tra loro.',
    tech: 'Circuito stampato multistrato da 305 × 244 mm (formato ATX). Socket AM5 per la CPU; 4 slot DDR5 (2 canali × 2 slot); 1 slot PCIe 4.0 x16 e 1 slot M.2 PCIe 4.0 x4 collegati direttamente alla CPU; chipset B650 collegato alla CPU con un collegamento PCIe 4.0 x4, che gestisce porte SATA e USB. Il VRM (regolatori di tensione vicino al socket) trasforma i 12 V in circa 1 V per i core. Il firmware UEFI (BIOS) sta in una memoria flash.',
    specs: [['Formato', 'ATX, 305 × 244 mm (12 × 9,6")'], ['Socket', 'AM5 (LGA 1718)'], ['Chipset', 'AMD B650'], ['Memoria', '4 × DDR5 DIMM, dual channel, fino a 192 GB'], ['Slot PCIe', '1 × PCIe 4.0 x16 (dalla CPU)'], ['M.2', '1 × M.2 2280 PCIe 4.0 x4 (dalla CPU)'], ['SATA', '4 × SATA 6 Gb/s (dal chipset)'], ['Alimentazione', 'ATX 24 pin + EPS 8 pin'], ['Fori di fissaggio', '9 (standard ATX)'], ['Diagnostica', '4 LED: CPU, DRAM, VGA, BOOT']],
  },
  cpu: {
    name: 'Processore AMD Ryzen 5 7600',
    simple: 'È il "cervello": esegue le istruzioni dei programmi una dopo l\'altra, miliardi di volte al secondo. Ha 6 "cervellini" (core) che lavorano insieme e una piccola memoria velocissima tutta sua, la cache.',
    tech: 'Architettura Zen 4. 6 core / 12 thread. Ogni core ripete il ciclo fetch-decode-execute: preleva l\'istruzione (dalla cache L1, se c\'è), la decodifica e la esegue. Il controller della memoria DDR5 è dentro la CPU (nel chip di I/O), così come le linee PCIe 5.0 per scheda video e SSD. Il socket AM5 è LGA: i 1718 contatti a molla sono nel socket, sotto la CPU ci sono piazzole piatte dorate.',
    specs: [['Core / thread', '6 / 12'], ['Frequenza', '3,8 GHz base, fino a 5,1 GHz boost'], ['Cache L1', '64 KB per core (32 KB istruzioni + 32 KB dati)'], ['Cache L2', '1 MB per core (6 MB totali)'], ['Cache L3', '32 MB condivisa'], ['TDP', '65 W'], ['Socket', 'AM5 (LGA 1718)'], ['Memoria supportata', 'DDR5 dual channel (ufficiale fino a 5200 MT/s)'], ['PCIe', '5.0 (24 linee utilizzabili + 4 per il chipset)'], ['Grafica integrata', 'AMD Radeon (2 CU)'], ['Processo', '5 nm (core) + 6 nm (I/O)']],
  },
  paste: {
    name: 'Pasta termica',
    simple: 'Una pasta grigia che riempie i graffietti microscopici tra processore e dissipatore. Senza, resterebbe aria in mezzo, e l\'aria isola il calore: il processore scalderebbe troppo.',
    tech: 'Composto a base di silicone con particelle metalliche o ceramiche. L\'aria conduce circa 0,026 W/(m·K); una pasta comune 5-10 W/(m·K). Ne basta una goccia grande come un pisello al centro: la pressione del dissipatore la spalma. Troppa pasta non aiuta.',
    specs: [['Quantità', 'Goccia di circa 4-5 mm al centro'], ['Conducibilità tipica', '5-10 W/(m·K)'], ['Conducibilità aria', '≈ 0,026 W/(m·K)']],
  },
  cooler: {
    name: 'Dissipatore a torre con ventola da 120 mm',
    simple: 'Il processore scalda come una piccola stufa. Il dissipatore porta via il calore: la base di rame lo raccoglie, i tubi lo portano sulle alette e la ventola soffia via l\'aria calda.',
    tech: 'Base in rame a contatto con l\'IHS (il coperchio metallico della CPU). 4 heatpipe in rame: dentro c\'è un liquido che evapora sul lato caldo e condensa sulle alette, trasportando molto calore. Pacco alette in alluminio. Ventola 120 mm a 4 pin PWM: la scheda madre ne regola la velocità in base alla temperatura.',
    specs: [['Tipo', 'A torre, 4 heatpipe da 6 mm'], ['Ventola', '120 mm, 4 pin PWM'], ['Altezza', '155 mm'], ['Compatibilità', 'AM5 / AM4 (fori a 54 × 90 mm)'], ['Collegamento', 'Header CPU_FAN sulla scheda madre']],
  },
  ram: {
    name: 'Memoria RAM DDR5-5600 (kit 2 × 16 GB)',
    simple: 'È la "scrivania" del computer: ci mettiamo i programmi e i dati che stiamo usando adesso, perché il processore li legge molto più in fretta da qui che dal disco. Quando spegni il PC, la RAM si svuota.',
    tech: 'Memoria DRAM volatile: ogni bit è una carica in un microscopico condensatore, da rinfrescare di continuo. Modulo DIMM a 288 contatti. Ogni modulo DDR5 ha due sottocanali indipendenti da 32 bit e un proprio regolatore di tensione (PMIC). 5600 MT/s = 5600 milioni di trasferimenti al secondo × 8 byte = 44,8 GB/s per modulo; in dual channel 89,6 GB/s.',
    specs: [['Tipo', 'DDR5 SDRAM, DIMM 288 pin'], ['Capacità', '2 × 16 GB = 32 GB'], ['Velocità', '5600 MT/s (clock 2800 MHz)'], ['Latenza CAS', 'CL36 ≈ 12,9 ns'], ['Banda', '44,8 GB/s per modulo, 89,6 GB/s in dual channel'], ['Tensione', '1,25 V con profilo EXPO/XMP (1,1 V standard JEDEC)'], ['Dimensioni', '133,35 × 31,25 mm']],
  },
  ssd: {
    name: 'SSD NVMe Samsung 990 PRO 1 TB (M.2 2280)',
    simple: 'È l\'"armadio" dove i file restano anche a PC spento, come una chiavetta USB ma molto più veloce. Non ha parti che si muovono: usa chip di memoria flash.',
    tech: 'Memoria flash NAND 3D TLC (3 bit per cella). Protocollo NVMe su PCIe 4.0 x4 (circa 7,9 GB/s per direzione). Il controller distribuisce le letture su molti chip in parallelo. Formato M.2 2280: 22 mm di larghezza, 80 mm di lunghezza, connettore "M key". Si fissa con una vite (o un fermo) all\'estremità.',
    specs: [['Interfaccia', 'PCIe 4.0 x4, NVMe 2.0'], ['Lettura sequenziale', 'fino a 7450 MB/s'], ['Scrittura sequenziale', 'fino a 6900 MB/s'], ['Latenza tipica lettura', '≈ 50-100 µs'], ['Memoria', 'Samsung V-NAND 3D TLC'], ['Cache', '1 GB LPDDR4'], ['Durata', '600 TB scritti (TBW), garanzia 5 anni'], ['Formato', 'M.2 2280 (22 × 80 mm)']],
  },
  hdd: {
    name: 'Hard disk Seagate BarraCuda 2 TB (ST2000DM008)',
    simple: 'Un disco magnetico che gira velocissimo (7200 giri al minuto) con una testina che si muove sopra, come un giradischi. Contiene tanti dati e costa poco, ma è molto più lento di un SSD perché deve aspettare che il disco giri e la testina si sposti.',
    tech: 'Piatti magnetici a 7200 giri/min: mezzo giro dura 4,17 ms (latenza rotazionale media). A questo si aggiunge il tempo di ricerca (seek) della testina: in totale circa 10 ms per arrivare a un dato. Interfaccia SATA 6 Gb/s, ma la meccanica limita la velocità a circa 220 MB/s. Formato 3,5", alimentazione SATA a 15 pin (usa 5 V per l\'elettronica e 12 V per il motore).',
    specs: [['Capacità', '2 TB'], ['Rotazione', '7200 giri/min'], ['Cache', '256 MB'], ['Velocità massima', 'fino a 220 MB/s'], ['Tempo di accesso tipico', '≈ 10 ms (ricerca + rotazione)'], ['Interfaccia', 'SATA 6 Gb/s'], ['Formato', '3,5" (147 × 101,6 × 26,1 mm)'], ['Consumo medio', '≈ 4-5 W']],
  },
  psu: {
    name: 'Alimentatore ATX 750 W 80 PLUS Gold modulare',
    simple: 'Trasforma la corrente della presa di casa (230 V alternata) nelle tensioni basse e continue che servono ai componenti: 12 V, 5 V e 3,3 V. È come un trasformatore di un caricabatterie, ma molto più potente.',
    tech: 'Alimentatore switching: raddrizza la tensione di rete, la porta ad alta frequenza, la trasforma e la stabilizza. 80 PLUS Gold: efficienza di almeno 87 % al 20 % e al 100 % del carico e 90 % al 50 % (test a 115 V). Modulare: si collegano solo i cavi che servono. Il segnale PS_ON# (sul 24 pin) lo accende; PWR_OK dice alla scheda madre che le tensioni sono stabili.',
    specs: [['Potenza', '750 W'], ['Uscita +12 V', 'fino a 62,5 A (= 750 W)'], ['Efficienza', '80 PLUS Gold'], ['Standard', 'ATX 3.x'], ['Dimensioni', '150 × 86 × 140 mm (formato ATX)'], ['Cavi', '24 pin ATX, 2 × EPS 4+4, PCIe 6+2, SATA'], ['Ventola', '120 mm']],
  },
  gpu: {
    name: 'Scheda video NVIDIA GeForce RTX 4060 (8 GB)',
    simple: 'Disegna le immagini che vedi sul monitor. Ha migliaia di piccoli processori semplici che lavorano tutti insieme: perfetta per i videogiochi, il 3D e l\'intelligenza artificiale.',
    tech: 'GPU AD107 (architettura Ada Lovelace) con 3072 core CUDA. Memoria propria GDDR6 da 8 GB su bus a 128 bit a 17 Gbps = 272 GB/s. Si collega con lo slot PCIe x16 (lavora in x8 PCIe 4.0). Lo slot fornisce fino a 75 W: il resto arriva dal connettore PCIe 8 pin (fino a 150 W).',
    specs: [['GPU', 'NVIDIA AD107, architettura Ada Lovelace'], ['Core CUDA', '3072'], ['Frequenza', '1830 MHz base, 2460 MHz boost'], ['Memoria', '8 GB GDDR6, 128 bit, 17 Gbps'], ['Banda memoria', '272 GB/s'], ['Cache L2', '24 MB'], ['Interfaccia', 'PCIe 4.0 x8 (slot fisico x16)'], ['Consumo (TGP)', '115 W'], ['Alimentazione', '1 × PCIe 8 pin'], ['Alimentatore consigliato', '550 W'], ['Ingombro', '2 slot']],
  },
  screwdriver: {
    name: 'Cacciavite a croce PH2',
    simple: 'Lo strumento per avvitare. Si gira in senso orario per stringere ("destra stringe, sinistra allenta").',
    tech: 'Punta Phillips n. 2, magnetica (la vite non cade dentro il case). Le viti dei PC sono di solito 6-32 UNC (case, scheda madre, schede di espansione) o M3 (SSD M.2, ventole e dischi da 2,5"). Una vite 6-32 ha passo 0,79 mm: in realtà servono 6-8 giri per avvitarla; qui ne bastano meno.',
    specs: [['Punta', 'Phillips PH2 magnetica'], ['Viti 6-32 UNC', 'case, scheda madre, schede, alimentatore'], ['Viti M2 / M3', 'SSD M.2, ventole']],
  },
  sidepanel: {
    name: 'Pannello laterale in vetro temperato',
    simple: 'Chiude il case: protegge i componenti e guida l\'aria nel percorso giusto. Il vetro permette di vedere dentro.',
    tech: 'Vetro temperato da 4 mm su telaio metallico. A case chiuso le ventole creano un flusso ordinato da davanti a dietro; a case aperto l\'aria gira a caso e i componenti scaldano di più.',
    specs: [['Materiale', 'Vetro temperato 4 mm'], ['Fissaggio', '2 viti zigrinate (a mano o con cacciavite)']],
  },
  monitor: {
    name: 'Monitor',
    simple: 'Lo schermo: mostra quello che la scheda video disegna.',
    tech: 'Collegato all\'uscita della scheda video (HDMI o DisplayPort). Se collegassi il cavo all\'uscita della scheda madre, useresti la grafica integrata nella CPU e non la scheda video.',
    specs: [['Collegamento', 'DisplayPort / HDMI dalla scheda video']],
  },
  cable24: {
    name: 'Cavo ATX 24 pin',
    simple: 'Il cavo più grosso: porta la corrente principale alla scheda madre.',
    tech: 'Porta +3,3 V, +5 V, +12 V, −12 V e +5 VSB (standby: tiene "sveglia" la scheda per poter accendere il PC). Ha anche due segnali: PS_ON# (la scheda madre lo collega a massa per accendere l\'alimentatore) e PWR_OK (l\'alimentatore dice "tensioni stabili, puoi partire").',
    specs: [['Contatti', '24 (2 × 12), passo 4,2 mm'], ['Tensioni', '+3,3 / +5 / +12 / −12 / +5 VSB'], ['Segnali', 'PS_ON#, PWR_OK']],
  },
  cableEps: {
    name: 'Cavo EPS 8 pin (CPU)',
    simple: 'Porta energia al processore. Senza questo cavo, la CPU non si accende.',
    tech: '4 fili a +12 V e 4 di massa verso il VRM, che abbassa la tensione a circa 1 V per i core. Attenzione: assomiglia al connettore PCIe 8 pin ma ha la chiave (forma dei pin) diversa, così non si possono scambiare.',
    specs: [['Contatti', '8 (4 × +12 V, 4 × massa)'], ['Header', 'CPU_PWR1, in alto a sinistra']],
  },
  cablePcie: {
    name: 'Cavo PCIe 8 pin (6+2)',
    simple: 'Porta energia extra alla scheda video, che consuma più di quanto lo slot da solo può dare.',
    tech: 'Fino a 150 W (+ 75 W dallo slot). 3 fili a +12 V, 5 di massa/sense. Il formato 6+2 permette di usarlo anche su schede con connettore a 6 pin.',
    specs: [['Potenza', 'fino a 150 W'], ['Contatti', '8 (6+2)']],
  },
  cableSataP: {
    name: 'Cavo di alimentazione SATA (15 pin)',
    simple: 'Porta la corrente all\'hard disk.',
    tech: 'Connettore piatto a L, 15 contatti: +3,3 V, +5 V, +12 V e massa. L\'HDD usa i 12 V per far girare il motore dei piatti.',
    specs: [['Contatti', '15'], ['Tensioni', '+3,3 / +5 / +12 V']],
  },
  cableSataD: {
    name: 'Cavo dati SATA (7 pin)',
    simple: 'Fa viaggiare i dati tra l\'hard disk e la scheda madre.',
    tech: 'Collegamento seriale a 6 Gb/s (con codifica 8b/10b ≈ 600 MB/s utili). Va dalla porta SATA dell\'HDD alla porta SATA1 della scheda madre, gestita dal chipset.',
    specs: [['Velocità', '6 Gb/s (≈ 600 MB/s)'], ['Contatti', '7 (2 coppie differenziali + 3 masse)']],
  },
  cableFp: {
    name: 'Cavi del pannello frontale (F_PANEL)',
    simple: 'Collegano il pulsante di accensione e le lucine del case alla scheda madre. Senza, premere il pulsante non fa niente!',
    tech: 'Il pulsante di accensione non è collegato all\'alimentatore: chiude un contatto sulla scheda madre (PWR_SW), che poi accende l\'alimentatore tramite PS_ON#. Header 2 × 5: PWR_SW, RESET_SW, PWR_LED +/−, HDD_LED +/−.',
    specs: [['Header', 'F_PANEL 2 × 5'], ['Segnali', 'PWR_SW, RESET, PWR_LED, HDD_LED']],
  },
  cableFan: {
    name: 'Cavo ventola CPU (4 pin)',
    simple: 'Collega la ventola del dissipatore alla scheda madre, che la fa girare più veloce quando la CPU scalda.',
    tech: '4 fili: massa, +12 V, segnale di giri (tachimetro) e PWM (comando di velocità a 25 kHz). Se all\'avvio la scheda madre non legge i giri su CPU_FAN, si ferma con l\'errore "CPU Fan Error".',
    specs: [['Contatti', '4 (GND, 12 V, TACH, PWM)'], ['Header', 'CPU_FAN']],
  },
};

// Testi della procedura guidata. Gli id coincidono con i passi in app.js.
export const STEP_TEXT = {
  intro: ['Benvenuti in laboratorio!', 'Davanti a te c\'è un case aperto e vuoto, e sul banco ci sono tutti i pezzi. Li monteremo uno alla volta, nell\'ordine giusto. Tocca un pezzo (un clic veloce) per leggere la sua scheda. Premi "Avanti" per iniziare.'],
  standoff: ['1. I distanziali', 'Avvita i distanziali di ottone nei fori del vassoio. Attenzione: metti un distanziale SOLO dove la scheda madre ATX ha un foro (sono 9). Tocca i fori luminosi giusti.'],
  mobo: ['2. La scheda madre nel case', 'Prendi la scheda madre e appoggiala sui distanziali: le prese sul retro (I/O) vanno verso il retro del case, a sinistra.'],
  moboScrews: ['3. Viti della scheda madre', 'Prendi il cacciavite. Poi tieni premuto su una vite e gira in senso orario (o usa la rotellina): la vite scende. Stringi tutte e 9 le viti, senza esagerare.'],
  leverOpen: ['4. Apri il socket', 'Sblocca la leva del socket AM5 (tocca la leva): la leva si alza e la piastra di ritenzione si apre.'],
  cpu: ['5. La CPU nel socket', 'Prendi la CPU tenendola dai bordi. Il triangolino dorato sull\'angolo della CPU deve coincidere con il triangolino stampato sul socket. Se è girata, premi "Ruota". Appoggiala: NON si spinge, cade al suo posto da sola.'],
  leverClose: ['6. Chiudi il socket', 'Abbassa la piastra e la leva (tocca la leva). La piastra preme la CPU sui 1718 contatti a molla.'],
  paste: ['7. La pasta termica', 'Prendi la siringa di pasta termica e portala sopra la CPU: ne basta una goccia grande come un pisello al centro.'],
  cooler: ['8. Il dissipatore', 'Prendi il dissipatore e appoggialo sulla CPU, con la ventola rivolta verso il davanti del case (destra): l\'aria fresca entra davanti ed esce dietro.'],
  coolerScrews: ['9. Viti del dissipatore', 'Stringi le 2 viti della staffa del dissipatore con il cacciavite. Nella realtà si stringono un po\' alla volta, alternandole, per premere in modo uniforme.'],
  coolerFan: ['La ventola del dissipatore', 'Aggancia la ventola sul lato destro del pacco alette: deve soffiare verso il retro del case (le frecce sul telaio indicano il verso dell’aria). Se è girata, premi "Ruota".'],
  fan: ['10. Cavo della ventola', 'Collega il cavo della ventola del dissipatore all\'header CPU_FAN (in alto, vicino alla RAM). Trascina il connettore fino all\'header.'],
  ram: ['11. La RAM', 'Inserisci i 2 moduli di RAM. Con 2 moduli su 4 slot si usano A2 e B2 (il 2° e il 4° partendo dalla CPU): così lavorano in dual channel. La tacca del modulo deve coincidere con il dentino dello slot.'],
  ssd: ['12. L\'SSD M.2', 'Infila l\'SSD nello slot M.2_1 (sotto il dissipatore). Nella realtà entra inclinato di circa 20°, poi si abbassa.'],
  ssdScrew: ['13. Vite dell\'SSD', 'Fissa l\'SSD con la piccola vite all\'estremità (80 mm dal connettore: formato 2280).'],
  hdd: ['14. L\'hard disk', 'Metti l\'hard disk da 3,5" nella gabbia in basso a destra, con i connettori verso l\'interno del case (a sinistra).'],
  hddScrews: ['15. Viti dell\'hard disk', 'Fissa l\'hard disk con 2 viti: un disco che vibra è rumoroso e si rovina.'],
  psu: ['16. L\'alimentatore', 'Metti l\'alimentatore nel vano in basso a sinistra, con la ventola verso il basso (prende aria fresca da sotto il case, attraverso il filtro).'],
  psuScrews: ['17. Viti dell\'alimentatore', 'Ora gira intorno al case (vista "Retro"): l\'alimentatore si fissa da dietro con 4 viti.'],
  slots: ['18. Le coperture degli slot', 'La scheda video occupa 2 slot. Togli le 2 coperture metalliche sul retro, all\'altezza dello slot PCIe x16 (toccale).'],
  gpu: ['19. La scheda video', 'Prendi la scheda video e infilala nello slot PCIe x16 (quello lungo e rinforzato), con le ventole verso il basso. Il gancio dello slot fa "clic".'],
  gpuScrews: ['20. Viti della scheda video', 'Fissa la staffa della scheda video al case con 2 viti.'],
  c24: ['21. Cavo ATX 24 pin', 'Collega il cavo grosso a 24 pin al connettore sul bordo destro della scheda madre. Trascina il connettore dall\'alimentatore fino alla presa.'],
  eps: ['22. Cavo EPS 8 pin', 'Collega il cavo EPS (CPU) all\'header CPU_PWR1, in alto a sinistra. Si fa passare dietro, dall\'apertura in alto.'],
  pcie: ['23. Cavo PCIe 8 pin', 'Collega il cavo PCIe 8 pin alla scheda video.'],
  sataP: ['24. Alimentazione SATA', 'Collega il cavo di alimentazione SATA (15 pin, piatto e largo) all\'hard disk.'],
  sataD: ['25. Dati SATA', 'Il cavo dati SATA è già sull\'hard disk: collega l\'altra estremità alla porta SATA1 della scheda madre (bordo destro, in basso).'],
  fp: ['26. Pannello frontale', 'Collega i cavetti del pannello frontale (pulsante e LED) all\'header F_PANEL, in basso a destra sulla scheda madre.'],
  panel: ['27. Chiudi il case', 'Prendi il pannello laterale di vetro e appoggialo sul case.'],
  panelScrews: ['28. Viti del pannello', 'Stringi le 2 viti del pannello laterale.'],
  power: ['29. Accensione!', 'Il PC è montato. Premi il pulsante di accensione sul davanti del case (in alto a destra) e guarda il monitor.'],
  done: ['PC acceso!', 'Complimenti, hai montato un PC completo. Ora puoi vedere come si carica ed esegue un programma: premi "Carica programma".'],
};

// Tempi di accesso tipici e velocità (valori indicativi tipici, a scopo didattico).
export const TIMES = [
  { id: 'reg', name: 'Registro della CPU', lat: 0.2e-9, bw: null, note: 'dentro il core, < 1 ciclo' },
  { id: 'l1', name: 'Cache L1', lat: 1e-9, bw: null, note: '≈ 4-5 cicli a 5 GHz' },
  { id: 'l2', name: 'Cache L2', lat: 3e-9, bw: null, note: '≈ 14 cicli' },
  { id: 'l3', name: 'Cache L3', lat: 10e-9, bw: null, note: '≈ 50 cicli' },
  { id: 'ram', name: 'RAM DDR5-5600', lat: 75e-9, bw: 89.6e9, note: 'dual channel 89,6 GB/s' },
  { id: 'nvme', name: 'SSD NVMe (990 PRO)', lat: 60e-6, bw: 7.45e9, note: 'PCIe 4.0 x4, 7450 MB/s' },
  { id: 'sata', name: 'SSD SATA', lat: 100e-6, bw: 0.56e9, note: 'limite SATA ≈ 560 MB/s' },
  { id: 'hdd', name: 'Hard disk 7200 giri', lat: 10e-3, bw: 0.22e9, note: 'ricerca + rotazione, 220 MB/s' },
];

export const QUIZ = [
  { q: 'A cosa servono i distanziali?', a: ['A tenere la scheda madre staccata dal metallo del case, evitando cortocircuiti', 'A raffreddare la scheda madre', 'A collegare la scheda madre all\'alimentatore'], ok: 0 },
  { q: 'Come capisci il verso giusto della CPU AM5?', a: ['Dal triangolino dorato, che deve coincidere con quello sul socket', 'Dal nome scritto sopra, che va letto dritto', 'Qualsiasi verso va bene'], ok: 0 },
  { q: 'Hai 2 moduli di RAM e 4 slot. Dove li metti per il dual channel?', a: ['A1 e A2, vicini alla CPU', 'A2 e B2 (2° e 4° slot dalla CPU)', 'B1 e B2'], ok: 1 },
  { q: 'Perché si mette la pasta termica?', a: ['Per incollare il dissipatore', 'Per riempire i micro-vuoti d\'aria, che isola il calore', 'Per isolare elettricamente la CPU'], ok: 1 },
  { q: 'Quale cavo porta energia al processore?', a: ['PCIe 8 pin', 'SATA 15 pin', 'EPS 8 pin (CPU_PWR)'], ok: 2 },
  { q: 'Dove si trova il programma mentre la CPU lo esegue?', a: ['In RAM (memoria centrale), copiato dal disco', 'Solo sull\'SSD', 'Nella scheda video'], ok: 0 },
  { q: 'Quante volte circa è più lento un accesso all\'hard disk rispetto alla RAM?', a: ['Circa 2 volte', 'Circa 100 volte', 'Circa 100 000 volte'], ok: 2 },
  { q: 'Che cosa fa la CPU nella fase di FETCH?', a: ['Esegue il calcolo', 'Preleva la prossima istruzione dalla memoria (indirizzo nel Program Counter)', 'Salva il risultato sul disco'], ok: 1 },
  { q: 'Hai premuto il pulsante e non succede nulla, nemmeno una ventola. Cosa controlli per primo?', a: ['Il cavo F_PANEL e il 24 pin', 'La pasta termica', 'La RAM nel dual channel'], ok: 0 },
];
