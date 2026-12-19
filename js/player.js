// ==================== PLAYER 3D MODEL, ANIMATION & CONTROLS ====================
function buildPlayer() {
  G.player = new THREE.Group();
  G.player.add(makeBlobShadow(0.8));

  const body = new THREE.Group();
  G.player.add(body);
  G.pParts.body = body;

  // Torso
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.92, 0.44),
    new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
  );
  torso.position.y = 1.25;
  body.add(torso);

  // Chest Armor Plate
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.45, 0.48),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  plate.position.y = 1.42;
  body.add(plate);

  // Head & Hair
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.56),
    new THREE.MeshLambertMaterial({ color: 0xfde68a })
  );
  head.position.y = 2.02;
  body.add(head);
  G.pParts.head = head;

  const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.24, 0.6),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  hair.position.set(0, 2.25, -0.02);
  body.add(hair);

  // Headgear Slot
  G.pParts.headGear = new THREE.Group();
  G.pParts.headGear.position.set(0, 2.34, 0);
  body.add(G.pParts.headGear);

  // Cloak
  G.pParts.cloak = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.05, 0.08),
    new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })
  );
  G.pParts.cloak.position.set(0, 1.12, -0.28);
  body.add(G.pParts.cloak);

  // Legs
  const legMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  G.pParts.legL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  G.pParts.legL.position.set(-0.2, 0.42, 0);
  G.pParts.legR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  G.pParts.legR.position.set(0.2, 0.42, 0);
  body.add(G.pParts.legL, G.pParts.legR);

  // Left Arm
  G.pParts.armL = new THREE.Group();
  G.pParts.armL.position.set(-0.52, 1.62, 0);
  const armLMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.74, 0.24),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  armLMesh.position.y = -0.3;
  G.pParts.armL.add(armLMesh);
  body.add(G.pParts.armL);

  // Right Arm (Positioned outside torso so blade never clips)
  G.pParts.armR = new THREE.Group();
  G.pParts.armR.position.set(0.54, 1.62, 0);
  const armRMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.74, 0.24),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  armRMesh.position.y = -0.3;
  G.pParts.armR.add(armRMesh);

  // Hand Socket
  G.pParts.handR = new THREE.Group();
  G.pParts.handR.position.set(0.05, -0.66, 0.14);
  G.pParts.armR.add(G.pParts.handR);

  // Sword Holder (+Z forward)
  G.pParts.swordGroup = new THREE.Group();
  G.pParts.handR.add(G.pParts.swordGroup);

  // Element Orb Holder
  G.pParts.orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  G.pParts.orb.position.set(0.08, -0.1, 0.25);
  G.pParts.orb.visible = false;
  G.pParts.handR.add(G.pParts.orb);

  body.add(G.pParts.armR);
  G.scene.add(G.player);
  refreshPlayerAppearance();
}

function refreshPlayerAppearance() {
  // Rebuild Sword
  while (G.pParts.swordGroup.children.length) {
    G.pParts.swordGroup.remove(G.pParts.swordGroup.children[0]);
  }
  const w = ITEMS[state.equip.weapon] || ITEMS.w_iron;
  const upg = state.upgrades[w.id] || 0;

  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8),
    new THREE.MeshLambertMaterial({ color: 0x451a03 })
  );
  hilt.rotation.x = Math.PI / 2;

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.08),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  guard.position.z = 0.16;

  const bladeMat = new THREE.MeshStandardMaterial({
    color: w.color, metalness: 0.65, roughness: 0.25,
    emissive: upg >= 3 ? (upg >= 8 ? 0xf59e0b : 0x38bdf8) : w.color,
    emissiveIntensity: upg >= 3 ? Math.min(0.9, 0.25 + upg * 0.07) : 0.12
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, w.len), bladeMat);
  blade.position.z = 0.16 + w.len / 2;
  G.pParts.swordGroup.add(hilt, guard, blade);

  // Upgrade Aura (+5 / +8 / +10)
  if (upg >= 5) {
    const auraColor = upg >= 10 ? 0xf43f5e : upg >= 8 ? 0xfacc15 : 0x38bdf8;
    const aura = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.23, w.len + 0.08),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.35 })
    );
    aura.position.z = 0.16 + w.len / 2;
    G.pParts.swordGroup.add(aura);
  }

  // Headgear
  while (G.pParts.headGear.children.length) {
    G.pParts.headGear.remove(G.pParts.headGear.children[0]);
  }
  const h = ITEMS[state.equip.head] || ITEMS.h_none;
  if (h.id === "h_band") {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), new THREE.MeshLambertMaterial({ color: h.color }));
    band.position.y = -0.18;
    G.pParts.headGear.add(band);
  } else if (h.id === "h_crown") {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.24, 6), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    crown.position.y = 0.08;
    G.pParts.headGear.add(crown);
  } else if (h.id === "h_knight") {
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.6, 0.64), new THREE.MeshLambertMaterial({ color: 0x3b0764 }));
    helm.position.y = -0.28;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    hornL.position.set(-0.34, 0.12, 0); hornL.rotation.z = 0.45;
    const hornR = hornL.clone(); hornR.position.x = 0.34; hornR.rotation.z = -0.45;
    G.pParts.headGear.add(helm, hornL, hornR);
  }

  // Cloak
  const c = ITEMS[state.equip.cloak] || ITEMS.c_none;
  G.pParts.cloak.material.color.setHex(c.color);

  // Active Mode
  const useElem = state.slot === "elem" && state.element;
  G.pParts.swordGroup.visible = !useElem;
  G.pParts.orb.visible = !!useElem;
  if (useElem) G.pParts.orb.material.color.setHex(ELEMENTS[state.element].color);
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

  // Articulated Animation
  if (G.atkAnim > 0) {
    G.atkAnim -= dt;
    const p = 1 - Math.max(0, G.atkAnim / (G.atkType === 3 ? 0.34 : 0.24));
    if (G.atkType === 1) {
      G.pParts.armR.rotation.set(-1.1, 1.3 - p * 2.5, -0.4);
    } else if (G.atkType === 2) {
      G.pParts.armR.rotation.set(-0.9 - p * 0.5, -1.2 + p * 2.4, -0.35);
    } else {
      G.pParts.armR.rotation.set(-2.4 + p * 2.7, 0.1, -0.2);
    }
  } else if (moving) {
    G.runCycle += dt * 11;
    G.pParts.legL.rotation.x = Math.sin(G.runCycle) * 0.65;
    G.pParts.legR.rotation.x = -Math.sin(G.runCycle) * 0.65;
    G.pParts.armL.rotation.x = -Math.sin(G.runCycle) * 0.55;
    G.pParts.armR.rotation.set(0.45 + Math.sin(G.runCycle) * 0.12, -0.25, -0.58);
    G.pParts.cloak.rotation.x = 0.38 + Math.sin(G.runCycle * 2) * 0.08;
  } else {
    G.runCycle += dt * 2.5;
    G.pParts.legL.rotation.x *= 0.8;
    G.pParts.legR.rotation.x *= 0.8;
    G.pParts.armL.rotation.x *= 0.8;
    G.pParts.armR.rotation.set(-0.32 + Math.sin(G.runCycle) * 0.04, 0.12, -0.24);
    G.pParts.cloak.rotation.x = 0.08 + Math.sin(G.runCycle) * 0.04;
  }

  // Third-Person Camera Follow
  const camDist = 10.5;
  const cx = G.player.position.x + Math.sin(G.camYaw) * Math.cos(G.camPitch) * camDist;
  const cy = G.player.position.y + 1.8 + Math.sin(G.camPitch) * camDist;
  const cz = G.player.position.z + Math.cos(G.camYaw) * Math.cos(G.camPitch) * camDist;
  G.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.25);
  G.camera.lookAt(G.player.position.x, G.player.position.y + 1.4, G.player.position.z);
}
