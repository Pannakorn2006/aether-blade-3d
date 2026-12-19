// ==================== STYLIZED ANIME SAMURAI HERO + GENSHIN-STYLE MMORPG CAMERA ====================
function makeKimonoPatternTex(baseHex, accentHex) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(1, "#0b1126");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.72)";
  ctx.lineWidth = 3;
  const swirls = [
    [52, 70, 22], [185, 92, 26], [115, 148, 24],
    [45, 195, 20], [202, 186, 22], [130, 52, 18]
  ];
  swirls.forEach(([x, y, r]) => {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(x, y, r - k * 6, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - r - 10, y + 4);
    ctx.quadraticCurveTo(x, y - 8, x + r + 10, y + 4);
    ctx.stroke();
  });

  ctx.fillStyle = accentHex;
  [[78, 122], [174, 146], [92, 214], [190, 52]].forEach(([cx, cy]) => {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 226, 256, 6);
  ctx.fillStyle = "#bae6fd";
  ctx.fillRect(0, 236, 256, 12);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 250, 256, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeSleeveTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#1e2952";
  ctx.fillRect(0, 92, 128, 22);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 88, 128, 4);
  ctx.fillRect(0, 114, 128, 5);
  ctx.fillStyle = "#eab308";
  ctx.beginPath(); ctx.arc(64, 103, 6, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function initCameraState() {
  G.cam = {
    yaw: 0,
    pitch: 0.24,        // Eye-level Genshin exploration angle
    dist: 6.8,          // Ideal hero framing distance
    targetYaw: 0,
    targetPitch: 0.24,
    targetDist: 6.8,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    idleTimer: 0,
    lookPos: new THREE.Vector3(0, 1.4, 4.2),
    fov: 55,
    shake: 0,
    prevAtkAnim: 0
  };
  G.camYaw = G.cam.yaw;
  G.camPitch = G.cam.pitch;
}

function buildPlayer() {
  initCameraState();

  G.player = new THREE.Group();
  G.player.add(makeBlobShadow(0.76));

  // Soft Cryo / Aether Ground Ring + Floating Petals/Motes
  const auraGroup = new THREE.Group();
  const groundRune = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.78, 28),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  groundRune.rotation.x = -Math.PI / 2;
  groundRune.position.y = 0.04;
  auraGroup.add(groundRune);

  const auraMotes = [];
  for (let i = 0; i < 4; i++) {
    const mote = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xbae6fd : 0xf9a8d4, transparent: true, opacity: 0.8 })
    );
    auraGroup.add(mote);
    auraMotes.push(mote);
  }
  G.player.add(auraGroup);
  G.pParts.auraGroup = auraGroup;
  G.pParts.groundRune = groundRune;
  G.pParts.auraMotes = auraMotes;

  const body = new THREE.Group();
  G.player.add(body);
  G.pParts.body = body;

  const skirtTex  = makeKimonoPatternTex("#1e2756", "#eab308");
  const sleeveTex = makeSleeveTex();

  const matSkin   = new THREE.MeshLambertMaterial({ color: 0xffe4d0, emissive: 0x2a1a14, emissiveIntensity: 0.22 });
  const matHair   = new THREE.MeshPhongMaterial({ color: 0xd8e6f8, emissive: 0x1e2d4a, emissiveIntensity: 0.28, specular: 0xffffff, shininess: 85 });
  const matIce    = new THREE.MeshLambertMaterial({ color: 0x9ec5e8, emissive: 0x16293d, emissiveIntensity: 0.2 });
  const matNavy   = new THREE.MeshLambertMaterial({ color: 0x1c254d, emissive: 0x0a0e24, emissiveIntensity: 0.25 });
  const matWhite  = new THREE.MeshLambertMaterial({ color: 0xf8fafc, emissive: 0x202938, emissiveIntensity: 0.18 });
  const matGold   = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });
  const matBlack  = new THREE.MeshPhongMaterial({ color: 0x181c2c, specular: 0x64748b, shininess: 60 });
  const matPink   = new THREE.MeshLambertMaterial({ color: 0xf472b6, emissive: 0x4a1230, emissiveIntensity: 0.35 });
  const matSkirt  = new THREE.MeshLambertMaterial({ map: skirtTex, side: THREE.DoubleSide, emissive: 0x0e1330, emissiveIntensity: 0.22 });
  const matSleeve = new THREE.MeshLambertMaterial({ map: sleeveTex, side: THREE.DoubleSide, emissive: 0x151d30, emissiveIntensity: 0.18 });
  const matGlow   = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  G.pParts.skirtMat = matSkirt;
  G.pParts.obiMat = matNavy.clone();

  // ==================== UPPER BODY ====================
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.94;
  body.add(upperBody);
  G.pParts.upperBody = upperBody;

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.24, 14), matNavy);
  waist.scale.set(1.12, 1, 0.82);
  waist.position.y = 0.12;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.185, 0.38, 14), matNavy);
  torso.scale.set(1.15, 1, 0.84);
  torso.position.y = 0.42;

  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.2, 0.3, 14), matBlack);
  cuirass.scale.set(1.16, 1, 0.88);
  cuirass.position.y = 0.43;

  const goldRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 8, 18), matGold);
  goldRibbon.rotation.x = Math.PI / 2;
  goldRibbon.scale.set(1.14, 0.88, 1);
  goldRibbon.position.y = 0.24;

  const capelet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.28, 16, 1, true), matIce);
  capelet.material.side = THREE.DoubleSide;
  capelet.scale.set(1.12, 1, 0.92);
  capelet.position.y = 0.56;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.11, 14), matWhite);
  collar.position.y = 0.68;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 16), matGold);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 0.65;

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), matGlow.clone());
  chestCore.position.set(0, 0.5, 0.22);
  G.pParts.chestCore = chestCore;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12), matSkin);
  neck.position.y = 0.76;

  upperBody.add(waist, torso, cuirass, goldRibbon, capelet, collar, collarTrim, chestCore, neck);

  // ==================== BACK OBI BOW + RIBBONS + TASSELS ====================
  const obiGroup = new THREE.Group();
  obiGroup.position.set(0, 0.22, -0.2);
  upperBody.add(obiGroup);

  const obiKnot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), G.pParts.obiMat);
  obiKnot.scale.set(1.1, 1, 0.8);
  const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), G.pParts.obiMat);
  bowL.scale.set(1.25, 0.85, 0.55); bowL.position.set(0.18, 0.02, -0.02); bowL.rotation.z = -0.25;
  const bowR = bowL.clone(); bowR.position.x = -0.18; bowR.rotation.z = 0.25;

  const visionFrame = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 16), matGold);
  visionFrame.position.set(0, 0.02, -0.09);
  const visionGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), matGlow.clone());
  visionGem.position.set(0, 0.02, -0.09);
  G.pParts.visionGem = visionGem;
  obiGroup.add(obiKnot, bowL, bowR, visionFrame, visionGem);

  G.pParts.ribbons = [];
  [-1, 1].forEach((side) => {
    const rTop = new THREE.Group();
    rTop.position.set(side * 0.14, -0.04, -0.05);
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.025), G.pParts.obiMat);
    seg1.position.y = -0.17;
    rTop.add(seg1);

    const rBot = new THREE.Group();
    rBot.position.set(0, -0.34, 0);
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.022), matWhite);
    seg2.position.y = -0.16;
    const tipGold = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.05, 0.025), matGold);
    tipGold.position.y = -0.31;
    rBot.add(seg2, tipGold);
    rTop.add(rBot);
    obiGroup.add(rTop);
    G.pParts.ribbons.push({ top: rTop, bot: rBot, side });
  });

  G.pParts.tassels = [];
  [-0.12, 0.16].forEach((tx, idx) => {
    const tPivot = new THREE.Group();
    tPivot.position.set(tx, -0.06, -0.09);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), matPink);
    cord.position.y = -0.12;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), matGold);
    knot.position.y = -0.24;
    const fringe = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 8), matPink);
    fringe.position.y = -0.33;
    tPivot.add(cord, knot, fringe);
    obiGroup.add(tPivot);
    G.pParts.tassels.push({ pivot: tPivot, phase: idx * 1.4 });
  });

  // ==================== 6-PANEL PLEATED BATTLE SKIRT ====================
  const skirtRoot = new THREE.Group();
  skirtRoot.position.y = 0.08;
  upperBody.add(skirtRoot);

  const innerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.56, 16, 1, true), matNavy);
  innerSkirt.material.side = THREE.DoubleSide;
  innerSkirt.position.y = -0.28;
  skirtRoot.add(innerSkirt);

  G.pParts.skirtPanels = [];
  const panelConfigs = [
    { name: "backC",  ang: Math.PI,          w: 0.44, h: 0.68, rad: 0.22, tilt: 0.22, isBack: true },
    { name: "backL",  ang: Math.PI * 0.68,   w: 0.42, h: 0.72, rad: 0.23, tilt: 0.34, isBack: true },
    { name: "backR",  ang: -Math.PI * 0.68,  w: 0.42, h: 0.72, rad: 0.23, tilt: 0.34, isBack: true },
    { name: "sideL",  ang: Math.PI * 0.38,   w: 0.36, h: 0.68, rad: 0.23, tilt: 0.32, isSide: 1 },
    { name: "sideR",  ang: -Math.PI * 0.38,  w: 0.36, h: 0.68, rad: 0.23, tilt: 0.32, isSide: -1 },
    { name: "frontC", ang: 0,                w: 0.38, h: 0.58, rad: 0.21, tilt: 0.16, isFront: true }
  ];

  panelConfigs.forEach((cfg) => {
    const holder = new THREE.Group();
    holder.rotation.y = cfg.ang;

    const pivot = new THREE.Group();
    pivot.position.set(0, 0.02, cfg.rad);
    pivot.rotation.x = -cfg.tilt;

    const pGeo = new THREE.PlaneGeometry(cfg.w, cfg.h, 1, 2);
    const pos = pGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t = (cfg.h / 2 - py) / cfg.h;
      pos.setX(i, pos.getX(i) * (0.72 + t * 0.62));
      pos.setZ(i, Math.sin(t * Math.PI) * 0.04);
    }
    pGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(pGeo, matSkirt);
    mesh.position.y = -cfg.h / 2;
    pivot.add(mesh);

    if (cfg.isSide) {
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.03), matBlack);
      tasset.position.set(0, -0.18, 0.03);
      const tBorder = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.035), matGold);
      tBorder.position.set(0, -0.31, 0.032);
      pivot.add(tasset, tBorder);
    }

    holder.add(pivot);
    skirtRoot.add(holder);
    G.pParts.skirtPanels.push({ pivot, cfg });
  });

  // ==================== ANIME HEAD + 4-SEGMENT FLOWING PONYTAIL ====================
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.02;
  upperBody.add(headGroup);
  G.pParts.head = headGroup;

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), matSkin);
  headMesh.scale.set(0.96, 1.04, 0.94);
  headGroup.add(headMesh);

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-1, 1].forEach(side => {
    const eBg = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.068), eyeWhiteMat);
    eBg.position.set(side * 0.085, -0.015, 0.212); eBg.rotation.y = side * 0.22;
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), irisMat);
    iris.position.set(side * 0.085, -0.016, 0.215); iris.rotation.y = side * 0.22;
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.014, 0.01), pupilMat);
    lash.position.set(side * 0.085, 0.022, 0.216); lash.rotation.y = side * 0.22;
    headGroup.add(eBg, iris, lash);
  });

  const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.252, 18, 14), matHair);
  hairDome.scale.set(1.0, 1.02, 1.02);
  hairDome.position.set(0, 0.025, -0.02);
  headGroup.add(hairDome);

  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 5), matHair);
    bang.position.set(i * 0.055, 0.07, 0.21 - Math.abs(i) * 0.018);
    bang.rotation.x = Math.PI + 0.14;
    headGroup.add(bang);
  }

  [-1, 1].forEach(side => {
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.34, 8), matHair);
    lock.position.set(side * 0.21, -0.1, 0.08);
    lock.rotation.z = side * 0.1;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 6, 10), matPink);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(side * 0.22, -0.2, 0.08);
    headGroup.add(lock, tie);
  });

  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 0.21, -0.12);
  const crestBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.05), matBlack);
  const crestGoldL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.055), matGold);
  crestGoldL.position.set(0.14, 0.02, 0); crestGoldL.rotation.z = 0.35;
  const crestGoldR = crestGoldL.clone(); crestGoldR.position.x = -0.14; crestGoldR.rotation.z = -0.35;
  const crestCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), matGold);
  crestCenter.position.set(0, 0.04, -0.02);
  crestGroup.add(crestBar, crestGoldL, crestGoldR, crestCenter);
  headGroup.add(crestGroup);
  G.pParts.defaultCrest = crestGroup;

  G.pParts.headGear = new THREE.Group();
  G.pParts.headGear.position.set(0, 0.24, 0);
  headGroup.add(G.pParts.headGear);

  const ponyChain = [];
  let parentNode = headGroup;
  const segLengths = [0.28, 0.30, 0.28, 0.26];
  const segRadii   = [[0.085, 0.105], [0.105, 0.088], [0.088, 0.058], [0.058, 0.012]];

  for (let i = 0; i < 4; i++) {
    const joint = new THREE.Group();
    joint.position.set(0, i === 0 ? 0.18 : -segLengths[i - 1], i === 0 ? -0.22 : 0);
    const [rTop, rBot] = segRadii[i];
    const h = segLengths[i];
    const hairSeg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 10), matHair);
    hairSeg.scale.set(1.18, 1, 0.72);
    hairSeg.position.y = -h / 2;
    joint.add(hairSeg);
    if (i === 0) joint.add(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), matHair));
    parentNode.add(joint);
    ponyChain.push(joint);
    parentNode = joint;
  }
  G.pParts.ponyChain = ponyChain;

  // ==================== LEGS & ARMS ====================
  function makeLeg(xPos) {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.94, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.44, 12), matSkin);
    thigh.position.y = -0.22;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), matSkin);
    knee.position.y = -0.44;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.058, 0.4, 12), matSkin);
    calf.position.y = -0.64;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.22, 10), matWhite);
    sock.position.y = -0.78;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), matBlack);
    boot.position.set(0, -0.9, 0.04);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.08), matGold);
    strap.position.set(0, -0.85, 0.04);
    leg.add(thigh, knee, calf, sock, boot, strap);
    return leg;
  }
  G.pParts.legL = makeLeg(0.135);
  G.pParts.legR = makeLeg(-0.135);
  body.add(G.pParts.legL, G.pParts.legR);

  G.pParts.sleeves = [];
  function makeArm(xPos) {
    const arm = new THREE.Group();
    arm.position.set(xPos, 0.58, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), matWhite);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.16, 0.34, 12), matSleeve);
    upperSleeve.position.y = -0.17;
    const sleeveDrape = new THREE.Group();
    sleeveDrape.position.set(0, -0.24, -0.02);
    const drapeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.28, 10, 1, true), matSleeve);
    drapeMesh.position.y = -0.12;
    sleeveDrape.add(drapeMesh);
    G.pParts.sleeves.push(sleeveDrape);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.34, 10), matWhite);
    forearm.position.y = -0.44;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10), matGold);
    cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.58;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matSkin);
    hand.position.y = -0.63;
    arm.add(shoulder, upperSleeve, sleeveDrape, forearm, cuff, hand);
    return arm;
  }
  G.pParts.armL = makeArm(0.32);
  G.pParts.armR = makeArm(-0.32);
  upperBody.add(G.pParts.armL, G.pParts.armR);

  G.pParts.handR = new THREE.Group();
  G.pParts.handR.position.set(-0.02, -0.64, 0.06);
  G.pParts.armR.add(G.pParts.handR);

  G.pParts.swordGroup = new THREE.Group();
  G.pParts.handR.add(G.pParts.swordGroup);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(-0.06, -0.04, 0.26);
  const orbCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const orbRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  const orbRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 8, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }));
  orbRing2.rotation.x = Math.PI / 2;
  orbGroup.add(orbCore, orbRing1, orbRing2);
  orbGroup.visible = false;
  G.pParts.handR.add(orbGroup);

  G.pParts.orbGroup = orbGroup;
  G.pParts.orbCore = orbCore;
  G.pParts.orbRing1 = orbRing1;
  G.pParts.orbRing2 = orbRing2;
  G.pParts.phys = { prevYaw: 0, swayZ: 0, flowBack: 0 };

  G.scene.add(G.player);
  refreshPlayerAppearance();
}

function refreshPlayerAppearance() {
  while (G.pParts.swordGroup.children.length) {
    G.pParts.swordGroup.remove(G.pParts.swordGroup.children[0]);
  }
  const w = ITEMS[state.equip.weapon] || ITEMS.w_iron;
  const upg = state.upgrades[w.id] || 0;
  const bladeLen = (w.len || 1.35) + 0.15;

  const hiltMat = new THREE.MeshPhongMaterial({ color: 0x1e1b4b, shininess: 30 });
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 8), goldMat);
  pommel.rotation.x = Math.PI / 2; pommel.position.z = -0.22;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), hiltMat);
  grip.rotation.x = Math.PI / 2; grip.position.z = -0.03;
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 14), goldMat);
  tsuba.rotation.x = Math.PI / 2; tsuba.position.z = 0.15;

  const glowColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : upg >= 3 ? 0x38bdf8 : w.color;
  const bladeMat = new THREE.MeshPhongMaterial({
    color: w.color, specular: 0xffffff, shininess: 130,
    emissive: glowColor,
    emissiveIntensity: upg >= 3 ? Math.min(0.85, 0.22 + upg * 0.065) : 0.15
  });

  const mainLen = bladeLen * 0.82;
  const tipLen = bladeLen * 0.22;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.095, mainLen), bladeMat);
  blade.position.z = 0.16 + mainLen / 2;
  const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, mainLen * 0.94), new THREE.MeshBasicMaterial({ color: glowColor }));
  edgeGlow.position.set(0, -0.035, 0.16 + mainLen / 2);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, tipLen, 4), bladeMat);
  tip.scale.set(0.35, 1, 1);
  tip.rotation.x = Math.PI / 2; tip.rotation.y = Math.PI / 4;
  tip.position.z = 0.16 + mainLen + tipLen / 2;

  G.pParts.swordGroup.add(pommel, grip, tsuba, blade, edgeGlow, tip);

  if (upg >= 5) {
    const auraColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : 0x38bdf8;
    const aura = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.15, bladeLen + 0.05),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.28 })
    );
    aura.position.z = 0.16 + bladeLen / 2;
    G.pParts.swordGroup.add(aura);
  }

  while (G.pParts.headGear.children.length) {
    G.pParts.headGear.remove(G.pParts.headGear.children[0]);
  }
  const h = ITEMS[state.equip.head] || ITEMS.h_none;
  G.pParts.defaultCrest.visible = (h.id === "h_none");

  if (h.id === "h_band") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 8, 18), new THREE.MeshPhongMaterial({ color: h.color }));
    band.rotation.x = Math.PI / 2; band.position.y = -0.14;
    G.pParts.headGear.add(band);
  } else if (h.id === "h_crown") {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.16, 6), goldMat);
    crown.position.y = 0.08;
    G.pParts.headGear.add(crown);
  } else if (h.id === "h_knight") {
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    tiara.rotation.x = Math.PI / 2; tiara.position.y = -0.04;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 6), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    hornL.position.set(0.22, 0.12, 0); hornL.rotation.z = -0.45;
    const hornR = hornL.clone(); hornR.position.x = -0.22; hornR.rotation.z = 0.45;
    G.pParts.headGear.add(tiara, hornL, hornR);
  }

  const c = ITEMS[state.equip.cloak] || ITEMS.c_none;
  G.pParts.obiMat.color.setHex(c.id === "c_none" ? 0x1c254d : c.color);

  const useElem = state.slot === "elem" && state.element;
  G.pParts.swordGroup.visible = !useElem;
  G.pParts.orbGroup.visible = !!useElem;
  if (useElem) {
    const ec = ELEMENTS[state.element].color;
    G.pParts.orbCore.material.color.setHex(ec);
    G.pParts.orbRing2.material.color.setHex(ec);
  }
}

// ==================== INPUTS: JOYSTICK + GENSHIN ORBIT + 2-FINGER PINCH ZOOM ====================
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

  // Multi-Touch Orbit & Pinch-to-Zoom on Canvas
  const cv = document.getElementById("game-canvas");
  const camPointers = new Map();
  let prevPinchDist = 0;

  function getPinchDist() {
    const pts = Array.from(camPointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  cv.addEventListener("pointerdown", e => {
    if (e.pointerId === joyId) return;
    SFX.init();
    camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    G.cam.dragging = true;
    G.cam.idleTimer = 0;
    G.cam.velYaw = 0;
    G.cam.velPitch = 0;
    if (camPointers.size === 2) {
      prevPinchDist = getPinchDist();
    }
  });

  window.addEventListener("pointermove", e => {
    const prev = camPointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;
    G.cam.idleTimer = 0;

    if (camPointers.size === 1) {
      // Single-finger smooth orbital swipe
      const dYaw = -dx * 0.0066;
      const dPitch = dy * 0.005;
      G.cam.targetYaw += dYaw;
      G.cam.targetPitch = Math.max(-0.22, Math.min(1.16, G.cam.targetPitch + dPitch));
      G.cam.velYaw = dYaw * 16;
      G.cam.velPitch = dPitch * 12;
    } else if (camPointers.size >= 2) {
      // Two-finger smooth pinch zoom
      const curDist = getPinchDist();
      if (prevPinchDist > 0) {
        const delta = curDist - prevPinchDist;
        G.cam.targetDist = Math.max(3.6, Math.min(13.0, G.cam.targetDist - delta * 0.024));
      }
      prevPinchDist = curDist;
      G.cam.velYaw = 0;
      G.cam.velPitch = 0;
    }
  });

  const endCamPointer = e => {
    if (!camPointers.has(e.pointerId)) return;
    camPointers.delete(e.pointerId);
    prevPinchDist = camPointers.size >= 2 ? getPinchDist() : 0;
    if (camPointers.size === 0) {
      G.cam.dragging = false;
    }
  };
  window.addEventListener("pointerup", endCamPointer);
  window.addEventListener("pointercancel", endCamPointer);

  // PC Mouse Wheel Zoom
  cv.addEventListener("wheel", e => {
    e.preventDefault();
    G.cam.targetDist = Math.max(3.6, Math.min(13.0, G.cam.targetDist + e.deltaY * 0.006));
  }, { passive: false });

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

// ==================== GENSHIN-STYLE CAMERA UPDATE ====================
function updateMMORPGCamera(dt, moving, ix, iy) {
  const cam = G.cam;
  if (!cam) return;

  // 1. Subtle Combat Impact Micro-Shake on Heavy Combo 3
  if (G.atkAnim > cam.prevAtkAnim && G.atkType === 3) {
    cam.shake = 0.14;
  }
  cam.prevAtkAnim = G.atkAnim;
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 0.9);

  // 2. Smooth Swipe Inertia after releasing finger
  if (!cam.dragging) {
    cam.idleTimer += dt;
    if (Math.abs(cam.velYaw) > 0.001 || Math.abs(cam.velPitch) > 0.001) {
      cam.targetYaw += cam.velYaw * dt;
      cam.targetPitch = Math.max(-0.22, Math.min(1.16, cam.targetPitch + cam.velPitch * dt));
      const decay = Math.exp(-9.5 * dt);
      cam.velYaw *= decay;
      cam.velPitch *= decay;
    }

    // Gentle Genshin-like Auto-Follow when running sideways (never fights when walking toward camera)
    if (moving && Math.abs(ix) > 0.35 && iy < 0.35 && cam.idleTimer > 1.35 && G.atkAnim <= 0) {
      const behindYaw = G.player.rotation.y + Math.PI;
      let diff = behindYaw - cam.targetYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cam.targetYaw += diff * Math.min(1, dt * 0.85);
    }
  }

  // 3. Frame-Rate Independent Smooth Damping
  const rotSmooth = 1 - Math.exp(-15 * dt);
  const distSmooth = 1 - Math.exp(-10 * dt);
  cam.yaw += (cam.targetYaw - cam.yaw) * rotSmooth;
  cam.pitch += (cam.targetPitch - cam.pitch) * rotSmooth;

  // Slight dynamic pullback on Dash for action speed feel
  const dashExtra = G.dashTimer > 0 ? 0.9 : 0;
  cam.dist += ((cam.targetDist + dashExtra) - cam.dist) * distSmooth;

  // Sync globals used by movement math
  G.camYaw = cam.yaw;
  G.camPitch = cam.pitch;

  // 4. Dynamic Look-At Framing (Higher focus on face when zoomed in, scenic horizon when zoomed out)
  const zoomT = Math.max(0, Math.min(1, (cam.dist - 3.6) / (12.0 - 3.6)));
  const targetY = G.player.position.y + (1.52 - zoomT * 0.22);
  const desiredLook = new THREE.Vector3(G.player.position.x, targetY, G.player.position.z);

  // Snap immediately on portal teleport, otherwise soft spring follow
  if (cam.lookPos.distanceTo(desiredLook) > 12) {
    cam.lookPos.copy(desiredLook);
  } else {
    const followSmooth = 1 - Math.exp(-12.5 * dt);
    cam.lookPos.lerp(desiredLook, followSmooth);
  }

  // 5. Spherical Orbit Position + Ground Floor Protection (allows looking up at sky cleanly)
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  let effectiveDist = cam.dist;

  // Prevent ground clipping when pitching low to look upward
  let cy = cam.lookPos.y + sinP * effectiveDist;
  if (cy < 0.45) {
    if (sinP < -0.02) {
      const maxAllowedDist = (cam.lookPos.y - 0.45) / (-sinP);
      effectiveDist = Math.max(2.2, Math.min(effectiveDist, maxAllowedDist));
    }
    cy = 0.45;
  }

  let cx = cam.lookPos.x + Math.sin(cam.yaw) * cosP * effectiveDist;
  let cz = cam.lookPos.z + Math.cos(cam.yaw) * cosP * effectiveDist;

  // Apply micro hit-shake if active
  if (cam.shake > 0.001) {
    cx += (Math.random() - 0.5) * cam.shake;
    cy += (Math.random() - 0.5) * cam.shake;
    cz += (Math.random() - 0.5) * cam.shake;
  }

  G.camera.position.set(cx, cy, cz);
  G.camera.lookAt(cam.lookPos);

  // 6. Dynamic Action FOV (Normal 55 -> Run 57.5 -> Dash 64)
  const desiredFov = G.dashTimer > 0 ? 64 : moving ? 57.5 : 55;
  cam.fov += (desiredFov - cam.fov) * (1 - Math.exp(-8 * dt));
  if (Math.abs(G.camera.fov - cam.fov) > 0.05) {
    G.camera.fov = cam.fov;
    G.camera.updateProjectionMatrix();
  }
}

function updatePlayer(dt) {
  let ix = G.joyVec.x, iy = G.joyVec.y;
  if (G.keys.KeyW || G.keys.ArrowUp) iy -= 1;
  if (G.keys.KeyS || G.keys.ArrowDown) iy += 1;
  if (G.keys.KeyA || G.keys.ArrowLeft) ix -= 1;
  if (G.keys.KeyD || G.keys.ArrowRight) ix += 1;
  const mag = Math.hypot(ix, iy);
  const moving = mag > 0.08;

  if (G.dashTimer > 0) {
    G.dashTimer -= dt;
    G.player.position.x += Math.sin(G.player.rotation.y) * 24 * dt;
    G.player.position.z += Math.cos(G.player.rotation.y) * 24 * dt;
  } else if (moving) {
    const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
    const fwdX = -Math.sin(G.camYaw), fwdZ = -Math.cos(G.camYaw);
    const rightX = Math.cos(G.camYaw), rightZ = -Math.sin(G.camYaw);
    const mx = fwdX * (-ny) + rightX * nx;
    const mz = fwdZ * (-ny) + rightZ * nx;
    const speed = 10.5;
    G.player.position.x += mx * speed * dt;
    G.player.position.z += mz * speed * dt;
    if (G.atkAnim <= 0) {
      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - G.player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      G.player.rotation.y += diff * Math.min(1, dt * 14);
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

  const targetFlow = G.dashTimer > 0 ? 1.55 : moving ? Math.min(1, mag) : 0;
  phys.flowBack += (targetFlow - phys.flowBack) * Math.min(1, dt * 8.5);
  const targetSway = Math.max(-0.65, Math.min(0.65, -yawDelta * 4.5));
  phys.swayZ += (targetSway - phys.swayZ) * Math.min(1, dt * 9);

  // Aura & Buff Visuals
  const buffed = G.swordBuffTimer > 0;
  G.pParts.groundRune.rotation.z += dt * (buffed ? 2.4 : 0.65);
  G.pParts.groundRune.material.color.setHex(buffed ? 0xfacc15 : 0x7dd3fc);
  G.pParts.groundRune.material.opacity = buffed ? 0.6 : 0.22;
  G.pParts.chestCore.material.color.setHex(buffed ? 0xfacc15 : 0x7dd3fc);
  G.pParts.visionGem.material.color.setHex(buffed ? 0xfacc15 : 0x7dd3fc);

  G.pParts.auraMotes.forEach((m, i) => {
    const ang = t * (buffed ? 3.0 : 1.1) + (i * Math.PI) / 2;
    const rad = buffed ? 1.05 : 0.85;
    m.position.set(Math.cos(ang) * rad, 0.85 + Math.sin(t * 2.2 + i) * 0.4, Math.sin(ang) * rad);
    m.rotation.y += dt * 2.8;
  });

  if (G.pParts.orbGroup.visible) {
    G.pParts.orbCore.rotation.y += dt * 2.6;
    G.pParts.orbRing1.rotation.z += dt * 3.5;
    G.pParts.orbRing1.rotation.x += dt * 1.4;
    G.pParts.orbRing2.rotation.y -= dt * 3.0;
  }

  // Body & Limb Animation
  let legPhase = 0;
  if (G.atkAnim > 0) {
    G.atkAnim -= dt;
    const p = 1 - Math.max(0, G.atkAnim / (G.atkType === 3 ? 0.34 : 0.24));
    G.pParts.swordGroup.rotation.set(0, 0, 0);
    G.pParts.body.position.y = 0;

    if (G.atkType === 1) {
      G.pParts.upperBody.rotation.set(0.14, -0.52 + p * 1.1, 0);
      G.pParts.armR.rotation.set(-1.25, -1.05 + p * 2.25, -0.32);
      G.pParts.armL.rotation.set(0.35, 0, 0.38);
    } else if (G.atkType === 2) {
      G.pParts.upperBody.rotation.set(0.1, 0.55 - p * 1.1, 0);
      G.pParts.armR.rotation.set(-0.85 - p * 0.55, 1.05 - p * 2.25, -0.28);
      G.pParts.armL.rotation.set(-0.28, 0, 0.36);
    } else {
      G.pParts.upperBody.rotation.set(-0.18 + p * 0.46, 0, 0);
      G.pParts.armR.rotation.set(-2.5 + p * 2.9, 0.05, -0.15);
      G.pParts.armL.rotation.set(-1.1 + p * 1.5, 0, 0.28);
    }
  } else if (G.dashTimer > 0) {
    G.pParts.body.position.y = 0.09;
    G.pParts.upperBody.rotation.set(0.36, 0, 0);
    G.pParts.armR.rotation.set(0.82, 0, -0.45);
    G.pParts.swordGroup.rotation.set(1.52, -0.24, 0);
    G.pParts.armL.rotation.set(0.75, 0, 0.42);
  } else if (moving) {
    G.runCycle += dt * 11.2;
    legPhase = Math.sin(G.runCycle);
    G.pParts.body.position.y = Math.abs(legPhase) * 0.085;
    G.pParts.upperBody.rotation.set(0.16, legPhase * 0.09, legPhase * 0.035);
    G.pParts.legL.rotation.x = legPhase * 0.72;
    G.pParts.legR.rotation.x = -legPhase * 0.72;
    G.pParts.armL.rotation.set(-legPhase * 0.62, 0, 0.24);
    G.pParts.armR.rotation.set(0.55 + legPhase * 0.12, 0, -0.36);
    G.pParts.swordGroup.rotation.set(1.48, -0.22, 0);
  } else {
    G.runCycle += dt * 2.2;
    const breath = Math.sin(G.runCycle);
    G.pParts.body.position.y = breath * 0.02;
    G.pParts.upperBody.rotation.set(0.02 + breath * 0.015, -0.1, 0);
    G.pParts.legL.rotation.x *= 0.82;
    G.pParts.legR.rotation.x *= 0.82;
    G.pParts.armL.rotation.set(-0.08 + breath * 0.03, 0, 0.22);
    G.pParts.armR.rotation.set(-0.18 + breath * 0.03, 0.08, -0.24);
    G.pParts.swordGroup.rotation.set(-0.28, -0.18, 0);
  }

  // Secondary Flowing Cloth & Hair Physics
  const wind = Math.sin(t * 2.4) * 0.05 + Math.cos(t * 1.5) * 0.03;
  const runWave = phys.flowBack > 0.1 ? Math.sin(G.runCycle * 2) * 0.09 * phys.flowBack : 0;

  G.pParts.ponyChain.forEach((joint, i) => {
    const wave = Math.sin(t * (3.2 + phys.flowBack * 6.5) - i * 0.85);
    if (i === 0) {
      joint.rotation.x = 0.22 + phys.flowBack * 0.62 + runWave + wind * 0.6;
      joint.rotation.z = phys.swayZ * 0.55 + wave * (0.04 + phys.flowBack * 0.05);
    } else {
      joint.rotation.x = 0.06 + phys.flowBack * (0.14 - i * 0.02) + wave * (0.045 + phys.flowBack * 0.09);
      joint.rotation.z = phys.swayZ * (0.35 + i * 0.14) + Math.cos(t * 4.5 - i) * (0.04 + phys.flowBack * 0.07);
    }
  });

  G.pParts.skirtPanels.forEach(({ pivot, cfg }) => {
    const flutter = Math.sin(t * (3.5 + phys.flowBack * 7) + cfg.ang * 2) * (0.025 + phys.flowBack * 0.065);
    let lift = cfg.tilt;
    if (cfg.isBack) {
      lift += phys.flowBack * 0.42 + Math.abs(legPhase) * 0.14 + flutter + wind;
      pivot.rotation.z = phys.swayZ * 0.28;
    } else if (cfg.isSide) {
      const sideKick = cfg.isSide > 0 ? Math.max(0, legPhase) : Math.max(0, -legPhase);
      lift += phys.flowBack * 0.26 + sideKick * 0.18 + flutter;
      pivot.rotation.z = phys.swayZ * 0.18;
    } else if (cfg.isFront) {
      lift += Math.abs(legPhase) * 0.22 + phys.flowBack * 0.12 + flutter * 0.5;
    }
    pivot.rotation.x = -lift;
  });

  G.pParts.ribbons.forEach(({ top, bot, side }) => {
    const rw = Math.sin(t * (4 + phys.flowBack * 7) + side) * (0.05 + phys.flowBack * 0.1);
    top.rotation.x = 0.2 + phys.flowBack * 0.68 + rw + wind;
    top.rotation.z = side * (0.16 + phys.flowBack * 0.12) + phys.swayZ * 0.45;
    bot.rotation.x = 0.08 + phys.flowBack * 0.22 + Math.cos(t * 6 + side) * (0.07 + phys.flowBack * 0.12);
    bot.rotation.z = phys.swayZ * 0.35;
  });

  G.pParts.tassels.forEach(({ pivot, phase }) => {
    pivot.rotation.x = 0.16 + phys.flowBack * 0.72 + Math.sin(t * 6.5 + phase) * (0.06 + phys.flowBack * 0.12);
    pivot.rotation.z = phys.swayZ * 0.6 + Math.cos(t * 4.2 + phase) * 0.06;
  });

  G.pParts.sleeves.forEach((s, i) => {
    s.rotation.x = phys.flowBack * 0.22 + Math.sin(t * 5 + i) * (0.04 + phys.flowBack * 0.06);
  });

  // Update Genshin-Style MMORPG Camera
  updateMMORPGCamera(dt, moving, ix, iy);
}
