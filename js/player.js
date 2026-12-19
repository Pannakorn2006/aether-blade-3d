// ==================== ORIGINAL ANIME ELF HERO + ARTICULATED LOCOMOTION + LOCKED OTS CAMERA ====================
function makeElfDressTex(primaryHex = "#15803d", accentHex = "#eab308") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");

  // Soft pearl-ivory silk base
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.68, "#f3f7f2");
  grad.addColorStop(1, "#dcfce7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Elegant golden botanical filigree scrollwork
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.bezierCurveTo(70, 95, 65, 165, 128, 212);
  ctx.bezierCurveTo(191, 165, 186, 95, 128, 30);
  ctx.stroke();

  // Inner luminous mint-gold leaf motif
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(128, 62);
  ctx.bezierCurveTo(96, 110, 96, 155, 128, 192);
  ctx.bezierCurveTo(160, 155, 160, 110, 128, 62);
  ctx.stroke();

  // Emerald-teal scalloped hem petals along bottom edge
  const petalCount = 4;
  const step = 256 / petalCount;
  for (let i = 0; i < petalCount; i++) {
    const px = i * step + step / 2;
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.moveTo(px - step * 0.42, 256);
    ctx.quadraticCurveTo(px, 196, px + step * 0.42, 256);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner bright emerald drop
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(px, 234, 7, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom golden trim
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 248, 256, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeHairGradientTex() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const ctx = c.getContext("2d");
  // Silvery white top fading softly into mint-emerald tips
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#f5f8fc");
  g.addColorStop(0.58, "#e6eef5");
  g.addColorStop(0.84, "#a7f3d0");
  g.addColorStop(1.0, "#34d399");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);

  // Soft anime hair shine band
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(0, 56, 64, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makePetalCapeTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#0f5132");
  g.addColorStop(0.45, "#2dd4bf");
  g.addColorStop(0.82, "#d1fae5");
  g.addColorStop(1.0, "#ffffff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  // Subtle leaf vein lines
  ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 0); ctx.lineTo(64, 240);
  ctx.moveTo(64, 70); ctx.lineTo(24, 110);
  ctx.moveTo(64, 70); ctx.lineTo(104, 110);
  ctx.moveTo(64, 140); ctx.lineTo(20, 185);
  ctx.moveTo(64, 140); ctx.lineTo(108, 185);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeAnimeEyeTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);

  // Soft white sclera
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(64, 68, 48, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Luminous emerald-to-cyan gradient iris
  const ig = ctx.createLinearGradient(64, 28, 64, 110);
  ig.addColorStop(0.0, "#064e3b");
  ig.addColorStop(0.45, "#10b981");
  ig.addColorStop(0.85, "#6ee7b7");
  ig.addColorStop(1.0, "#d9f99d");
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.ellipse(64, 70, 34, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature diamond-star pupil
  ctx.fillStyle = "#ecfdf5";
  ctx.beginPath();
  ctx.moveTo(64, 54); ctx.lineTo(75, 70); ctx.lineTo(64, 86); ctx.lineTo(53, 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#065f46";
  ctx.beginPath();
  ctx.arc(64, 70, 6, 0, Math.PI * 2);
  ctx.fill();

  // Upper dark curved anime eyelashes
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(64, 76, 48, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  // Bright twin sparkle highlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(46, 52, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(82, 84, 4.5, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function ensureReticle() {
  if (document.getElementById("ots-reticle")) return;
  const ret = document.createElement("div");
  ret.id = "ots-reticle";
  ret.style.cssText = [
    "position:fixed", "left:50%", "top:50%",
    "width:9px", "height:9px",
    "transform:translate(-50%,-50%) rotate(45deg)",
    "border:1.5px solid rgba(255,255,255,0.92)",
    "background:rgba(110,231,183,0.9)",
    "box-shadow:0 0 8px rgba(52,211,153,0.85), 0 0 2px rgba(0,0,0,0.9)",
    "pointer-events:none", "z-index:8"
  ].join(";");
  document.body.appendChild(ret);
}

function initCameraState() {
  G.cam = {
    yaw: 0,
    pitch: 0.13,        // Eye-level OTS tailored to petite anime hero height
    dist: 3.65,
    baseDist: 3.65,
    targetYaw: 0,
    targetPitch: 0.13,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lookPos: new THREE.Vector3(0, 1.18, 4.2),
    fov: 52,
    shake: 0,
    prevAtkAnim: 0
  };
  G.camYaw = G.cam.yaw;
  G.camPitch = G.cam.pitch;
}

function buildPlayer() {
  initCameraState();
  ensureReticle();

  G.player = new THREE.Group();
  G.player.rotation.y = Math.PI;
  G.player.add(makeBlobShadow(0.68));

  // Soft Dendro / Aether Fairy Ground Ring + Floating Glowing Leaf-Motes
  const auraGroup = new THREE.Group();
  const groundRune = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.7, 28),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  groundRune.rotation.x = -Math.PI / 2;
  groundRune.position.y = 0.04;
  auraGroup.add(groundRune);

  const auraMotes = [];
  for (let i = 0; i < 4; i++) {
    const mote = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.05, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6ee7b7 : 0xfef08a, transparent: true, opacity: 0.85 })
    );
    auraGroup.add(mote);
    auraMotes.push(mote);
  }
  G.player.add(auraGroup);
  G.pParts.auraGroup = auraGroup;
  G.pParts.groundRune = groundRune;
  G.pParts.auraMotes = auraMotes;

  // Root Body (banking lean + bounce)
  const body = new THREE.Group();
  G.player.add(body);
  G.pParts.body = body;

  // Pelvis / Hips (petite height ~0.72)
  const hips = new THREE.Group();
  hips.position.y = 0.72;
  body.add(hips);
  G.pParts.hips = hips;

  const dressTex = makeElfDressTex("#15803d", "#eab308");
  const hairTex  = makeHairGradientTex();
  const capeTex  = makePetalCapeTex();
  const eyeTex   = makeAnimeEyeTex();

  const matSkin   = new THREE.MeshLambertMaterial({ color: 0xffe8d8, emissive: 0x2b1b14, emissiveIntensity: 0.22 });
  const matHair   = new THREE.MeshPhongMaterial({ map: hairTex, emissive: 0x1c2b2a, emissiveIntensity: 0.22, specular: 0xffffff, shininess: 70 });
  const matHairSolid = new THREE.MeshPhongMaterial({ color: 0xf0f5f8, emissive: 0x1a2626, emissiveIntensity: 0.22, specular: 0xffffff, shininess: 75 });
  const matWhite  = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1e2624, emissiveIntensity: 0.16 });
  const matLeaf   = new THREE.MeshLambertMaterial({ color: 0x15803d, emissive: 0x0a2e16, emissiveIntensity: 0.28 });
  const matMint   = new THREE.MeshLambertMaterial({ color: 0x34d399, emissive: 0x0e3d2d, emissiveIntensity: 0.35 });
  const matDarkG  = new THREE.MeshLambertMaterial({ color: 0x0f2e22, emissive: 0x05140e, emissiveIntensity: 0.25 });
  const matGold   = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });
  const matDress  = new THREE.MeshLambertMaterial({ map: dressTex, side: THREE.DoubleSide, emissive: 0x14241c, emissiveIntensity: 0.16 });
  const matCape   = new THREE.MeshLambertMaterial({ map: capeTex, transparent: true, opacity: 0.88, side: THREE.DoubleSide, emissive: 0x0e2f24, emissiveIntensity: 0.25 });
  const matGlow   = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });

  G.pParts.capeMat = matCape;
  G.pParts.obiMat = matLeaf.clone(); // Keeps equipment cloak tint compatible

  // ==================== UPPER BODY (CUTE A-LINE FAIRY BODICE) ====================
  const upperBody = new THREE.Group();
  hips.add(upperBody);
  G.pParts.upperBody = upperBody;

  // Bell-shaped inner white bodice
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.42, 16), matWhite);
  bodice.scale.set(1.05, 1, 0.88);
  bodice.position.y = 0.24;

  // Dark emerald collar yoke & golden trim
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.18, 0.17, 14), matDarkG);
  yoke.scale.set(1.06, 1, 0.9);
  yoke.position.y = 0.40;

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 18), matGold);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.47;

  // Glowing Emerald-Aether Rune Core on Chest
  const chestFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), matGold);
  chestFrame.scale.set(0.8, 1.35, 0.4);
  chestFrame.position.set(0, 0.38, 0.165);
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), matGlow.clone());
  chestCore.scale.set(0.8, 1.4, 0.5);
  chestCore.position.set(0, 0.38, 0.178);
  G.pParts.chestCore = chestCore;

  // Back Glowing Aether Gem + Leaf Ribbon Bow
  const backClasp = new THREE.Group();
  backClasp.position.set(0, 0.36, -0.17);
  const visionFrame = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 14), matGold);
  const visionGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), matGlow.clone());
  G.pParts.visionGem = visionGem;
  const leafBowL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), G.pParts.obiMat);
  leafBowL.position.set(0.08, 0, -0.01); leafBowL.rotation.z = -1.25;
  const leafBowR = leafBowL.clone(); leafBowR.position.x = -0.08; leafBowR.rotation.z = 1.25;
  backClasp.add(visionFrame, visionGem, leafBowL, leafBowR);

  // Delicate Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), matSkin);
  neck.position.y = 0.53;

  upperBody.add(bodice, yoke, collarRing, chestFrame, chestCore, backClasp, neck);

  // ==================== 4 TRANSLUCENT FLOWING PETAL CAPE WINGS (BACK) ====================
  G.pParts.capePetals = [];
  const petalConfigs = [
    { x: -0.17, y: 0.39, z: -0.14, rotY: -0.52, w: 0.24, h: 0.72, spreadZ: -0.26 },
    { x: -0.07, y: 0.40, z: -0.17, rotY: -0.18, w: 0.22, h: 0.78, spreadZ: -0.10 },
    { x:  0.07, y: 0.40, z: -0.17, rotY:  0.18, w: 0.22, h: 0.78, spreadZ:  0.10 },
    { x:  0.17, y: 0.39, z: -0.14, rotY:  0.52, w: 0.24, h: 0.72, spreadZ:  0.26 }
  ];

  petalConfigs.forEach((cfg, idx) => {
    const holder = new THREE.Group();
    holder.position.set(cfg.x, cfg.y, cfg.z);
    holder.rotation.y = cfg.rotY;

    const pivot = new THREE.Group();
    // Pointed petal-shaped plane
    const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, 1, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t = (cfg.h / 2 - py) / cfg.h; // 0 top -> 1 bottom tip
      const widthCurve = t < 0.75 ? (0.45 + t * 0.95) : ((1 - t) * 4.2);
      pos.setX(i, pos.getX(i) * Math.max(0.08, widthCurve));
      pos.setZ(i, -Math.sin(t * Math.PI) * 0.05);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, matCape);
    mesh.position.y = -cfg.h / 2;
    pivot.add(mesh);
    holder.add(pivot);
    upperBody.add(holder);
    G.pParts.capePetals.push({ pivot, cfg, idx });
  });

  // ==================== FLOWING 6-PANEL A-LINE FAIRY PETAL SKIRT ====================
  const skirtRoot = new THREE.Group();
  skirtRoot.position.y = 0.22;
  hips.add(skirtRoot);

  // Cute white ruffled bloomers / underskirt
  const underSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.34, 16), matWhite);
  underSkirt.position.y = -0.16;
  skirtRoot.add(underSkirt);

  G.pParts.skirtPanels = [];
  const panelConfigs = [
    { ang: 0,                w: 0.34, h: 0.44, rad: 0.18, tilt: 0.24, isFront: true },
    { ang: Math.PI,          w: 0.36, h: 0.48, rad: 0.19, tilt: 0.28, isBack: true },
    { ang: Math.PI * 0.66,   w: 0.34, h: 0.46, rad: 0.19, tilt: 0.32, isBack: true },
    { ang: -Math.PI * 0.66,  w: 0.34, h: 0.46, rad: 0.19, tilt: 0.32, isBack: true },
    { ang: Math.PI * 0.33,   w: 0.32, h: 0.45, rad: 0.19, tilt: 0.30, isSide: 1 },
    { ang: -Math.PI * 0.33,  w: 0.32, h: 0.45, rad: 0.19, tilt: 0.30, isSide: -1 }
  ];

  panelConfigs.forEach((cfg) => {
    const holder = new THREE.Group();
    holder.rotation.y = cfg.ang;

    const pivot = new THREE.Group();
    pivot.position.set(0, 0, cfg.rad);
    pivot.rotation.x = -cfg.tilt;

    const pGeo = new THREE.PlaneGeometry(cfg.w, cfg.h, 1, 2);
    const pos = pGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t = (cfg.h / 2 - py) / cfg.h;
      pos.setX(i, pos.getX(i) * (0.65 + t * 0.72));
      pos.setZ(i, Math.sin(t * Math.PI) * 0.035);
    }
    pGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(pGeo, matDress);
    mesh.position.y = -cfg.h / 2;
    pivot.add(mesh);

    // Little golden leaf teardrop charm at hem
    const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), matGold);
    charm.position.set(0, -cfg.h - 0.015, 0.02);
    pivot.add(charm);

    holder.add(pivot);
    skirtRoot.add(holder);
    G.pParts.skirtPanels.push({ pivot, cfg });
  });

  // ==================== EXPRESSIVE ANIME ELF HEAD + POINTED EARS + SIDE PONYTAIL ====================
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.80;
  upperBody.add(headGroup);
  G.pParts.head = headGroup;

  // Slightly larger cute anime head
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 18), matSkin);
  headMesh.scale.set(1.02, 0.98, 0.96);
  headGroup.add(headMesh);

  // Cute Anime Eyes (detailed emerald canvas texture + rosy blush)
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.42 });
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.115), eyeMat);
    eye.position.set(side * 0.105, -0.02, 0.236);
    eye.rotation.y = side * 0.26;
    headGroup.add(eye);

    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), blushMat);
    blush.scale.set(1.4, 0.75, 1);
    blush.position.set(side * 0.145, -0.072, 0.222);
    blush.rotation.y = side * 0.36;
    headGroup.add(blush);
  });

  // Pointed Elf Ears poking gracefully out the sides
  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 6), matSkin);
    ear.scale.set(0.65, 1, 0.42);
    ear.position.set(side * 0.27, -0.03, 0.01);
    ear.rotation.z = -side * 1.28;
    ear.rotation.y = -side * 0.2;
    headGroup.add(ear);
  });

  // Fluffy Silver-White Hair Base Dome
  const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.278, 20, 16), matHairSolid);
  hairDome.scale.set(1.04, 1.01, 1.03);
  hairDome.position.set(0, 0.032, -0.02);
  headGroup.add(hairDome);

  // Back Hair Bob Layer (soft gradient to mint tips)
  const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 14, 1, true), matHair);
  backHair.material.side = THREE.DoubleSide;
  backHair.position.set(0, -0.08, -0.04);
  headGroup.add(backHair);

  // Soft Swept Anime Bangs
  const bangSpecs = [
    [-0.13, 0.08, 0.21, 0.22, 0.068, 0.21],
    [-0.06, 0.09, 0.235, 0.1, 0.062, 0.22],
    [ 0.02, 0.09, 0.24, -0.05, 0.065, 0.23],
    [ 0.10, 0.085, 0.225, -0.18, 0.064, 0.22],
    [ 0.16, 0.07, 0.195, -0.28, 0.058, 0.20]
  ];
  bangSpecs.forEach(([bx, by, bz, rz, r, h]) => {
    const b = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), matHairSolid);
    b.position.set(bx, by, bz);
    b.rotation.set(Math.PI + 0.18, 0, rz);
    headGroup.add(b);
  });

  // Inward-Curling Fluffy Side Cheek Locks with Mint Tips
  [-1, 1].forEach(side => {
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.34, 8), matHair);
    lock.position.set(side * 0.23, -0.08, 0.085);
    lock.rotation.z = -side * 0.18;
    const tipCurl = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), matMint);
    tipCurl.position.set(side * 0.19, -0.24, 0.11);
    tipCurl.rotation.set(Math.PI - 0.3, 0, side * 0.55);
    headGroup.add(lock, tipCurl);
  });

  // Bouncy Cute Leaf-Sprout Ahoge on Top of Head
  const ahogePivot = new THREE.Group();
  ahogePivot.position.set(0.02, 0.29, 0.02);
  const ahogeStem = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 6), matHair);
  ahogeStem.position.set(0.03, 0.08, -0.02);
  ahogeStem.rotation.z = -0.35;
  ahogeStem.rotation.x = -0.25;
  ahogePivot.add(ahogeStem);
  headGroup.add(ahogePivot);
  G.pParts.ahoge = ahogePivot;

  // Original Golden-Emerald Leaf Hair Clip on Left Side (+X)
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0.24, 0.15, -0.05);
  crestGroup.rotation.set(0.1, 0.35, -0.45);
  const leafPin1 = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 4), matLeaf);
  leafPin1.scale.set(0.55, 1, 0.3); leafPin1.position.y = 0.08;
  const leafPin2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), matGold);
  leafPin2.scale.set(0.55, 1, 0.3); leafPin2.position.set(0.05, 0.02, 0.02); leafPin2.rotation.z = -0.5;
  const pinGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), matGlow);
  pinGem.position.set(0.02, -0.01, 0.03);
  crestGroup.add(leafPin1, leafPin2, pinGem);
  headGroup.add(crestGroup);
  G.pParts.defaultCrest = crestGroup;

  // Headgear Socket
  G.pParts.headGear = new THREE.Group();
  G.pParts.headGear.position.set(0, 0.28, 0);
  headGroup.add(G.pParts.headGear);

  // Flowing 4-Segment Side Ponytail (attached to Left Side +X with mint-emerald tip!)
  const ponyChain = [];
  let parentNode = headGroup;
  const segLengths = [0.22, 0.24, 0.22, 0.18];
  const segRadii   = [[0.072, 0.092], [0.092, 0.078], [0.078, 0.048], [0.048, 0.010]];

  for (let i = 0; i < 4; i++) {
    const joint = new THREE.Group();
    if (i === 0) {
      joint.position.set(0.24, 0.12, -0.08);
    } else {
      joint.position.set(0, -segLengths[i - 1], 0);
    }
    const [rTop, rBot] = segRadii[i];
    const h = segLengths[i];
    const segMat = i >= 2 ? matHair : matHairSolid;
    const hairSeg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 10), segMat);
    hairSeg.scale.set(1.12, 1, 0.8);
    hairSeg.position.y = -h / 2;
    joint.add(hairSeg);
    if (i === 0) joint.add(new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), matHairSolid));
    parentNode.add(joint);
    ponyChain.push(joint);
    parentNode = joint;
  }
  G.pParts.ponyChain = ponyChain;

  // ==================== ARTICULATED PETITE LEGS + FAIRY PETAL ANKLETS ====================
  function makeLeg(xPos) {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(xPos, 0, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.074, 0.34, 12), matSkin);
    thigh.position.y = -0.17;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.34, 0);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), matSkin);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.052, 0.32, 12), matSkin);
    calf.position.y = -0.16;

    // White & Gold Woodland Petal Anklet + Light Elf Sandal
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.064, 0.12, 8, 1, true), matWhite);
    cuff.material.side = THREE.DoubleSide;
    cuff.position.y = -0.26;
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 12), matGold);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = -0.32;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.065, 0.19), matWhite);
    foot.position.set(0, -0.355, 0.03);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.2), matGold);
    sole.position.set(0, -0.375, 0.03);

    kneeJoint.add(kneeCap, calf, cuff, goldBand, foot, sole);
    hipJoint.add(kneeJoint);
    return { hipJoint, kneeJoint };
  }
  const legLObj = makeLeg(0.115);
  const legRObj = makeLeg(-0.115);
  G.pParts.legL = legLObj.hipJoint;
  G.pParts.kneeL = legLObj.kneeJoint;
  G.pParts.legR = legRObj.hipJoint;
  G.pParts.kneeR = legRObj.kneeJoint;
  hips.add(G.pParts.legL, G.pParts.legR);

  // ==================== ARTICULATED ARMS + LEAF SHOULDER RUFFLES + GOLD BANGLE ====================
  function makeArm(xPos, hasBangle) {
    const shoulderJoint = new THREE.Group();
    shoulderJoint.position.set(xPos, 0.42, 0);

    // Leaf-shaped open-shoulder sleeve ruffle
    const leafCap = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.18, 7, 1, true), matLeaf);
    leafCap.material.side = THREE.DoubleSide;
    leafCap.position.y = -0.07;
    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 12), matGold);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = -0.15;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.048, 0.24, 10), matSkin);
    upperArm.position.y = -0.13;
    shoulderJoint.add(leafCap, goldTrim, upperArm);

    const elbowJoint = new THREE.Group();
    elbowJoint.position.set(0, -0.24, 0);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), matSkin);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.24, 10), matSkin);
    forearm.position.y = -0.12;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), matSkin);
    hand.position.y = -0.26;
    elbowJoint.add(elbowCap, forearm, hand);

    if (hasBangle) {
      const bangle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.06, 12, 1, true), matGold);
      bangle.material.side = THREE.DoubleSide;
      bangle.position.y = -0.18;
      elbowJoint.add(bangle);
    }

    shoulderJoint.add(elbowJoint);
    return { shoulderJoint, elbowJoint };
  }
  const armLObj = makeArm(0.245, false);
  const armRObj = makeArm(-0.245, true); // Gold fairy bangle on right wrist
  G.pParts.armL = armLObj.shoulderJoint;
  G.pParts.elbowL = armLObj.elbowJoint;
  G.pParts.armR = armRObj.shoulderJoint;
  G.pParts.elbowR = armRObj.elbowJoint;
  upperBody.add(G.pParts.armL, G.pParts.armR);

  // Right Hand Weapon & Element Orb Socket
  G.pParts.handR = new THREE.Group();
  G.pParts.handR.position.set(-0.02, -0.26, 0.04);
  G.pParts.elbowR.add(G.pParts.handR);

  G.pParts.swordGroup = new THREE.Group();
  G.pParts.handR.add(G.pParts.swordGroup);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(-0.06, -0.02, 0.22);
  const orbCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  const orbRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  const orbRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 8, 20), new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 }));
  orbRing2.rotation.x = Math.PI / 2;
  orbGroup.add(orbCore, orbRing1, orbRing2);
  orbGroup.visible = false;
  G.pParts.handR.add(orbGroup);

  G.pParts.orbGroup = orbGroup;
  G.pParts.orbCore = orbCore;
  G.pParts.orbRing1 = orbRing1;
  G.pParts.orbRing2 = orbRing2;
  G.pParts.phys = { prevYaw: Math.PI, swayZ: 0, flowBack: 0, runBlend: 0, bank: 0 };

  G.scene.add(G.player);
  refreshPlayerAppearance();
}

function refreshPlayerAppearance() {
  // 1. Fantasy Leaf-Crystal Blade (scaled proportionally to the elf hero)
  while (G.pParts.swordGroup.children.length) {
    G.pParts.swordGroup.remove(G.pParts.swordGroup.children[0]);
  }
  const w = ITEMS[state.equip.weapon] || ITEMS.w_iron;
  const upg = state.upgrades[w.id] || 0;
  const bladeLen = (w.len || 1.35) * 0.92;

  const hiltMat = new THREE.MeshPhongMaterial({ color: 0x064e3b, shininess: 35 });
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), goldMat);
  pommel.position.z = -0.18;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.28, 8), hiltMat);
  grip.rotation.x = Math.PI / 2; grip.position.z = -0.02;

  // Leaf-winged Golden Crossguard
  const guardL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), goldMat);
  guardL.position.set(0.07, 0, 0.14); guardL.rotation.z = -1.25;
  const guardR = guardL.clone(); guardR.position.x = -0.07; guardR.rotation.z = 1.25;
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  guardGem.position.z = 0.14;

  const glowColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : upg >= 3 ? 0x38bdf8 : (w.id === "w_iron" ? 0x6ee7b7 : w.color);
  const bladeMat = new THREE.MeshPhongMaterial({
    color: w.id === "w_iron" ? 0xecfdf5 : w.color,
    specular: 0xffffff, shininess: 130,
    emissive: glowColor,
    emissiveIntensity: upg >= 3 ? Math.min(0.85, 0.24 + upg * 0.065) : 0.18
  });

  const mainLen = bladeLen * 0.78;
  const tipLen = bladeLen * 0.25;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.095, mainLen), bladeMat);
  blade.position.z = 0.15 + mainLen / 2;
  const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, mainLen * 0.92), new THREE.MeshBasicMaterial({ color: glowColor }));
  edgeGlow.position.z = 0.15 + mainLen / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, tipLen, 4), bladeMat);
  tip.scale.set(0.35, 1, 1);
  tip.rotation.x = Math.PI / 2; tip.rotation.y = Math.PI / 4;
  tip.position.z = 0.15 + mainLen + tipLen / 2;

  G.pParts.swordGroup.add(pommel, grip, guardL, guardR, guardGem, blade, edgeGlow, tip);

  if (upg >= 5) {
    const auraColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : 0x38bdf8;
    const aura = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.14, bladeLen + 0.05),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.28 })
    );
    aura.position.z = 0.15 + bladeLen / 2;
    G.pParts.swordGroup.add(aura);
  }

  // 2. Headgear
  while (G.pParts.headGear.children.length) {
    G.pParts.headGear.remove(G.pParts.headGear.children[0]);
  }
  const h = ITEMS[state.equip.head] || ITEMS.h_none;
  G.pParts.defaultCrest.visible = (h.id === "h_none");

  if (h.id === "h_band") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.03, 8, 18), new THREE.MeshPhongMaterial({ color: h.color }));
    band.rotation.x = Math.PI / 2; band.position.y = -0.15;
    G.pParts.headGear.add(band);
  } else if (h.id === "h_crown") {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.15, 6), goldMat);
    crown.position.y = 0.06;
    G.pParts.headGear.add(crown);
  } else if (h.id === "h_knight") {
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 16), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    tiara.rotation.x = Math.PI / 2; tiara.position.y = -0.05;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    hornL.position.set(0.22, 0.1, 0); hornL.rotation.z = -0.45;
    const hornR = hornL.clone(); hornR.position.x = -0.22; hornR.rotation.z = 0.45;
    G.pParts.headGear.add(tiara, hornL, hornR);
  }

  // 3. Cloak Equipment Tint on Back Leaf Ribbon & Petal Cape
  const c = ITEMS[state.equip.cloak] || ITEMS.c_none;
  G.pParts.obiMat.color.setHex(c.id === "c_none" ? 0x15803d : c.color);
  G.pParts.capeMat.color.setHex(c.id === "c_none" ? 0xffffff : c.color);

  // 4. Active Weapon Mode
  const useElem = state.slot === "elem" && state.element;
  G.pParts.swordGroup.visible = !useElem;
  G.pParts.orbGroup.visible = !!useElem;
  if (useElem) {
    const ec = ELEMENTS[state.element].color;
    G.pParts.orbCore.material.color.setHex(ec);
    G.pParts.orbRing2.material.color.setHex(ec);
  }
}

// ==================== INPUTS: JOYSTICK + LOCKED OTS SWIPE AIM ====================
function setupInputs() {
  if (!G.cam) initCameraState();

  const joy = document.getElementById("joy-zone");
  const knob = document.getElementById("joy-knob");
  let joyId = null;

  function updateJoy(cx, cy) {
    const r = joy.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2);
    const dy = cy - (r.top + r.height / 2);
    const maxR = r.width * 0.42;
    const dist = Math.min(Math.hypot(dx, dy), maxR);
    const ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px))`;
    G.joyVec.x = (Math.cos(ang) * dist) / maxR;
    G.joyVec.y = (Math.sin(ang) * dist) / maxR;
  }

  joy.addEventListener("pointerdown", e => {
    joyId = e.pointerId;
    joy.setPointerCapture(joyId);
    updateJoy(e.clientX, e.clientY);
    SFX.init();
  });
  joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY); });
  const endJoy = e => {
    if (e.pointerId === joyId) {
      joyId = null; G.joyVec.x = 0; G.joyVec.y = 0;
      knob.style.transform = "translate(-50%,-50%)";
    }
  };
  joy.addEventListener("pointerup", endJoy);
  joy.addEventListener("pointercancel", endJoy);

  const cv = document.getElementById("game-canvas");
  let camId = null, lastX = 0, lastY = 0;

  cv.addEventListener("pointerdown", e => {
    if (e.pointerId === joyId || camId !== null) return;
    SFX.init();
    camId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    G.cam.dragging = true;
    G.cam.velYaw = 0;
    G.cam.velPitch = 0;
  });

  window.addEventListener("pointermove", e => {
    if (e.pointerId !== camId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    const dYaw = -dx * 0.0062;
    const dPitch = dy * 0.0044;
    G.cam.targetYaw += dYaw;
    G.cam.targetPitch = Math.max(-0.22, Math.min(0.56, G.cam.targetPitch + dPitch));
    G.cam.velYaw = dYaw * 12;
    G.cam.velPitch = dPitch * 8;
  });

  const endCam = e => {
    if (e.pointerId !== camId) return;
    camId = null;
    G.cam.dragging = false;
  };
  window.addEventListener("pointerup", endCam);
  window.addEventListener("pointercancel", endCam);

  // Prevent Safari Double-Tap Zoom & Instant Combat Touch
  document.addEventListener("gesturestart", e => e.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", e => e.preventDefault(), { passive: false });
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });
  document.querySelectorAll(".atk-btn, .dash-btn, .skill-btn, .slot-btn").forEach(btn => {
    btn.addEventListener("touchstart", e => {
      e.preventDefault();
      btn.click();
    }, { passive: false });
  });

  window.addEventListener("keydown", e => {
    G.keys[e.code] = true;
    if (e.code === "Space") doAttack();
    if (e.code === "ShiftLeft") doDash();
  });
  window.addEventListener("keyup", e => { G.keys[e.code] = false; });
}

// ==================== LOCKED OVER-THE-SHOULDER (OTS) CAMERA ====================
function updateOTSCamera(dt, moving) {
  const cam = G.cam;
  if (!cam) return;

  if (G.atkAnim > cam.prevAtkAnim && G.atkType === 3) {
    cam.shake = 0.1;
  }
  cam.prevAtkAnim = G.atkAnim;
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 0.85);

  if (!cam.dragging && (Math.abs(cam.velYaw) > 0.001 || Math.abs(cam.velPitch) > 0.001)) {
    cam.targetYaw += cam.velYaw * dt;
    cam.targetPitch = Math.max(-0.22, Math.min(0.56, cam.targetPitch + cam.velPitch * dt));
    const decay = Math.exp(-11 * dt);
    cam.velYaw *= decay;
    cam.velPitch *= decay;
  }

  const rotSmooth = 1 - Math.exp(-18 * dt);
  cam.yaw += (cam.targetYaw - cam.yaw) * rotSmooth;
  cam.pitch += (cam.targetPitch - cam.pitch) * rotSmooth;

  const targetDist = cam.baseDist + (G.dashTimer > 0 ? 0.55 : moving ? 0.16 : 0);
  cam.dist += (targetDist - cam.dist) * (1 - Math.exp(-10 * dt));

  G.camYaw = cam.yaw;
  G.camPitch = cam.pitch;

  // Responsive Right-Shoulder Offset (places petite hero cleanly in left-third)
  const rightX = Math.cos(cam.yaw);
  const rightZ = -Math.sin(cam.yaw);
  const halfH = cam.dist * Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5));
  const halfW = halfH * G.camera.aspect;
  const shoulderOffset = Math.min(1.25, halfW * 0.40);

  const desiredLook = new THREE.Vector3(
    G.player.position.x + rightX * shoulderOffset,
    G.player.position.y + 1.16,
    G.player.position.z + rightZ * shoulderOffset
  );

  if (cam.lookPos.distanceTo(desiredLook) > 10) {
    cam.lookPos.copy(desiredLook);
  } else {
    cam.lookPos.lerp(desiredLook, 1 - Math.exp(-15 * dt));
  }

  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  let effDist = cam.dist;
  let cy = cam.lookPos.y + sinP * effDist;

  if (cy < 0.50) {
    if (sinP < -0.02) {
      const maxDist = (cam.lookPos.y - 0.50) / (-sinP);
      effDist = Math.max(1.8, Math.min(effDist, maxDist));
    }
    cy = 0.50;
  }

  let cx = cam.lookPos.x + Math.sin(cam.yaw) * cosP * effDist;
  let cz = cam.lookPos.z + Math.cos(cam.yaw) * cosP * effDist;

  if (cam.shake > 0.001) {
    cx += (Math.random() - 0.5) * cam.shake;
    cy += (Math.random() - 0.5) * cam.shake;
    cz += (Math.random() - 0.5) * cam.shake;
  }

  G.camera.position.set(cx, cy, cz);
  G.camera.lookAt(cam.lookPos);

  const desiredFov = G.dashTimer > 0 ? 60 : moving ? 55 : 52;
  cam.fov += (desiredFov - cam.fov) * (1 - Math.exp(-8 * dt));
  if (Math.abs(G.camera.fov - cam.fov) > 0.05) {
    G.camera.fov = cam.fov;
    G.camera.updateProjectionMatrix();
  }
}

// ==================== HUMAN-LIKE 3D LOCOMOTION & SECONDARY PHYSICS ====================
function calcLegStride(phase, blend) {
  const s = Math.sin(phase);
  const thighX = (s > 0 ? -s * 0.84 : -s * 0.62) * blend;
  const swingBend = Math.pow(Math.max(0, Math.cos(phase + 0.18)), 1.25) * 1.26;
  const stanceCushion = Math.max(0, -Math.cos(phase)) * 0.22;
  const kneeX = (0.1 + swingBend + stanceCushion) * blend;
  return { thighX, kneeX };
}

function updatePlayer(dt) {
  let ix = G.joyVec.x, iy = G.joyVec.y;
  if (G.keys.KeyW || G.keys.ArrowUp) iy -= 1;
  if (G.keys.KeyS || G.keys.ArrowDown) iy += 1;
  if (G.keys.KeyA || G.keys.ArrowLeft) ix -= 1;
  if (G.keys.KeyD || G.keys.ArrowRight) ix += 1;
  const mag = Math.hypot(ix, iy);
  const moving = mag > 0.08;
  const moveStrength = moving ? Math.min(1, mag) : 0;

  const fwdX = -Math.sin(G.camYaw), fwdZ = -Math.cos(G.camYaw);
  const rightX = Math.cos(G.camYaw), rightZ = -Math.sin(G.camYaw);

  if (G.dashTimer > 0) {
    G.dashTimer -= dt;
    G.player.position.x += Math.sin(G.player.rotation.y) * 24 * dt;
    G.player.position.z += Math.cos(G.player.rotation.y) * 24 * dt;
  } else if (moving) {
    const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
    const mx = fwdX * (-ny) + rightX * nx;
    const mz = fwdZ * (-ny) + rightZ * nx;
    const speed = 10.4 * (0.45 + 0.55 * moveStrength);
    G.player.position.x += mx * speed * dt;
    G.player.position.z += mz * speed * dt;

    // 360° Natural Turn-to-Run
    if (G.atkAnim <= 0) {
      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - G.player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      G.player.rotation.y += diff * (1 - Math.exp(-13 * dt));
    }
  }

  G.player.position.x = Math.max(-22, Math.min(72, G.player.position.x));
  G.player.position.z = Math.max(-34, Math.min(34, G.player.position.z));

  const t = performance.now() * 0.001;
  const phys = G.pParts.phys;

  let yawDelta = G.player.rotation.y - phys.prevYaw;
  while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
  while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
  phys.prevYaw = G.player.rotation.y;

  const turnSpeed = dt > 0.001 ? yawDelta / dt : 0;
  const targetBank = (moving && G.atkAnim <= 0) ? Math.max(-0.24, Math.min(0.24, -turnSpeed * 0.038)) : 0;
  phys.bank += (targetBank - phys.bank) * (1 - Math.exp(-10 * dt));

  const targetRunBlend = (moving && G.atkAnim <= 0 && G.dashTimer <= 0) ? moveStrength : 0;
  phys.runBlend += (targetRunBlend - phys.runBlend) * (1 - Math.exp(-11 * dt));

  const targetFlow = G.dashTimer > 0 ? 1.55 : phys.runBlend;
  phys.flowBack += (targetFlow - phys.flowBack) * (1 - Math.exp(-8.5 * dt));

  const targetSway = Math.max(-0.7, Math.min(0.7, -yawDelta * 5.2));
  phys.swayZ += (targetSway - phys.swayZ) * (1 - Math.exp(-9 * dt));

  // Aura & Buff Visuals
  const buffed = G.swordBuffTimer > 0;
  G.pParts.groundRune.rotation.z += dt * (buffed ? 2.4 : 0.7);
  G.pParts.groundRune.material.color.setHex(buffed ? 0xfacc15 : 0x4ade80);
  G.pParts.groundRune.material.opacity = buffed ? 0.62 : 0.28;
  G.pParts.chestCore.material.color.setHex(buffed ? 0xfacc15 : 0x6ee7b7);
  G.pParts.visionGem.material.color.setHex(buffed ? 0xfacc15 : 0x6ee7b7);

  G.pParts.auraMotes.forEach((m, i) => {
    const ang = t * (buffed ? 3.0 : 1.2) + (i * Math.PI) / 2;
    const rad = buffed ? 0.95 : 0.78;
    m.position.set(Math.cos(ang) * rad, 0.72 + Math.sin(t * 2.4 + i) * 0.35, Math.sin(ang) * rad);
    m.rotation.y += dt * 2.8;
  });

  if (G.pParts.orbGroup.visible) {
    G.pParts.orbCore.rotation.y += dt * 2.6;
    G.pParts.orbRing1.rotation.z += dt * 3.5;
    G.pParts.orbRing1.rotation.x += dt * 1.4;
    G.pParts.orbRing2.rotation.y -= dt * 3.0;
  }

  // ==================== FULL-BODY ARTICULATED ANIMATION ====================
  let legPhase = 0;
  if (G.atkAnim > 0) {
    G.atkAnim -= dt;
    const p = 1 - Math.max(0, G.atkAnim / (G.atkType === 3 ? 0.34 : 0.24));
    G.pParts.body.position.y = -0.04;
    G.pParts.body.rotation.z *= 0.8;
    G.pParts.hips.position.x = 0;
    G.pParts.hips.rotation.set(0.05, 0, 0);
    G.pParts.legL.rotation.x = -0.26; G.pParts.kneeL.rotation.x = 0.32;
    G.pParts.legR.rotation.x = 0.22;  G.pParts.kneeR.rotation.x = 0.26;
    G.pParts.head.rotation.set(-0.08, 0, 0);
    G.pParts.elbowL.rotation.x = -0.7;
    G.pParts.elbowR.rotation.x = -0.2;
    G.pParts.swordGroup.rotation.set(0, 0, 0);

    if (G.atkType === 1) {
      G.pParts.upperBody.rotation.set(0.14, -0.58 + p * 1.2, 0);
      G.pParts.armR.rotation.set(-1.25, -1.05 + p * 2.25, -0.32);
      G.pParts.armL.rotation.set(0.35, 0, 0.45);
    } else if (G.atkType === 2) {
      G.pParts.upperBody.rotation.set(0.1, 0.58 - p * 1.2, 0);
      G.pParts.armR.rotation.set(-0.85 - p * 0.55, 1.05 - p * 2.25, -0.28);
      G.pParts.armL.rotation.set(-0.26, 0, 0.42);
    } else {
      G.pParts.upperBody.rotation.set(-0.22 + p * 0.54, 0, 0);
      G.pParts.armR.rotation.set(-2.5 + p * 2.9, 0.05, -0.15);
      G.pParts.armL.rotation.set(-1.05 + p * 1.45, 0, 0.32);
    }
  } else if (G.dashTimer > 0) {
    // Nimble Fairy-Glide Dash Pose
    G.pParts.body.position.y = 0.12;
    G.pParts.body.rotation.z = phys.bank * 0.6;
    G.pParts.hips.position.x = 0;
    G.pParts.hips.rotation.set(0.12, 0, 0);
    G.pParts.upperBody.rotation.set(0.38, 0, 0);
    G.pParts.head.rotation.set(-0.32, 0, 0);
    G.pParts.legL.rotation.x = -0.52; G.pParts.kneeL.rotation.x = 0.85;
    G.pParts.legR.rotation.x = 0.66;  G.pParts.kneeR.rotation.x = 0.95;
    G.pParts.armL.rotation.set(0.65, 0, 0.68); G.pParts.elbowL.rotation.x = -0.25;
    G.pParts.armR.rotation.set(0.75, 0, -0.62); G.pParts.elbowR.rotation.x = -0.25;
    G.pParts.swordGroup.rotation.set(1.9, -0.2, 0);
  } else {
    const b = phys.runBlend;
    const iB = 1 - b;
    const breath = Math.sin(t * 2.4);

    if (b > 0.02) {
      // Slightly livelier cadence for petite anime runner
      G.runCycle += dt * (9.2 + b * 4.2);
    }
    legPhase = Math.sin(G.runCycle);
    const lStride = calcLegStride(G.runCycle, b);
    const rStride = calcLegStride(G.runCycle + Math.PI, b);

    const runBob = (Math.abs(Math.sin(G.runCycle)) * 0.105 - 0.04) * b;
    G.pParts.body.position.y = breath * 0.016 * iB + runBob;
    G.pParts.body.rotation.z = phys.bank;

    G.pParts.hips.position.x = legPhase * 0.042 * b;
    G.pParts.hips.rotation.set(0.06 * b, -legPhase * 0.18 * b, legPhase * 0.07 * b);

    G.pParts.upperBody.rotation.set(
      (0.02 + breath * 0.015) * iB + (0.21 + Math.abs(legPhase) * 0.04) * b,
      (-0.08) * iB + (legPhase * 0.26) * b,
      phys.bank * 0.35 - legPhase * 0.04 * b
    );

    G.pParts.head.rotation.set(
      (-0.02 * breath) * iB - 0.18 * b,
      0.06 * iB - (legPhase * 0.12) * b,
      -phys.bank * 0.55
    );

    G.pParts.legL.rotation.x = (-0.03) * iB + lStride.thighX;
    G.pParts.kneeL.rotation.x = 0.05 * iB + lStride.kneeX;
    G.pParts.legR.rotation.x = (0.03) * iB + rStride.thighX;
    G.pParts.kneeR.rotation.x = 0.05 * iB + rStride.kneeX;

    // Cute lively anime arms (gentle open-arm idle + energetic bent-elbow sprint)
    const armLSwing = legPhase * 0.68;
    G.pParts.armL.rotation.set(
      (-0.05 + breath * 0.03) * iB + (0.12 + armLSwing) * b,
      0,
      0.34 * iB + 0.42 * b
    );
    G.pParts.elbowL.rotation.x = (-0.18) * iB + (-0.78 + Math.min(0, armLSwing) * 0.4) * b;

    G.pParts.armR.rotation.set(
      (-0.12 + breath * 0.03) * iB + (0.52 - legPhase * 0.18) * b,
      0.06 * iB,
      -0.34 * iB + -0.46 * b
    );
    G.pParts.elbowR.rotation.x = (-0.26) * iB + (-0.36 - Math.max(0, legPhase) * 0.15) * b;
    G.pParts.swordGroup.rotation.set(
      0.22 * iB + 2.0 * b,
      -0.16 * iB - 0.18 * b,
      0
    );
  }

  // ==================== SECONDARY FLOWING PHYSICS (SIDE PONYTAIL, AHOGE, PETAL CAPE, SKIRT) ====================
  const wind = Math.sin(t * 2.5) * 0.05 + Math.cos(t * 1.6) * 0.03;
  const runWave = phys.flowBack > 0.1 ? Math.sin(G.runCycle * 2) * 0.095 * phys.flowBack : 0;

  // Bouncy Ahoge sprout
  if (G.pParts.ahoge) {
    G.pParts.ahoge.rotation.x = phys.flowBack * 0.25 + runWave * 0.8 + wind;
    G.pParts.ahoge.rotation.z = phys.swayZ * 0.4 + Math.sin(t * 4.5) * 0.06;
  }

  // Side Ponytail flowing softly outward-left & back
  G.pParts.ponyChain.forEach((joint, i) => {
    const wave = Math.sin(t * (3.4 + phys.flowBack * 6.5) - i * 0.85);
    if (i === 0) {
      joint.rotation.x = 0.18 + phys.flowBack * 0.56 + runWave + wind * 0.6;
      joint.rotation.z = 0.28 + phys.swayZ * 0.5 + wave * (0.04 + phys.flowBack * 0.05);
    } else {
      joint.rotation.x = 0.05 + phys.flowBack * (0.14 - i * 0.02) + wave * (0.045 + phys.flowBack * 0.09);
      joint.rotation.z = -0.06 + phys.swayZ * (0.35 + i * 0.14) + Math.cos(t * 4.5 - i) * (0.04 + phys.flowBack * 0.07);
    }
  });

  // 4 Translucent Fairy Petal Cape Tails fluttering behind back
  G.pParts.capePetals.forEach(({ pivot, cfg, idx }) => {
    const flutter = Math.sin(t * (3.6 + phys.flowBack * 7.5) + idx * 1.1) * (0.04 + phys.flowBack * 0.11);
    pivot.rotation.x = 0.24 + phys.flowBack * 0.65 + runWave * 0.7 + flutter + wind;
    pivot.rotation.z = cfg.spreadZ * (1 + phys.flowBack * 0.45) + phys.swayZ * 0.35;
  });

  // 6-Panel Fairy Dress Skirt Flutter
  G.pParts.skirtPanels.forEach(({ pivot, cfg }) => {
    const flutter = Math.sin(t * (3.6 + phys.flowBack * 7) + cfg.ang * 2) * (0.025 + phys.flowBack * 0.065);
    let lift = cfg.tilt;
    if (cfg.isBack) {
      lift += phys.flowBack * 0.38 + Math.abs(legPhase) * 0.15 * phys.runBlend + flutter + wind;
      pivot.rotation.z = phys.swayZ * 0.28;
    } else if (cfg.isSide) {
      const sideKick = cfg.isSide > 0 ? Math.max(0, legPhase) : Math.max(0, -legPhase);
      lift += phys.flowBack * 0.24 + sideKick * 0.20 * phys.runBlend + flutter;
      pivot.rotation.z = phys.swayZ * 0.22;
    } else if (cfg.isFront) {
      lift += Math.abs(legPhase) * 0.25 * phys.runBlend + phys.flowBack * 0.10 + flutter * 0.5;
    }
    pivot.rotation.x = -lift;
  });

  // Update Locked Over-The-Shoulder Camera
  updateOTSCamera(dt, moving);
}
