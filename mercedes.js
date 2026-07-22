/* =============================================
   Mercedes CL63 AMG - Sürüş Simülatörü v1
   ============================================= */

// ---- SAHNE ----
let S, C, R, sahne;
let yolGenislik = 14;
let yolUzunluk = 2000;
let araba;
let tuslar = {};
let fareKilitli = false;
let hizlanma = 0;
let hiz = 0;
let devir = 0;
let vites = 0;
let vitesAdi = 'N';
let direksiyonAci = 0;
let rotY = 0;
let rotX = 0;
let motorSesi = null;
let motorSesiCtx = null;
let yolCizgileri = [];
let digerArabalar = [];
let farAcik = false;
let sinyalSol = false;
let sinyalSag = false;
let sinyalTimer = 0;
let kmSaat = 0;
let gearTimer = 0;
let lastTime = 0;
let delta = 0;

// Vites oranları (CL63 7G-TRONIC)
const VITESLER = ['R', 'N', '1', '2', '3', '4', '5', '6', '7'];
const VITES_ORAN = [0, 0, 0.08, 0.15, 0.25, 0.35, 0.50, 0.70, 1.0];
const VITES_GECIS = [0, 0, 10, 25, 45, 70, 100, 140, 190];

function baslat() {
  document.getElementById('uyari').style.display = 'none';
  
  S = new THREE.Scene();
  S.background = new THREE.Color(0x1a1a2e);
  S.fog = new THREE.Fog(0x1a1a2e, 100, 400);
  
  C = new THREE.PerspectiveCamera(80, window.innerWidth/window.innerHeight, 0.1, 500);
  
  R = new THREE.WebGLRenderer({antialias:true});
  R.setSize(window.innerWidth, window.innerHeight);
  R.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.5;
  document.body.appendChild(R.domElement);
  
  // Işık
  const amb = new THREE.AmbientLight(0x334466, 0.3);
  S.add(amb);
  
  const ay = new THREE.DirectionalLight(0x8888ff, 0.4);
  ay.position.set(30, 50, 20);
  S.add(ay);
  
  const ay2 = new THREE.DirectionalLight(0x4466aa, 0.2);
  ay2.position.set(-20, 30, -30);
  S.add(ay2);
  
  // Yol
  yolOlustur();
  
  // Araba içi
  arabaIciniOlustur();
  
  // Yol kenarı
  yolKenari();
  
  // Yıldızlar
  yildizlar();
  
  // Diğer arabalar
  digerArabalariOlustur();
  
  // Ses
  motorSesiBaslat();
  
  // Kontroller
  kontroller();
  
  // Event
  window.addEventListener('resize', () => {
    C.aspect = window.innerWidth/window.innerHeight;
    C.updateProjectionMatrix();
    R.setSize(window.innerWidth, window.innerHeight);
  });
  
  C.position.set(0, 1.2, 0);
  C.rotation.set(0, 0, 0);
  
  lastTime = performance.now();
  loop();
}

// ---- YOL ----
function yolOlustur() {
  // Yol zemini
  const yolMat = new THREE.MeshLambertMaterial({color: 0x333333});
  const yolGeo = new THREE.PlaneGeometry(yolGenislik, yolUzunluk);
  const yolMesh = new THREE.Mesh(yolGeo, yolMat);
  yolMesh.rotation.x = -Math.PI / 2;
  yolMesh.position.z = -yolUzunluk/2;
  yolMesh.receiveShadow = true;
  S.add(yolMesh);
  
  // Yol çizgileri (kesik)
  for (let z = 2; z < yolUzunluk; z += 6) {
    const cizgi = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 3),
      new THREE.MeshBasicMaterial({color: 0xffffff})
    );
    cizgi.rotation.x = -Math.PI / 2;
    cizgi.position.set(0, 0.02, -z);
    S.add(cizgi);
  }
  
  // Yol kenar çizgileri
  for (let z = 0; z < yolUzunluk; z += 2) {
    const cS = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 2),
      new THREE.MeshBasicMaterial({color: 0xffff00})
    );
    cS.rotation.x = -Math.PI / 2;
    cS.position.set(-yolGenislik/2 + 0.3, 0.01, -z);
    S.add(cS);
    
    const cS2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 2),
      new THREE.MeshBasicMaterial({color: 0xffff00})
    );
    cS2.rotation.x = -Math.PI / 2;
    cS2.position.set(yolGenislik/2 - 0.3, 0.01, -z);
    S.add(cS2);
  }
}

function yolKenari() {
  // Yeşil alan
  const yesilMat = new THREE.MeshLambertMaterial({color: 0x1a3a1a});
  
  const solAlan = new THREE.Mesh(new THREE.PlaneGeometry(80, yolUzunluk), yesilMat);
  solAlan.rotation.x = -Math.PI / 2;
  solAlan.position.set(-yolGenislik/2 - 35, -0.05, -yolUzunluk/2);
  S.add(solAlan);
  
  const sagAlan = new THREE.Mesh(new THREE.PlaneGeometry(80, yolUzunluk), yesilMat);
  sagAlan.rotation.x = -Math.PI / 2;
  sagAlan.position.set(yolGenislik/2 + 35, -0.05, -yolUzunluk/2);
  S.add(sagAlan);
  
  // Yol kenarı bariyerleri
  for (let z = 0; z < yolUzunluk; z += 8) {
    const bMat = new THREE.MeshLambertMaterial({color: 0x888888});
    for (let side = -1; side <= 1; side += 2) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 1), bMat);
      b.position.set(side * (yolGenislik/2 + 1), 0.4, -z);
      b.castShadow = true;
      S.add(b);
      
      // Reflektör
      const rMat = new THREE.MeshBasicMaterial({color: side === -1 ? 0xff0000 : 0xffffff});
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.2), rMat);
      r.position.set(side * (yolGenislik/2 + 1.25), 0.5, -z);
      S.add(r);
    }
  }
  
  // Yol kenarı ağaçları
  for (let z = 5; z < yolUzunluk; z += 12) {
    for (let side = -1; side <= 1; side += 2) {
      if (Math.random() > 0.6) continue;
      const govde = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.2), new THREE.MeshLambertMaterial({color: 0x4a3520}));
      govde.position.set(side * (yolGenislik/2 + 5 + Math.random()*3), 1, -z);
      govde.castShadow = true;
      S.add(govde);
      
      const yaprak = new THREE.Mesh(new THREE.SphereGeometry(1.5 + Math.random(), 5, 5), new THREE.MeshLambertMaterial({color: 0x1a5a1a}));
      yaprak.position.set(side * (yolGenislik/2 + 5 + Math.random()*3), 2.5 + Math.random(), -z);
      yaprak.castShadow = true;
      S.add(yaprak);
    }
  }
}

function yildizlar() {
  const starMat = new THREE.PointsMaterial({color: 0xffffff, size: 0.3, transparent: true, opacity: 0.8});
  const starGeo = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 2000; i++) {
    positions.push((Math.random() - 0.5) * 600, Math.random() * 300 + 50, (Math.random() - 0.5) * 600);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  S.add(new THREE.Points(starGeo, starMat));
}

// ---- MERCEDES İÇİ ----
function arabaIciniOlustur() {
  const icGrup = new THREE.Group();
  
  // Ön cam
  const camMat = new THREE.MeshPhysicalMaterial({
    color: 0x88ccff,
    transparent: true,
    opacity: 0.15,
    roughness: 0.1,
    metalness: 0.0,
    envMapIntensity: 0.5
  });
  
  // Ön cam (trapez)
  const camGeo = new THREE.BoxGeometry(2.2, 0.01, 0.8);
  const cam = new THREE.Mesh(camGeo, camMat);
  cam.position.set(0, 0.7, -0.8);
  cam.rotation.x = 0.15;
  icGrup.add(cam);
  
  // Dashboard
  const dashMat = new THREE.MeshLambertMaterial({color: 0x1a1a1a});
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.6), dashMat);
  dash.position.set(0, 0.2, -0.3);
  icGrup.add(dash);
  
  // Üst panel
  const panelUst = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.3), new THREE.MeshLambertMaterial({color: 0x222222}));
  panelUst.position.set(0, 0.5, -0.3);
  icGrup.add(panelUst);
  
  // Deri döşeme
  const deriMat = new THREE.MeshLambertMaterial({color: 0x2a1a0a});
  const koltukAlt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.5), deriMat);
  koltukAlt.position.set(-0.25, -0.25, 0);
  icGrup.add(koltukAlt);
  
  const koltukSirt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.05), deriMat);
  koltukSirt.position.set(-0.25, 0, 0.25);
  icGrup.add(koltukSirt);
  
  // Gösterge paneli (ışıklı)
  for (let i = 0; i < 7; i++) {
    const cizgiMat = new THREE.MeshBasicMaterial({color: 0x00ff88});
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.01), cizgiMat);
    c.position.set(-0.6 + i * 0.1, 0.25, -0.32);
    icGrup.add(c);
  }
  
  // Devir göstergesi
  const devirCizgi = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.01), new THREE.MeshBasicMaterial({color: 0xff4400, transparent: true, opacity: 0.8}));
  devirCizgi.position.set(0.3, 0.25, -0.32);
  icGrup.add(devirCizgi);
  
  // Hız göstergesi
  const hizCizgi = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.01), new THREE.MeshBasicMaterial({color: 0x00ff88, transparent: true, opacity: 0.8}));
  hizCizgi.position.set(-0.3, 0.25, -0.32);
  icGrup.add(hizCizgi);
  
  // Direksiyon
  const direksiyonMat = new THREE.MeshLambertMaterial({color: 0x111111});
  const dHalka = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 20), direksiyonMat);
  dHalka.position.set(0.5, 0.1, -0.5);
  dHalka.rotation.x = 0.5;
  icGrup.add(dHalka);
  
  // Direksiyon göbeği
  const gobek = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), new THREE.MeshLambertMaterial({color: 0x222222}));
  gobek.position.set(0.5, 0.12, -0.47);
  icGrup.add(gobek);
  
  // Mercedes amblemi
  const amblem = new THREE.Mesh(new THREE.CircleGeometry(0.04, 3), new THREE.MeshBasicMaterial({color: 0xcccccc}));
  amblem.position.set(0.5, 0.14, -0.45);
  icGrup.add(amblem);
  
  // Konsol ekranı
  const ekran = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.01), new THREE.MeshBasicMaterial({color: 0x002244, transparent:true, opacity:0.9}));
  ekran.position.set(0, 0.3, -0.35);
  icGrup.add(ekran);
  
  // Orta konsol
  const konsol = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), new THREE.MeshLambertMaterial({color: 0x1a1a1a}));
  konsol.position.set(0, -0.05, -0.1);
  icGrup.add(konsol);
  
  // Vites (AMG)
  const vitesTop = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshLambertMaterial({color: 0x333333}));
  vitesTop.position.set(0, -0.05, -0.05);
  icGrup.add(vitesTop);
  
  // Yan camlar
  for (let side = -1; side <= 1; side += 2) {
    const yCam = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.3, 0.6), camMat);
    yCam.position.set(side * 1.1, 0.4, 0);
    icGrup.add(yCam);
  }
  
  // A sütunu
  for (let side = -1; side <= 1; side += 2) {
    const sut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), new THREE.MeshLambertMaterial({color: 0x111111}));
    sut.position.set(side * 1.0, 0.45, -0.7);
    icGrup.add(sut);
  }
  
  araba = icGrup;
  S.add(araba);
}

// ---- DİĞER ARABALAR ----
function digerArabalariOlustur() {
  for (let i = 0; i < 15; i++) {
    const zPos = -(Math.random() * yolUzunluk * 0.8 + 20);
    const xPos = (Math.random() - 0.5) * (yolGenislik - 4);
    const renk = new THREE.Color().setHSL(Math.random(), 0.7, 0.5);
    
    const aGrup = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 2), new THREE.MeshLambertMaterial({color: renk}));
    govde.position.y = 0.2;
    aGrup.add(govde);
    
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.6), new THREE.MeshBasicMaterial({color: 0x4488cc, transparent:true, opacity:0.5}));
    cam.position.set(0, 0.35, -0.1);
    aGrup.add(cam);
    
    for (let s = -1; s <= 1; s+=2) {
      for (let t = -1; t <= 1; t+=2) {
        const tMat = new THREE.MeshLambertMaterial({color: 0x222222});
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), tMat);
        t.rotation.x = Math.PI/2;
        t.position.set(s*0.35, 0.05, t*0.7);
        aGrup.add(t);
      }
    }
    
    // Arka lambalar
    for (let s = -1; s <= 1; s+=2) {
      const al = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.05), new THREE.MeshBasicMaterial({color: 0xff0000}));
      al.position.set(s*0.3, 0.2, -1.05);
      aGrup.add(al);
    }
    
    // Ön farlar
    for (let s = -1; s <= 1; s+=2) {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.05), new THREE.MeshBasicMaterial({color: 0xffffcc}));
      fl.position.set(s*0.3, 0.2, 1.05);
      aGrup.add(fl);
    }
    
    aGrup.position.set(xPos, 0, zPos);
    aGrup.userData = {hiz: 0.03 + Math.random() * 0.06};
    S.add(aGrup);
    digerArabalar.push(aGrup);
  }
}

// ---- SES ----
function motorSesiBaslat() {
  try {
    motorSesiCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Ana osilatör (motor sesi)
    const osc = motorSesiCtx.createOscillator();
    const gain = motorSesiCtx.createGain();
    const filter = motorSesiCtx.createBiquadFilter();
    
    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    filter.Q.value = 2;
    gain.gain.value = 0;
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(motorSesiCtx.destination);
    osc.start();
    
    // Ek harmonikler (egzoz sesi)
    const osc2 = motorSesiCtx.createOscillator();
    const gain2 = motorSesiCtx.createGain();
    osc2.type = 'square';
    gain2.gain.value = 0;
    osc2.connect(gain2);
    gain2.connect(motorSesiCtx.destination);
    osc2.start();
    
    motorSesi = { osc, gain, filter, osc2, gain2 };
    
    // Sub bass
    const osc3 = motorSesiCtx.createOscillator();
    const gain3 = motorSesiCtx.createGain();
    osc3.type = 'sine';
    gain3.gain.value = 0;
    osc3.connect(gain3);
    gain3.connect(motorSesiCtx.destination);
    osc3.start();
    motorSesi.osc3 = osc3;
    motorSesi.gain3 = gain3;
    
    motorSesiCtx.resume();
  } catch(e) {
    motorSesi = null;
  }
}

function motorSesiGuncelle(devir, yuk) {
  if (!motorSesi || !motorSesiCtx) return;
  try {
    const freq = 40 + devir * 8;
    motorSesi.osc.frequency.setTargetAtTime(freq, motorSesiCtx.currentTime, 0.05);
    motorSesi.filter.frequency.setTargetAtTime(150 + devir * 20, motorSesiCtx.currentTime, 0.05);
    motorSesi.gain.gain.setTargetAtTime(Math.min(0.12, devir * 0.0006), motorSesiCtx.currentTime, 0.05);
    
    motorSesi.osc2.frequency.setTargetAtTime(freq * 2, motorSesiCtx.currentTime, 0.05);
    motorSesi.gain2.gain.setTargetAtTime(Math.min(0.06, devir * 0.0003), motorSesiCtx.currentTime, 0.05);
    
    motorSesi.osc3.frequency.setTargetAtTime(freq * 0.5, motorSesiCtx.currentTime, 0.05);
    motorSesi.gain3.gain.setTargetAtTime(Math.min(0.15, devir * 0.0008), motorSesiCtx.currentTime, 0.05);
  } catch(e) {}
}

// ---- KONTROLLER ----
function kontroller() {
  document.addEventListener('keydown', (e) => {
    tuslar[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key === 'f') e.preventDefault();
  });
  document.addEventListener('keyup', (e) => {
    tuslar[e.key.toLowerCase()] = false;
  });
  
  document.getElementById('uyari').addEventListener('click', () => {
    R.domElement.requestPointerLock();
  });
  
  document.addEventListener('pointerlockchange', () => {
    fareKilitli = document.pointerLockElement === R.domElement;
    if (fareKilitli) document.getElementById('uyari').style.display = 'none';
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!fareKilitli) return;
    rotY -= e.movementX * 0.002;
    rotX -= e.movementY * 0.002;
    rotX = Math.max(-0.8, Math.min(0.8, rotX));
  });
  
  R.domElement.addEventListener('wheel', (e) => {
    if (!fareKilitli) return;
    C.fov += e.deltaY * 0.02;
    C.fov = Math.max(60, Math.min(100, C.fov));
    C.updateProjectionMatrix();
  });
}

// ---- VİTES KONTROLÜ ----
function vitesGuncelle() {
  if (tuslar['r']) {
    if (vites !== 0) { vites = 0; vitesAdi = 'R'; }
    return;
  }
  
  const km = Math.abs(kmSaat);
  
  if (km < 1) {
    vites = 1; vitesAdi = 'N';
    return;
  }
  
  // Otomatik vites geçişi (7G-TRONIC)
  if (hiz > 0) {
    if (km < 15) { vites = 2; vitesAdi = '1'; }
    else if (km < 30) { vites = 3; vitesAdi = '2'; }
    else if (km < 50) { vites = 4; vitesAdi = '3'; }
    else if (km < 75) { vites = 5; vitesAdi = '4'; }
    else if (km < 110) { vites = 6; vitesAdi = '5'; }
    else if (km < 160) { vites = 7; vitesAdi = '6'; }
    else { vites = 8; vitesAdi = '7'; }
  }
}

// ---- LOOP ----
function loop() {
  requestAnimationFrame(loop);
  
  const now = performance.now();
  delta = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  
  if (!fareKilitli) {
    R.render(S, C);
    return;
  }
  
  // === SÜRÜŞ FİZİĞİ ===
  
  // Gaz & Fren
  const gaz = tuslar['w'] || tuslar['arrowup'] ? 1 : 0;
  const fren = tuslar['s'] || tuslar['arrowdown'] ? 1 : 0;
  const elFreni = tuslar[' '];
  
  // Vites
  vitesGuncelle();
  
  // Motor devri
  if (vitesAdi === 'N') {
    devir += (gaz * 300 - devir) * delta * 2;
    devir = Math.max(0, Math.min(8000, devir));
  } else if (vitesAdi === 'R') {
    devir += (300 + gaz * 4000 - devir) * delta * 3;
    devir = Math.max(500, Math.min(7000, devir));
  } else {
    const hedefDevir = 800 + gaz * 6500;
    devir += (hedefDevir - devir) * delta * 4;
    devir = Math.max(600, Math.min(7500, devir));
    
    // Vites geçişinde devir düşüşü
    if (gearTimer > 0) {
      gearTimer -= delta;
      devir *= 0.97;
    }
  }
  
  // Hız
  if (vitesAdi === 'N') {
    hiz *= 0.98;
  } else if (vitesAdi === 'R') {
    hiz += (-gaz * 8 - fren * 5 - hiz * 0.5) * delta;
    hiz = Math.max(-30, Math.min(0, hiz));
  } else {
    const vitesIdx = Math.max(2, vites);
    const oran = VITES_ORAN[vitesIdx] || 0.08;
    
    const itme = gaz * oran * 120;
    const surtunme = hiz * 0.3;
    const havaDirenci = hiz * hiz * 0.002;
    const frenKuvvet = fren * 15;
    const elFrenKuvvet = elFreni * 30;
    
    hiz += (itme - surtunme - havaDirenci - frenKuvvet - elFrenKuvvet) * delta;
    hiz = Math.max(0, Math.min(320, hiz));
    
    // Vites geçiş kontrolü
    if (gaz && vites > 1) {
      const km = Math.abs(kmSaat);
      const ustSinir = VITES_GECIS[Math.min(vites, VITES_GECIS.length-1)] || 250;
      if (km > ustSinir * 1.05 && vites < 8 && gearTimer <= 0) {
        vites++;
        gearTimer = 0.3;
        devir *= 0.75;
      }
      if (km < (VITES_GECIS[vites-1] || 0) * 0.7 && vites > 2 && gearTimer <= 0) {
        vites--;
        gearTimer = 0.2;
        devir *= 1.2;
      }
    }
  }
  
  // km/saat
  kmSaat = Math.round(hiz * 3.6);
  
  // Direksiyon
  const direksiyonHiz = Math.min(1, hiz / 30);
  const donusHizi = direksiyonHiz * 0.8 + 0.2;
  
  if (tuslar['a'] || tuslar['arrowleft']) {
    direksiyonAci -= delta * 3 * donusHizi;
  } else if (tuslar['d'] || tuslar['arrowright']) {
    direksiyonAci += delta * 3 * donusHizi;
  } else {
    direksiyonAci *= 0.9;
  }
  direksiyonAci = Math.max(-1, Math.min(1, direksiyonAci));
  
  // Araba rotasyonu
  const hizFaktoru = Math.min(1, hiz / 20);
  rotY += direksiyonAci * delta * 1.5 * hizFaktoru;
  
  // Pozisyon
  const hareketZ = -hiz * delta;
  const yanalHareket = direksiyonAci * hiz * 0.05 * delta;
  
  // ---- GÖRÜNTÜ ----
  
  // Kamera titreşimi
  const titresim = hiz > 5 ? Math.sin(now * hiz * 0.5) * 0.001 * hiz * 0.3 : 0;
  const yTitresim = hiz > 5 ? Math.cos(now * hiz * 0.7) * 0.0005 * hiz * 0.3 : 0;
  
  // Arabanın pozisyonu (kamera ile aynı)
  C.position.x = yanalHareket * 5;
  
  // Kamera rotasyonu
  C.rotation.y = rotY + direksiyonAci * 0.1;
  C.rotation.x = rotX + titresim;
  C.rotation.z = titresim * 0.2;
  
  // Yatış (virajda)
  C.rotation.z += -direksiyonAci * hiz * 0.0005;
  
  // Ses güncelle
  motorSesiGuncelle(devir, gaz);
  
  // Diğer arabalar
  digerArabalar.forEach(a => {
    a.position.z += a.userData.hiz;
    if (a.position.z > 5) a.position.z = -yolUzunluk - Math.random() * 100;
  });
  
  // HUD güncelle
  document.getElementById('hizGosterge').innerHTML = `${kmSaat}<span id="hizBirim">KM/H</span>`;
  document.getElementById('devirSayi').textContent = Math.round(devir);
  document.getElementById('devirDolu').style.width = `${Math.min(100, devir / 7500 * 100)}%`;
  document.getElementById('vites').innerHTML = `${vitesAdi}<span>Vites</span>`;
  document.getElementById('hizKm').textContent = kmSaat;
  document.getElementById('hizMph').textContent = Math.round(kmSaat * 0.621);
  document.getElementById('direksiyonGosterge').style.transform = `rotate(${direksiyonAci * 30}deg)`;
  
  // Aynalar (dummy canvas)
  aynalariGuncelle();
  
  // Sinyal
  sinyalTimer += delta;
  if (tuslar['q']) { sinyalSol = true; sinyalSag = false; }
  else if (tuslar['e']) { sinyalSag = true; sinyalSol = false; }
  else { sinyalSol = false; sinyalSag = false; }
  
  if (sinyalSol && Math.floor(sinyalTimer * 2) % 2 === 0) {
    // Sol sinyal yanıp söner
  }
  
  // Far
  if (tuslar['f']) { farAcik = !farAcik; tuslar['f'] = false; }
  
  S.background.setHSL(0.65, 0.3, farAcik ? 0.05 : 0.1);
  
  // Yol sonsuz kaydırma
  if (Math.abs(C.position.z) > 100) {
    // Objeleri kaydır
    S.children.forEach(child => {
      if (child.position && child !== C && child !== araba) {
        child.position.z += 200;
        if (child.position.z > 50) child.position.z -= yolUzunluk + 200;
      }
    });
    // Arabaları da kaydır
    digerArabalar.forEach(a => {
      a.position.z += 200;
    });
    C.position.z = 0;
  }
  
  R.render(S, C);
}

// ---- AYNALAR ----
function aynalariGuncelle() {
  // Aynalar için basit render (şimdilik boş)
  // Gerçek ayna yansıması için ayrı kamera gerekir, karmaşık
}
