// ==================== STRIKE OPS 3D - FPS ENGINE v0.2 (TACTICAL ARMS + WARZONE RELOAD) ====================
const GOAL_KILLS = 30;
const BOT_NAMES = ["GHOST-AI", "VIPER-04", "REAPER", "KESTREL", "NOMAD-7", "SPECTRE"];

const WEAPONS = [
  {
    id: "m4", name: "M4A1", dmg: 26, headMult: 2.1, rpm: 680,
    magSize: 30, maxReserve: 150, reloadTime: 1.9, auto: true,
    hipSpread: 0.032, adsSpread: 0.004, recoilPitch: 0.016, recoilKick: 0.052,
    hipPos: [0.21, -0.21, -0.35], adsPos: [0, -0.095, -0.23], adsFov: 48
  },
  {
    id: "pistol", name: "M1911", dmg: 34, headMult: 2.3, rpm: 340,
    magSize: 12, maxReserve: 60, reloadTime: 1.38, auto: false,
    hipSpread: 0.022, adsSpread: 0.005, recoilPitch: 0.025, recoilKick: 0.068,
    hipPos: [0.19, -0.19, -0.36], adsPos: [0, -0.048, -0.27], adsFov: 56
  }
];

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function easeOut(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// ==================== TACTICAL AUDIO ENGINE (WEB AUDIO SYNTH) ====================
const SFX = {
  ctx: null, muted: false, noiseBuf: null,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 0.4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  },
  shot(isPistol = false, vol = 1.0) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(isPistol ? 1280 : 960, t);
    flt.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isPistol ? 0.13 : 0.11));
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(t); src.stop(t + 0.14);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isPistol ? 175 : 145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.08);
    og.gain.setValueAtTime(0.28 * vol, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(og); og.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.1);
  },
  hitmarker(isHead = false, isKill = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isHead ? "sine" : "triangle";
    osc.frequency.setValueAtTime(isHead ? 1950 : isKill ? 980 : 1350, t);
    osc.frequency.exponentialRampToValueAtTime(isHead ? 2600 : 520, t + 0.055);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.07);
  },
  mechClick(freqStart, freqEnd, dur = 0.06, vol = 0.13) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(freqStart * 2.2, t);
    flt.Q.value = 3.2;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(ng); ng.connect(this.ctx.destination);
    src.start(t); src.stop(t + dur + 0.01);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    og.gain.setValueAtTime(vol * 0.65, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og); og.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.01);
  },
  magOut() {
    this.mechClick(680, 290, 0.07, 0.13);
  },
  magIn() {
    this.mechClick(360, 780, 0.06, 0.17);
    setTimeout(() => this.mechClick(920, 420, 0.05, 0.12), 55);
  },
  boltRack() {
    this.mechClick(980, 520, 0.065, 0.14);
    setTimeout(() => this.mechClick(1350, 640, 0.075, 0.18), 115);
  },
  empty() {
    this.mechClick(920, 620, 0.03, 0.08);
  }
};

// ==================== GAME STATE ====================
let scene, camera, renderer, raycaster;
let gunRoot, m4Model, pistolModel, muzzleFlashMesh, muzzleLight;
let VM = {}; // Viewmodel articulated rig parts (arms, mags, bolts)
let bots = [], fxList = [];
let sensLevels = [
  { name: "ต่ำ", val: 0.0038 },
  { name: "กลาง", val: 0.0056 },
  { name: "สูง", val: 0.0080 }
];
let sensIdx = 1;

const P = {
  pos: null,
  velY: 0,
  yaw: 0,
  pitch: 0,
  eyeH: 1.66,
  hp: 100,
  lastHurt: 0,
  alive: true,
  matchOver: false,
  kills: 0,
  deaths: 0,
  streak: 0,
  multiKills: 0,
  multiTimer: 0,
  uavReady: false,
  uavTimer: 0,
  // Weapons
  wIdx: 0,
  ammo: [30, 12],
  reserve: [150, 60],
  fireCd: 0,
  reloading: false,
  reloadTimer: 0,
  reloadFlags: { out: false, dropped: false, in: false, rack: false },
  ads: false,
  adsBlend: 0,
  firing: false,
  semiLocked: false,
  recoilZ: 0,
  recoilRot: 0,
  boltKick: 0,
  swayX: 0,
  swayY: 0,
  muzzleTimer: 0,
  // Locomotion
  joyX: 0, joyY: 0,
  keys: {},
  sprinting: false,
  sprintBlend: 0,
  sliding: false,
  slideTimer: 0,
  slideDir: null,
  bobPhase: 0
};

// ==================== TACTICAL GLOVED ARM & HAND BUILDER ====================
function buildTacticalArm(isLeft) {
  const arm = new THREE.Group();
  const s = isLeft ? 1 : -1;

  const matSleeve = new THREE.MeshPhongMaterial({ color: 0x262d47, specular: 0x475569, shininess: 35 });
  const matTrim   = new THREE.MeshPhongMaterial({ color: 0x6b7280, specular: 0xcbd5e1, shininess: 70 });
  const matAccent = new THREE.MeshPhongMaterial({ color: 0xd4a64a, specular: 0xfef08a, shininess: 110 });
  const matGlove  = new THREE.MeshPhongMaterial({ color: 0x1b202b, specular: 0x64748b, shininess: 55 });
  const matPad    = new THREE.MeshPhongMaterial({ color: 0x333c4d, specular: 0x94a3b8, shininess: 80 });
  const matSkin   = new THREE.MeshLambertMaterial({ color: 0xd8a888 });

  // Palm & Knuckle Armor (origin = center of palm grip)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.076), matGlove);
  const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.024), matPad);
  knuckle.position.set(0, 0.022, -0.022);
  arm.add(palm, knuckle);

  // Curled Gripping Fingers (wrapping underneath/around weapon)
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.042, 0.016), matGlove);
    f.position.set(s * 0.032, 0.008, -0.03 + i * 0.018);
    f.rotation.z = s * 0.35;
    arm.add(f);
  }

  // Ergonomic Thumb (wraps neatly along inner side of rifle handguard)
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.056), matGlove);
  thumb.position.set(-s * 0.032, 0.016, -0.022);
  thumb.rotation.set(0.18, s * 0.25, 0);
  const thumbTip = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.019, 0.024), matSkin);
  thumbTip.position.set(-s * 0.037, 0.018, -0.052);
  arm.add(thumb, thumbTip);

  // Wrist Skin Slit + Tactical Watch / Strap on Left Wrist
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.045, 10), matSkin);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.004, 0.056);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.043, 0.048, 10), matGlove);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.004, 0.088);
  const cuffAccent = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 6, 14), matAccent);
  cuffAccent.position.set(0, -0.004, 0.068);
  arm.add(wrist, cuff, cuffAccent);

  if (isLeft) {
    // Sleek Tactical Arm-Guard Pad & Watch Face (like Valorant / Warzone operator)
    const watch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.034), matPad);
    watch.position.set(-0.006, 0.038, 0.082);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    dial.rotation.x = -Math.PI / 2;
    dial.position.set(-0.006, 0.046, 0.082);
    arm.add(watch, dial);
  }

  // Forearm Sleeve extending cleanly off bottom edge of camera
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.056, 0.38, 10), matSleeve);
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.008, 0.28);
  const armorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.24), matTrim);
  armorPlate.position.set(-s * 0.012, 0.038, 0.25);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), matAccent);
  button.position.set(-s * 0.012, 0.050, 0.16);
  arm.add(forearm, armorPlate, button);

  return arm;
}

// ==================== DETAILED FIRST-PERSON WEAPON MODELS (M4A1 & M1911) ====================
function buildM4A1() {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshPhongMaterial({ color: 0x1a1f28, specular: 0x64748b, shininess: 75 });
  const gunMetal  = new THREE.MeshPhongMaterial({ color: 0x2f3846, specular: 0x94a3b8, shininess: 90 });
  const railMetal = new THREE.MeshPhongMaterial({ color: 0x222834, specular: 0x7c8ca0, shininess: 85 });
  const tanGrip   = new THREE.MeshPhongMaterial({ color: 0x6b5c47, specular: 0x8c7b65, shininess: 30 });
  const accentGold = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Sleek Beveled Upper & Lower Receiver
  const upperRec = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.30), gunMetal);
  upperRec.position.set(0, 0.014, 0.01);
  const lowerRec = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.046, 0.24), darkMetal);
  lowerRec.position.set(0, -0.026, 0.02);
  const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.045, 0.088), darkMetal);
  magWell.position.set(0, -0.054, -0.06);

  // Reciprocating Bolt Carrier & Side Charging Handle (animates on fire & reload!)
  const m4Bolt = new THREE.Group();
  const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.022, 0.075), new THREE.MeshPhongMaterial({ color: 0x64748b, specular: 0xffffff, shininess: 120 }));
  boltBody.position.set(0, 0.018, -0.02);
  const chargeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 0.022), darkMetal);
  chargeHandle.position.set(-0.048, 0.022, -0.03);
  m4Bolt.add(boltBody, chargeHandle);
  g.add(m4Bolt);

  // Vented Tactical Handguard (inspired by Valorant / Warzone modern rifle shroud)
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.066, 0.28), railMetal);
  handguard.position.set(0, 0.008, -0.27);
  // Top Picatinny Rail
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.52), darkMetal);
  topRail.position.set(0, 0.048, -0.11);
  // Side Cooling Vents along handguard
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.016, 0.032), darkMetal);
    vent.position.set(0, 0.018, -0.18 - i * 0.055);
    g.add(vent);
  }
  // Tactical Accent Indicator on Rear Receiver
  const rearAccent = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.022), accentGold);
  rearAccent.position.set(0, 0.046, 0.13);

  // Heavy Barrel, Gas Block & Muzzle Brake
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.22, 10), darkMetal);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.010, -0.46);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 0.055, 8), darkMetal);
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.010, -0.58);
  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.024), darkMetal);
  frontPost.position.set(0, 0.058, -0.39);

  // Pistol Grip & Stock
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.052), tanGrip);
  pGrip.position.set(0, -0.095, 0.085); pGrip.rotation.x = 0.26;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.092, 0.22), darkMetal);
  stock.position.set(0, -0.008, 0.24);

  // Detachable Curved Tactical Magazine (separate Group for Warzone Reload!)
  const m4Mag = new THREE.Group();
  m4Mag.position.set(0, -0.06, -0.062);
  const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.095, 0.068), tanGrip);
  magTop.position.set(0, -0.045, 0); magTop.rotation.x = 0.14;
  const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.085, 0.068), darkMetal);
  magBot.position.set(0, -0.118, -0.018); magBot.rotation.x = 0.30;
  const magStripe = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.012, 0.070), accentGold);
  magStripe.position.set(0, -0.135, -0.022); magStripe.rotation.x = 0.30;
  m4Mag.add(magTop, magBot, magStripe);
  g.add(m4Mag);

  // See-Through Tactical Red Dot Reflex Sight (Center at Y = +0.095 for ADS)
  const optBase = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.020, 0.082), darkMetal);
  optBase.position.set(0, 0.058, -0.02);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.052, 0.054), darkMetal);
  frameL.position.set(-0.026, 0.095, -0.02);
  const frameR = frameL.clone(); frameR.position.x = 0.026;
  const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.006, 0.054), darkMetal);
  frameT.position.set(0, 0.121, -0.02);
  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.046, 0.046),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.13, side: THREE.DoubleSide })
  );
  lens.position.set(0, 0.095, -0.02);
  const redDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2222 })
  );
  redDot.position.set(0, 0.095, -0.02);

  g.add(upperRec, lowerRec, magWell, handguard, topRail, rearAccent, barrel, muzzle, frontPost, pGrip, stock, optBase, frameL, frameR, frameT, lens, redDot);

  // Articulated Left & Right Tactical Gloved Arms gripping the Rifle
  const m4LeftArm = buildTacticalArm(true);
  m4LeftArm.position.set(-0.045, -0.032, -0.25);
  m4LeftArm.rotation.set(0.24, -0.58, -0.28);
  g.add(m4LeftArm);

  const m4RightArm = buildTacticalArm(false);
  m4RightArm.position.set(0.032, -0.095, 0.10);
  m4RightArm.rotation.set(0.32, 0.25, 0.18);
  g.add(m4RightArm);

  VM.m4Bolt = m4Bolt;
  VM.m4Mag = m4Mag;
  VM.m4LeftArm = m4LeftArm;
  VM.m4RightArm = m4RightArm;
  VM.m4MagRest = { x: 0, y: -0.06, z: -0.062 };
  VM.m4LeftRest = { x: -0.045, y: -0.032, z: -0.25, rx: 0.24, ry: -0.58, rz: -0.28 };

  return g;
}

function buildPistol() {
  const g = new THREE.Group();
  const slideMat = new THREE.MeshPhongMaterial({ color: 0x2b3340, specular: 0xcbd5e1, shininess: 100 });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0x171c24 });
  const glowMat  = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  // Movable Top Slide (animates on fire & reload rack!)
  const pistolSlide = new THREE.Group();
  const slideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.044, 0.24), slideMat);
  slideMesh.position.set(0, 0.018, -0.04);
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  frontDot.position.set(0, 0.046, -0.15);
  const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  rearL.position.set(-0.012, 0.046, 0.068);
  const rearR = rearL.clone(); rearR.position.x = 0.012;
  pistolSlide.add(slideMesh, frontDot, rearL, rearR);
  g.add(pistolSlide);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.026, 0.21), gripMat);
  frame.position.set(0, -0.012, -0.03);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.12, 0.056), gripMat);
  grip.position.set(0, -0.075, 0.045); grip.rotation.x = 0.24;
  g.add(frame, grip);

  // Detachable Pistol Magazine
  const pistolMag = new THREE.Group();
  pistolMag.position.set(0, -0.08, 0.048);
  const pmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.115, 0.044), new THREE.MeshPhongMaterial({ color: 0x475569, shininess: 80 }));
  pmMesh.rotation.x = 0.24;
  pistolMag.add(pmMesh);
  g.add(pistolMag);

  // Two-Handed Pistol Tactical Grip Arms
  const pRightArm = buildTacticalArm(false);
  pRightArm.position.set(0.026, -0.072, 0.068);
  pRightArm.rotation.set(0.28, 0.20, 0.15);
  g.add(pRightArm);

  const pLeftArm = buildTacticalArm(true);
  pLeftArm.position.set(-0.036, -0.076, 0.052);
  pLeftArm.rotation.set(0.26, -0.42, -0.22);
  g.add(pLeftArm);

  VM.pistolSlide = pistolSlide;
  VM.pistolMag = pistolMag;
  VM.pLeftArm = pLeftArm;
  VM.pMagRest = { x: 0, y: -0.08, z: 0.048 };
  VM.pLeftRest = { x: -0.036, y: -0.076, z: 0.052, rx: 0.26, ry: -0.42, rz: -0.22 };

  return g;
}

function setupViewmodel() {
  gunRoot = new THREE.Group();
  m4Model = buildM4A1();
  pistolModel = buildPistol();
  pistolModel.visible = false;

  muzzleFlashMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.92 })
  );
  muzzleFlashMesh.scale.set(1, 1, 2.2);
  muzzleFlashMesh.position.set(0, 0.01, -0.62);
  muzzleFlashMesh.visible = false;

  muzzleLight = new THREE.PointLight(0xffb84d, 0, 10);
  muzzleLight.position.set(0, 0.04, -0.65);

  gunRoot.add(m4Model, pistolModel, muzzleFlashMesh, muzzleLight);
  camera.add(gunRoot);
  scene.add(camera);
}

// ==================== PHYSICAL SHELL CASING & DROPPED MAGAZINE VFX ====================
function spawnShellCasing() {
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.024, 6),
    new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 })
  );
  const localPos = new THREE.Vector3(0.045, 0.02, -0.02);
  gunRoot.localToWorld(localPos);
  shell.position.copy(localPos);

  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const vel = right.multiplyScalar(1.9 + Math.random() * 0.9)
    .add(up.multiplyScalar(1.3 + Math.random() * 0.6));

  scene.add(shell);
  fxList.push({
    mesh: shell, life: 0.55, maxLife: 0.55, type: "phys",
    vel, rotVel: new THREE.Vector3(14, 18, 12)
  });
}

function spawnDroppedMagazine(isPistol) {
  const srcMag = isPistol ? VM.pistolMag : VM.m4Mag;
  const worldPos = new THREE.Vector3();
  const worldQuat = new THREE.Quaternion();
  srcMag.getWorldPosition(worldPos);
  srcMag.getWorldQuaternion(worldQuat);

  const drop = srcMag.clone();
  drop.visible = true;
  drop.position.copy(worldPos);
  drop.quaternion.copy(worldQuat);

  const left = new THREE.Vector3(-1, 0, 0).applyQuaternion(camera.quaternion);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const vel = left.multiplyScalar(0.55).add(fwd.multiplyScalar(0.35)).add(new THREE.Vector3(0, -1.2, 0));

  scene.add(drop);
  fxList.push({
    mesh: drop, life: 1.4, maxLife: 1.4, type: "phys",
    vel, rotVel: new THREE.Vector3(5.5, 2.5, 4.0)
  });
}

// ==================== WARZONE MULTI-STAGE RELOAD ANIMATION CONTROLLER ====================
function resetWeaponRig() {
  if (!VM.m4Mag) return;
  VM.m4Mag.visible = true;
  VM.m4Mag.position.set(VM.m4MagRest.x, VM.m4MagRest.y, VM.m4MagRest.z);
  VM.m4Mag.rotation.set(0, 0, 0);
  VM.m4Bolt.position.z = 0;
  VM.m4LeftArm.position.set(VM.m4LeftRest.x, VM.m4LeftRest.y, VM.m4LeftRest.z);
  VM.m4LeftArm.rotation.set(VM.m4LeftRest.rx, VM.m4LeftRest.ry, VM.m4LeftRest.rz);

  VM.pistolMag.visible = true;
  VM.pistolMag.position.set(VM.pMagRest.x, VM.pMagRest.y, VM.pMagRest.z);
  VM.pistolMag.rotation.set(0, 0, 0);
  VM.pistolSlide.position.z = 0;
  VM.pLeftArm.position.set(VM.pLeftRest.x, VM.pLeftRest.y, VM.pLeftRest.z);
  VM.pLeftArm.rotation.set(VM.pLeftRest.rx, VM.pLeftRest.ry, VM.pLeftRest.rz);
}

function applyWarzoneReloadPose(p) {
  // Returns weapon root offsets { dx, dy, dz, rx, ry, rz } for realistic gun cant & punch
  const off = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
  const f = P.reloadFlags;

  if (P.wIdx === 0) {
    // ===== M4A1 5-STAGE WARZONE TACTICAL RELOAD =====
    const lr = VM.m4LeftRest;
    const mr = VM.m4MagRest;

    // Smooth weapon canting (tilts left to expose magwell & charging handle clearly!)
    let cant = 0;
    if (p < 0.14) cant = easeOut(p / 0.14);
    else if (p < 0.85) cant = 1;
    else cant = 1 - easeInOut((p - 0.85) / 0.15);

    off.dx = -0.055 * cant;
    off.dy = 0.025 * cant;
    off.dz = 0.04 * cant;
    off.rx = 0.24 * cant;
    off.ry = 0.18 * cant;
    off.rz = 0.48 * cant;

    if (p < 0.16) {
      // Phase 1: Left hand sweeps from handguard to grab magazine
      const k = easeInOut(p / 0.16);
      VM.m4LeftArm.position.set(lerp(lr.x, -0.04, k), lerp(lr.y, -0.15, k), lerp(lr.z, -0.06, k));
      VM.m4LeftArm.rotation.set(lerp(lr.rx, 0.42, k), lerp(lr.ry, -0.25, k), lerp(lr.rz, -0.1, k));
    } else if (p < 0.38) {
      // Phase 2: Pull empty mag straight out & flick/drop it!
      if (!f.out) { f.out = true; SFX.magOut(); }
      const k = easeOut((p - 0.16) / 0.22);
      VM.m4Mag.position.set(mr.x, mr.y - k * 0.24, mr.z - k * 0.04);
      VM.m4Mag.rotation.x = k * 0.32;
      VM.m4LeftArm.position.set(-0.04 - k * 0.07, -0.15 - k * 0.24, -0.06 + k * 0.05);
      VM.m4LeftArm.rotation.set(0.42 + k * 0.25, -0.25, -0.1);
      // Small downward pull jolt on weapon
      off.dy -= Math.sin(k * Math.PI) * 0.014;

      if (k > 0.72 && !f.dropped) {
        f.dropped = true;
        spawnDroppedMagazine(false);
        VM.m4Mag.visible = false;
      }
    } else if (p < 0.65) {
      // Phase 3: Bring fresh magazine up from tactical pouch & slap firmly into magwell!
      const k = easeInOut((p - 0.38) / 0.27);
      VM.m4Mag.visible = (k > 0.18);
      const lift = clamp01((k - 0.15) / 0.85);
      VM.m4Mag.position.set(mr.x - (1 - lift) * 0.05, mr.y - (1 - lift) * 0.30, mr.z + (1 - lift) * 0.05);
      VM.m4Mag.rotation.x = (1 - lift) * 0.28;
      VM.m4LeftArm.position.set(-0.11 + lift * 0.07, -0.39 + lift * 0.24, -0.01 - lift * 0.05);
      VM.m4LeftArm.rotation.set(0.65 - lift * 0.25, -0.25, -0.1);

      if (k > 0.88 && !f.in) {
        f.in = true;
        SFX.magIn();
      }
      // Crisp upward "slap-in" jolt when mag seats home
      if (k > 0.82) {
        const jolt = Math.sin(((k - 0.82) / 0.18) * Math.PI);
        off.dy += jolt * 0.026;
        off.rx += jolt * 0.07;
      }
    } else if (p < 0.86) {
      // Phase 4: Left hand grabs side charging handle & racks bolt back with authority!
      VM.m4Mag.visible = true;
      VM.m4Mag.position.set(mr.x, mr.y, mr.z);
      VM.m4Mag.rotation.set(0, 0, 0);

      const k = (p - 0.65) / 0.21;
      if (k < 0.30) {
        const s = easeOut(k / 0.30);
        VM.m4LeftArm.position.set(lerp(-0.04, -0.08, s), lerp(-0.15, 0.02, s), lerp(-0.06, -0.03, s));
        VM.m4LeftArm.rotation.set(lerp(0.4, 0.15, s), -0.35, -0.15);
      } else if (k < 0.72) {
        if (!f.rack) { f.rack = true; SFX.boltRack(); }
        const pull = easeOut((k - 0.30) / 0.42);
        VM.m4Bolt.position.z = pull * 0.078;
        VM.m4LeftArm.position.set(-0.08, 0.02, -0.03 + pull * 0.082);
        off.dz += pull * 0.028;
        off.rz += pull * 0.10;
      } else {
        const snap = easeOut((k - 0.72) / 0.28);
        VM.m4Bolt.position.z = (1 - snap) * 0.078;
        VM.m4LeftArm.position.set(-0.08, 0.02, 0.052 - snap * 0.04);
        off.dz -= Math.sin(snap * Math.PI) * 0.024;
      }
    } else {
      // Phase 5: Snap left hand cleanly back onto front handguard & level rifle
      VM.m4Bolt.position.z = 0;
      const k = easeInOut((p - 0.86) / 0.14);
      VM.m4LeftArm.position.set(lerp(-0.08, lr.x, k), lerp(0.02, lr.y, k), lerp(0.01, lr.z, k));
      VM.m4LeftArm.rotation.set(lerp(0.15, lr.rx, k), lerp(-0.35, lr.ry, k), lerp(-0.15, lr.rz, k));
    }
  } else {
    // ===== M1911 PISTOL TACTICAL RELOAD =====
    const lr = VM.pLeftRest;
    const mr = VM.pMagRest;

    let cant = p < 0.16 ? easeOut(p / 0.16) : p < 0.84 ? 1 : 1 - easeInOut((p - 0.84) / 0.16);
    off.dx = -0.04 * cant;
    off.dy = 0.03 * cant;
    off.rx = 0.34 * cant;
    off.rz = 0.52 * cant;

    if (p < 0.28) {
      // Drop empty pistol mag cleanly out of grip
      if (!f.out && p > 0.08) { f.out = true; SFX.magOut(); }
      const k = easeOut(p / 0.28);
      VM.pistolMag.position.set(mr.x, mr.y - k * 0.24, mr.z + k * 0.06);
      VM.pLeftArm.position.set(lerp(lr.x, -0.14, k), lerp(lr.y, -0.32, k), lerp(lr.z, 0.08, k));
      if (k > 0.65 && !f.dropped) {
        f.dropped = true;
        spawnDroppedMagazine(true);
        VM.pistolMag.visible = false;
      }
    } else if (p < 0.60) {
      // Slap fresh magazine into grip
      const k = easeInOut((p - 0.28) / 0.32);
      VM.pistolMag.visible = (k > 0.15);
      const lift = clamp01((k - 0.15) / 0.85);
      VM.pistolMag.position.set(mr.x, mr.y - (1 - lift) * 0.28, mr.z + (1 - lift) * 0.07);
      VM.pLeftArm.position.set(lerp(-0.14, -0.02, lift), lerp(-0.32, -0.14, lift), lerp(0.08, 0.06, lift));
      if (k > 0.85 && !f.in) { f.in = true; SFX.magIn(); }
      if (k > 0.80) {
        const jolt = Math.sin(((k - 0.80) / 0.20) * Math.PI);
        off.dy += jolt * 0.03;
      }
    } else if (p < 0.86) {
      // Rack pistol top slide back & release!
      VM.pistolMag.visible = true;
      VM.pistolMag.position.set(mr.x, mr.y, mr.z);
      const k = (p - 0.60) / 0.26;
      if (k < 0.35) {
        const s = easeOut(k / 0.35);
        VM.pLeftArm.position.set(lerp(-0.02, -0.04, s), lerp(-0.14, 0.03, s), lerp(0.06, -0.04, s));
      } else if (k < 0.75) {
        if (!f.rack) { f.rack = true; SFX.boltRack(); }
        const pull = easeOut((k - 0.35) / 0.40);
        VM.pistolSlide.position.z = pull * 0.065;
        VM.pLeftArm.position.set(-0.04, 0.03, -0.04 + pull * 0.065);
        off.dz += pull * 0.025;
      } else {
        const snap = easeOut((k - 0.75) / 0.25);
        VM.pistolSlide.position.z = (1 - snap) * 0.065;
        off.dz -= Math.sin(snap * Math.PI) * 0.02;
      }
    } else {
      VM.pistolSlide.position.z = 0;
      const k = easeInOut((p - 0.86) / 0.14);
      VM.pLeftArm.position.set(lerp(-0.04, lr.x, k), lerp(0.03, lr.y, k), lerp(0.02, lr.z, k));
      VM.pLeftArm.rotation.set(lr.rx, lr.ry, lr.rz);
    }
  }
  return off;
}

// ==================== TACTICAL ENEMY BOTS (AI + HEADSHOT HITBOXES) ====================
function createBot(index) {
  const g = new THREE.Group();
  const armorMat = new THREE.MeshLambertMaterial({ color: 0x232933 });
  const vestMat  = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const skinMat  = new THREE.MeshLambertMaterial({ color: 0xdcb89b });

  const botObj = {
    name: BOT_NAMES[index % BOT_NAMES.length],
    mesh: g,
    hitMeshes: [],
    hp: 100,
    alive: true,
    respawnTimer: 0,
    fireCd: 1.0 + Math.random(),
    lastShotTime: -10,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
    strafeTimer: 1.5,
    patrolTarget: new THREE.Vector3(),
    walkPhase: Math.random() * 6
  };

  function tag(m, isHead = false) {
    m.castShadow = true;
    m.userData = { bot: botObj, isHead };
    botObj.hitMeshes.push(m);
    return m;
  }

  const legL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legL.position.set(-0.18, 0.39, 0);
  const legR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legR.position.set(0.18, 0.39, 0);
  const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), vestMat));
  torso.position.set(0, 1.12, 0);
  const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.38), visorMat);
  lightL.position.set(-0.32, 1.4, 0);
  const lightR = lightL.clone(); lightR.position.x = 0.32;
  const armL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armL.position.set(-0.42, 1.12, 0.12); armL.rotation.x = -0.8;
  const armR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armR.position.set(0.42, 1.12, 0.12); armR.rotation.x = -0.8;
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.75), new THREE.MeshLambertMaterial({ color: 0x111827 }));
  gun.position.set(0.26, 1.18, 0.52);
  const head = tag(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.40, 0.38), skinMat), true);
  head.position.set(0, 1.68, 0);
  const helm = tag(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), armorMat), true);
  helm.position.set(0, 1.82, 0);
  const visor = tag(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.06), visorMat), true);
  visor.position.set(0, 1.70, 0.19);

  g.add(legL, legR, torso, lightL, lightR, armL, armR, gun, head, helm, visor);
  botObj.legL = legL; botObj.legR = legR;
  scene.add(g);
  respawnBot(botObj);
  bots.push(botObj);
}

function respawnBot(bot) {
  let best = BOT_SPAWNS[0], bestD = -1;
  for (let i = 0; i < 4; i++) {
    const sp = BOT_SPAWNS[Math.floor(Math.random() * BOT_SPAWNS.length)];
    const d = Math.hypot(sp.x - P.pos.x, sp.z - P.pos.z);
    if (d > bestD) { bestD = d; best = sp; }
  }
  bot.mesh.position.set(best.x + (Math.random() - 0.5) * 2, 0, best.z + (Math.random() - 0.5) * 2);
  bot.hp = 100;
  bot.alive = true;
  bot.mesh.visible = true;
  bot.fireCd = 0.9 + Math.random() * 0.6;
  pickBotPatrol(bot);
}

function pickBotPatrol(bot) {
  bot.patrolTarget.set((Math.random() - 0.5) * 38, 0, (Math.random() - 0.5) * 38);
}

function hasLineOfSight(fromVec, toVec) {
  const dir = toVec.clone().sub(fromVec);
  const dist = dir.length();
  dir.normalize();
  raycaster.set(fromVec, dir);
  raycaster.far = dist;
  const hits = raycaster.intersectObjects(MAP_SOLIDS, false);
  return hits.length === 0;
}

// ==================== SHOOTING, TRACERS, HITMARKERS & RELOAD ====================
function spawnTracer(startPos, endPos, color = 0xffe066) {
  const geo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  fxList.push({ mesh: line, life: 0.065, maxLife: 0.065, type: "line" });
}

function spawnImpact(pos, color = 0xfef08a, scale = 0.14) {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(scale, 0),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
  );
  m.position.copy(pos);
  scene.add(m);
  fxList.push({ mesh: m, life: 0.16, maxLife: 0.16, type: "pop" });
}

let hmTimeout = null;
function showHitmarker(isHead, isKill) {
  const el = document.getElementById("hitmarker");
  el.classList.remove("kill", "head", "show");
  void el.offsetWidth;
  if (isKill) el.classList.add("kill");
  else if (isHead) el.classList.add("head");
  el.classList.add("show");
  clearTimeout(hmTimeout);
  hmTimeout = setTimeout(() => el.classList.remove("show"), 140);
}

function addKillfeed(killer, victim, weapon, isHead, isEnemyKill = false) {
  const kf = document.getElementById("killfeed");
  const row = document.createElement("div");
  row.className = "kf-row" + (isEnemyKill ? " enemy-kill" : "");
  const hs = isHead ? " 🎯" : "";
  row.innerHTML = `<span style="color:${isEnemyKill ? '#f87171' : '#38bdf8'}">${killer}</span> <span style="color:#94a3b8">[${weapon}${hs}]</span> ${victim}`;
  kf.prepend(row);
  if (kf.children.length > 4) kf.lastChild.remove();
  setTimeout(() => row.remove(), 3600);
}

let streakTimeout = null;
function showStreakBanner(text) {
  const el = document.getElementById("streak-banner");
  el.textContent = text;
  el.style.opacity = "1";
  clearTimeout(streakTimeout);
  streakTimeout = setTimeout(() => { el.style.opacity = "0"; }, 2200);
}

function fireWeapon() {
  if (!P.alive || P.matchOver || P.reloading || P.fireCd > 0 || !P.pos) return;
  const w = WEAPONS[P.wIdx];
  if (P.ammo[P.wIdx] <= 0) {
    SFX.empty();
    startReload();
    return;
  }

  P.ammo[P.wIdx]--;
  P.fireCd = 60 / w.rpm;
  P.sprinting = false;
  if (!w.auto) P.semiLocked = true;

  SFX.shot(w.id === "pistol", 1.0);
  P.recoilZ = Math.min(0.11, P.recoilZ + w.recoilKick);
  P.recoilRot = Math.min(0.22, P.recoilRot + 0.085);
  P.boltKick = 1.0;
  P.pitch = Math.min(1.38, P.pitch + w.recoilPitch * (P.ads ? 0.65 : 1.0));
  P.yaw += (Math.random() - 0.5) * 0.008;
  P.muzzleTimer = 0.045;
  muzzleFlashMesh.visible = true;
  muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
  muzzleFlashMesh.position.z = w.id === "m4" ? -0.62 : -0.24;
  muzzleLight.intensity = 2.4;

  // Eject Golden Brass Shell Casing!
  spawnShellCasing();

  const ch = document.getElementById("crosshair");
  ch.style.transform = "translate(-50%,-50%) scale(1.32)";
  setTimeout(() => { ch.style.transform = "translate(-50%,-50%) scale(1)"; }, 75);

  const sp = P.ads ? w.adsSpread : w.hipSpread;
  const sx = (Math.random() - 0.5) * sp * 2;
  const sy = (Math.random() - 0.5) * sp * 2;
  raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);
  raycaster.far = 95;

  const wallHits = raycaster.intersectObjects(MAP_SOLIDS, false);
  const wallDist = wallHits.length > 0 ? wallHits[0].distance : 999;

  const aliveHitMeshes = [];
  bots.forEach(b => { if (b.alive) aliveHitMeshes.push(...b.hitMeshes); });
  const botHits = raycaster.intersectObjects(aliveHitMeshes, false);

  const muzzleWorld = new THREE.Vector3();
  muzzleFlashMesh.getWorldPosition(muzzleWorld);
  let endPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 70);

  if (botHits.length > 0 && botHits[0].distance < wallDist) {
    const hit = botHits[0];
    endPoint = hit.point;
    const { bot, isHead } = hit.object.userData;
    const dmg = Math.round(w.dmg * (isHead ? w.headMult : 1.0));
    bot.hp -= dmg;
    spawnImpact(hit.point, isHead ? 0xfacc15 : 0xef4444, isHead ? 0.19 : 0.13);

    const killed = bot.hp <= 0;
    showHitmarker(isHead, killed);
    SFX.hitmarker(isHead, killed);

    if (killed) handleBotKilled(bot, w.name, isHead);
  } else if (wallHits.length > 0) {
    endPoint = wallHits[0].point;
    spawnImpact(wallHits[0].point, 0xffe082, 0.11);
  }

  spawnTracer(muzzleWorld, endPoint, 0xffe066);
  updateAmmoUI();
  if (P.ammo[P.wIdx] === 0 && P.reserve[P.wIdx] > 0) {
    setTimeout(() => { if (!P.reloading && P.ammo[P.wIdx] === 0) startReload(); }, 220);
  }
}

function handleBotKilled(bot, weaponName, isHead) {
  bot.alive = false;
  bot.mesh.visible = false;
  bot.respawnTimer = 3.2;

  P.kills++;
  P.streak++;
  P.multiKills = P.multiTimer > 0 ? P.multiKills + 1 : 1;
  P.multiTimer = 4.2;

  addKillfeed("YOU", bot.name, weaponName, isHead, false);

  if (P.streak === 3 && !P.uavReady && P.uavTimer <= 0) {
    P.uavReady = true;
    document.getElementById("btn-uav").style.display = "block";
    showStreakBanner("UAV READY! (3 KILL STREAK)");
  } else if (P.multiKills === 2) showStreakBanner("DOUBLE KILL!");
  else if (P.multiKills === 3) showStreakBanner("TRIPLE KILL!");
  else if (P.multiKills >= 4) showStreakBanner("FURY KILL!");
  else if (isHead) showStreakBanner("HEADSHOT!");

  document.getElementById("ui-kills").textContent = P.kills;
  if (P.kills >= GOAL_KILLS) endMatch(true);
}

function startReload() {
  const w = WEAPONS[P.wIdx];
  if (P.reloading || P.ammo[P.wIdx] >= w.magSize || P.reserve[P.wIdx] <= 0) return;
  P.reloading = true;
  P.reloadTimer = w.reloadTime;
  P.reloadFlags = { out: false, dropped: false, in: false, rack: false };
  P.ads = false;
  document.getElementById("btn-ads").classList.remove("active");
  document.getElementById("reload-bar-wrap").style.display = "block";
}

function switchWeapon(idx) {
  if (idx === P.wIdx || !P.alive || !m4Model) return;
  P.wIdx = idx;
  P.reloading = false;
  P.ads = false;
  resetWeaponRig();
  document.getElementById("reload-bar-wrap").style.display = "none";
  document.getElementById("btn-ads").classList.remove("active");
  m4Model.visible = (idx === 0);
  pistolModel.visible = (idx === 1);
  document.getElementById("wcard-0").classList.toggle("active", idx === 0);
  document.getElementById("wcard-1").classList.toggle("active", idx === 1);
  P.recoilZ = 0.14;
  SFX.mechClick(580, 920, 0.06, 0.12);
}

function activateUAV() {
  if (!P.uavReady) return;
  P.uavReady = false;
  P.uavTimer = 22.0;
  document.getElementById("btn-uav").style.display = "none";
  document.getElementById("uav-tag").style.display = "block";
  showStreakBanner("UAV ONLINE — ENEMIES REVEALED");
  SFX.hitmarker(true, false);
}

function hurtPlayer(dmg, attackerName) {
  if (!P.alive || P.matchOver) return;
  P.hp = Math.max(0, P.hp - dmg);
  P.lastHurt = performance.now() * 0.001;
  P.recoilRot += 0.03;

  const vig = document.getElementById("dmg-vignette");
  vig.style.opacity = Math.min(0.95, 0.35 + (1 - P.hp / 100) * 0.65);

  updateHPUI();
  if (P.hp <= 0) {
    P.alive = false;
    P.deaths++;
    P.streak = 0;
    P.firing = false;
    P.ads = false;
    P.reloading = false;
    resetWeaponRig();
    document.getElementById("reload-bar-wrap").style.display = "none";
    document.getElementById("ui-deaths").textContent = P.deaths;
    addKillfeed(attackerName, "YOU", "RIFLE", false, true);

    if (P.deaths >= GOAL_KILLS) {
      endMatch(false);
    } else {
      showStreakBanner("ELIMINATED — RESPAWNING...");
      setTimeout(respawnPlayer, 2200);
    }
  }
}

function respawnPlayer() {
  if (P.matchOver) return;
  const sp = BOT_SPAWNS[Math.floor(Math.random() * BOT_SPAWNS.length)];
  P.pos.set(sp.x * 0.85, 0, sp.z * 0.85);
  P.velY = 0;
  P.hp = 100;
  P.alive = true;
  P.ammo = [WEAPONS[0].magSize, WEAPONS[1].magSize];
  P.reserve = [WEAPONS[0].maxReserve, WEAPONS[1].maxReserve];
  P.reloading = false;
  resetWeaponRig();
  document.getElementById("reload-bar-wrap").style.display = "none";
  document.getElementById("dmg-vignette").style.opacity = 0;
  updateHPUI();
  updateAmmoUI();
}

function endMatch(victory) {
  P.matchOver = true;
  P.firing = false;
  const ov = document.getElementById("overlay-screen");
  document.getElementById("overlay-title").textContent = victory ? "VICTORY" : "DEFEAT";
  document.getElementById("overlay-title").style.color = victory ? "#facc15" : "#f87171";
  document.getElementById("overlay-sub").textContent = `KILLS: ${P.kills}  |  DEATHS: ${P.deaths}`;
  ov.style.display = "flex";
}

window.restartMatch = () => {
  document.getElementById("overlay-screen").style.display = "none";
  P.kills = 0; P.deaths = 0; P.streak = 0; P.uavReady = false; P.uavTimer = 0;
  P.matchOver = false;
  document.getElementById("ui-kills").textContent = "0";
  document.getElementById("ui-deaths").textContent = "0";
  document.getElementById("btn-uav").style.display = "none";
  document.getElementById("uav-tag").style.display = "none";
  respawnPlayer();
  bots.forEach(respawnBot);
};

window.cycleSens = () => {
  sensIdx = (sensIdx + 1) % sensLevels.length;
  document.getElementById("btn-sens").textContent = "ความไว: " + sensLevels[sensIdx].name;
};

window.toggleMute = () => {
  SFX.muted = !SFX.muted;
  document.getElementById("btn-mute").textContent = SFX.muted ? "🔇" : "🔊";
};
window.switchWeapon = switchWeapon;
window.activateUAV = activateUAV;

function updateAmmoUI() {
  document.getElementById("ammo-0").innerHTML = `${P.ammo[0]} <span>/ ${P.reserve[0]}</span>`;
  document.getElementById("ammo-1").innerHTML = `${P.ammo[1]} <span>/ ${P.reserve[1]}</span>`;
}
function updateHPUI() {
  const fill = document.getElementById("hp-fill");
  fill.style.width = P.hp + "%";
  fill.classList.toggle("low", P.hp < 35);
}

// ==================== MOBILE MULTI-TOUCH + PC CONTROLS ====================
function setupInputs() {
  const joy = document.getElementById("joy-zone");
  const knob = document.getElementById("joy-knob");
  const sprintInd = document.getElementById("sprint-ind");
  let joyId = null;

  function updateJoy(cx, cy) {
    const r = joy.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2);
    const dy = cy - (r.top + r.height / 2);
    const maxR = r.width * 0.44;
    const dist = Math.min(Math.hypot(dx, dy), maxR);
    const ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px))`;
    P.joyX = (Math.cos(ang) * dist) / maxR;
    P.joyY = (Math.sin(ang) * dist) / maxR;
    P.sprinting = (P.joyY < -0.78 && !P.ads && !P.firing && !P.reloading);
    sprintInd.style.opacity = P.sprinting ? "1" : "0";
  }

  joy.addEventListener("pointerdown", e => { joyId = e.pointerId; joy.setPointerCapture(joyId); updateJoy(e.clientX, e.clientY); SFX.init(); });
  joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY); });
  const endJoy = e => {
    if (e.pointerId === joyId) {
      joyId = null; P.joyX = 0; P.joyY = 0; P.sprinting = false;
      sprintInd.style.opacity = "0";
      knob.style.transform = "translate(-50%,-50%)";
    }
  };
  joy.addEventListener("pointerup", endJoy);
  joy.addEventListener("pointercancel", endJoy);

  const cv = document.getElementById("game-canvas");
  let lookId = null, lookX = 0, lookY = 0;

  function applyLookDelta(dx, dy) {
    const s = sensLevels[sensIdx].val * (P.ads ? 0.58 : 1.0);
    P.yaw -= dx * s;
    P.pitch = Math.max(-1.32, Math.min(1.32, P.pitch - dy * s));
    // Tactile weapon inertia sway
    P.swayX = Math.max(-0.035, Math.min(0.035, P.swayX - dx * 0.00055));
    P.swayY = Math.max(-0.025, Math.min(0.025, P.swayY + dy * 0.00045));
  }

  cv.addEventListener("pointerdown", e => {
    if (e.pointerId === joyId || lookId !== null) return;
    lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
    SFX.init();
  });
  window.addEventListener("pointermove", e => {
    if (e.pointerId === lookId) {
      applyLookDelta(e.clientX - lookX, e.clientY - lookY);
      lookX = e.clientX; lookY = e.clientY;
    }
  });
  const endLook = e => { if (e.pointerId === lookId) lookId = null; };
  window.addEventListener("pointerup", endLook);
  window.addEventListener("pointercancel", endLook);

  // Right Fire Button (Hold to Shoot + Drag to Aim simultaneously)
  const fireR = document.getElementById("btn-fire-r");
  let fireRId = null, frX = 0, frY = 0;
  fireR.addEventListener("pointerdown", e => {
    e.preventDefault(); SFX.init();
    fireRId = e.pointerId; fireR.setPointerCapture(fireRId);
    frX = e.clientX; frY = e.clientY;
    P.firing = true; P.semiLocked = false;
    fireR.classList.add("firing");
    fireWeapon();
  });
  fireR.addEventListener("pointermove", e => {
    if (e.pointerId !== fireRId) return;
    applyLookDelta(e.clientX - frX, e.clientY - frY);
    frX = e.clientX; frY = e.clientY;
  });
  const endFireR = e => {
    if (e.pointerId === fireRId) {
      fireRId = null; P.firing = false; P.semiLocked = false;
      fireR.classList.remove("firing");
    }
  };
  fireR.addEventListener("pointerup", endFireR);
  fireR.addEventListener("pointercancel", endFireR);

  // Left Fire Button
  const fireL = document.getElementById("btn-fire-l");
  fireL.addEventListener("pointerdown", e => { e.preventDefault(); SFX.init(); P.firing = true; P.semiLocked = false; fireWeapon(); });
  const endFireL = () => { P.firing = false; P.semiLocked = false; };
  fireL.addEventListener("pointerup", endFireL);
  fireL.addEventListener("pointercancel", endFireL);

  function bindTap(id, fn) {
    const el = document.getElementById(id);
    el.addEventListener("touchstart", e => { e.preventDefault(); SFX.init(); fn(); }, { passive: false });
    el.addEventListener("mousedown", e => { e.preventDefault(); SFX.init(); fn(); });
  }

  bindTap("btn-ads", () => {
    if (P.reloading) return;
    P.ads = !P.ads;
    document.getElementById("btn-ads").classList.toggle("active", P.ads);
  });
  bindTap("btn-reload", () => startReload());
  bindTap("btn-jump", () => {
    if (P.pos && P.pos.y <= 0.02 && P.alive) { P.velY = 7.6; P.sliding = false; }
  });
  bindTap("btn-slide", () => {
    if (!P.alive || !P.pos || P.pos.y > 0.05 || P.sliding) return;
    P.sliding = true;
    P.slideTimer = 0.52;
    P.ads = false;
    document.getElementById("btn-ads").classList.remove("active");
    P.slideDir.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  });

  document.addEventListener("gesturestart", e => e.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", e => e.preventDefault(), { passive: false });
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });

  window.addEventListener("keydown", e => {
    P.keys[e.code] = true;
    if (e.code === "KeyR") startReload();
    if (e.code === "Digit1") switchWeapon(0);
    if (e.code === "Digit2") switchWeapon(1);
    if (e.code === "Space" && P.pos && P.pos.y <= 0.02) P.velY = 7.6;
  });
  window.addEventListener("keyup", e => { P.keys[e.code] = false; });
}

// ==================== UPDATE BOTS, RADAR & MAIN LOOP ====================
function updateBots(dt, nowSec) {
  const playerEye = new THREE.Vector3(P.pos.x, P.pos.y + P.eyeH - 0.15, P.pos.z);

  bots.forEach(bot => {
    if (!bot.alive) {
      bot.respawnTimer -= dt;
      if (bot.respawnTimer <= 0) respawnBot(bot);
      return;
    }

    const pos = bot.mesh.position;
    const toPlayer = new THREE.Vector3(P.pos.x - pos.x, 0, P.pos.z - pos.z);
    const dist = toPlayer.length();
    const botEye = new THREE.Vector3(pos.x, 1.58, pos.z);
    const canSee = P.alive && dist < 32 && hasLineOfSight(botEye, playerEye);

    if (canSee) {
      bot.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeTimer = 1.2 + Math.random() * 1.4;
        bot.strafeDir *= -1;
      }

      const nx = toPlayer.x / Math.max(0.1, dist);
      const nz = toPlayer.z / Math.max(0.1, dist);
      const perpX = -nz * bot.strafeDir, perpZ = nx * bot.strafeDir;
      const moveSpd = 3.2;

      if (dist > 11) {
        pos.x += (nx * 0.7 + perpX * 0.5) * moveSpd * dt;
        pos.z += (nz * 0.7 + perpZ * 0.5) * moveSpd * dt;
      } else {
        pos.x += perpX * moveSpd * 0.85 * dt;
        pos.z += perpZ * moveSpd * 0.85 * dt;
      }

      bot.fireCd -= dt;
      if (bot.fireCd <= 0) {
        bot.fireCd = 0.55 + Math.random() * 0.55;
        bot.lastShotTime = nowSec;
        SFX.shot(false, Math.max(0.15, 0.55 - dist * 0.015));

        const aimEnd = playerEye.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 1.0,
          (Math.random() - 0.5) * 1.6
        ));
        spawnTracer(botEye.clone().add(new THREE.Vector3(0, -0.25, 0)), aimEnd, 0xfb923c);

        const hitChance = Math.max(0.12, 0.36 - dist * 0.008) * (P.sliding ? 0.5 : 1.0);
        if (Math.random() < hitChance) {
          hurtPlayer(9 + Math.floor(Math.random() * 6), bot.name);
        }
      }
    } else {
      const toPt = bot.patrolTarget.clone().sub(pos);
      toPt.y = 0;
      if (toPt.length() < 2.2) {
        pickBotPatrol(bot);
      } else {
        toPt.normalize();
        pos.x += toPt.x * 4.1 * dt;
        pos.z += toPt.z * 4.1 * dt;
        bot.mesh.rotation.y = Math.atan2(toPt.x, toPt.z);
      }
    }

    resolveMapCollision(pos, 0.55);

    bot.walkPhase += dt * 9;
    bot.legL.rotation.x = Math.sin(bot.walkPhase) * 0.55;
    bot.legR.rotation.x = -Math.sin(bot.walkPhase) * 0.55;
  });
}

function drawRadar(nowSec) {
  const c = document.getElementById("radar");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 92, 92);
  const cx = 46, cy = 46, sc = 1.85;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(P.yaw);

  ctx.fillStyle = "rgba(148, 163, 184, 0.34)";
  MAP_COLLIDERS.forEach(b => {
    const rx = (b.cx - P.pos.x) * sc;
    const rz = (b.cz - P.pos.z) * sc;
    ctx.fillRect(rx - (b.w * sc) / 2, rz - (b.d * sc) / 2, b.w * sc, b.d * sc);
  });

  bots.forEach(bot => {
    if (!bot.alive) return;
    const revealed = P.uavTimer > 0 || (nowSec - bot.lastShotTime) < 2.6;
    if (!revealed) return;
    const dx = (bot.mesh.position.x - P.pos.x) * sc;
    const dz = (bot.mesh.position.z - P.pos.z) * sc;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(dx, dz, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, 28, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx - 4, cy + 4);
  ctx.closePath(); ctx.fill();
}

function startFPSGame() {
  if (typeof buildArenaMap !== "function") {
    showStreakBanner("ไม่พบไฟล์ js/map.js กรุณาเช็กชื่อไฟล์บน GitHub");
    return;
  }

  P.pos = new THREE.Vector3(0, 0, 17);
  P.slideDir = new THREE.Vector3();

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 140);
  camera.rotation.order = "YXZ";
  raycaster = new THREE.Raycaster();

  renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById("game-canvas"),
    antialias: true, powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  buildArenaMap(scene);
  setupViewmodel();
  setupInputs();
  for (let i = 0; i < 5; i++) createBot(i);
  updateAmmoUI();
  updateHPUI();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  let lastT = performance.now(), fpsCnt = 0, fpsAcc = 0, radarAcc = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const nowSec = now * 0.001;

    fpsCnt++; fpsAcc += dt;
    if (fpsAcc >= 0.5) {
      document.getElementById("ui-fps").textContent = Math.round(fpsCnt / fpsAcc) + " FPS";
      fpsCnt = 0; fpsAcc = 0;
    }

    if (P.fireCd > 0) P.fireCd -= dt;
    if (P.multiTimer > 0) P.multiTimer -= dt;
    if (P.uavTimer > 0) {
      P.uavTimer -= dt;
      if (P.uavTimer <= 0) document.getElementById("uav-tag").style.display = "none";
    }
    if (P.muzzleTimer > 0) {
      P.muzzleTimer -= dt;
      if (P.muzzleTimer <= 0) { muzzleFlashMesh.visible = false; muzzleLight.intensity = 0; }
    }

    // Warzone Multi-Stage Reload Progress
    let rlOff = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
    if (P.reloading) {
      const w = WEAPONS[P.wIdx];
      P.reloadTimer -= dt;
      const prog = clamp01(1 - P.reloadTimer / w.reloadTime);
      document.getElementById("rl-fill").style.width = (prog * 100) + "%";
      rlOff = applyWarzoneReloadPose(prog);

      if (P.reloadTimer <= 0) {
        const need = w.magSize - P.ammo[P.wIdx];
        const take = Math.min(need, P.reserve[P.wIdx]);
        P.ammo[P.wIdx] += take;
        P.reserve[P.wIdx] -= take;
        P.reloading = false;
        resetWeaponRig();
        document.getElementById("reload-bar-wrap").style.display = "none";
        updateAmmoUI();
      }
    } else {
      // Bolt / Pistol Slide blowback kick during shooting
      P.boltKick = Math.max(0, P.boltKick - dt * 16);
      if (VM.m4Bolt) VM.m4Bolt.position.z = P.boltKick * 0.055;
      if (VM.pistolSlide) VM.pistolSlide.position.z = P.boltKick * 0.052;
    }

    if (P.firing && !P.semiLocked) fireWeapon();

    // Auto-Health Regen
    if (P.alive && P.hp < 100 && (nowSec - P.lastHurt) > 3.5) {
      P.hp = Math.min(100, P.hp + 24 * dt);
      updateHPUI();
      document.getElementById("dmg-vignette").style.opacity = Math.max(0, (1 - P.hp / 100) * 0.5);
    }

    // Movement, Jump & Slide
    let isMoving = false;
    if (P.alive && !P.matchOver) {
      let ix = P.joyX, iy = P.joyY;
      if (P.keys.KeyW || P.keys.ArrowUp) iy -= 1;
      if (P.keys.KeyS || P.keys.ArrowDown) iy += 1;
      if (P.keys.KeyA || P.keys.ArrowLeft) ix -= 1;
      if (P.keys.KeyD || P.keys.ArrowRight) ix += 1;
      const mag = Math.hypot(ix, iy);

      if (P.sliding) {
        P.slideTimer -= dt;
        const slideSpd = 12.8 * (0.45 + 0.55 * (P.slideTimer / 0.52));
        P.pos.x += P.slideDir.x * slideSpd * dt;
        P.pos.z += P.slideDir.z * slideSpd * dt;
        if (P.slideTimer <= 0) P.sliding = false;
      } else if (mag > 0.08) {
        isMoving = true;
        const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
        const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
        const rgtX = Math.cos(P.yaw), rgtZ = -Math.sin(P.yaw);
        const spd = P.ads ? 4.2 : P.sprinting ? 9.4 : 6.8;
        P.pos.x += (fwdX * (-ny) + rgtX * nx) * spd * dt;
        P.pos.z += (fwdZ * (-ny) + rgtZ * nx) * spd * dt;
        P.bobPhase += dt * (P.sprinting ? 13.5 : 9.5);
      }

      P.velY -= 22 * dt;
      P.pos.y += P.velY * dt;
      if (P.pos.y < 0) { P.pos.y = 0; P.velY = 0; }
      resolveMapCollision(P.pos, 0.55);

      const targetEye = P.sliding ? 0.92 : 1.66;
      P.eyeH += (targetEye - P.eyeH) * Math.min(1, dt * 14);
    }

    camera.position.set(P.pos.x, P.pos.y + P.eyeH, P.pos.z);
    camera.rotation.y = P.yaw;
    camera.rotation.x = P.pitch;
    camera.rotation.z += ((P.sliding ? -0.09 : 0) - camera.rotation.z) * Math.min(1, dt * 10);

    // Smooth ADS, Tactical Sprint, Sway & Reload Viewmodel Pose
    const w = WEAPONS[P.wIdx];
    P.adsBlend += ((P.ads ? 1 : 0) - P.adsBlend) * Math.min(1, dt * 14);
    const wantSprint = (P.sprinting && isMoving && !P.ads && !P.reloading && !P.sliding) ? 1 : 0;
    P.sprintBlend += (wantSprint - P.sprintBlend) * Math.min(1, dt * 10);

    const targetFov = 72 + (w.adsFov - 72) * P.adsBlend + P.sprintBlend * 5.5;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
      camera.updateProjectionMatrix();
    }
    document.getElementById("crosshair").style.opacity = P.adsBlend > 0.6 ? "0" : "1";

    P.recoilZ += (0 - P.recoilZ) * Math.min(1, dt * 16);
    P.recoilRot += (0 - P.recoilRot) * Math.min(1, dt * 14);
    P.swayX += (0 - P.swayX) * Math.min(1, dt * 9);
    P.swayY += (0 - P.swayY) * Math.min(1, dt * 9);

    const idleBreath = Math.sin(nowSec * 2.2) * 0.0025 * (1 - P.adsBlend * 0.7);
    const bobScale = (P.ads ? 0.14 : 1.0) * (P.sliding ? 0.15 : 1.0) * (isMoving ? 1 : 0);
    const bx = Math.cos(P.bobPhase) * 0.011 * bobScale;
    const by = Math.abs(Math.sin(P.bobPhase)) * 0.013 * bobScale;
    const swayMult = 1 - P.adsBlend * 0.75;

    // Warzone Tactical Sprint lifts weapon diagonally upward across chest
    const spX = -0.05 * P.sprintBlend;
    const spY = 0.03 * P.sprintBlend;
    const spRotX = 0.34 * P.sprintBlend;
    const spRotY = 0.56 * P.sprintBlend;
    const spRotZ = 0.32 * P.sprintBlend;

    // Slight sleek inward angle when hip-firing (like reference FPS viewmodel)
    const hipYaw = 0.055 * (1 - P.adsBlend);

    const gx = lerp(w.hipPos[0], w.adsPos[0], P.adsBlend) + bx + P.swayX * swayMult + spX + rlOff.dx;
    const gy = lerp(w.hipPos[1], w.adsPos[1], P.adsBlend) - by + idleBreath + P.swayY * swayMult + spY + rlOff.dy;
    const gz = lerp(w.hipPos[2], w.adsPos[2], P.adsBlend) + P.recoilZ + rlOff.dz;
    gunRoot.position.set(gx, gy, gz);

    gunRoot.rotation.set(
      P.recoilRot + spRotX + rlOff.rx + P.swayY * 1.4 * swayMult,
      hipYaw + spRotY + rlOff.ry + P.swayX * 1.8 * swayMult,
      spRotZ + rlOff.rz - P.swayX * 1.2 * swayMult
    );

    // Update Bots & Physics FX (Tracers, Sparks, Shells & Dropped Mags!)
    updateBots(dt, nowSec);
    for (let i = fxList.length - 1; i >= 0; i--) {
      const f = fxList[i];
      f.life -= dt;
      if (f.type === "pop") {
        const s = 1 + (1 - f.life / f.maxLife) * 1.4;
        f.mesh.scale.set(s, s, s);
        f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
      } else if (f.type === "line") {
        f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
      } else if (f.type === "phys") {
        f.vel.y -= 13.5 * dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        f.mesh.rotation.x += f.rotVel.x * dt;
        f.mesh.rotation.y += f.rotVel.y * dt;
        f.mesh.rotation.z += f.rotVel.z * dt;
        if (f.mesh.position.y < 0.03) {
          f.mesh.position.y = 0.03;
          f.vel.y *= -0.35;
          f.vel.x *= 0.6;
          f.vel.z *= 0.6;
          f.rotVel.multiplyScalar(0.5);
        }
      }
      if (f.life <= 0) { scene.remove(f.mesh); fxList.splice(i, 1); }
    }

    radarAcc += dt;
    if (radarAcc >= 0.07) { radarAcc = 0; drawRadar(nowSec); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}

// Multi-CDN Safe Three.js r128 Loader
(function loadThree() {
  const cdns = [
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
    "https://unpkg.com/three@0.128.0/build/three.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"
  ];
  let i = 0;
  function next() {
    if (typeof THREE !== "undefined") { startFPSGame(); return; }
    if (i >= cdns.length) {
      showStreakBanner("โหลดเอนจิน 3D ไม่สำเร็จ กรุณารีเฟรช");
      return;
    }
    const s = document.createElement("script");
    s.src = cdns[i++];
    s.onload = () => typeof THREE !== "undefined" ? startFPSGame() : next();
    s.onerror = next;
    document.head.appendChild(s);
  }
  next();
})();
