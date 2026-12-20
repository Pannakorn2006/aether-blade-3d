(function () {
  'use strict';

  // ==================== WEB AUDIO HORROR SYNTH ====================
  const SFX = {
    ctx: null,
    muted: false,
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur, type, vol, slideTo) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(vol || 0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    heartbeat(intensity) {
      if (this.muted || !this.ctx || intensity <= 0.05) return;
      const v = Math.min(0.45, 0.08 + intensity * 0.36);
      this.tone(62, 0.14, 'sine', v, 34);
      setTimeout(() => this.tone(54, 0.16, 'sine', v * 0.78, 30), 140);
    },
    skillWarn() { this.tone(880, 0.14, 'triangle', 0.22, 1180); },
    skillGood(great) { this.tone(great ? 1046 : 784, 0.18, 'sine', 0.22, great ? 1568 : 988); },
    explosion() {
      this.tone(140, 0.55, 'sawtooth', 0.34, 28);
      this.tone(90, 0.45, 'square', 0.2, 22);
    },
    palletSlam() { this.tone(180, 0.22, 'square', 0.26, 42); },
    killerStun() { this.tone(240, 0.48, 'sawtooth', 0.28, 75); },
    vault() { this.tone(320, 0.15, 'triangle', 0.14, 180); },
    hit() {
      this.tone(190, 0.32, 'sawtooth', 0.35, 45);
      setTimeout(() => this.tone(420, 0.28, 'triangle', 0.2, 160), 60);
    },
    genDone() {
      this.tone(330, 0.25, 'triangle', 0.22, 440);
      setTimeout(() => this.tone(440, 0.38, 'triangle', 0.24, 660), 160);
    },
    gateHorn() {
      this.tone(135, 1.1, 'sawtooth', 0.26, 118);
      this.tone(202, 1.1, 'triangle', 0.18, 178);
    }
  };

  // ==================== GAME CONSTANTS & STATE ====================
  const MAP_HALF = 38;
  const GENS_NEEDED = 3;
  let gameActive = false;
  let animFrameId = null;

  const state = {
    bp: 0,
    gensDone: 0,
    gatePowered: false,
    gateProgress: 0,
    gateOpen: false,
    health: 2,
    hitBoostTimer: 0,
    invulnTimer: 0,
    vaultTimer: 0,
    vaultStart: null,
    vaultEnd: null,
    sprinting: false,
    crouching: false,
    holdingAction: false,
    activeGen: null,
    activeGate: false,
    nearPallet: null,
    nearWindow: null,
    startTime: 0,
    heartbeatTimer: 0,
    scratchTimer: 0
  };

  const skillCheck = {
    active: false,
    angle: 0,
    speed: 2.85,
    zoneStart: 0,
    zoneLen: 0.62,
    greatLen: 0.18,
    cooldown: 4.0
  };

  // ==================== THREE.JS SCENE SETUP ====================
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b12);
  scene.fog = new THREE.FogExp2(0x08101a, 0.036);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);

  const hemiLight = new THREE.HemisphereLight(0x4b6a88, 0x0b1016, 0.65);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0x88b4d8, 0.55);
  moonLight.position.set(18, 34, 14);
  scene.add(moonLight);

  function makeGroundTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#11191f';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 1 + Math.random() * 3;
      g.fillStyle = i % 2 ? 'rgba(28,42,38,0.35)' : 'rgba(6,9,13,0.45)';
      g.fillRect(x, y, r, r);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    return tex;
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_HALF * 2 + 12, MAP_HALF * 2 + 12),
    new THREE.MeshStandardMaterial({ map: makeGroundTex(), roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // ==================== MAP OBJECTS & COLLIDERS ====================
  const colliders = [];
  const generators = [];
  const pallets = [];
  const windows = [];
  const scratchMarks = [];
  let exitGate = null;

  function addBoxWall(x, z, w, h, d, color) {
    const mat = new THREE.MeshStandardMaterial({ color: color || 0x262f38, roughness: 0.92 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    scene.add(mesh);
    const col = { x, z, hw: w / 2, hd: d / 2, mesh };
    colliders.push(col);
    return col;
  }

  function buildMap() {
    addBoxWall(-21, -MAP_HALF, 34, 4.5, 1.5, 0x1b222b);
    addBoxWall(21, -MAP_HALF, 34, 4.5, 1.5, 0x1b222b);
    addBoxWall(0, MAP_HALF, MAP_HALF * 2, 4.5, 1.5, 0x1b222b);
    addBoxWall(-MAP_HALF, 0, 1.5, 4.5, MAP_HALF * 2, 0x1b222b);
    addBoxWall(MAP_HALF, 0, 1.5, 4.5, MAP_HALF * 2, 0x1b222b);

    // Exit Gate (North)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, -MAP_HALF);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.7, metalness: 0.4 });
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 1.8), frameMat);
    pillarL.position.set(-3.8, 2.6, 0);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 1.8), frameMat);
    pillarR.position.set(3.8, 2.6, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.0, 1.8), frameMat);
    topBar.position.set(0, 5.2, 0);

    const doorMat = new THREE.MeshStandardMaterial({ color: 0x52312a, roughness: 0.85, metalness: 0.3 });
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.6, 0.5), doorMat);
    doorMesh.position.set(0, 2.3, 0);

    const switchMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 1.1, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })
    );
    switchMesh.position.set(4.5, 1.5, 1.0);
    const gateLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const gateBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), gateLightMat);
    gateBeacon.position.set(4.5, 2.35, 1.0);
    const gatePointLight = new THREE.PointLight(0xef4444, 0.4, 14);
    gatePointLight.position.set(4.5, 2.6, 1.4);

    gateGroup.add(pillarL, pillarR, topBar, doorMesh, switchMesh, gateBeacon, gatePointLight);
    scene.add(gateGroup);

    const doorCollider = { x: 0, z: -MAP_HALF, hw: 3.4, hd: 0.8, active: true };
    colliders.push(doorCollider);
    exitGate = {
      group: gateGroup, doorMesh, gateLightMat, gatePointLight, doorCollider,
      switchPos: new THREE.Vector3(4.5, 0, -MAP_HALF + 1.4),
      exitZ: -MAP_HALF - 1.2
    };

    // Vaultable Windows
    function addWindowWall(cx, cz, horizontal) {
      const wallColor = 0x2a3441;
      const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x3b1704, roughness: 0.6 });
      if (horizontal) {
        addBoxWall(cx - 3.6, cz, 4.6, 3.2, 0.8, wallColor);
        addBoxWall(cx + 3.6, cz, 4.6, 3.2, 0.8, wallColor);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.8), new THREE.MeshStandardMaterial({ color: wallColor }));
        sill.position.set(cx, 0.525, cz);
        scene.add(sill);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.92), winFrameMat);
        bar.position.set(cx, 1.1, cz);
        scene.add(bar);
        colliders.push({ x: cx, z: cz, hw: 1.3, hd: 0.45, isWindow: true });
        windows.push({ x: cx, z: cz, horizontal: true });
      } else {
        addBoxWall(cx, cz - 3.6, 0.8, 3.2, 4.6, wallColor);
        addBoxWall(cx, cz + 3.6, 0.8, 3.2, 4.6, wallColor);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 2.6), new THREE.MeshStandardMaterial({ color: wallColor }));
        sill.position.set(cx, 0.525, cz);
        scene.add(sill);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 2.6), winFrameMat);
        bar.position.set(cx, 1.1, cz);
        scene.add(bar);
        colliders.push({ x: cx, z: cz, hw: 0.45, hd: 1.3, isWindow: true });
        windows.push({ x: cx, z: cz, horizontal: false });
      }
    }

    addWindowWall(-14, -10, true);
    addWindowWall(15, 8, false);
    addWindowWall(-12, 16, true);
    addWindowWall(12, -16, false);

    addBoxWall(-14, -2, 0.8, 3.2, 7.5, 0x252e3a);
    addBoxWall(8, 18, 7.5, 3.2, 0.8, 0x252e3a);
    addBoxWall(0, 2, 5.0, 2.6, 5.0, 0x202832);

    // Wooden Pallets
    function addPalletLoop(cx, cz, horizontal) {
      if (horizontal) {
        addBoxWall(cx - 2.3, cz, 2.0, 2.5, 2.0, 0x2f3842);
        addBoxWall(cx + 2.3, cz, 2.0, 2.5, 2.0, 0x2f3842);
      } else {
        addBoxWall(cx, cz - 2.3, 2.0, 2.5, 2.0, 0x2f3842);
        addBoxWall(cx, cz + 2.3, 2.0, 2.5, 2.0, 0x2f3842);
      }
      const pivot = new THREE.Group();
      pivot.position.set(cx, 0, cz);
      if (!horizontal) pivot.rotation.y = Math.PI / 2;

      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 0.22), woodMat);
      plank.position.set(0.9, 1.0, 0);
      plank.rotation.z = -0.22;
      pivot.add(plank);
      scene.add(pivot);

      const col = { x: cx, z: cz, hw: horizontal ? 1.25 : 0.45, hd: horizontal ? 0.45 : 1.25, active: false };
      colliders.push(col);

      pallets.push({ x: cx, z: cz, horizontal, pivot, plank, col, state: 'up', dropAnim: 0 });
    }

    addPalletLoop(-6, -18, true);
    addPalletLoop(10, -4, false);
    addPalletLoop(-18, 6, false);
    addPalletLoop(2, 14, true);
    addPalletLoop(20, 20, true);

    // 5 Generators
    const genCoords = [[-22, -20], [22, -22], [-24, 18], [24, 14], [0, -10]];
    genCoords.forEach((pt, idx) => {
      const g = new THREE.Group();
      g.position.set(pt[0], 0, pt[1]);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.35, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7, metalness: 0.35 })
      );
      body.position.y = 0.68;

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 4.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x4b5563 })
      );
      pole.position.set(0, 2.2, 0);

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
      bulb.position.set(0, 4.45, 0);

      const light = new THREE.PointLight(0xf97316, 1.1, 13);
      light.position.set(0, 4.3, 0);

      const pistons = [];
      for (let p = -1; p <= 1; p++) {
        const pis = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.55, 8),
          new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.3 })
        );
        pis.position.set(p * 0.42, 1.45, 0);
        g.add(pis);
        pistons.push(pis);
      }

      g.add(body, pole, bulb, light);
      scene.add(g);
      colliders.push({ x: pt[0], z: pt[1], hw: 0.9, hd: 0.65 });

      generators.push({
        id: idx, x: pt[0], z: pt[1], group: g, bulbMat, light, pistons,
        progress: 0, done: false, explodeFlash: 0
      });
    });

    // Dead Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 1 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x0f1a18, roughness: 0.95 });
    const treeCoords = [
      [-28, -6], [-30, 8], [-26, 28], [-10, 28], [16, 28], [30, 22],
      [30, -8], [28, -28], [-6, -28], [-30, -28], [8, -26], [18, -10]
    ];
    treeCoords.forEach(([tx, tz]) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 4.8, 7), trunkMat);
      trunk.position.y = 2.4;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.5, 7), crownMat);
      crown.position.y = 5.2;
      tg.add(trunk, crown);
      scene.add(tg);
      colliders.push({ x: tx, z: tz, hw: 0.55, hd: 0.55 });
    });
  }

  // ==================== CHARACTERS ====================
  function createHumanoid(shirtColor, pantsColor, skinColor, scale, isKiller) {
    const root = new THREE.Group();
    const sMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
    const pMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9 });
    const kMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.32), sMat);
    torso.position.y = 1.15;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), kMat);
    head.position.y = 1.72;
    root.add(head);

    const lArm = new THREE.Group();
    lArm.position.set(-0.38, 1.44, 0);
    const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, 0.16), sMat);
    lArmMesh.position.y = -0.28;
    lArm.add(lArmMesh);
    root.add(lArm);

    const rArm = new THREE.Group();
    rArm.position.set(0.38, 1.44, 0);
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, 0.16), sMat);
    rArmMesh.position.y = -0.28;
    rArm.add(rArmMesh);
    root.add(rArm);

    const lLeg = new THREE.Group();
    lLeg.position.set(-0.16, 0.78, 0);
    const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.76, 0.19), pMat);
    lLegMesh.position.y = -0.38;
    lLeg.add(lLegMesh);
    root.add(lLeg);

    const rLeg = new THREE.Group();
    rLeg.position.set(0.16, 0.78, 0);
    const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.76, 0.19), pMat);
    rLegMesh.position.y = -0.38;
    rLeg.add(rLegMesh);
    root.add(rLeg);

    if (isKiller) {
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
      eyeL.position.set(-0.08, 1.75, 0.2);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.08;
      root.add(eyeL, eyeR);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.95, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.2 })
      );
      blade.position.set(0, -0.78, 0.22);
      blade.rotation.x = Math.PI / 2.6;
      rArm.add(blade);

      const stain = new THREE.Mesh(
        new THREE.CircleGeometry(3.6, 20, -Math.PI / 4, Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xff1111, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      stain.rotation.x = -Math.PI / 2;
      stain.rotation.z = -Math.PI / 2;
      stain.position.set(0, 0.05, 0.2);
      root.add(stain);

      const kLight = new THREE.PointLight(0xff1a1a, 1.3, 8);
      kLight.position.set(0, 1.6, 1.2);
      root.add(kLight);
    } else {
      const sLight = new THREE.PointLight(0xcbe2ff, 0.65, 9);
      sLight.position.set(0, 1.5, 0.6);
      root.add(sLight);
    }

    root.scale.setScalar(scale || 1);
    scene.add(root);
    return { root, torso, head, lArm, rArm, lLeg, rLeg, walkPhase: 0 };
  }

  const survivor = createHumanoid(0x2563eb, 0x1f2937, 0xf1c27d, 1.0, false);
  const killer = createHumanoid(0x18181b, 0x0f0f12, 0xd4d4d8, 1.24, true);

  const playerPos = new THREE.Vector3(0, 0, 26);
  let playerYaw = Math.PI;
  let camYaw = Math.PI;
  let camPitch = 0.24;

  const killerAI = {
    pos: new THREE.Vector3(-22, 0, -24),
    yaw: 0,
    state: 'patrol',
    target: new THREE.Vector3(0, 0, -10),
    patrolIdx: 0,
    timer: 0,
    breakingPallet: null
  };

  function resolveCollisions(pos, radius, ignoreWindows) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.active === false) continue;
      if (ignoreWindows && c.isWindow) continue;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const px = (c.hw + radius) - Math.abs(dx);
      const pz = (c.hd + radius) - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) pos.x += dx >= 0 ? px : -px;
        else pos.z += dz >= 0 ? pz : -pz;
      }
    }
    pos.x = Math.max(-MAP_HALF + 1.2, Math.min(MAP_HALF - 1.2, pos.x));
    if (!state.gateOpen) {
      pos.z = Math.max(-MAP_HALF + 1.2, Math.min(MAP_HALF - 1.2, pos.z));
    } else {
      pos.z = Math.min(MAP_HALF - 1.2, pos.z);
    }
  }

  // ==================== UI HELPERS ====================
  const elObjText = document.getElementById('obj-text');
  const elGenCount = document.getElementById('gen-count-label');
  const elBpVal = document.getElementById('bp-val');
  const elStatusIcon = document.getElementById('status-icon');
  const elStatusState = document.getElementById('status-state');
  const elToastBox = document.getElementById('toast-box');
  const elPrompt = document.getElementById('prompt-banner');
  const elProgWrap = document.getElementById('progress-wrap');
  const elProgTitle = document.getElementById('progress-title');
  const elProgPct = document.getElementById('progress-pct');
  const elProgFill = document.getElementById('progress-fill');
  const elTerror = document.getElementById('terror-vignette');
  const elBlood = document.getElementById('blood-vignette');
  const elSkillWrap = document.getElementById('skillcheck-wrap');
  const elSkillCanvas = document.getElementById('skillcheck-canvas');
  const skillCtx = elSkillCanvas.getContext('2d');
  const btnSprint = document.getElementById('btn-sprint');
  const btnCrouch = document.getElementById('btn-crouch');
  const btnAction = document.getElementById('btn-action');
  const btnPallet = document.getElementById('btn-pallet');

  function addToast(msg, color) {
    const div = document.createElement('div');
    div.className = 'toast';
    if (color) div.style.borderColor = color;
    div.textContent = msg;
    elToastBox.appendChild(div);
    setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 2600);
  }

  function addBP(amount, reason) {
    state.bp += amount;
    elBpVal.textContent = state.bp.toLocaleString();
    if (reason) addToast(`+${amount} BP • ${reason}`, '#f59e0b');
  }

  function updateHealthHUD() {
    elStatusIcon.classList.remove('injured', 'downed');
    if (state.health === 2) {
      elStatusIcon.textContent = '♥';
      elStatusState.textContent = 'สถานะ: ปกติ (Healthy)';
      elBlood.style.opacity = '0';
    } else if (state.health === 1) {
      elStatusIcon.textContent = '!';
      elStatusIcon.classList.add('injured');
      elStatusState.textContent = 'สถานะ: บาดเจ็บ (Injured)';
      elBlood.style.opacity = '0.75';
    } else {
      elStatusIcon.textContent = '☠';
      elStatusIcon.classList.add('downed');
      elStatusState.textContent = 'สถานะ: ล้มลง (Downed)';
      elBlood.style.opacity = '1';
    }
  }

  function updateGenHUD() {
    for (let i = 0; i < GENS_NEEDED; i++) {
      const pip = document.getElementById('pip-' + i);
      if (pip) pip.classList.toggle('done', i < state.gensDone);
    }
    elGenCount.textContent = `${Math.min(state.gensDone, GENS_NEEDED)} / ${GENS_NEEDED}`;
    if (state.gatePowered) {
      elObjText.textContent = state.gateOpen ? 'วิ่งออกประตูทางเหนือเพื่อหลบหนี!' : 'ไฟติดแล้ว! ไปเปิดประตูทางออกทิศเหนือ';
    } else {
      elObjText.textContent = `ซ่อมเครื่องปั่นไฟอีก ${GENS_NEEDED - state.gensDone} เครื่อง`;
    }
  }

  // ==================== SKILL CHECK ====================
  function triggerSkillCheck() {
    skillCheck.active = true;
    skillCheck.angle = -Math.PI / 2;
    skillCheck.zoneStart = Math.PI * (0.25 + Math.random() * 0.75);
    skillCheck.zoneLen = 0.62;
    skillCheck.greatLen = 0.18;
    elSkillWrap.style.display = 'flex';
    SFX.skillWarn();
  }

  function cancelSkillCheck() {
    skillCheck.active = false;
    elSkillWrap.style.display = 'none';
  }

  function resolveSkillCheck(hit) {
    if (!skillCheck.active) return;
    const a = ((skillCheck.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const start = ((skillCheck.zoneStart % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const diff = (a - start + Math.PI * 2) % (Math.PI * 2);
    cancelSkillCheck();
    skillCheck.cooldown = 3.8 + Math.random() * 3.5;

    if (hit && diff <= skillCheck.greatLen) {
      if (state.activeGen) state.activeGen.progress = Math.min(100, state.activeGen.progress + 10);
      SFX.skillGood(true);
      addBP(300, 'Great Skill Check!');
    } else if (hit && diff <= skillCheck.zoneLen) {
      if (state.activeGen) state.activeGen.progress = Math.min(100, state.activeGen.progress + 3);
      SFX.skillGood(false);
      addBP(100, 'Good Skill Check');
    } else {
      if (state.activeGen) {
        state.activeGen.progress = Math.max(0, state.activeGen.progress - 12);
        state.activeGen.explodeFlash = 1.0;
        alertKillerTo(state.activeGen.x, state.activeGen.z);
      }
      SFX.explosion();
      addToast('💥 เครื่องปั่นไฟระเบิด! ฆาตกรได้ยินเสียงแล้ว!', '#ef4444');
    }
  }

  function drawSkillCheck() {
    const ctx = skillCtx;
    const cx = 85, cy = 85, r = 64;
    ctx.clearRect(0, 0, 170, 170);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, skillCheck.zoneStart, skillCheck.zoneStart + skillCheck.zoneLen);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, skillCheck.zoneStart, skillCheck.zoneStart + skillCheck.greatLen);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 16;
    ctx.stroke();

    const nx = cx + Math.cos(skillCheck.angle) * (r + 10);
    const ny = cy + Math.sin(skillCheck.angle) * (r + 10);
    const ix = cx + Math.cos(skillCheck.angle) * (r - 16);
    const iy = cy + Math.sin(skillCheck.angle) * (r - 16);
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function alertKillerTo(x, z) {
    if (killerAI.state !== 'chase' && killerAI.state !== 'stunned' && killerAI.state !== 'breaking') {
      killerAI.state = 'investigate';
      killerAI.target.set(x, 0, z);
    }
  }

  // ==================== PALLET & WINDOW ====================
  function tryPalletOrWindow() {
    if (!gameActive || state.vaultTimer > 0) return;

    if (skillCheck.active) {
      resolveSkillCheck(true);
      return;
    }

    if (state.nearPallet && state.nearPallet.state === 'up') {
      const p = state.nearPallet;
      p.state = 'down';
      p.col.active = true;
      SFX.palletSlam();

      const dPlayer = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (dPlayer < 1.35) {
        if (p.horizontal) playerPos.z += (playerPos.z >= p.z ? 1.45 : -1.45);
        else playerPos.x += (playerPos.x >= p.x ? 1.45 : -1.45);
      }

      const dKiller = Math.hypot(killerAI.pos.x - p.x, killerAI.pos.z - p.z);
      if (dKiller < 3.4) {
        killerAI.state = 'stunned';
        killerAI.timer = 3.5;
        SFX.killerStun();
        addBP(1000, 'Pallet Stun! ฆาตกรมึน 3.5 วิ');
      } else {
        addBP(200, 'พับไม้กั้นทาง');
      }
      return;
    }

    if (state.nearWindow) {
      const w = state.nearWindow;
      state.vaultTimer = 0.42;
      state.vaultStart = playerPos.clone();
      state.vaultEnd = playerPos.clone();
      if (w.horizontal) {
        state.vaultEnd.x = w.x;
        state.vaultEnd.z = playerPos.z < w.z ? w.z + 1.35 : w.z - 1.35;
      } else {
        state.vaultEnd.z = w.z;
        state.vaultEnd.x = playerPos.x < w.x ? w.x + 1.35 : w.x - 1.35;
      }
      SFX.vault();
      addBP(150, 'กระโดดข้ามหน้าต่าง');
    }
  }

  // ==================== INPUT & iOS ANTI-ZOOM ====================
  const keys = {};
  let joyX = 0, joyY = 0, joyTouchId = null;
  let lookTouchId = null, lastLookX = 0, lastLookY = 0;
  let mouseDragging = false, lastMouseX = 0, lastMouseY = 0;

  // Prevent iOS Safari double-tap & pinch zoom
  let lastTapTime = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTapTime < 300) {
      e.preventDefault();
    }
    lastTapTime = now;
  }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('gesturechange', (e) => e.preventDefault());
  document.addEventListener('gestureend', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (!gameActive) return;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      state.sprinting = true;
      state.crouching = false;
      btnSprint.classList.add('active');
      btnCrouch.classList.remove('active');
    }
    if (e.code === 'KeyC') {
      state.crouching = !state.crouching;
      if (state.crouching) state.sprinting = false;
      btnCrouch.classList.toggle('active', state.crouching);
      btnSprint.classList.toggle('active', state.sprinting);
    }
    if (e.code === 'KeyE') state.holdingAction = true;
    if (e.code === 'Space') {
      e.preventDefault();
      tryPalletOrWindow();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      state.sprinting = false;
      btnSprint.classList.remove('active');
    }
    if (e.code === 'KeyE') state.holdingAction = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (!gameActive) return;
    mouseDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDragging || !gameActive) return;
    camYaw -= (e.clientX - lastMouseX) * 0.0055;
    camPitch = Math.max(0.05, Math.min(0.68, camPitch + (e.clientY - lastMouseY) * 0.004));
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });
  window.addEventListener('mouseup', () => { mouseDragging = false; });

  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');

  function updateJoy(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyX = dx / maxR;
    joyY = dy / maxR;
  }

  joyZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (joyTouchId === null) {
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      updateJoy(t.clientX, t.clientY);
    }
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) {
        updateJoy(t.clientX, t.clientY);
      } else if (t.identifier === lookTouchId && gameActive) {
        camYaw -= (t.clientX - lastLookX) * 0.0065;
        camPitch = Math.max(0.05, Math.min(0.68, camPitch + (t.clientY - lastLookY) * 0.0045));
        lastLookX = t.clientX;
        lastLookY = t.clientY;
      }
    }
  }, { passive: false });

  function endTouch(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        joyX = 0;
        joyY = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      }
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  }
  window.addEventListener('touchend', endTouch);
  window.addEventListener('touchcancel', endTouch);

  canvas.addEventListener('touchstart', (e) => {
    if (!gameActive) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (lookTouchId === null && t.identifier !== joyTouchId) {
        lookTouchId = t.identifier;
        lastLookX = t.clientX;
        lastLookY = t.clientY;
      }
    }
  }, { passive: true });

  btnSprint.addEventListener('click', () => {
    state.sprinting = !state.sprinting;
    if (state.sprinting) state.crouching = false;
    btnSprint.classList.toggle('active', state.sprinting);
    btnCrouch.classList.toggle('active', state.crouching);
  });
  btnCrouch.addEventListener('click', () => {
    state.crouching = !state.crouching;
    if (state.crouching) state.sprinting = false;
    btnCrouch.classList.toggle('active', state.crouching);
    btnSprint.classList.toggle('active', state.sprinting);
  });
  btnPallet.addEventListener('click', tryPalletOrWindow);

  btnAction.addEventListener('touchstart', (e) => {
    e.preventDefault();
    state.holdingAction = true;
    btnAction.classList.add('active');
  }, { passive: false });
  btnAction.addEventListener('touchend', () => {
    state.holdingAction = false;
    btnAction.classList.remove('active');
  });
  btnAction.addEventListener('mousedown', () => {
    state.holdingAction = true;
    btnAction.classList.add('active');
  });
  window.addEventListener('mouseup', () => {
    state.holdingAction = false;
    btnAction.classList.remove('active');
  });

  elSkillWrap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    resolveSkillCheck(true);
  });

  document.getElementById('btn-mute').addEventListener('click', () => {
    SFX.muted = !SFX.muted;
    document.getElementById('btn-mute').textContent = SFX.muted ? '🔇' : '🔊';
  });
  document.getElementById('btn-help').addEventListener('click', () => {
    document.getElementById('help-modal').style.display = 'flex';
  });
  document.getElementById('btn-close-help').addEventListener('click', () => {
    document.getElementById('help-modal').style.display = 'none';
  });
  document.getElementById('btn-start').addEventListener('click', () => {
    SFX.init();
    document.getElementById('start-screen').style.display = 'none';
    resetGame();
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    SFX.init();
    document.getElementById('end-screen').style.display = 'none';
    resetGame();
  });

  // ==================== SCRATCH MARKS ====================
  const scratchGeo = new THREE.PlaneGeometry(0.45, 0.9);
  function spawnScratchMark(pos, yaw) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.72, depthWrite: false });
    const m = new THREE.Mesh(scratchGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -yaw + (Math.random() - 0.5) * 0.6;
    m.position.set(pos.x + (Math.random() - 0.5) * 0.4, 0.04, pos.z + (Math.random() - 0.5) * 0.4);
    scene.add(m);
    scratchMarks.push({ mesh: m, mat, life: 6.0 });
  }

  // ==================== RESET & END GAME ====================
  function resetGame() {
    state.bp = 0;
    state.gensDone = 0;
    state.gatePowered = false;
    state.gateProgress = 0;
    state.gateOpen = false;
    state.health = 2;
    state.hitBoostTimer = 0;
    state.invulnTimer = 0;
    state.vaultTimer = 0;
    state.sprinting = false;
    state.crouching = false;
    state.holdingAction = false;
    state.activeGen = null;
    state.activeGate = false;
    state.startTime = performance.now();

    btnSprint.classList.remove('active');
    btnCrouch.classList.remove('active');
    btnAction.classList.remove('active');
    cancelSkillCheck();
    skillCheck.cooldown = 4.0;

    playerPos.set(0, 0, 26);
    playerYaw = Math.PI;
    camYaw = Math.PI;
    camPitch = 0.24;

    killerAI.pos.set(-22, 0, -24);
    killerAI.state = 'patrol';
    killerAI.patrolIdx = 0;
    killerAI.timer = 0;
    killerAI.breakingPallet = null;
    killerAI.target.set(generators[0].x, 0, generators[0].z);

    generators.forEach((g) => {
      g.progress = 0;
      g.done = false;
      g.explodeFlash = 0;
      g.bulbMat.color.setHex(0xf97316);
      g.light.color.setHex(0xf97316);
      g.light.intensity = 1.1;
    });

    pallets.forEach((p) => {
      p.state = 'up';
      p.dropAnim = 0;
      p.col.active = false;
      p.plank.visible = true;
      p.plank.position.set(0.9, 1.0, 0);
      p.plank.rotation.set(0, 0, -0.22);
    });

    if (exitGate) {
      exitGate.doorMesh.position.y = 2.3;
      exitGate.doorCollider.active = true;
      exitGate.gateLightMat.color.setHex(0xef4444);
      exitGate.gatePointLight.color.setHex(0xef4444);
      exitGate.gatePointLight.intensity = 0.4;
    }

    scratchMarks.forEach((s) => scene.remove(s.mesh));
    scratchMarks.length = 0;

    elBpVal.textContent = '0';
    updateHealthHUD();
    updateGenHUD();
    gameActive = true;
    addToast('ซ่อมเครื่องปั่นไฟ 3 เครื่องเพื่อเปิดประตูทางออก!', '#f59e0b');
  }

  function endGame(escaped) {
    gameActive = false;
    state.holdingAction = false;
    cancelSkillCheck();
    elProgWrap.style.display = 'none';
    elPrompt.style.display = 'none';
    elTerror.style.opacity = '0';

    if (escaped) addBP(5000, 'หลบหนีสำเร็จ!');
    const secs = Math.floor((performance.now() - state.startTime) / 1000);
    const endTitle = document.getElementById('end-title');
    endTitle.textContent = escaped ? 'หลบหนีจากสายหมอกสำเร็จ!' : 'ถูกฆาตกรสังเวยแล้ว...';
    endTitle.style.color = escaped ? '#4ade80' : '#ef4444';
    document.getElementById('end-stats').innerHTML =
      `เวลาเอาชีวิตรอด: <b>${secs} วินาที</b><br>` +
      `เครื่องปั่นไฟที่ซ่อมเสร็จ: <b>${state.gensDone} / ${GENS_NEEDED}</b><br>` +
      `แต้มเลือด (Bloodpoints): <b style="color:#f87171">${state.bp.toLocaleString()} BP</b>`;
    document.getElementById('end-screen').style.display = 'flex';
  }

  function animateChar(charObj, speed, dt, crouching, stunned) {
    if (stunned) {
      charObj.torso.rotation.x = -0.35;
      charObj.lArm.rotation.x = -1.4;
      charObj.rArm.rotation.x = -1.4;
      return;
    }
    charObj.torso.position.y = crouching ? 0.92 : 1.15;
    charObj.head.position.y = crouching ? 1.48 : 1.72;
    charObj.torso.rotation.x = crouching ? 0.35 : (speed > 0.2 ? 0.14 : 0);

    if (speed > 0.2) {
      charObj.walkPhase += dt * (speed * 2.1);
      const s = Math.sin(charObj.walkPhase);
      charObj.lLeg.rotation.x = s * 0.72;
      charObj.rLeg.rotation.x = -s * 0.72;
      charObj.lArm.rotation.x = -s * 0.6;
      charObj.rArm.rotation.x = s * 0.6;
    } else {
      charObj.lLeg.rotation.x *= 0.82;
      charObj.rLeg.rotation.x *= 0.82;
      charObj.lArm.rotation.x *= 0.82;
      charObj.rArm.rotation.x *= 0.82;
    }
  }

  // ==================== MAIN LOOP ====================
  let lastTime = performance.now();

  function loop(now) {
    animFrameId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (gameActive) {
      updatePlayer(dt);
      updateKiller(dt);
      updateWorld(dt, now * 0.001);
    }

    const camDist = 4.6;
    const camHeight = state.crouching ? 1.55 : 2.1;
    const targetX = playerPos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const targetZ = playerPos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    const targetY = Math.max(0.8, camHeight + Math.sin(camPitch) * camDist);

    camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.22);
    camera.lookAt(playerPos.x, state.crouching ? 1.05 : 1.45, playerPos.z);

    renderer.render(scene, camera);
  }

  function updatePlayer(dt) {
    if (state.hitBoostTimer > 0) state.hitBoostTimer -= dt;
    if (state.invulnTimer > 0) state.invulnTimer -= dt;

    if (state.vaultTimer > 0) {
      state.vaultTimer -= dt;
      const t = 1 - Math.max(0, state.vaultTimer / 0.42);
      playerPos.lerpVectors(state.vaultStart, state.vaultEnd, t);
      survivor.root.position.set(playerPos.x, Math.sin(t * Math.PI) * 0.85, playerPos.z);
      return;
    }

    state.activeGen = null;
    state.activeGate = false;
    state.nearPallet = null;
    state.nearWindow = null;

    let bestGenDist = 2.6;
    for (let i = 0; i < generators.length; i++) {
      const g = generators[i];
      if (g.done) continue;
      const d = Math.hypot(playerPos.x - g.x, playerPos.z - g.z);
      if (d < bestGenDist) { bestGenDist = d; state.activeGen = g; }
    }

    if (state.gatePowered && !state.gateOpen && exitGate) {
      const dg = Math.hypot(playerPos.x - exitGate.switchPos.x, playerPos.z - exitGate.switchPos.z);
      if (dg < 2.8) state.activeGate = true;
    }

    for (let i = 0; i < pallets.length; i++) {
      const p = pallets[i];
      if (p.state === 'up' && Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < 2.3) {
        state.nearPallet = p;
        break;
      }
    }
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      if (Math.hypot(playerPos.x - w.x, playerPos.z - w.z) < 2.0) {
        state.nearWindow = w;
        break;
      }
    }

    btnPallet.classList.toggle('action-ready', Boolean(state.nearPallet || state.nearWindow || skillCheck.active));
    btnAction.classList.toggle('action-ready', Boolean(state.activeGen || state.activeGate));

    if (state.activeGen) {
      elPrompt.textContent = '🔧 กดค้าง [ซ่อม/เปิด] หรือ [E] เพื่อซ่อมเครื่องปั่นไฟ';
      elPrompt.style.display = 'block';
    } else if (state.activeGate) {
      elPrompt.textContent = '🚪 กดค้าง [ซ่อม/เปิด] หรือ [E] เพื่อเปิดประตูทางออก';
      elPrompt.style.display = 'block';
    } else if (state.nearPallet) {
      elPrompt.textContent = '🪵 กด [พับไม้/ข้าม] หรือ [Space] เพื่อพับไม้';
      elPrompt.style.display = 'block';
    } else if (state.nearWindow) {
      elPrompt.textContent = '🪟 กด [พับไม้/ข้าม] หรือ [Space] เพื่อกระโดดข้าม';
      elPrompt.style.display = 'block';
    } else {
      elPrompt.style.display = 'none';
    }

    let mx = joyX, mz = joyY;
    if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

    const mag = Math.hypot(mx, mz);
    const isDoingTask = state.holdingAction && (state.activeGen || state.activeGate) && mag < 0.2;

    if (isDoingTask) {
      elProgWrap.style.display = 'flex';
      if (state.activeGen) {
        const g = state.activeGen;
        g.progress = Math.min(100, g.progress + dt * 9.5);
        elProgTitle.textContent = 'กำลังซ่อมเครื่องปั่นไฟ...';
        elProgPct.textContent = Math.floor(g.progress) + '%';
        elProgFill.style.width = g.progress + '%';

        if (!skillCheck.active) {
          skillCheck.cooldown -= dt;
          if (skillCheck.cooldown <= 0 && g.progress < 92) triggerSkillCheck();
        } else {
          skillCheck.angle += dt * skillCheck.speed;
          drawSkillCheck();
          if (skillCheck.angle > Math.PI * 1.5) resolveSkillCheck(false);
        }

        if (g.progress >= 100) {
          g.done = true;
          g.bulbMat.color.setHex(0x22c55e);
          g.light.color.setHex(0x22c55e);
          g.light.intensity = 1.8;
          cancelSkillCheck();
          state.gensDone++;
          SFX.genDone();
          addBP(1250, 'ซ่อมเครื่องปั่นไฟสำเร็จ!');
          if (state.gensDone >= GENS_NEEDED && !state.gatePowered) {
            state.gatePowered = true;
            exitGate.gateLightMat.color.setHex(0x22c55e);
            exitGate.gatePointLight.color.setHex(0x22c55e);
            exitGate.gatePointLight.intensity = 2.4;
            SFX.gateHorn();
            addToast('⚡ ไฟมาแล้ว! ประตูทางออกทิศเหนือพร้อมเปิด!', '#22c55e');
          }
          updateGenHUD();
        }
      } else if (state.activeGate) {
        cancelSkillCheck();
        state.gateProgress = Math.min(100, state.gateProgress + dt * 16);
        elProgTitle.textContent = 'กำลังสับสวิตช์เปิดประตู...';
        elProgPct.textContent = Math.floor(state.gateProgress) + '%';
        elProgFill.style.width = state.gateProgress + '%';
        if (state.gateProgress >= 100) {
          state.gateOpen = true;
          exitGate.doorCollider.active = false;
          SFX.gateHorn();
          addBP(1500, 'เปิดประตูทางออกแล้ว! รีบหนี!');
          updateGenHUD();
        }
      }
      animateChar(survivor, 0, dt, true, false);
      return;
    } else {
      elProgWrap.style.display = 'none';
      if (skillCheck.active) resolveSkillCheck(false);
    }

    let moveSpeed = 0;
    if (mag > 0.08) {
      const nx = mx / Math.max(1, mag);
      const nz = mz / Math.max(1, mag);
      const baseSpeed = state.crouching ? 2.6 : (state.sprinting ? 6.4 : 4.3);
      moveSpeed = baseSpeed + (state.hitBoostTimer > 0 ? 3.2 : 0);

      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      const vx = nx * cosY + nz * sinY;
      const vz = -nx * sinY + nz * cosY;

      playerPos.x += vx * moveSpeed * dt;
      playerPos.z += vz * moveSpeed * dt;
      resolveCollisions(playerPos, 0.45, false);

      const targetYaw = Math.atan2(vx, vz);
      let diff = targetYaw - playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYaw += diff * Math.min(1, dt * 12);

      if (state.sprinting) {
        state.scratchTimer -= dt;
        if (state.scratchTimer <= 0) {
          state.scratchTimer = 0.24;
          spawnScratchMark(playerPos, playerYaw);
        }
      }
    }

    survivor.root.position.set(playerPos.x, 0, playerPos.z);
    survivor.root.rotation.y = playerYaw;
    animateChar(survivor, moveSpeed, dt, state.crouching, false);

    if (state.gateOpen && playerPos.z < exitGate.exitZ) {
      endGame(true);
    }
  }

  function updateKiller(dt) {
    const k = killerAI;
    const distToPlayer = Math.hypot(playerPos.x - k.pos.x, playerPos.z - k.pos.z);

    const terrorMax = 22;
    const terrorIntensity = Math.max(0, 1 - distToPlayer / terrorMax);
    elTerror.style.opacity = (terrorIntensity * 0.85).toFixed(2);
    if (terrorIntensity > 0.05) {
      state.heartbeatTimer -= dt;
      if (state.heartbeatTimer <= 0) {
        SFX.heartbeat(terrorIntensity);
        state.heartbeatTimer = Math.max(0.32, 1.15 - terrorIntensity * 0.82);
      }
    }

    if (k.state === 'stunned' || k.state === 'cooldown') {
      k.timer -= dt;
      animateChar(killer, 0, dt, false, k.state === 'stunned');
      if (k.timer <= 0) k.state = 'chase';
      return;
    }

    if (k.state === 'breaking') {
      k.timer -= dt;
      animateChar(killer, 0, dt, false, false);
      if (k.timer <= 0 && k.breakingPallet) {
        k.breakingPallet.state = 'broken';
        k.breakingPallet.col.active = false;
        k.breakingPallet.plank.visible = false;
        k.breakingPallet = null;
        SFX.palletSlam();
        k.state = 'chase';
      }
      return;
    }

    const detectRange = state.crouching ? 9.5 : (state.sprinting ? 19.5 : 14.5);
    if (distToPlayer < detectRange) {
      k.state = 'chase';
    } else if (k.state === 'chase' && distToPlayer > 25) {
      k.state = 'patrol';
    }

    let targetX = k.target.x, targetZ = k.target.z;
    let kSpeed = 4.2;

    if (k.state === 'chase') {
      targetX = playerPos.x;
      targetZ = playerPos.z;
      kSpeed = 5.45;
    } else if (k.state === 'patrol') {
      const g = generators[k.patrolIdx % generators.length];
      targetX = g.x;
      targetZ = g.z;
      if (Math.hypot(targetX - k.pos.x, targetZ - k.pos.z) < 2.5) {
        k.patrolIdx = (k.patrolIdx + 1) % generators.length;
      }
    } else if (k.state === 'investigate') {
      kSpeed = 4.9;
      if (Math.hypot(targetX - k.pos.x, targetZ - k.pos.z) < 2.2) {
        k.state = 'patrol';
      }
    }

    for (let i = 0; i < pallets.length; i++) {
      const p = pallets[i];
      if (p.state === 'down' && Math.hypot(k.pos.x - p.x, k.pos.z - p.z) < 1.95) {
        k.state = 'breaking';
        k.breakingPallet = p;
        k.timer = 2.0;
        addToast('🪓 ฆาตกรกำลังทำลายไม้พับ!', '#f87171');
        return;
      }
    }

    const dx = targetX - k.pos.x;
    const dz = targetZ - k.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    k.pos.x += (dx / d) * kSpeed * dt;
    k.pos.z += (dz / d) * kSpeed * dt;
    resolveCollisions(k.pos, 0.55, false);

    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - k.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    k.yaw += diff * Math.min(1, dt * 8);

    killer.root.position.set(k.pos.x, 0, k.pos.z);
    killer.root.rotation.y = k.yaw;
    animateChar(killer, kSpeed, dt, false, false);

    if (distToPlayer < 1.65 && state.invulnTimer <= 0 && state.vaultTimer <= 0) {
      state.health--;
      state.invulnTimer = 2.4;
      state.hitBoostTimer = 1.8;
      k.state = 'cooldown';
      k.timer = 1.7;
      SFX.hit();
      updateHealthHUD();
      if (state.health <= 0) {
        endGame(false);
      } else {
        addToast('🩸 ถูกฟัน! วิ่งหนีตอนได้บูสต์ความเร็ว!', '#ef4444');
      }
    }
  }

  function updateWorld(dt, t) {
    for (let i = 0; i < generators.length; i++) {
      const g = generators[i];
      const rate = g.done ? 10 : (g.progress > 0 ? 2 + g.progress * 0.08 : 0);
      if (rate > 0) {
        g.pistons.forEach((pis, idx) => {
          pis.position.y = 1.42 + Math.sin(t * rate + idx * 2.1) * 0.14;
        });
      }
      if (g.explodeFlash > 0) {
        g.explodeFlash -= dt * 2.5;
        g.light.intensity = 1.1 + g.explodeFlash * 5;
      } else if (!g.done) {
        g.light.intensity = 0.85 + Math.sin(t * 4 + i) * 0.3;
      }
    }

    for (let i = 0; i < pallets.length; i++) {
      const p = pallets[i];
      if (p.state === 'down' && p.dropAnim < 1) {
        p.dropAnim = Math.min(1, p.dropAnim + dt * 7);
        p.plank.rotation.z = -0.22 + p.dropAnim * (-Math.PI / 2 + 0.22);
        p.plank.position.set(0.9 * (1 - p.dropAnim), 1.0 - 0.82 * p.dropAnim, 0);
      }
    }

    if (state.gateOpen && exitGate && exitGate.doorMesh.position.y < 6.4) {
      exitGate.doorMesh.position.y += dt * 2.2;
    }

    for (let i = scratchMarks.length - 1; i >= 0; i--) {
      const s = scratchMarks[i];
      s.life -= dt;
      s.mat.opacity = Math.max(0, (s.life / 6.0) * 0.72);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        scratchMarks.splice(i, 1);
      }
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  buildMap();
  window.onload = () => {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    lastTime = performance.now();
    loop(lastTime);
  };
})();