// ==================== STYLIZED ANIME TOON WORLD (WARM LANTERNS x COOL TWILIGHT TEAL/VIOLET) ====================
let TOON_GRADIENT = null;
const GLOW_TEX_CACHE = {};

function getToonGradient() {
  if (TOON_GRADIENT) return TOON_GRADIENT;
  // 4-step soft anime cel-shading ramp (keeps shadows luminous, never muddy black)
  const c = document.createElement("canvas");
  c.width = 4; c.height = 1;
  const ctx = c.getContext("2d");
  ["#5e647a", "#9298b0", "#d4d8e6", "#ffffff"].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i, 0, 1, 1);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  TOON_GRADIENT = tex;
  return tex;
}

function makeToonMat(opts = {}) {
  return new THREE.MeshToonMaterial(Object.assign({
    gradientMap: getToonGradient()
  }, opts));
}

function makeGlowSprite(hexColor, size = 2.6, opacity = 0.65) {
  if (!GLOW_TEX_CACHE[hexColor]) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(hexColor);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, `rgba(255, 250, 235, 1)`);
    grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.85)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.28)`);
    grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    GLOW_TEX_CACHE[hexColor] = new THREE.CanvasTexture(c);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GLOW_TEX_CACHE[hexColor],
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sp.scale.set(size, size, 1);
  return sp;
}

// ==================== PAINTERLY ANIME TEXTURES ====================
function makeTex(base, dot1, dot2, grid = false) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = i % 2 ? dot1 : dot2;
    ctx.globalAlpha = 0.26;
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + Math.random() * 14, 3 + Math.random() * 6, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (grid) {
    ctx.strokeStyle = "rgba(12, 16, 30, 0.45)";
    ctx.lineWidth = 4;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    // Painterly light rim on stone edges
    ctx.strokeStyle = "rgba(180, 205, 235, 0.14)";
    ctx.lineWidth = 2;
    for (let x = 3; x <= 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 3; y <= 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeWoodTex(baseHex = "#8b5a34", grainHex = "#5e381d", hiHex = "#b87c4b") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Hand-painted wood planks & grain strokes
  for (let p = 0; p < 4; p++) {
    const y = p * 64;
    ctx.fillStyle = p % 2 ? baseHex : "#7f502d";
    ctx.fillRect(0, y, 256, 62);
    ctx.fillStyle = grainHex;
    ctx.fillRect(0, y + 61, 256, 3);
    ctx.fillStyle = hiHex;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, y + 2, 256, 5);
    for (let s = 0; s < 14; s++) {
      ctx.fillStyle = s % 2 ? grainHex : hiHex;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(Math.random() * 220, y + 8 + Math.random() * 48, 28 + Math.random() * 55, 3);
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePlazaTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  const cx = 256, cy = 256;

  // Stylized weathered warm-slate bastion courtyard
  const g = ctx.createRadialGradient(cx, cy, 24, cx, cy, 256);
  g.addColorStop(0, "#6e6a70");
  g.addColorStop(0.55, "#55596a");
  g.addColorStop(1, "#3c4358");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Painterly stone mottling
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,235,205,0.08)" : "rgba(18,24,42,0.16)";
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, Math.random() * 512, 14 + Math.random() * 24, 8 + Math.random() * 14, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flagstone rings & radial seams
  ctx.strokeStyle = "rgba(15, 20, 36, 0.55)";
  ctx.lineWidth = 4;
  [54, 114, 174, 228, 248].forEach(r => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
    ctx.lineTo(cx + Math.cos(a) * 248, cy + Math.sin(a) * 248);
    ctx.stroke();
  }

  // Subtle glowing bronze-gold arcane inlay circles
  ctx.strokeStyle = "rgba(245, 196, 105, 0.52)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 236, 0, Math.PI * 2); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeWaterTex() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#144b66";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(125, 225, 248, 0.42)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 18 + Math.random() * 34;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 8, y + len * 0.5, x, y + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 16);
  return tex;
}

function makeSkyDome(topHex, midHex, horizonHex, showStars = true) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.36, midHex);
  grad.addColorStop(0.56, horizonHex);
  grad.addColorStop(1.0, "#101729");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Soft painterly twilight nebula streaks
  ctx.fillStyle = "rgba(139, 92, 246, 0.16)";
  ctx.fillRect(0, 88, 128, 28);
  ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
  ctx.fillRect(0, 118, 128, 22);

  if (showStars) {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(186,230,253,0.9)" : "rgba(255,248,220,0.85)";
      const sz = i % 7 === 0 ? 2.2 : 1.3;
      ctx.fillRect(Math.random() * 128, Math.random() * 112, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  return new THREE.Mesh(
    new THREE.SphereGeometry(148, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
}

function makeBlobShadow(r = 0.85) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 16),
    new THREE.MeshBasicMaterial({ color: 0x070a14, transparent: true, opacity: 0.28, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.userData.isBlobShadow = true;
  return m;
}

function enableShadows(obj, cast = true, receive = false) {
  obj.traverse(ch => {
    if (ch.isMesh && !ch.userData.isBlobShadow && ch.material && !ch.material.transparent) {
      ch.castShadow = cast;
      ch.receiveShadow = receive;
    }
  });
}

// ==================== STYLIZED PROPS FROM REFERENCE (LANTERNS, CRATES, BARRELS, CHESTS, CRYSTAL PODS) ====================
function createFloorLantern(x, z, addRealLight = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const ironMat = makeToonMat({ color: 0x2a2f42 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 8), ironMat);
  base.position.y = 0.07;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.44, 8), flameMat);
  glass.position.y = 0.36;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.24, 8), ironMat);
  cap.position.y = 0.70;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), ironMat);
  ring.position.y = 0.84;

  // Cage ribs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.48, 0.035), ironMat);
    rib.position.set(Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2);
    g.add(rib);
  }

  // Soft additive warm golden halo (gives instant anime bloom feel at 60 FPS)
  const halo = makeGlowSprite(0xffaa33, 2.7, 0.68);
  halo.position.y = 0.42;
  g.add(base, glass, cap, ring, halo);

  if (addRealLight) {
    const pl = new THREE.PointLight(0xffa94d, 1.55, 16, 1.7);
    pl.position.set(0, 1.05, 0);
    g.add(pl);
    G.worldAnim.pointLights.push({ light: pl, base: 1.55, phase: x * 0.7 + z });
  }

  enableShadows(g, true, false);
  G.worldGroup.add(g);
  G.worldAnim.lanternHalos.push({ sprite: halo, phase: x + z });
}

function createCrateAndBarrelCluster(x, z, rotY = 0, woodTex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = makeToonMat({ map: woodTex, color: 0xe6b98a });
  const trimMat = makeToonMat({ color: 0x5c3c24 });
  const ironMat = makeToonMat({ color: 0x333c52 });

  // Stylized Crate with X-brace (just like the reference)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), woodMat);
  crate.position.set(0, 0.58, 0);
  g.add(crate);

  // Diagonal X-bracing bars on front/back
  [-0.59, 0.59].forEach(cz => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.11, 0.04), trimMat);
    b1.position.set(0, 0.58, cz); b1.rotation.z = Math.PI / 4;
    const b2 = b1.clone(); b2.rotation.z = -Math.PI / 4;
    g.add(b1, b2);
  });

  // Plump Oak Barrel with Iron Hoops
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.18, 12), woodMat);
  barrel.position.set(0.95, 0.59, 0.15);
  const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 6, 14), ironMat);
  hoop1.rotation.x = Math.PI / 2; hoop1.position.set(0.95, 0.32, 0.15);
  const hoop2 = hoop1.clone(); hoop2.position.y = 0.86;
  g.add(barrel, hoop1, hoop2);

  // Small Green Glass Bottle accent beside barrel
  const bottleMat = new THREE.MeshPhongMaterial({ color: 0x65a30d, shininess: 110, transparent: true, opacity: 0.85 });
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8), bottleMat);
  bottle.position.set(-0.72, 0.16, 0.38);
  g.add(bottle);

  enableShadows(g, true, true);
  G.worldGroup.add(g);
}

function createTreasureChest(id, x, z, rotY = 0, goldReward = 150, woodTex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = makeToonMat({ map: woodTex, color: 0xc48a54 });
  const ironMat = makeToonMat({ color: 0x3b4259 });
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });

  // Chest Base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.78), woodMat);
  base.position.y = 0.31;
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.82), ironMat);
  strapL.position.set(-0.36, 0.32, 0);
  const strapR = strapL.clone(); strapR.position.x = 0.36;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.08), goldMat);
  lock.position.set(0, 0.56, 0.41);
  g.add(base, strapL, strapR, lock);

  // Hinged Lid Pivot (opens smoothly when player interacts!)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.62, -0.39);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.18, 10, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.39);
  const lidBandL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.38, 0.82), ironMat);
  lidBandL.position.set(-0.36, 0.16, 0.39);
  const lidBandR = lidBandL.clone(); lidBandR.position.x = 0.36;
  lidPivot.add(lid, lidBandL, lidBandR);
  g.add(lidPivot);

  // Subtle Golden Sparkle Star above unopened chest
  const sparkle = makeGlowSprite(0xffe066, 1.45, 0.72);
  sparkle.position.set(0, 1.25, 0);
  g.add(sparkle);

  enableShadows(g, true, true);
  G.worldGroup.add(g);

  const alreadyOpened = state.openedChests && state.openedChests.includes(id);
  if (alreadyOpened) {
    lidPivot.rotation.x = -1.25;
    sparkle.visible = false;
  }

  G.worldAnim.chests.push({
    id, x, z, goldReward,
    mesh: g, lidPivot, sparkle,
    opened: !!alreadyOpened
  });
}

function createArcaneCrystalPod(x, z, rotY = 0) {
  // Glowing Cyan/Teal Arcane Containment Lantern/Pod (inspired by background in reference 2)
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.rotation.z = 0.08; // slight dramatic ruin tilt

  const metalMat = makeToonMat({ color: 0x263248 });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7,
    transparent: true, opacity: 0.72, shininess: 130
  });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.42, 8), metalMat);
  ped.position.y = 0.21;
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 2.35, 8), glassMat);
  pod.position.y = 1.58;
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  core.position.y = 1.62;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.65, 8), metalMat);
  cap.position.y = 3.05;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.55, 0.11), metalMat);
    strut.position.set(Math.cos(a) * 0.66, 1.6, Math.sin(a) * 0.66);
    g.add(strut);
  }

  const halo = makeGlowSprite(0x38bdf8, 4.4, 0.55);
  halo.position.y = 1.65;
  g.add(ped, pod, core, cap, halo);

  enableShadows(g, true, false);
  G.worldGroup.add(g);
  G.worldAnim.crystals.push(core);
}

function createBastionArchway(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const stoneMat = makeToonMat({ color: 0x3f4761 });
  const trimMat = makeToonMat({ color: 0x262c40 });
  const goldMat = makeToonMat({ color: 0xd4a34a });

  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.4, 1.15), stoneMat);
  pL.position.set(-2.6, 2.7, 0);
  const pR = pL.clone(); pR.position.x = 2.6;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 1.35), trimMat);
  lintel.position.set(0, 5.5, 0);
  const crest = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.45), goldMat);
  crest.position.set(0, 5.5, 0);

  // Subtle glowing louver window accent on pillar
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.08), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  slit.position.set(-2.6, 3.2, 0.58);
  const slitR = slit.clone(); slitR.position.x = 2.6;

  g.add(pL, pR, lintel, crest, slit, slitR);
  enableShadows(g, true, true);
  G.worldGroup.add(g);
}

function createMarketStall(x, z, rotY, canopyColor, woodTex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = makeToonMat({ map: woodTex, color: 0x9c663c });
  const cloth = makeToonMat({ color: canopyColor });
  const trim = makeToonMat({ color: 0xeab308 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.2), wood);
  counter.position.y = 0.48;
  g.add(counter);

  [[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.45], [1.4, 0.45]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), wood);
    post.position.set(px, 1.4, pz);
    g.add(post);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.85), cloth);
  roof.position.set(0, 2.82, 0);
  roof.rotation.x = 0.16;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.18, 0.12), trim);
  awning.position.set(0, 2.62, 0.92);
  g.add(roof, awning);

  enableShadows(g, true, true);
  G.worldGroup.add(g);
}

function createAetherFountain(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = makeToonMat({ color: 0x5c647d });
  const trim = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 110 });

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.55, 16), stone);
  basin.position.y = 0.28;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.78, 1.78, 0.08, 16),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
  );
  water.position.y = 0.52;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.6, 10), stone);
  spire.position.y = 1.1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 20), trim);
  ring.position.y = 2.55;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd })
  );
  crystal.position.y = 2.55;

  const halo = makeGlowSprite(0x38bdf8, 4.2, 0.6);
  halo.position.y = 2.55;

  g.add(basin, water, spire, ring, crystal, halo);
  enableShadows(g, true, true);
  G.worldGroup.add(g);
  G.worldAnim.fountainCrystal = crystal;
  G.worldAnim.fountainRing = ring;
}

// ==================== TWILIGHT FLOATING RUINS & CEL-SHADED TREES ====================
function createLushTree(x, z, isGlowing = false, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const trunkMat = makeToonMat({ color: 0x45353a });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.44 * scale, 2.9 * scale, 8), trunkMat);
  trunk.position.y = 1.45 * scale;
  trunk.rotation.z = (Math.random() - 0.5) * 0.08;
  g.add(trunk);

  // Stylized Twilight Teal / Deep Emerald / Luminous Violet-Blue canopies
  const matTop = makeToonMat({ color: isGlowing ? 0x67e8f9 : 0x3b8f7a, emissive: isGlowing ? 0x0e4f66 : 0x092424, emissiveIntensity: 0.35 });
  const matMid = makeToonMat({ color: isGlowing ? 0x38bdf8 : 0x246b62, emissive: isGlowing ? 0x0c3452 : 0x06191e, emissiveIntensity: 0.28 });
  const matBot = makeToonMat({ color: isGlowing ? 0x3b4899 : 0x18484b });

  const puffs = [
    [0, 4.35, 0, 1.55, matTop],
    [-1.05, 3.45, 0.55, 1.25, matMid],
    [1.1, 3.5, -0.4, 1.28, matMid],
    [0.2, 3.3, 1.05, 1.15, matBot],
    [-0.35, 3.25, -1.0, 1.18, matBot]
  ];
  puffs.forEach(([px, py, pz, r, mat]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    m.scale.set(1.12, 0.84, 1.12);
    m.position.set(px * scale, py * scale, pz * scale);
    g.add(m);
  });

  enableShadows(g, true, true);
  G.worldGroup.add(g);
}

function createTwilightBackdrop() {
  // Distant misty blue-violet crags & peaks
  const mtnMat1 = makeToonMat({ color: 0x273558 });
  const mtnMat2 = makeToonMat({ color: 0x353b6e });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 86 + (i % 3) * 10;
    const h = 20 + (i % 4) * 10;
    const r = 14 + (i % 3) * 6;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? mtnMat1 : mtnMat2);
    peak.position.set(16 + Math.cos(ang) * dist, h / 2 - 2, Math.sin(ang) * dist);
    peak.rotation.y = i * 0.7;
    G.worldGroup.add(peak);
  }

  // Distant Floating Arcane Platforms & Violet Energy Beacons (inspired by right background of reference 1)
  const platMat = makeToonMat({ color: 0x2a2f52 });
  G.worldAnim.floatIsles = [];
  const floatSpots = [
    [-38, 12, -38, 1.2], [74, 14, -34, 1.4], [78, 11, 28, 1.1], [-40, 15, 24, 1.3]
  ];
  floatSpots.forEach(([fx, fy, fz, sc], i) => {
    const fg = new THREE.Group();
    fg.position.set(fx, fy, fz);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(8 * sc, 1.6 * sc, 6 * sc), platMat);
    const under = new THREE.Mesh(new THREE.ConeGeometry(4.2 * sc, 5.2 * sc, 5), platMat);
    under.rotation.x = Math.PI; under.position.y = -3.4 * sc;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 16, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x818cf8 : 0x38bdf8, transparent: true, opacity: 0.32 })
    );
    beacon.position.y = 8;
    const lamp = makeGlowSprite(i % 2 ? 0xa78bfa : 0x38bdf8, 6.5, 0.55);
    lamp.position.y = 2.2;
    fg.add(slab, under, beacon, lamp);
    G.worldGroup.add(fg);
    G.worldAnim.floatIsles.push({ mesh: fg, baseY: fy, phase: i * 1.6 });
  });

  // Glowing Twilight Moon with Soft Lavender-Blue Halo
  const moonGroup = new THREE.Group();
  moonGroup.position.set(55, 58, -42);
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 16), new THREE.MeshBasicMaterial({ color: 0xe0e7ff, fog: false }));
  const moonHalo = makeGlowSprite(0x818cf8, 22, 0.42);
  moonGroup.add(moonDisc, moonHalo);
  G.worldGroup.add(moonGroup);

  // Floating Golden Fireflies & Cyan Arcane Motes
  const pCount = 110;
  const pPos = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const cGold = new THREE.Color(0xffd670);
  const cCyan = new THREE.Color(0x7dd3fc);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = -22 + Math.random() * 92;
    pPos[i * 3 + 1] = 0.5 + Math.random() * 6.0;
    pPos[i * 3 + 2] = -34 + Math.random() * 68;
    const c = i % 3 === 0 ? cCyan : cGold;
    pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const windMotes = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ vertexColors: true, size: 0.24, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  G.worldGroup.add(windMotes);
  G.worldAnim.windMotes = windMotes;
}

// ==================== GPU-ANIMATED STYLIZED TWILIGHT GRASS ====================
function createGrassTuftGeometry() {
  const positions = [];
  const uvs = [];
  const bladeCount = 3;

  for (let b = 0; b < bladeCount; b++) {
    const ang = (b / bladeCount) * Math.PI + (b * 0.25);
    const ox = Math.cos(ang * 2.1) * 0.12;
    const oz = Math.sin(ang * 2.1) * 0.12;
    const w = 0.075 + (b % 2) * 0.02;
    const h = 0.48 + (b * 0.11);
    const lean = 0.12 + (b % 2) * 0.06;

    const dx = Math.cos(ang) * w;
    const dz = Math.sin(ang) * w;
    const lx = -Math.sin(ang) * lean;
    const lz = Math.cos(ang) * lean;

    const p0 = [ox - dx, 0, oz - dz];
    const p1 = [ox + dx, 0, oz + dz];
    const p2 = [ox - dx * 0.55 + lx * 0.4, h * 0.52, oz - dz * 0.55 + lz * 0.4];
    const p3 = [ox + dx * 0.55 + lx * 0.4, h * 0.52, oz + dz * 0.55 + lz * 0.4];
    const p4 = [ox + lx, h, oz + lz];

    positions.push(...p0, ...p1, ...p3); uvs.push(0, 0, 1, 0, 1, 0.52);
    positions.push(...p0, ...p3, ...p2); uvs.push(0, 0, 1, 0.52, 0, 0.52);
    positions.push(...p2, ...p3, ...p4); uvs.push(0, 0.52, 1, 0.52, 0.5, 1.0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildLushGrassAndFlowers() {
  const MAX_GRASS = 3000;
  const grassGeo = createGrassTuftGeometry();
  const grassMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(0x243154) },
      uFogNear: { value: 34.0 },
      uFogFar: { value: 108.0 }
    },
    vertexShader: `
      uniform float uTime;
      varying float vH;
      varying float vDist;
      varying float vRand;
      void main() {
        vH = uv.y;
        vec3 pos = position;
        #ifdef USE_INSTANCING
          vec4 wBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
          vec4 wBase = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        vRand = fract(sin(dot(wBase.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float gust = sin(uTime * 1.9 + wBase.x * 0.22 + wBase.z * 0.18) * 0.22
                   + sin(uTime * 3.4 + wBase.x * 0.55 - wBase.z * 0.42) * 0.07;
        float bend = vH * vH;
        pos.x += gust * bend;
        pos.z += gust * 0.45 * bend;
        pos.y -= abs(gust) * 0.07 * bend;
        #ifdef USE_INSTANCING
          vec4 wPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 wPos = modelMatrix * vec4(pos, 1.0);
        #endif
        vec4 mvPos = viewMatrix * wPos;
        vDist = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying float vH;
      varying float vDist;
      varying float vRand;
      void main() {
        // Stylized cool teal-emerald twilight meadow grass with luminous moonlit tips
        vec3 baseCol = mix(vec3(0.07, 0.20, 0.24), vec3(0.10, 0.25, 0.27), vRand);
        vec3 tipCol  = mix(vec3(0.20, 0.56, 0.52), vec3(0.36, 0.72, 0.62), vRand);
        vec3 col = mix(baseCol, tipCol, smoothstep(0.0, 1.0, vH));
        col += vec3(0.08, 0.14, 0.18) * (vH * vH);
        float fogF = smoothstep(uFogNear, uFogFar, vDist);
        col = mix(col, uFogColor, fogF);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide
  });

  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, MAX_GRASS);
  grassMesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const flowerPositions = [];
  let placed = 0, tries = 0;

  while (placed < MAX_GRASS && tries < MAX_GRASS * 4) {
    tries++;
    const x = -28 + Math.random() * 104;
    const z = -42 + Math.random() * 84;

    if (Math.hypot(x, z) < 16.4) continue;
    if (x > 16.0 && x < 24.0) continue;
    if (Math.hypot(x - 58, z) < 11.4) continue;
    if (x > 15 && x < 48 && Math.abs(z) < 2.6) continue;

    const s = 0.78 + Math.random() * 0.72;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.85 + Math.random() * 0.45), s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);

    if (placed % 16 === 0 && flowerPositions.length < 180) {
      flowerPositions.push([x, z]);
    }
    placed++;
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  G.worldGroup.add(grassMesh);

  // Luminous Twilight Glow-Blossoms
  const flowerGeo = new THREE.OctahedronGeometry(0.13, 0);
  const flowerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerPositions.length);
  flowerMesh.frustumCulled = false;
  const fPalette = [0x7dd3fc, 0xfde047, 0xc4b5fd, 0x5eead4, 0xffedd5];
  const fCol = new THREE.Color();

  flowerPositions.forEach(([fx, fz], i) => {
    dummy.position.set(fx, 0.34 + Math.random() * 0.14, fz);
    dummy.rotation.set(Math.random(), Math.random() * 3, Math.random());
    dummy.scale.set(1.05, 0.65, 1.05);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(i, dummy.matrix);
    fCol.setHex(fPalette[i % fPalette.length]);
    flowerMesh.setColorAt(i, fCol);
  });
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  G.worldGroup.add(flowerMesh);

  G.worldAnim.grassMat = grassMat;
  G.worldAnim.grassMesh = grassMesh;
  G.worldAnim.maxGrass = placed;
}

// ==================== NPC, PORTAL & ENEMY BUILDERS (CEL-SHADED) ====================
function createNPCMesh(shirtColor, hatColor) {
  const g = new THREE.Group();
  g.add(makeBlobShadow(0.72));
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.3), makeToonMat({ color: 0x1e293b }));
  legs.position.y = 0.36;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.4), makeToonMat({ color: shirtColor }));
  torso.position.y = 1.14;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 12), makeToonMat({ color: 0xffe4d0 }));
  head.position.y = 1.86;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.36, 8), makeToonMat({ color: hatColor }));
  hat.position.y = 2.26;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.2), makeToonMat({ color: shirtColor }));
  armL.position.set(-0.46, 1.14, 0);
  const armR = armL.clone(); armR.position.x = 0.46;
  g.add(legs, torso, head, hat, armL, armR);
  enableShadows(g, true, false);
  return g;
}

function createPortalMesh(x, z, color, label, destIsland) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frameMat = makeToonMat({ color: 0x333c54 });
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.8), frameMat); pL.position.set(-1.7, 2.1, 0);
  const pR = pL.clone(); pR.position.x = 1.7;
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 0.9), frameMat); top.position.set(0, 4.3, 0);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 10, 24), new THREE.MeshBasicMaterial({ color }));
  ring1.position.y = 2.1;
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  core.position.y = 2.1;
  const halo = makeGlowSprite(color, 5.2, 0.55);
  halo.position.y = 2.1;
  g.add(pL, pR, top, ring1, core, halo);
  enableShadows(g, true, false);
  G.worldGroup.add(g);
  G.portals.push({ mesh: g, ring: ring1, x, z, label, destIsland });
}

function addNPC(id, name, x, z, shirt, hat) {
  const mesh = createNPCMesh(shirt, hat);
  mesh.position.set(x, 0, z);
  mesh.lookAt(0, 0, 0);
  G.worldGroup.add(mesh);
  const el = document.createElement("div");
  el.className = "f-label";
  el.textContent = name;
  document.getElementById("labels-layer").appendChild(el);
  G.npcs.push({ id, name, x, z, mesh, el });
}

function spawnEnemy(type, name, lv, maxHp, atk, x, z, color, scale, isBoss) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(makeBlobShadow(0.78 * scale));

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85 * scale, 1.15 * scale, 0.55 * scale), makeToonMat({ color }));
  body.position.y = 0.85 * scale;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.62 * scale, 0.62 * scale), makeToonMat({ color: type === "skeleton" ? 0xf8fafc : color }));
  head.position.y = 1.75 * scale;
  g.add(body, head);

  if (isBoss) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 * scale, 0.55 * scale, 5),
      new THREE.MeshBasicMaterial({ color: type === "cursed_knight" ? 0xe879f9 : 0xfacc15 })
    );
    crown.position.y = 2.35 * scale;
    const bossHalo = makeGlowSprite(type === "cursed_knight" ? 0xc084fc : 0xf59e0b, 3.8 * scale, 0.4);
    bossHalo.position.y = 1.6 * scale;
    g.add(crown, bossHalo);
  }
  enableShadows(g, true, false);
  G.worldGroup.add(g);

  const el = document.createElement("div");
  el.className = "f-label";
  el.innerHTML = `<div style="color:${isBoss ? '#fca5a5' : '#fff'}">${name} Lv.${lv}</div><div class="f-hp-track"><div class="f-hp-fill" style="width:100%"></div></div>`;
  document.getElementById("labels-layer").appendChild(el);

  G.enemies.push({
    type, name, lv, maxHp, hp: maxHp, atk,
    homeX: x, homeZ: z, scale, isBoss, mesh: g, el,
    hpFill: el.querySelector(".f-hp-fill"),
    alive: true, respawn: 0, atkCd: 1.2, slamWindup: 0, slamMesh: null, stun: 0
  });
}

// ==================== LIGHTING & ISLAND BUILDER ====================
function setupIslandLighting(islandNum) {
  const isHub = (islandNum === 1);

  // Cool Teal-Indigo Sky Bounce + Deep Slate Shadow Fill (keeps cartoon colors vivid & moody)
  const hemi = new THREE.HemisphereLight(
    isHub ? 0x7cb8e8 : 0x9b72f2,
    isHub ? 0x2a243d : 0x160e29,
    isHub ? 0.72 : 0.62
  );
  G.worldGroup.add(hemi);

  // Soft Cool-Lavender Twilight Key Light with Crisp Shadows
  const sun = new THREE.DirectionalLight(isHub ? 0xdbeafe : 0xc4b5fd, isHub ? 0.92 : 0.85);
  sun.position.set(24, 38, -22);
  sun.castShadow = true;

  const q = state.settings.quality || "high";
  const sz = q === "vhigh" ? 2048 : q === "high" ? 1024 : 512;
  sun.shadow.mapSize.width = sz;
  sun.shadow.mapSize.height = sz;
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 110;
  const d = 28;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0008;

  G.worldGroup.add(sun);
  G.worldGroup.add(sun.target);
  G.sunLight = sun;
}

function buildIsland(num) {
  state.island = num;
  if (G.worldGroup) G.scene.remove(G.worldGroup);
  G.worldGroup = new THREE.Group();
  G.scene.add(G.worldGroup);

  G.npcs = []; G.enemies = []; G.portals = []; G.lootDrops = []; G.vfxList = [];
  G.worldAnim = { pointLights: [], lanternHalos: [], chests: [], crystals: [], floatIsles: [] };
  document.getElementById("labels-layer").innerHTML = "";
  document.getElementById("boss-bar").style.display = "none";

  setupIslandLighting(num);

  if (num === 1) {
    // Rich Twilight Indigo-Teal Atmosphere matching the reference mood
    G.scene.background = new THREE.Color(0x1f2847);
    G.scene.fog = new THREE.Fog(0x243154, 34, 108);

    // 1. Stylized Twilight Sky Dome, Distant Peaks, Floating Violet Ruins & Fireflies
    G.worldGroup.add(makeSkyDome("#141838", "#2d356b", "#2a4a69", true));
    createTwilightBackdrop();

    const woodTex = makeWoodTex();

    // 2. Twilight Emerald-Teal Painterly Meadow Ground
    const grassTex = makeTex("#1b4347", "#245759", "#14343b");
    grassTex.repeat.set(20, 20);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      makeToonMat({ map: grassTex })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    G.worldGroup.add(ground);

    // 3. Mystical Luminous Teal River Channel
    const bankMat = makeToonMat({ color: 0x4b5563 });
    const riverBed = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 130), bankMat);
    riverBed.rotation.x = -Math.PI / 2;
    riverBed.position.set(20, 0.015, 0);
    riverBed.receiveShadow = true;
    G.worldGroup.add(riverBed);

    const waterTex = makeWaterTex();
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 130),
      new THREE.MeshPhongMaterial({
        map: waterTex, color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.45,
        specular: 0xbae6fd, shininess: 140, transparent: true, opacity: 0.86
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(20, 0.04, 0);
    waterMesh.receiveShadow = true;
    G.worldGroup.add(waterMesh);
    G.worldAnim.waterTex = waterTex;

    const rockMat = makeToonMat({ color: 0x475569 });
    [-26, -18, -10, -5.5, 6, 12, 20, 28].forEach((rz, i) => {
      const side = i % 2 === 0 ? 16.0 : 24.0;
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.25, 0), rockMat);
      rk.scale.set(1.2, 0.65, 1.0);
      rk.position.set(side + (Math.random() - 0.5) * 0.8, 0.25, rz);
      rk.castShadow = true; rk.receiveShadow = true;
      G.worldGroup.add(rk);
    });

    // 4. Weathered Stone Bastion Courtyard + Arcane Fountain + Archways
    const plazaTex = makePlazaTex();
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16.6, 0.16, 36),
      makeToonMat({ map: plazaTex })
    );
    plaza.position.set(0, 0.06, 0);
    plaza.receiveShadow = true;
    G.worldGroup.add(plaza);

    createAetherFountain(0, -4.2);

    // Bastion Stone Archways framing the Courtyard & Bridge
    createBastionArchway(14.8, 0, Math.PI / 2);
    createBastionArchway(0, -14.8, 0);

    // Market Stalls (Deep Emerald & Warm Terracotta)
    createMarketStall(10.8, -8.8, -Math.PI * 0.25, 0x1e6b52, woodTex);
    createMarketStall(11.6, 8.2, -Math.PI * 0.72, 0x9a3412, woodTex);

    // Warm Golden Floor Lanterns (4 real PointLights + glow halos for rich Warm-vs-Cool contrast!)
    createFloorLantern(4.4, -2.5, true);
    createFloorLantern(-5.2, -4.8, true);
    createFloorLantern(7.8, 4.5, true);
    createFloorLantern(14.6, 3.0, true);
    createFloorLantern(14.6, -3.0, false);
    createFloorLantern(-9.5, 6.2, false);
    createFloorLantern(24.6, -2.8, false);
    createFloorLantern(24.6, 2.8, false);

    // Stylized Crates, Barrels & Glowing Arcane Crystal Pods (Reference Dungeon/Workshop Vibe!)
    createCrateAndBarrelCluster(6.5, -10.8, 0.4, woodTex);
    createCrateAndBarrelCluster(-6.8, 8.8, -0.6, woodTex);
    createCrateAndBarrelCluster(5.8, 9.6, 1.1, woodTex);
    createArcaneCrystalPod(-11.2, -3.2, 0.5);
    createArcaneCrystalPod(11.5, -12.6, -0.4);
    createArcaneCrystalPod(28.0, -10.5, 0.3);

    // Openable Stylized Treasure Chests (Explore & collect bonus Gold!)
    createTreasureChest("chest_hub_1", -4.2, -8.8, 0.35, 150, woodTex);
    createTreasureChest("chest_forest_1", 33.5, -10.2, -0.5, 220, woodTex);
    createTreasureChest("chest_boss_1", 65.5, -8.5, -1.2, 350, woodTex);

    // 5. Stylized Wooden Bridge with Warm Lantern Glow
    const bridgeGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 4.8), makeToonMat({ map: woodTex, color: 0xb07446 }));
    deck.position.set(20, 0.22, 0);
    deck.receiveShadow = true; deck.castShadow = true;
    bridgeGroup.add(deck);

    const railMat = makeToonMat({ color: 0x4a2f22 });
    [-2.25, 2.25].forEach(rz => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 0.14), railMat);
      rail.position.set(20, 1.08, rz);
      rail.castShadow = true;
      bridgeGroup.add(rail);
      for (let bx = 15.6; bx <= 24.4; bx += 2.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), railMat);
        post.position.set(bx, 0.65, rz);
        post.castShadow = true;
        bridgeGroup.add(post);
      }
    });
    [[15.6, -2.25], [15.6, 2.25], [24.4, -2.25], [24.4, 2.25]].forEach(([lx, lz]) => {
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
      glow.position.set(lx, 1.32, lz);
      const sp = makeGlowSprite(0xffaa33, 2.2, 0.65);
      sp.position.set(lx, 1.32, lz);
      bridgeGroup.add(glow, sp);
    });
    G.worldGroup.add(bridgeGroup);

    // 6. Flagstone Path from Bridge to Boss Arena
    const pathTex = makeTex("#52586b", "#646b80", "#3e4354", true);
    pathTex.repeat.set(8, 1);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.8), makeToonMat({ map: pathTex }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(36, 0.025, 0);
    road.receiveShadow = true;
    G.worldGroup.add(road);

    // 7. Ancient Boss Stone Arena (x = 58, z = 0)
    const arenaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(11.2, 11.8, 0.18, 28),
      makeToonMat({ map: makeTex("#4b5068", "#606782", "#373c52", true) })
    );
    arenaFloor.position.set(58, 0.06, 0);
    arenaFloor.receiveShadow = true;
    G.worldGroup.add(arenaFloor);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const px = 58 + Math.cos(ang) * 11;
      const pz = Math.sin(ang) * 11;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 5.4, 8), makeToonMat({ color: 0x4c546e }));
      pil.position.set(px, 2.7, pz);
      pil.castShadow = true; pil.receiveShadow = true;
      G.worldGroup.add(pil);
      if (i % 2 === 0) createFloorLantern(px * 0.96 + 2.2, pz * 0.88, false);
    }

    // 8. Stylized Twilight & Luminous Cyan Trees
    const glowTrees = [[-17, -14, 1.05], [-18, 13, 1.1], [-8, 19, 0.95], [10, -18, 1.0]];
    glowTrees.forEach(([tx, tz, sc]) => createLushTree(tx, tz, true, sc));

    const forestTrees = [
      [-24, -4, 1.15], [12, 20, 1.05], [27, -14, 1.1], [29, 14, 1.0],
      [36, -18, 1.2], [41, 17, 1.15], [46, -13, 1.05], [48, 21, 1.2],
      [56, -16, 1.15], [64, 15, 1.25], [34, -25, 1.1], [52, 25, 1.1]
    ];
    forestTrees.forEach(([tx, tz, sc]) => createLushTree(tx, tz, false, sc));

    // 9. Swaying 3D Twilight Grass & Glow-Blossoms
    buildLushGrassAndFlowers();
    if (typeof applyWorldGraphics === "function") applyWorldGraphics();

    // 10. NPCs, Portal, Dummy & Enemies
    addNPC("quest", "ผู้มอบภารกิจ", 0, -11.2, 0xeab308, 0xfef08a);
    addNPC("shop", "พ่อค้าอุปกรณ์", 8.8, -7.2, 0x16a34a, 0x4ade80);
    addNPC("smith", "ช่างตีเหล็ก", 9.6, 6.8, 0xea580c, 0xfdba74);
    addNPC("gacha", "แท่นสุ่มแก่นธาตุ", -8.8, -7.5, 0x9333ea, 0xe879f9);
    createPortalMesh(-12.5, 4, 0x818cf8, "วาร์ป: ซากวิหารต้องสาป", 2);

    spawnEnemy("dummy", "หุ่นฟางซ้อมมือ", 1, 9999, 0, 9.8, 10.8, 0xd97706, 1.0, false);
    [[30, -6], [34, 5], [38, -2], [32, 9], [40, 7]].forEach(([ex, ez], i) => {
      spawnEnemy("goblin", "ก๊อบลิน", 1 + i, 95 + i * 20, 12 + i * 2, ex, ez, 0x4ade80, 0.9, false);
    });
    spawnEnemy("goblin_king", "ราชาก๊อบลิน", 15, 950, 38, 58, 0, 0x16a34a, 1.85, true);

    G.player.position.set(0, 0, 4.2);
  } else {
    // ==================== ISLAND 2: CURSED TEMPLE RUINS ====================
    G.scene.background = new THREE.Color(0x130b24);
    G.scene.fog = new THREE.Fog(0x1e1136, 36, 105);
    G.worldGroup.add(makeSkyDome("#090414", "#1b1033", "#2b174d", true));

    const cursedTex = makeTex("#271b3d", "#342452", "#1b122b", true);
    cursedTex.repeat.set(22, 22);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), makeToonMat({ map: cursedTex }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    G.worldGroup.add(ground);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = 22 + (i % 2) * 14;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5 + (i % 3) * 2, 1.4), makeToonMat({ color: 0x3b2c59 }));
      pil.position.set(28 + Math.cos(ang) * r, 3, Math.sin(ang) * r);
      pil.castShadow = true; pil.receiveShadow = true;
      G.worldGroup.add(pil);
    }

    createFloorLantern(-4.5, -3.5, true);
    createFloorLantern(5.5, -5.5, true);
    createArcaneCrystalPod(14, -10, 0.3);

    addNPC("quest2", "ผู้เฝ้าวิหาร", 2, -8, 0x7c3aed, 0xc084fc);
    createPortalMesh(-9, 0, 0x38bdf8, "กลับป้อมแสงจันทร์", 1);

    [[22, -7], [26, 6], [31, -3], [28, 9], [34, 5]].forEach(([ex, ez], i) => {
      spawnEnemy("skeleton", "โครงกระดูกต้องสาป", 18 + i, 380 + i * 50, 34 + i * 4, ex, ez, 0xe2e8f0, 1.05, false);
    });
    spawnEnemy("cursed_knight", "จอมอัศวินต้องสาป", 30, 2600, 72, 52, 0, 0x581c87, 2.0, true);

    G.player.position.set(-2, 0, 2);
  }

  updateHUD();
}

function applyWorldGraphics() {
  const q = state.settings.quality || "high";
  const useRealShadows = (q !== "smooth");

  if (G.worldAnim && G.worldAnim.grassMesh) {
    const capMap = { smooth: 700, med: 1400, high: 2200, vhigh: 3000 };
    G.worldAnim.grassMesh.count = Math.min(G.worldAnim.maxGrass || 3000, capMap[q] || 2200);
  }

  // Toggle warm PointLights on ultra-low "smooth" mode to guarantee 60 FPS everywhere
  if (G.worldAnim && G.worldAnim.pointLights) {
    G.worldAnim.pointLights.forEach(p => {
      p.light.visible = (q !== "smooth");
    });
  }

  if (G.scene) {
    G.scene.traverse(ch => {
      if (ch.userData && ch.userData.isBlobShadow && ch.material) {
        ch.material.opacity = useRealShadows ? 0.16 : 0.34;
      }
    });
  }
}

function updateWorld(dt) {
  if (!G.worldAnim) return;
  const t = performance.now() * 0.001;

  // Keep directional shadow frustum centered around player
  if (G.sunLight && G.player) {
    const px = G.player.position.x;
    const pz = G.player.position.z;
    G.sunLight.position.set(px + 22, 36, pz - 18);
    G.sunLight.target.position.set(px, 0, pz);
    G.sunLight.target.updateMatrixWorld();
  }

  // Warm Lantern Flame Flicker (subtle cozy life!)
  if (G.worldAnim.pointLights) {
    G.worldAnim.pointLights.forEach(p => {
      if (p.light.visible) {
        p.light.intensity = p.base + Math.sin(t * 7.5 + p.phase) * 0.14 + Math.cos(t * 13 + p.phase) * 0.06;
      }
    });
  }
  if (G.worldAnim.lanternHalos) {
    G.worldAnim.lanternHalos.forEach(h => {
      const s = 2.6 + Math.sin(t * 6.5 + h.phase) * 0.18;
      h.sprite.scale.set(s, s, 1);
    });
  }

  // Interactive Treasure Chests (animate opening lid + prompt interact button)
  if (G.worldAnim.chests && G.player) {
    let nearChest = null;
    G.worldAnim.chests.forEach(c => {
      if (c.opened) {
        c.lidPivot.rotation.x += (-1.28 - c.lidPivot.rotation.x) * Math.min(1, dt * 8);
      } else {
        c.sparkle.position.y = 1.25 + Math.sin(t * 3 + c.x) * 0.12;
        if (!nearChest && Math.hypot(G.player.position.x - c.x, G.player.position.z - c.z) < 3.4) {
          nearChest = c;
        }
      }
    });
    if (!G.activeInteract && nearChest) {
      G.activeInteract = { type: "chest", chest: nearChest, label: "เปิดหีบสมบัติ" };
      const ib = document.getElementById("interact-btn");
      ib.style.display = "block";
      ib.textContent = "เปิดหีบสมบัติ";
    }
  }

  // Animate GPU Grass Wind
  if (G.worldAnim.grassMat) {
    G.worldAnim.grassMat.uniforms.uTime.value += dt;
  }

  // Animate Luminous River Flow
  if (G.worldAnim.waterTex) {
    G.worldAnim.waterTex.offset.y -= dt * 0.25;
  }

  // Animate Arcane Fountain & Crystal Pods
  if (G.worldAnim.fountainCrystal) {
    G.worldAnim.fountainCrystal.rotation.y += dt * 1.4;
    G.worldAnim.fountainCrystal.position.y = 2.55 + Math.sin(t * 2) * 0.14;
    G.worldAnim.fountainRing.rotation.x += dt * 0.9;
    G.worldAnim.fountainRing.rotation.y -= dt * 0.7;
  }
  if (G.worldAnim.crystals) {
    G.worldAnim.crystals.forEach((cr, i) => {
      cr.rotation.y += dt * 1.1;
      cr.position.y = 1.62 + Math.sin(t * 2.2 + i) * 0.12;
    });
  }

  // Gently Bob Floating Distant Ruins
  if (G.worldAnim.floatIsles) {
    G.worldAnim.floatIsles.forEach(fi => {
      fi.mesh.position.y = fi.baseY + Math.sin(t * 0.8 + fi.phase) * 0.75;
    });
  }

  // Drifting Fireflies & Arcane Dust
  if (G.worldAnim.windMotes) {
    const pos = G.worldAnim.windMotes.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) + dt * 0.75;
      let y = pos.getY(i) + Math.sin(t * 1.6 + i) * dt * 0.32;
      if (x > 72) x = -22;
      if (y < 0.45) y = 5.8;
      pos.setXYZ(i, x, y, pos.getZ(i));
    }
    pos.needsUpdate = true;
  }
}
