// ==================== EPIC HERO 3D MODEL, ANIMATION & CONTROLS ====================
function buildPlayer() {
  G.player = new THREE.Group();
  G.player.add(makeBlobShadow(0.92));

  // Subtle Ground Aura Ring + Floating Aether Motes
  const auraGroup = new THREE.Group();
  const groundRune = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.86, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  groundRune.rotation.x = -Math.PI / 2;
  groundRune.position.y = 0.05;
  auraGroup.add(groundRune);

  const auraMotes = [];
  for (let i = 0; i < 4; i++) {
    const mote = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7dd3fc : 0xfacc15, transparent: true, opacity: 0.85 })
    );
    auraGroup.add(mote);
    auraMotes.push(mote);
  }
  G.player.add(auraGroup);
  G.pParts.auraGroup = auraGroup;
  G.pParts.groundRune = groundRune;
  G.pParts.auraMotes = auraMotes;

  // Main Articulated Body Root
  const body = new THREE.Group();
  G.player.add(body);
  G.pParts.body = body;

  // Shared Hero Materials (Phong looks crisp & bright on mobile without envMap)
  const matUnder   = new THREE.MeshPhongMaterial({ color: 0x0f172a, shininess: 30 });
  const matNavy    = new THREE.MeshPhongMaterial({ color: 0x1e3a8a, shininess: 45 });
  const matArmor   = new THREE.MeshPhongMaterial({ color: 0xcbd5e1, specular: 0x93c5fd, shininess: 95 });
  const matDarkArm = new THREE.MeshPhongMaterial({ color: 0x334155, specular: 0x64748b, shininess: 70 });
  const matGold    = new THREE.MeshPhongMaterial({ color: 0xf59e0b, specular: 0xfef08a, shininess: 110 });
  const matSkin    = new THREE.MeshLambertMaterial({ color: 0xfde68a });
  const matHair    = new THREE.MeshPhongMaterial({ color: 0x111827, specular: 0x38bdf8, shininess: 65 });
  const matGlow    = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Upper Body Group (allows torso twist during slashes & breathing bob)
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.88;
  body.add(upperBody);
  G.pParts.upperBody = upperBody;

  // Waist & Belt
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.36), matUnder);
  waist.position.y = 0.12;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.13, 0.42), matDarkArm);
  belt.position.y = 0.08;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), matGold);
  buckle.position.set(0, 0.08, 0.21);
  upperBody.add(waist, belt, buckle);

  // Armored Waist Tassets / Faulds (gives heroic RPG silhouette)
  const tassetL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.36), matArmor);
  tassetL.position.set(0.36, -0.06, 0); tassetL.rotation.z = 0.18;
  const tassetR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.36), matArmor);
  tassetR.position.set(-0.36, -0.06, 0); tassetR.rotation.z = -0.18;
  const frontSash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.06), matNavy);
  frontSash.position.set(0, -0.12, 0.21); frontSash.rotation.x = -0.12;
  const sashTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.07), matGold);
  sashTrim.position.set(0, -0.31, 0.23);
  upperBody.add(tassetL, tassetR, frontSash, sashTrim);

  // Broad Chest & Layered Cuirass
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.44), matNavy);
  chest.position.y = 0.54;
  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.49), matArmor);
  breastplate.position.set(0, 0.58, 0.01);
  const chestTrimTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.51), matGold);
  chestTrimTop.position.set(0, 0.81, 0.01);
  const chestTrimBot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.5), matGold);
  chestTrimBot.position.set(0, 0.36, 0.01);

  // Glowing Aether Core on Chest
  const coreFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), matGold);
  coreFrame.scale.set(1, 1.2, 0.45);
  coreFrame.position.set(0, 0.59, 0.25);
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), matGlow.clone());
  chestCore.scale.set(1, 1.2, 0.55);
  chestCore.position.set(0, 0.59, 0.27);
  G.pParts.chestCore = chestCore;

  // Hero Collar Scarf
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 10), matNavy);
  scarf.position.y = 0.88;
  const scarfTrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 14), matGold);
  scarfTrim.rotation.x = Math.PI / 2;
  scarfTrim.position.y = 0.84;

  upperBody.add(chest, breastplate, chestTrimTop, chestTrimBot, coreFrame, chestCore, scarf, scarfTrim);

  // Head Group (Face + Glowing Eyes + Layered Anime Spiky Hair)
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.22;
  upperBody.add(headGroup);
  G.pParts.head = headGroup;

  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), matSkin);
  headGroup.add(headMesh);

  // Eyes & Brows (Facing +Z)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.03), eyeMat);
  eyeL.position.set(0.12, 0.02, 0.26);
  const eyeR = eyeL.clone(); eyeR.position.x = -0.12;
  const browMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), browMat);
  browL.position.set(0.12, 0.09, 0.265); browL.rotation.z = -0.12;
  const browR = browL.clone(); browR.position.x = -0.12; browR.rotation.z = 0.12;
  headGroup.add(eyeL, eyeR, browL, browR);

  // Anime Spiky Hair Layers
  const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.58), matHair);
  hairCap.position.set(0, 0.22, -0.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.18), matHair);
  hairBack.position.set(0, 0.04, -0.24);
  const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.34), matHair);
  hairSideL.position.set(0.27, 0.06, -0.04);
  const hairSideR = hairSideL.clone(); hairSideR.position.x = -0.27;
  headGroup.add(hairCap, hairBack, hairSideL, hairSideR);

  // Dynamic Hair Spikes (Crown & Back Tufts)
  const spikeSpecs = [
    [0, 0.36, 0.14, 0.45, 0, 0, 0.14, 0.32],
    [-0.18, 0.34, 0.06, 0.25, 0, 0.45, 0.13, 0.3],
    [0.18, 0.34, 0.06, 0.25, 0, -0.45, 0.13, 0.3],
    [0, 0.32, -0.24, -0.85, 0, 0, 0.16, 0.4],
    [-0.2, 0.24, -0.26, -0.75, 0, 0.42, 0.14, 0.36],
    [0.2, 0.24, -0.26, -0.75, 0, -0.42, 0.14, 0.36]
  ];
  spikeSpecs.forEach(([x, y, z, rx, ry, rz, r, h]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), matHair);
    sp.position.set(x, y, z);
    sp.rotation.set(rx, ry, rz);
    headGroup.add(sp);
  });

  // Headgear Socket
  G.pParts.headGear = new THREE.Group();
  G.pParts.headGear.position.set(0, 0.32, 0);
  headGroup.add(G.pParts.headGear);

  // Two-Segment Flowing Hero Cloak (Recolorable)
  const cloakMat = new THREE.MeshPhongMaterial({ color: 0x1d4ed8, shininess: 35, side: THREE.DoubleSide });
  const cloakUpper = new THREE.Group();
  cloakUpper.position.set(0, 0.84, -0.24);
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.14, 0.48), cloakMat);
  mantle.position.set(0, 0.02, 0.14);
  const capeTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.06), cloakMat);
  capeTop.position.set(0, -0.32, -0.04);
  cloakUpper.add(mantle, capeTop);

  const cloakLower = new THREE.Group();
  cloakLower.position.set(0, -0.62, -0.04);
  const capeBot = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.6, 0.05), cloakMat);
  capeBot.position.set(0, -0.28, 0);
  const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.06), matGold);
  capeTrim.position.set(0, -0.56, 0);
  cloakLower.add(capeBot, capeTrim);
  cloakUpper.add(cloakLower);
  upperBody.add(cloakUpper);

  G.pParts.cloakUpper = cloakUpper;
  G.pParts.cloakLower = cloakLower;
  G.pParts.cloakMat = cloakMat;

  // Helper to build Armored Legs (Thigh + Knee Guard + Greave + Boot)
  function makeLeg(xPos) {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.4, 0.29), matUnder);
    thigh.position.y = -0.2;
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.12), matGold);
    knee.position.set(0, -0.4, 0.14);
    const greave = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.4, 0.31), matArmor);
    greave.position.y = -0.62;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.16, 0.42), matDarkArm);
    boot.position.set(0, -0.8, 0.06);
    leg.add(thigh, knee, greave, boot);
    return leg;
  }
  G.pParts.legL = makeLeg(0.21);
  G.pParts.legR = makeLeg(-0.21);
  body.add(G.pParts.legL, G.pParts.legR);

  // Helper to build Armored Arms (Pauldron + Upper Arm + Gauntlet + Glowing Cuff)
  function makeArm(xPos, sideSign) {
    const arm = new THREE.Group();
    arm.position.set(xPos, 0.76, 0);

    // Layered Shoulder Pauldron
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.4), matArmor);
    pauldron.position.set(sideSign * 0.06, 0.06, 0);
    pauldron.rotation.z = -sideSign * 0.22;
    const paulTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.42), matGold);
    paulTrim.position.set(sideSign * 0.08, -0.05, 0);
    paulTrim.rotation.z = -sideSign * 0.22;

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), matUnder);
    upper.position.y = -0.22;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.26), matArmor);
    gauntlet.position.y = -0.54;
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), matGlow);
    cuff.position.y = -0.64;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), matDarkArm);
    fist.position.y = -0.76;

    arm.add(pauldron, paulTrim, upper, gauntlet, cuff, fist);
    return arm;
  }

  // Left Arm (+X) & True Right Weapon Arm (-X, facing +Z)
  G.pParts.armL = makeArm(0.56, 1);
  G.pParts.armR = makeArm(-0.56, -1);
  upperBody.add(G.pParts.armL, G.pParts.armR);

  // Right Hand Weapon Socket
  G.pParts.handR = new THREE.Group();
  G.pParts.handR.position.set(-0.04, -0.76, 0.08);
  G.pParts.armR.add(G.pParts.handR);

  // Fantasy Sword Holder (+Z forward)
  G.pParts.swordGroup = new THREE.Group();
  G.pParts.handR.add(G.pParts.swordGroup);

  // Upgraded Multi-Ring Element Orb Holder
  const orbGroup = new THREE.Group();
  orbGroup.position.set(-0.08, -0.04, 0.28);
  const orbCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 1),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  const orbRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.028, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
  );
  const orbRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.02, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
  );
  orbRing2.rotation.x = Math.PI / 2;
  orbGroup.add(orbCore, orbRing1, orbRing2);
  orbGroup.visible = false;
  G.pParts.handR.add(orbGroup);

  G.pParts.orbGroup = orbGroup;
  G.pParts.orbCore = orbCore;
  G.pParts.orbRing1 = orbRing1;
  G.pParts.orbRing2 = orbRing2;

  G.scene.add(G.player);
  refreshPlayerAppearance();
}

function refreshPlayerAppearance() {
  // 1. Rebuild Sculpted Fantasy Sword
  while (G.pParts.swordGroup.children.length) {
    G.pParts.swordGroup.remove(G.pParts.swordGroup.children[0]);
  }
  const w = ITEMS[state.equip.weapon] || ITEMS.w_iron;
  const upg = state.upgrades[w.id] || 0;
  const bladeLen = (w.len || 1.35) + 0.18;

  const hiltMat = new THREE.MeshPhongMaterial({ color: 0x3b1d0a, shininess: 25 });
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 });

  // Pommel + Wrapped Grip
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldMat);
  pommel.position.z = -0.22;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.36, 8), hiltMat);
  grip.rotation.x = Math.PI / 2;
  grip.position.z = -0.02;

  // Winged Crossguard + Gem
  const guardCenter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.11), goldMat);
  guardCenter.position.z = 0.17;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.08), goldMat);
  wingL.position.set(0.18, 0.02, 0.21); wingL.rotation.y = -0.35;
  const wingR = wingL.clone(); wingR.position.x = -0.18; wingR.rotation.y = 0.35;
  const guardGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.065, 0),
    new THREE.MeshBasicMaterial({ color: upg >= 8 ? 0xfacc15 : 0x38bdf8 })
  );
  guardGem.position.set(0, 0.05, 0.2);

  // Main Blade + Glowing Energy Fuller + Pointed Tip
  const glowColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : upg >= 3 ? 0x38bdf8 : w.color;
  const bladeMat = new THREE.MeshPhongMaterial({
    color: w.color,
    specular: 0xffffff,
    shininess: 115,
    emissive: glowColor,
    emissiveIntensity: upg >= 3 ? Math.min(0.85, 0.22 + upg * 0.065) : 0.14
  });

  const mainLen = bladeLen * 0.78;
  const tipLen = bladeLen * 0.26;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, mainLen), bladeMat);
  blade.position.z = 0.2 + mainLen / 2;

  const fuller = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.045, mainLen * 0.88),
    new THREE.MeshBasicMaterial({ color: glowColor })
  );
  fuller.position.z = 0.2 + mainLen / 2;

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, tipLen, 4), bladeMat);
  tip.scale.set(0.45, 1, 1);
  tip.rotation.x = Math.PI / 2;
  tip.rotation.y = Math.PI / 4;
  tip.position.z = 0.2 + mainLen + tipLen / 2;

  G.pParts.swordGroup.add(pommel, grip, guardCenter, wingL, wingR, guardGem, blade, fuller, tip);

  // Upgrade Aura Blade Shell (+5 / +8 / +10)
  if (upg >= 5) {
    const auraColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : 0x38bdf8;
    const aura = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.25, bladeLen + 0.05),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.3 })
    );
    aura.position.z = 0.2 + bladeLen / 2;
    G.pParts.swordGroup.add(aura);
  }

  // 2. Rebuild Headgear
  while (G.pParts.headGear.children.length) {
    G.pParts.headGear.remove(G.pParts.headGear.children[0]);
  }
  const h = ITEMS[state.equip.head] || ITEMS.h_none;
  if (h.id === "h_band") {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.59, 0.12, 0.59),
      new THREE.MeshPhongMaterial({ color: h.color, shininess: 50 })
    );
    band.position.y = -0.15;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), goldMat);
    plate.position.set(0, -0.15, 0.3);
    G.pParts.headGear.add(band, plate);
  } else if (h.id === "h_crown") {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.24, 6), goldMat);
    crown.position.y = 0.12;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    gem.position.set(0, 0.14, 0.25);
    G.pParts.headGear.add(crown, gem);
  } else if (h.id === "h_knight") {
    const helm = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.58, 0.62),
      new THREE.MeshPhongMaterial({ color: 0x3b0764, specular: 0xe879f9, shininess: 95 })
    );
    helm.position.y = -0.28;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.06), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    visor.position.set(0, -0.28, 0.31);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 6), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    hornL.position.set(0.34, 0.14, 0); hornL.rotation.z = -0.45;
    const hornR = hornL.clone(); hornR.position.x = -0.34; hornR.rotation.z = 0.45;
    G.pParts.headGear.add(helm, visor, hornL, hornR);
  }

  // 3. Cloak Color
  const c = ITEMS[state.equip.cloak] || ITEMS.c_none;
  G.pParts.cloakMat.color.setHex(c.color);

  // 4. Active Weapon Mode (Sword vs Element Orb)
  const useElem = state.slot === "elem" && state.element;
  G.pParts.swordGroup.visible = !useElem;
  G.pParts.orbGroup.visible = !!useElem;
  if (useElem) {
    const ec = ELEMENTS[state.element].color;
    G.pParts.orbCore.material.color.setHex(ec);
    G.pParts.orbRing2.material.color.setHex(ec);
  }
}

function setupInputs() {
  const joy = document.getElementById("joy-zone");
  const knob = document.getElementById("joy-knob");
  let joyId = null, camId = null, lastX = 0, lastY = 0;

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

  joy.addEventListener("pointerdown", e => { joyId = e.pointerId; joy.setPointerCapture(joyId); updateJoy(e.clientX, e.clientY); SFX.init(); });
  joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY); });
  const endJoy = e => {
    if (e.pointerId === joyId) {
      joyId = null; G.joyVec.x = 0; G.joyVec.y = 0;
      knob.style.transform = "translate(-50%,-50%)";
    }
  };
  joy.addEventListener("pointerup", endJoy);
  joy.addEventListener("pointercancel", endJoy);

  // Free Manual Camera Drag
  const cv = document.getElementById("game-canvas");
  cv.addEventListener("pointerdown", e => { camId = e.pointerId; lastX = e.clientX; lastY = e.clientY; SFX.init(); });
  window.addEventListener("pointermove", e => {
    if (e.pointerId !== camId) return;
    G.camYaw -= (e.clientX - lastX) * 0.0075;
    G.camPitch = Math.max(0.18, Math.min(1.12, G.camPitch + (e.clientY - lastY) * 0.0055));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener("pointerup", e => { if (e.pointerId === camId) camId = null; });
  window.addEventListener("pointercancel", e => { if (e.pointerId === camId) camId = null; });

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

  // PC Keyboard Support
  window.addEventListener("keydown", e => {
    G.keys[e.code] = true;
    if (e.code === "Space") doAttack();
    if (e.code === "ShiftLeft") doDash();
  });
  window.addEventListener("keyup", e => { G.keys[e.code] = false; });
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
    if (G.atkAnim <= 0) G.player.rotation.y = Math.atan2(mx, mz);
  }

  // World Bounds
  G.player.position.x = Math.max(-22, Math.min(72, G.player.position.x));
  G.player.position.z = Math.max(-34, Math.min(34, G.player.position.z));

  const t = performance.now() * 0.001;

  // Aura Motes & Buff Glow Animation
  const buffed = G.swordBuffTimer > 0;
  G.pParts.groundRune.rotation.z += dt * (buffed ? 2.4 : 0.7);
  G.pParts.groundRune.material.color.setHex(buffed ? 0xfacc15 : 0x38bdf8);
  G.pParts.groundRune.material.opacity = buffed ? 0.65 : 0.25;
  G.pParts.chestCore.material.color.setHex(buffed ? 0xfacc15 : 0x38bdf8);

  G.pParts.auraMotes.forEach((m, i) => {
    const ang = t * (buffed ? 3.2 : 1.3) + (i * Math.PI) / 2;
    const rad = buffed ? 1.15 : 0.92;
    m.position.set(Math.cos(ang) * rad, 0.95 + Math.sin(t * 2.5 + i) * 0.45, Math.sin(ang) * rad);
    m.rotation.y += dt * 3;
  });

  if (G.pParts.orbGroup.visible) {
    G.pParts.orbCore.rotation.y += dt * 2.6;
    G.pParts.orbRing1.rotation.z += dt * 3.5;
    G.pParts.orbRing1.rotation.x += dt * 1.4;
    G.pParts.orbRing2.rotation.y -= dt * 3.0;
  }

  // Articulated Hero Animation (True Right Arm at -X: negative Z tilts OUTWARD safely)
  if (G.atkAnim > 0) {
    G.atkAnim -= dt;
    const p = 1 - Math.max(0, G.atkAnim / (G.atkType === 3 ? 0.34 : 0.24));
    G.pParts.swordGroup.rotation.set(0, 0, 0);
    G.pParts.body.position.y = 0;

    if (G.atkType === 1) {
      // Combo 1: Right-to-Left Wide Slash with Torso Twist
      G.pParts.upperBody.rotation.set(0.12, -0.5 + p * 1.05, 0);
      G.pParts.armR.rotation.set(-1.25, -1.1 + p * 2.3, -0.35);
      G.pParts.armL.rotation.set(0.4, 0, 0.35);
    } else if (G.atkType === 2) {
      // Combo 2: Left-to-Right Rising Slash
      G.pParts.upperBody.rotation.set(0.08, 0.55 - p * 1.1, 0);
      G.pParts.armR.rotation.set(-0.85 - p * 0.55, 1.1 - p * 2.3, -0.3);
      G.pParts.armL.rotation.set(-0.3, 0, 0.35);
    } else {
      // Combo 3: Heavy Overhead Slam
      G.pParts.upperBody.rotation.set(-0.2 + p * 0.48, 0, 0);
      G.pParts.armR.rotation.set(-2.55 + p * 2.95, 0.05, -0.15);
      G.pParts.armL.rotation.set(-1.2 + p * 1.6, 0, 0.25);
    }
    G.pParts.cloakUpper.rotation.x = 0.45;
    G.pParts.cloakLower.rotation.x = 0.25;
  } else if (G.dashTimer > 0) {
    // Dash Forward Pose
    G.pParts.body.position.y = 0.08;
    G.pParts.upperBody.rotation.set(0.35, 0, 0);
    G.pParts.armR.rotation.set(0.85, 0, -0.45);
    G.pParts.swordGroup.rotation.set(1.5, -0.25, 0);
    G.pParts.armL.rotation.set(0.85, 0, 0.45);
    G.pParts.cloakUpper.rotation.x = 0.85;
    G.pParts.cloakLower.rotation.x = 0.35;
  } else if (moving) {
    // Heroic Forward-Lean Run (Sword safely trails behind & outward, zero clipping)
    G.runCycle += dt * 11.5;
    G.pParts.body.position.y = Math.abs(Math.sin(G.runCycle)) * 0.09;
    G.pParts.upperBody.rotation.set(0.18, Math.sin(G.runCycle) * 0.08, 0);
    G.pParts.legL.rotation.x = Math.sin(G.runCycle) * 0.72;
    G.pParts.legR.rotation.x = -Math.sin(G.runCycle) * 0.72;
    G.pParts.armL.rotation.set(-Math.sin(G.runCycle) * 0.65, 0, 0.2);

    // Right arm back & outward (-0.38 Z moves away from body), blade trails cleanly behind
    G.pParts.armR.rotation.set(0.62 + Math.sin(G.runCycle) * 0.1, 0, -0.38);
    G.pParts.swordGroup.rotation.set(1.52, -0.22, 0);

    G.pParts.cloakUpper.rotation.x = 0.46 + Math.sin(G.runCycle * 2) * 0.08;
    G.pParts.cloakLower.rotation.x = 0.2 + Math.cos(G.runCycle * 2) * 0.12;
  } else {
    // Heroic Battle-Ready Idle Stance with Subtle Breathing
    G.runCycle += dt * 2.4;
    const breath = Math.sin(G.runCycle);
    G.pParts.body.position.y = breath * 0.025;
    G.pParts.upperBody.rotation.set(0.03 + breath * 0.015, -0.14, 0);
    G.pParts.legL.rotation.x *= 0.8;
    G.pParts.legR.rotation.x *= 0.8;
    G.pParts.armL.rotation.set(-0.12 + breath * 0.03, 0, 0.18);

    // Sword held ready pointing forward-up & slightly outward
    G.pParts.armR.rotation.set(-0.22 + breath * 0.03, 0.1, -0.24);
    G.pParts.swordGroup.rotation.set(-0.32, -0.15, 0);

    G.pParts.cloakUpper.rotation.x = 0.1 + breath * 0.03;
    G.pParts.cloakLower.rotation.x = 0.06 + Math.sin(G.runCycle - 0.8) * 0.05;
  }

  // Third-Person Camera Follow
  const camDist = 10.5;
  const cx = G.player.position.x + Math.sin(G.camYaw) * Math.cos(G.camPitch) * camDist;
  const cy = G.player.position.y + 1.85 + Math.sin(G.camPitch) * camDist;
  const cz = G.player.position.z + Math.cos(G.camYaw) * Math.cos(G.camPitch) * camDist;
  G.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.25);
  G.camera.lookAt(G.player.position.x, G.player.position.y + 1.45, G.player.position.z);
}
