// ==================== STRIKE OPS 3D - CALL OF DUTY STYLE FPS ENGINE (v0.1) ====================
const GOAL_KILLS = 30;
const BOT_NAMES = ["GHOST-AI", "VIPER-04", "REAPER", "KESTREL", "NOMAD-7", "SPECTRE"];

const WEAPONS = [
  {
    id: "m4", name: "M4A1", dmg: 26, headMult: 2.1, rpm: 680,
    magSize: 30, maxReserve: 150, reloadTime: 1.75, auto: true,
    hipSpread: 0.032, adsSpread: 0.004, recoilPitch: 0.017, recoilKick: 0.055,
    hipPos: [0.22, -0.21, -0.40], adsPos: [0, -0.095, -0.26], adsFov: 48
  },
  {
    id: "pistol", name: "M1911", dmg: 34, headMult: 2.3, rpm: 340,
    magSize: 12, maxReserve: 60, reloadTime: 1.25, auto: false,
    hipSpread: 0.022, adsSpread: 0.005, recoilPitch: 0.026, recoilKick: 0.07,
    hipPos: [0.20, -0.19, -0.38], adsPos: [0, -0.048, -0.28], adsFov: 56
  }
];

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

    // Punchy gunshot noise crack
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(isPistol ? 1250 : 950, t);
    flt.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isPistol ? 0.13 : 0.11));
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(t); src.stop(t + 0.14);

    // Low-end mechanical thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isPistol ? 170 : 140, t);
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
  reload() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.25, 0.9].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(i === 2 ? 640 : 420, t + off);
      g.gain.setValueAtTime(0.08, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.05);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + off); osc.stop(t + off + 0.06);
    });
  },
  empty() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square"; osc.frequency.setValueAtTime(900, t);
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.035);
  }
};

// ==================== GAME STATE ====================
let scene, camera, renderer, raycaster;
let gunRoot, m4Model, pistolModel, muzzleFlashMesh, muzzleLight;
let bots = [], fxList = [];
let sensLevels = [
  { name: "ต่ำ", val: 0.0038 },
  { name: "กลาง", val: 0.0056 },
  { name: "สูง", val: 0.0080 }
];
let sensIdx = 1;

const P = {
  pos: new THREE.Vector3(0, 0, 17),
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
  ads: false,
  adsBlend: 0,
  firing: false,
  semiLocked: false,
  recoilZ: 0,
  recoilRot: 0,
  muzzleTimer: 0,
  // Locomotion
  joyX: 0, joyY: 0,
  keys: {},
  sprinting: false,
  sliding: false,
  slideTimer: 0,
  slideDir: new THREE.Vector3(),
  bobPhase: 0
};

// ==================== FIRST-PERSON 3D WEAPON VIEWMODELS ====================
function buildM4A1() {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshPhongMaterial({ color: 0x1e242d, specular: 0x64748b, shininess: 65 });
  const gunMetal  = new THREE.MeshPhongMaterial({ color: 0x333c4a, specular: 0x94a3b8, shininess: 80 });
  const tanGrip   = new THREE.MeshLambertMaterial({ color: 0x7c6a52 });

  // Upper & Lower Receiver
  const rec = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.28), darkMetal);
  // Handguard + Tactical Rails
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.064, 0.24), gunMetal);
  guard.position.set(0, 0.006, -0.24);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.46), darkMetal);
  rail.position.set(0, 0.044, -0.10);
  // Barrel & Flash Hider
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 10), darkMetal);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.01, -0.44);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.05, 8), darkMetal);
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.01, -0.56);
  // Curved Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.16, 0.064), tanGrip);
  mag.position.set(0, -0.105, -0.07); mag.rotation.x = 0.22;
  // Angled Foregrip & Stock
  const fgrip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.09, 8), tanGrip);
  fgrip.position.set(0, -0.065, -0.25); fgrip.rotation.x = -0.15;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.18), tanGrip);
  stock.position.set(0, -0.01, 0.20);

  // See-Through Tactical Red Dot Reflex Sight (center at Y = +0.095 for dead-center ADS!)
  const optBase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.075), darkMetal);
  optBase.position.set(0, 0.058, -0.02);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.052, 0.05), darkMetal);
  frameL.position.set(-0.025, 0.095, -0.02);
  const frameR = frameL.clone(); frameR.position.x = 0.025;
  const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.006, 0.05), darkMetal);
  frameT.position.set(0, 0.121, -0.02);
  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.044, 0.046),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
  );
  lens.position.set(0, 0.095, -0.02);
  const redDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2222 })
  );
  redDot.position.set(0, 0.095, -0.02);

  g.add(rec, guard, rail, barrel, muzzle, mag, fgrip, stock, optBase, frameL, frameR, frameT, lens, redDot);
  return g;
}

function buildPistol() {
  const g = new THREE.Group();
  const slideMat = new THREE.MeshPhongMaterial({ color: 0x2a323e, specular: 0xcbd5e1, shininess: 95 });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0x171c24 });
  const glowMat  = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.044, 0.24), slideMat);
  slide.position.set(0, 0.018, -0.04);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.026, 0.21), gripMat);
  frame.position.set(0, -0.012, -0.03);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.055), gripMat);
  grip.position.set(0, -0.075, 0.045); grip.rotation.x = 0.24;

  // Tritium Green Iron Sights (aligned at Y = +0.048 for ADS)
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  frontDot.position.set(0, 0.046, -0.15);
  const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  rearL.position.set(-0.012, 0.046, 0.068);
  const rearR = rearL.clone(); rearR.position.x = 0.012;

  g.add(slide, frame, grip, frontDot, rearL, rearR);
  return g;
}

function setupViewmodel() {
  gunRoot = new THREE.Group();
  m4Model = buildM4A1();
  pistolModel = buildPistol();
  pistolModel.visible = false;

  // Muzzle Flash Star + Light
  muzzleFlashMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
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

// ==================== TACTICAL ENEMY BOTS (AI + HEADSHOT HITBOXES) ====================
function createBot(index) {
  const g = new THREE.Group();
  const armorMat = new THREE.MeshLambertMaterial({ color: 0x232933 });
  const vestMat  = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Red tactical visor pops clearly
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

  // Legs
  const legL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legL.position.set(-0.18, 0.39, 0);
  const legR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legR.position.set(0.18, 0.39, 0);
  // Torso + Tactical Vest + Red Shoulder Markers
  const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), vestMat));
  torso.position.set(0, 1.12, 0);
  const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.38), visorMat);
  lightL.position.set(-0.32, 1.4, 0);
  const lightR = lightL.clone(); lightR.position.x = 0.32;
  // Arms + Rifle
  const armL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armL.position.set(-0.42, 1.12, 0.12); armL.rotation.x = -0.8;
  const armR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armR.position.set(0.42, 1.12, 0.12); armR.rotation.x = -0.8;
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.75), new THREE.MeshLambertMaterial({ color: 0x111827 }));
  gun.position.set(0.26, 1.18, 0.52);
  // Head + Helmet + Glowing Red Visor (Headshot Target!)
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
  // Pick spawn point furthest from player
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
  if (!P.alive || P.matchOver || P.reloading || P.fireCd > 0) return;
  const w = WEAPONS[P.wIdx];
  if (P.ammo[P.wIdx] <= 0) {
    SFX.empty();
    startReload();
    return;
  }

  // Consume ammo & set cadence
  P.ammo[P.wIdx]--;
  P.fireCd = 60 / w.rpm;
  P.sprinting = false;
  if (!w.auto) P.semiLocked = true;

  // Audio, Recoil & Muzzle Flash
  SFX.shot(w.id === "pistol", 1.0);
  P.recoilZ = Math.min(0.11, P.recoilZ + w.recoilKick);
  P.recoilRot = Math.min(0.22, P.recoilRot + 0.085);
  P.pitch = Math.min(1.38, P.pitch + w.recoilPitch * (P.ads ? 0.65 : 1.0));
  P.yaw += (Math.random() - 0.5) * 0.008;
  P.muzzleTimer = 0.045;
  muzzleFlashMesh.visible = true;
  muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
  muzzleFlashMesh.position.z = w.id === "m4" ? -0.60 : -0.24;
  muzzleLight.intensity = 2.4;

  // Crosshair bloom pop
  const ch = document.getElementById("crosshair");
  ch.style.transform = "translate(-50%,-50%) scale(1.32)";
  setTimeout(() => { ch.style.transform = "translate(-50%,-50%) scale(1)"; }, 75);

  // Raycast Bullet with Realistic Hip vs ADS Spread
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
  P.ads = false;
  document.getElementById("btn-ads").classList.remove("active");
  document.getElementById("reload-bar-wrap").style.display = "block";
  SFX.reload();
}

function switchWeapon(idx) {
  if (idx === P.wIdx || !P.alive) return;
  P.wIdx = idx;
  P.reloading = false;
  P.ads = false;
  document.getElementById("reload-bar-wrap").style.display = "none";
  document.getElementById("btn-ads").classList.remove("active");
  m4Model.visible = (idx === 0);
  pistolModel.visible = (idx === 1);
  document.getElementById("wcard-0").classList.toggle("active", idx === 0);
  document.getElementById("wcard-1").classList.toggle("active", idx === 1);
  P.recoilZ = 0.14;
  SFX.reload();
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
    P.sprinting = (P.joyY < -0.78 && !P.ads && !P.firing);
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

  // Canvas Touch Look
  const cv = document.getElementById("game-canvas");
  let lookId = null, lookX = 0, lookY = 0;

  function applyLookDelta(dx, dy) {
    const s = sensLevels[sensIdx].val * (P.ads ? 0.58 : 1.0);
    P.yaw -= dx * s;
    P.pitch = Math.max(-1.32, Math.min(1.32, P.pitch - dy * s));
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

  // Right Fire Button (Hold to Shoot + Drag to Aim at the same time like CoD Mobile!)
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

  // Left Fire Button (for claw/hip-fire players)
  const fireL = document.getElementById("btn-fire-l");
  fireL.addEventListener("pointerdown", e => { e.preventDefault(); SFX.init(); P.firing = true; P.semiLocked = false; fireWeapon(); });
  const endFireL = () => { P.firing = false; P.semiLocked = false; };
  fireL.addEventListener("pointerup", endFireL);
  fireL.addEventListener("pointercancel", endFireL);

  // Instant Tap Action Buttons (Zero Safari Double-Tap Zoom)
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
    if (P.pos.y <= 0.02 && P.alive) { P.velY = 7.6; P.sliding = false; }
  });
  bindTap("btn-slide", () => {
    if (!P.alive || P.pos.y > 0.05 || P.sliding) return;
    P.sliding = true;
    P.slideTimer = 0.52;
    P.ads = false;
    document.getElementById("btn-ads").classList.remove("active");
    P.slideDir.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  });

  // Prevent Safari Zoom Gestures
  document.addEventListener("gesturestart", e => e.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", e => e.preventDefault(), { passive: false });
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });

  // PC Keyboard Support
  window.addEventListener("keydown", e => {
    P.keys[e.code] = true;
    if (e.code === "KeyR") startReload();
    if (e.code === "Digit1") switchWeapon(0);
    if (e.code === "Digit2") switchWeapon(1);
    if (e.code === "Space" && P.pos.y <= 0.02) P.velY = 7.6;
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
      // Face player and strafe tactically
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

      // Bot Burst Fire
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

        // Fair accuracy so player can outgun & dodge
        const hitChance = Math.max(0.12, 0.36 - dist * 0.008) * (P.sliding ? 0.5 : 1.0);
        if (Math.random() < hitChance) {
          hurtPlayer(9 + Math.floor(Math.random() * 6), bot.name);
        }
      }
    } else {
      // Patrol toward waypoint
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

    // Leg walk swing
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
  ctx.rotate(P.yaw); // Rotate radar with player view (CoD style)

  // Draw Container Layout on Radar
  ctx.fillStyle = "rgba(148, 163, 184, 0.34)";
  MAP_COLLIDERS.forEach(b => {
    const rx = (b.cx - P.pos.x) * sc;
    const rz = (b.cz - P.pos.z) * sc;
    ctx.fillRect(rx - (b.w * sc) / 2, rz - (b.d * sc) / 2, b.w * sc, b.d * sc);
  });

  // Draw Enemy Red Dots (when firing recently OR when UAV is online!)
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

  // Player Vision Cone & Center Arrow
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
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 140);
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

    // Cooldowns & Timers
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

    // Reloading Progress
    if (P.reloading) {
      const w = WEAPONS[P.wIdx];
      P.reloadTimer -= dt;
      const pct = Math.min(100, (1 - P.reloadTimer / w.reloadTime) * 100);
      document.getElementById("rl-fill").style.width = pct + "%";
      if (P.reloadTimer <= 0) {
        const need = w.magSize - P.ammo[P.wIdx];
        const take = Math.min(need, P.reserve[P.wIdx]);
        P.ammo[P.wIdx] += take;
        P.reserve[P.wIdx] -= take;
        P.reloading = false;
        document.getElementById("reload-bar-wrap").style.display = "none";
        updateAmmoUI();
      }
    }

    // Auto-Fire when holding fire button
    if (P.firing && !P.semiLocked) fireWeapon();

    // Call of Duty Auto-Health Regeneration (after 3.5s out of combat)
    if (P.alive && P.hp < 100 && (nowSec - P.lastHurt) > 3.5) {
      P.hp = Math.min(100, P.hp + 24 * dt);
      updateHPUI();
      document.getElementById("dmg-vignette").style.opacity = Math.max(0, (1 - P.hp / 100) * 0.5);
    }

    // Player Movement, Jump & Slide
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
        const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
        const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
        const rgtX = Math.cos(P.yaw), rgtZ = -Math.sin(P.yaw);
        const spd = P.ads ? 4.2 : P.sprinting ? 9.4 : 6.8;
        P.pos.x += (fwdX * (-ny) + rgtX * nx) * spd * dt;
        P.pos.z += (fwdZ * (-ny) + rgtZ * nx) * spd * dt;
        P.bobPhase += dt * (P.sprinting ? 13 : 9.5);
      }

      // Gravity & Jump
      P.velY -= 22 * dt;
      P.pos.y += P.velY * dt;
      if (P.pos.y < 0) { P.pos.y = 0; P.velY = 0; }
      resolveMapCollision(P.pos, 0.55);

      // Smooth Eye Height (Slide Crouch vs Standing)
      const targetEye = P.sliding ? 0.92 : 1.66;
      P.eyeH += (targetEye - P.eyeH) * Math.min(1, dt * 14);
    }

    // Apply Camera Position & Rotation (with subtle Slide Tilt)
    camera.position.set(P.pos.x, P.pos.y + P.eyeH, P.pos.z);
    camera.rotation.y = P.yaw;
    camera.rotation.x = P.pitch;
    camera.rotation.z += ((P.sliding ? -0.09 : 0) - camera.rotation.z) * Math.min(1, dt * 10);

    // Smooth ADS Weapon Lerp, FOV Zoom, Walk Bob & Reload Tilt
    const w = WEAPONS[P.wIdx];
    P.adsBlend += ((P.ads ? 1 : 0) - P.adsBlend) * Math.min(1, dt * 14);
    const targetFov = 72 + (w.adsFov - 72) * P.adsBlend + (P.sprinting ? 5 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
      camera.updateProjectionMatrix();
    }
    document.getElementById("crosshair").style.opacity = P.adsBlend > 0.6 ? "0" : "1";

    P.recoilZ += (0 - P.recoilZ) * Math.min(1, dt * 16);
    P.recoilRot += (0 - P.recoilRot) * Math.min(1, dt * 14);

    const bobScale = (P.ads ? 0.15 : 1.0) * (P.sliding ? 0.2 : 1.0);
    const bx = Math.cos(P.bobPhase) * 0.008 * bobScale;
    const by = Math.abs(Math.sin(P.bobPhase)) * 0.01 * bobScale;

    const gx = w.hipPos[0] + (w.adsPos[0] - w.hipPos[0]) * P.adsBlend + bx;
    const gy = w.hipPos[1] + (w.adsPos[1] - w.hipPos[1]) * P.adsBlend - by - (P.reloading ? 0.12 : 0);
    const gz = w.hipPos[2] + (w.adsPos[2] - w.hipPos[2]) * P.adsBlend + P.recoilZ;
    gunRoot.position.set(gx, gy, gz);

    const sprintRotY = P.sprinting ? 0.36 : 0;
    const reloadRotX = P.reloading ? -0.45 : 0;
    gunRoot.rotation.set(
      P.recoilRot + reloadRotX,
      sprintRotY * (1 - P.adsBlend),
      (P.sprinting ? 0.18 : 0) * (1 - P.adsBlend)
    );

    // Update Bots & FX
    updateBots(dt, nowSec);
    for (let i = fxList.length - 1; i >= 0; i--) {
      const f = fxList[i];
      f.life -= dt;
      if (f.type === "pop") {
        const s = 1 + (1 - f.life / f.maxLife) * 1.4;
        f.mesh.scale.set(s, s, s);
      }
      f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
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
    if (i >= cdns.length) return;
    const s = document.createElement("script");
    s.src = cdns[i++];
    s.onload = () => typeof THREE !== "undefined" ? startFPSGame() : next();
    s.onerror = next;
    document.head.appendChild(s);
  }
  next();
})();
