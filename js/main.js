cat << 'EOF' > js/main.js
(function () {
  'use strict';

  // ---- Audio ----
  let audioCtx = null;
  let muted = false;
  function initAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }
  function beep(f1, dur, type, vol, f2) {
    if (muted || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f1, now);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
      g.gain.setValueAtTime(vol || 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(now); o.stop(now + dur);
    } catch (e) {}
  }

  // ---- Scene & Renderer (Mobile-Optimized) ----
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x112536);
  scene.fog = new THREE.FogExp2(0x122638, 0.018);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 140);
  scene.add(new THREE.HemisphereLight(0x9be0ff, 0x4b3b2e, 1.35));
  const dirLight = new THREE.DirectionalLight(0xcceeff, 1.25);
  dirLight.position.set(10, 24, 12);
  scene.add(dirLight);

  // ---- Floor Texture ----
  function makeFloorTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#333d4b'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(15,23,35,0.65)'; ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 128, 128); ctx.strokeRect(128, 0, 128, 128);
    ctx.strokeRect(0, 128, 128, 128); ctx.strokeRect(128, 128, 128, 128);
    ctx.strokeStyle = 'rgba(56,189,248,0.16)'; ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 18);
    return t;
  }

  // ---- Non-Blocky Sculpted Anime RPG Character ----
  function createHero() {
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5cdb2, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xeab979, roughness: 0.45 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.48, metalness: 0.25 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0xb0b5cc, roughness: 0.65 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1d212d, roughness: 0.4, metalness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8b263, roughness: 0.3, metalness: 0.8 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.7 });

    // Sculpted Torso (LatheGeometry)
    const torsoPts = [
      new THREE.Vector2(0.01, 0), new THREE.Vector2(0.16, 0.02),
      new THREE.Vector2(0.145, 0.15), new THREE.Vector2(0.195, 0.46), new THREE.Vector2(0.08, 0.57)
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
    torsoGeo.scale(1.08, 1, 0.72);
    const torso = new THREE.Mesh(torsoGeo, coatMat); torso.position.y = 0.88; body.add(torso);

    // Flared Coat Tail
    const tailGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.24, 0), new THREE.Vector2(0.20, 0.16), new THREE.Vector2(0.16, 0.3)
    ], 20, Math.PI * 0.15, Math.PI * 1.7);
    tailGeo.scale(1.06, 1, 0.82);
    const coatTail = new THREE.Mesh(tailGeo, coatMat); coatTail.position.y = 0.62; coatTail.rotation.y = Math.PI;
    body.add(coatTail);

    // Gold shoulder chain & cyan arm ribbon
    const chain = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 1.38, -0.08), new THREE.Vector3(0, 1.3, -0.14), new THREE.Vector3(0.18, 1.38, -0.07)
    ]), 12, 0.011, 6, false), goldMat);
    body.add(chain);

    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 1.32, -0.02), new THREE.Vector3(-0.31, 1.06, -0.08), new THREE.Vector3(-0.27, 0.82, -0.12)
    ]), 10, 0.02, 6, false), cyanMat);
    body.add(ribbon);

    // Head & Hair + Articulated Braid
    const head = new THREE.Group(); head.position.y = 1.66; body.add(head);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), skinMat);
    headMesh.scale.set(0.95, 1.04, 0.96); head.add(headMesh);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.198, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hairCap.position.set(0, 0.02, 0.01); head.add(hairCap);

    // Cyan hairpin feather
    const pin = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.12, 0.08), new THREE.Vector3(0.19, 0.04, 0.02), new THREE.Vector3(0.17, -0.06, -0.03)
    ]), 8, 0.015, 6, false), cyanMat);
    head.add(pin);

    const braid = [];
    let pNode = head;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? -0.02 : -0.1, i === 0 ? 0.17 : 0.01);
      const sc = 1 - i * 0.09;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.055 * sc, 10, 8), hairMat);
      b.scale.set(1.0, 1.35, 0.8); b.position.y = -0.045;
      seg.add(b); pNode.add(seg); braid.push(seg); pNode = seg;
    }

    // Tapered Arms & Legs
    function mkArm(side) {
      const sh = new THREE.Group(); sh.position.set(side * 0.23, 1.36, 0);
      sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), coatMat));
      const ua = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.27, 12), coatMat); ua.position.y = -0.14; sh.add(ua);
      const el = new THREE.Group(); el.position.y = -0.27;
      const fa = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.035, 0.25, 12), coatMat); fa.position.y = -0.13; el.add(fa);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skinMat); h.position.y = -0.27; el.add(h);
      sh.add(el); body.add(sh);
      return { sh, el };
    }
    function mkLeg(side) {
      const hp = new THREE.Group(); hp.position.set(side * 0.1, 0.88, 0);
      const th = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.42, 12), pantsMat); th.position.y = -0.21; hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.42;
      const cf = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.043, 0.36, 12), bootMat); cf.position.y = -0.18; kn.add(cf);
      const ft = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), bootMat); ft.scale.set(0.95, 0.65, 1.7); ft.position.set(0, -0.39, -0.04); kn.add(ft);
      hp.add(kn); body.add(hp);
      return { hp, kn };
    }
    const lArm = mkArm(-1), rArm = mkArm(1), lLeg = mkLeg(-1), rLeg = mkLeg(1);

    // Crystal Blade
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.046, 1.05, 4), cyanMat);
    blade.scale.set(1, 1, 0.25); blade.position.set(0, -0.28, -0.45); blade.rotation.x = -Math.PI / 2;
    rArm.el.add(blade);

    const fill = new THREE.PointLight(0xffe6c2, 0.9, 6); fill.position.set(0.6, 2.2, 1.2); root.add(fill);
    return { root, body, braid, lArm, rArm, lLeg, rLeg, phase: 0 };
  }

  // ---- Build World ----
  const colliders = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(52, 66), new THREE.MeshStandardMaterial({ map: makeFloorTex(), roughness: 0.78 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -9; scene.add(floor);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1b2736, roughness: 0.5, metalness: 0.55 });
  const glowCyan = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 1.4 });
  const glowAmber = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 1.5 });

  [10, 0, -10, -20, -30].forEach(pz => {
    [-11.5, 11.5].forEach(px => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 11, 14), metalMat);
      col.position.set(px, 5.5, pz); scene.add(col);
      colliders.push({ x: px, z: pz, r: 1.3 });
      if (Math.abs(pz) % 20 === 0) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), glowAmber);
        lamp.position.set(px + (px > 0 ? -1.4 : 1.4), 0.55, pz); scene.add(lamp);
        const pl = new THREE.PointLight(0xffb454, 1.2, 14); pl.position.set(lamp.position.x, 1.2, pz); scene.add(pl);
      }
    });
  });

  // Giant Cyan Crystal Lanterns
  [{ x: 4.5, z: -12 }, { x: -15, z: -8 }, { x: 15, z: -22 }].forEach(cs => {
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), glowCyan);
    crys.scale.set(0.75, 1.65, 0.75); crys.position.set(cs.x, 2.0, cs.z); crys.rotation.z = -0.15; scene.add(crys);
    const l = new THREE.PointLight(0x38bdf8, 1.8, 18); l.position.set(cs.x, 2.5, cs.z); scene.add(l);
    colliders.push({ x: cs.x, z: cs.z, r: 1.3 });
  });

  // Surface Portal
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.14, 12, 32), glowCyan);
  portalRing.position.set(0, 3.2, -35); scene.add(portalRing);

  // ---- Chests ----
  const chests = [];
  function addChest(x, z, name, gold) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.65 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.76), wood); base.position.y = 0.28; g.add(base);
    const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.56, -0.38);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.16, 14, 1, false, 0, Math.PI), wood);
    lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.z = 0.38; lidPivot.add(lid); g.add(lidPivot);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    spark.position.y = 1.3; g.add(spark);
    g.position.set(x, 0, z); scene.add(g);
    chests.push({ g, lidPivot, spark, x, z, opened: false, prog: 0, name, gold });
  }
  addChest(1.9, 1.8, 'คริสตัลฟื้นฟู', 150);
  addChest(-13.5, -13, 'ดาบแสงดาว +2', 220);
  addChest(13.5, -18, 'แก่นอีเธอร์', 280);

  // ---- Enemies ----
  const enemies = [];
  function addEnemy(name, x, z, isBoss) {
    const g = new THREE.Group(), s = isBoss ? 1.5 : 1.0;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 14, 12),
      new THREE.MeshStandardMaterial({ color: isBoss ? 0xfacc15 : 0xf43f5e, emissive: isBoss ? 0xf59e0b : 0xe11d48, emissiveIntensity: 1.2 }));
    core.position.y = 1.45 * s; g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82 * s, 0.06 * s, 8, 22), metalMat);
    ring.position.y = 1.45 * s; g.add(ring);
    g.position.set(x, 0, z); scene.add(g);
    const maxHp = isBoss ? 2200 : 800;
    enemies.push({ name, isBoss, g, core, ring, x, z, hx: x, hz: z, hp: maxHp, maxHp, atk: isBoss ? 200 : 100, alive: true, respawn: 0, atkCd: 1.5, ph: Math.random() * 6 });
  }
  addEnemy('ผู้พิทักษ์คริสตัล Lv.11', -6, -7, false);
  addEnemy('ผู้พิทักษ์คริสตัล Lv.12', 7, -14, false);
  addEnemy('ผู้พิทักษ์คริสตัล Lv.12', -7, -21, false);
  addEnemy('อาร์คอนแห่งห้วงลึก [BOSS]', 0, -29, true);

  // ---- Player & Quest State ----
  const hero = createHero();
  hero.root.position.set(-1.2, 0, 8.8); scene.add(hero.root);
  const player = {
    x: -1.2, y: 0, z: 8.8, vy: 0, onGround: true, facing: 0, speed: 7.4,
    hp: 3000, maxHp: 3000, energy: 85, maxEnergy: 100, level: 12, exp: 0, expNext: 900,
    gold: 240, atk: 190, aim: false, atkT: 0, dodgeT: 0, cdE: 0, cdQ: 0, cdR: 0
  };
  const quest = { chests: 0, cGoal: 2, kills: 0, kGoal: 3, portal: false };
  const projectiles = [], particles = [];

  // ---- UI Helpers ----
  const overlay = document.getElementById('world-overlay');
  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.getElementById('toast-box').appendChild(d); setTimeout(() => d.remove(), 2200);
  }
  function renderQuest() {
    document.getElementById('quest-list').innerHTML = [
      { t: `เปิดหีบสมบัติ (${Math.min(quest.chests, quest.cGoal)}/${quest.cGoal})`, ok: quest.chests >= quest.cGoal },
      { t: `กำจัดผู้พิทักษ์ (${Math.min(quest.kills, quest.kGoal)}/${quest.kGoal})`, ok: quest.kills >= quest.kGoal },
      { t: `เปิดประตูวาร์ปสู่พื้นดิน`, ok: quest.portal }
    ].map(i => `<li class="${i.ok ? 'done' : ''}">${i.ok ? '✓' : '•'} ${i.t}</li>`).join('');
  }
  function dmgFloat(wx, wy, wz, text, color) {
    const v = new THREE.Vector3(wx, wy, wz).project(camera); if (v.z > 1) return;
    const d = document.createElement('div'); d.className = 'dmg-float';
    d.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    d.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    d.style.color = color || '#7dd3fc'; d.textContent = text;
    overlay.appendChild(d); setTimeout(() => d.remove(), 850);
  }
  function burst(x, y, z, color, count) {
    const m = new THREE.MeshBasicMaterial({ color }), g = new THREE.SphereGeometry(0.08, 6, 6);
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(g, m); p.position.set(x, y, z); scene.add(p);
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4.5;
      particles.push({ p, vx: Math.cos(a) * s, vy: 1.5 + Math.random() * 3.5, vz: Math.sin(a) * s, life: 0.55 });
    }
  }

  // ---- Combat ----
  function hitEnemy(en, dmg, crit) {
    if (!en.alive) return;
    en.hp = Math.max(0, en.hp - dmg);
    beep(190, 0.1, 'sawtooth', 0.06, 70);
    burst(en.x, 1.4, en.z, crit ? 0xfde047 : 0x38bdf8, crit ? 10 : 6);
    dmgFloat(en.x, 2.3, en.z, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#fde047' : '#7dd3fc');
    if (en.hp <= 0) {
      en.alive = false; en.respawn = 12; en.g.visible = false;
      player.gold += en.isBoss ? 400 : 80; player.energy = Math.min(100, player.energy + 22);
      quest.kills++; renderQuest();
      player.exp += en.isBoss ? 500 : 220;
      if (player.exp >= player.expNext) {
        player.exp -= player.expNext; player.level++; player.maxHp += 300; player.hp = player.maxHp; player.atk += 25;
        toast(`🌟 เลเวลอัป! Lv.${player.level}`);
      }
    }
  }

  function attack() {
    initAudio();
    if (player.atkT > 0.12) return;
    player.atkT = 0.32; player.facing = camYaw;
    if (player.aim) {
      beep(780, 0.14, 'sine', 0.07, 260);
      const dir = new THREE.Vector3(-Math.sin(camYaw), -Math.sin(camPitch) * 0.45, -Math.cos(camYaw)).normalize();
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      b.position.set(player.x, player.y + 1.35, player.z); scene.add(b);
      projectiles.push({ m: b, vx: dir.x * 26, vy: dir.y * 26, vz: dir.z * 26, life: 1.1, dmg: player.atk });
    } else {
      beep(440, 0.12, 'triangle', 0.08, 140);
      burst(player.x - Math.sin(player.facing) * 1.3, 1.2, player.z - Math.cos(player.facing) * 1.3, 0x38bdf8, 6);
      enemies.forEach(en => {
        if (en.alive && Math.hypot(en.x - player.x, en.z - player.z) < 3.6) {
          const crit = Math.random() < 0.3;
          hitEnemy(en, Math.round(player.atk * (crit ? 1.5 : 1)), crit);
          player.energy = Math.min(100, player.energy + 6);
        }
      });
    }
  }

  // ---- Multi-Touch Controls (Left Joystick + Right Camera Drag) ----
  let camYaw = 0, camPitch = 0.12;
  let joyId = null, camTouchId = null, lastCamX = 0, lastCamY = 0;
  const joyVec = { x: 0, y: 0 };
  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');

  joyZone.addEventListener('touchstart', e => {
    e.stopPropagation(); initAudio();
    const t = e.changedTouches[0]; joyId = t.identifier; moveJoy(t.clientX, t.clientY);
  }, { passive: false });
  window.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) moveJoy(t.clientX, t.clientY);
      else if (t.identifier === camTouchId) {
        camYaw -= (t.clientX - lastCamX) * 0.0065;
        camPitch = Math.max(-0.2, Math.min(0.65, camPitch + (t.clientY - lastCamY) * 0.005));
        lastCamX = t.clientX; lastCamY = t.clientY;
      }
    }
  }, { passive: true });
  window.addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) { joyId = null; joyVec.x = 0; joyVec.y = 0; joyKnob.style.transform = 'translate(0,0)'; }
      if (t.identifier === camTouchId) camTouchId = null;
    }
  });
  canvas.addEventListener('touchstart', e => {
    initAudio();
    for (const t of e.changedTouches) {
      if (camTouchId === null && t.identifier !== joyId) {
        camTouchId = t.identifier; lastCamX = t.clientX; lastCamY = t.clientY;
      }
    }
  }, { passive: true });

  function moveJoy(cx, cy) {
    const r = joyZone.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const maxR = 38, dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = dx / dist * maxR; dy = dy / dist * maxR; }
    joyVec.x = dx / maxR; joyVec.y = dy / maxR;
    joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
  }

  // Desktop fallback keys
  const keys = {};
  window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
  window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

  // ---- Wire Action Buttons ----
  document.getElementById('btn-atk').addEventListener('click', attack);
  document.getElementById('btn-jump').addEventListener('click', () => {
    initAudio(); if (player.onGround) { player.vy = 7.8; player.onGround = false; }
  });
  document.getElementById('btn-dodge').addEventListener('click', () => {
    initAudio(); if (player.dodgeT <= 0) { player.dodgeT = 0.28; beep(260, 0.12, 'sine', 0.06, 120); burst(player.x, 1, player.z, 0x7dd3fc, 8); }
  });
  document.getElementById('btn-e').addEventListener('click', () => {
    initAudio(); if (player.cdE > 0) return;
    player.cdE = 5; player.atkT = 0.35; beep(340, 0.3, 'sine', 0.09, 760); burst(player.x, 1.1, player.z, 0x38bdf8, 16);
    enemies.forEach(en => { if (en.alive && Math.hypot(en.x - player.x, en.z - player.z) < 6.4) hitEnemy(en, Math.round(player.atk * 2.1), true); });
  });
  document.getElementById('btn-q').addEventListener('click', () => {
    initAudio(); if (player.cdQ > 0) return;
    if (player.energy < 40) { toast('⚡ พลังงานไม่พอ (40%)'); return; }
    player.energy -= 40; player.cdQ = 10; player.atkT = 0.5;
    beep(520, 0.35, 'triangle', 0.1, 1040); burst(player.x, 1.8, player.z, 0xc084fc, 24);
    toast('🌟 พายุแสงดาว!');
    enemies.forEach(en => { if (en.alive && Math.hypot(en.x - player.x, en.z - player.z) < 9.5) hitEnemy(en, Math.round(player.atk * 3.3), true); });
  });
  document.getElementById('btn-r').addEventListener('click', () => {
    initAudio(); if (player.cdR > 0) return;
    player.cdR = 8; const h = Math.round(player.maxHp * 0.32);
    player.hp = Math.min(player.maxHp, player.hp + h);
    beep(523, 0.25, 'sine', 0.07, 880); dmgFloat(player.x, 2.1, player.z, '+' + h + ' HP', '#4ade80');
  });
  document.getElementById('btn-aim').addEventListener('click', () => {
    player.aim = !player.aim;
    document.getElementById('btn-aim').classList.toggle('active', player.aim);
    document.getElementById('crosshair').classList.toggle('visible', player.aim);
    toast(player.aim ? '🎯 โหมดเล็งยิง' : '⚔️ โหมดดาบระยะประชิด');
  });
  document.getElementById('btn-sound').addEventListener('click', () => {
    muted = !muted; document.getElementById('btn-sound').textContent = muted ? '🔇' : '🔊';
  });
  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  const rotateHint = document.getElementById('rotate-hint');
  rotateHint.classList.add('show');
  document.getElementById('btn-dismiss-rotate').addEventListener('click', () => rotateHint.classList.remove('show'));

  // ---- Interactables ----
  let nearAct = null;
  document.getElementById('interact-btn').addEventListener('click', () => {
    initAudio(); if (!nearAct) return;
    if (nearAct.type === 'chest') {
      const ch = nearAct.obj; ch.opened = true; ch.spark.visible = false;
      player.gold += ch.gold; quest.chests++; renderQuest();
      beep(523, 0.25, 'sine', 0.08, 1046); burst(ch.x, 1, ch.z, 0xfde047, 18);
      toast(`🎁 ได้รับ ${ch.name} (+${ch.gold} Gold)`);
    } else if (nearAct.type === 'portal') {
      if (quest.chests < quest.cGoal || quest.kills < quest.kGoal) { toast('🔒 ทำภารกิจให้ครบก่อน!'); return; }
      quest.portal = true; renderQuest(); burst(0, 3, -35, 0x38bdf8, 28);
      toast('🎉 เปิดประตูสู่พื้นดินสำเร็จ!');
    }
  });

  // ---- Minimap & Nameplates ----
  const mmCtx = document.getElementById('minimap-canvas').getContext('2d');
  const npMap = new Map();

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ---- Main Loop ----
  let lastT = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const t = now * 0.001;

    player.cdE = Math.max(0, player.cdE - dt);
    player.cdQ = Math.max(0, player.cdQ - dt);
    player.cdR = Math.max(0, player.cdR - dt);
    player.atkT = Math.max(0, player.atkT - dt);
    player.dodgeT = Math.max(0, player.dodgeT - dt);
    player.energy = Math.min(100, player.energy + 1.8 * dt);

    let mx = joyVec.x, mz = joyVec.y;
    if (keys['w']) mz = -1; if (keys['s']) mz = 1; if (keys['a']) mx = -1; if (keys['d']) mx = 1;
    const moving = Math.hypot(mx, mz) > 0.08;
    if (moving || player.dodgeT > 0) {
      const len = Math.hypot(mx, mz) || 1;
      const nx = moving ? mx / len : 0, nz = moving ? mz / len : -1;
      const dx = nx * Math.cos(camYaw) + nz * Math.sin(camYaw);
      const dz = -nx * Math.sin(camYaw) + nz * Math.cos(camYaw);
      const spd = player.dodgeT > 0 ? player.speed * 2.2 : player.speed;
      player.x = Math.max(-21, Math.min(21, player.x + dx * spd * dt));
      player.z = Math.max(-37, Math.min(19, player.z + dz * spd * dt));
      for (const c of colliders) {
        const rx = player.x - c.x, rz = player.z - c.z, d = Math.hypot(rx, rz);
        if (d < c.r + 0.5 && d > 0.01) { player.x = c.x + rx / d * (c.r + 0.5); player.z = c.z + rz / d * (c.r + 0.5); }
      }
      const ang = Math.atan2(-dx, -dz);
      let diff = ang - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, dt * 12);
    }

    if (!player.onGround || player.y > 0) {
      player.vy -= 21 * dt; player.y += player.vy * dt;
      if (player.y <= 0) { player.y = 0; player.vy = 0; player.onGround = true; }
    }

    hero.root.position.set(player.x, player.y, player.z);
    hero.root.rotation.y = player.facing;
    hero.phase += moving ? 0.17 : 0.03;
    const sw = moving ? Math.sin(hero.phase) * 0.6 : 0;
    hero.lLeg.hp.rotation.x = sw; hero.rLeg.hp.rotation.x = -sw;
    hero.lArm.sh.rotation.x = -sw * 0.7;
    hero.rArm.sh.rotation.x = player.atkT > 0 ? -1.6 * Math.sin(player.atkT / 0.32 * Math.PI) : sw * 0.7;
    hero.braid.forEach((seg, i) => {
      seg.rotation.z = Math.sin(t * (moving ? 8 : 2) - i * 0.35) * (moving ? 0.11 : 0.03);
      seg.rotation.x = moving ? 0.07 : 0.015;
    });

    // Over-the-shoulder Camera (Character left-of-center)
    const dist = player.aim ? 2.45 : 3.45, rightOff = player.aim ? 0.76 : 0.62;
    const lx = player.x + Math.cos(camYaw) * rightOff, ly = player.y + 1.44, lz = player.z - Math.sin(camYaw) * rightOff;
    camera.position.lerp(new THREE.Vector3(
      lx + Math.sin(camYaw) * Math.cos(camPitch) * dist,
      Math.max(0.6, ly + Math.sin(camPitch) * dist),
      lz + Math.cos(camYaw) * Math.cos(camPitch) * dist
    ), Math.min(1, dt * 12));
    camera.lookAt(lx - Math.sin(camYaw) * 2.5, ly - Math.sin(camPitch) * 1.4, lz - Math.cos(camYaw) * 2.5);

    // Chests & Portal
    portalRing.rotation.z = t * 0.9;
    nearAct = null;
    chests.forEach(ch => {
      if (ch.opened && ch.prog < 1) { ch.prog = Math.min(1, ch.prog + dt * 3); ch.lidPivot.rotation.x = -ch.prog * 1.3; }
      if (!ch.opened) {
        ch.spark.rotation.y = t * 2.2;
        if (Math.hypot(ch.x - player.x, ch.z - player.z) < 2.8) nearAct = { type: 'chest', obj: ch, label: 'เปิดหีบสมบัติ' };
      }
    });
    if (!nearAct && Math.hypot(player.x, -35 - player.z) < 4.5) nearAct = { type: 'portal', label: 'เปิดประตูสู่พื้นดิน' };
    const ib = document.getElementById('interact-btn');
    if (nearAct) { document.getElementById('interact-label').textContent = nearAct.label; ib.style.display = 'flex'; }
    else ib.style.display = 'none';

    // Enemies AI & Nameplates
    const pv = new THREE.Vector3();
    enemies.forEach((en, i) => {
      let el = npMap.get(i);
      if (!el) {
        el = document.createElement('div'); el.className = 'nameplate';
        el.innerHTML = `<div class="np-title ${en.isBoss ? 'boss' : ''}">${en.name}</div><div class="np-hp"><div class="np-fill"></div></div>`;
        overlay.appendChild(el); npMap.set(i, el);
      }
      if (!en.alive) {
        el.style.opacity = '0'; en.respawn -= dt;
        if (en.respawn <= 0) { en.alive = true; en.hp = en.maxHp; en.x = en.hx; en.z = en.hz; en.g.position.set(en.x, 0, en.z); en.g.visible = true; }
        return;
      }
      en.ph += dt * 2.4; en.ring.rotation.y = en.ph; en.g.position.y = Math.sin(en.ph) * 0.14;
      const d = Math.hypot(player.x - en.x, player.z - en.z);
      if (d < 11) {
        if (d > 2.2) { en.x += (player.x - en.x) / d * 2.7 * dt; en.z += (player.z - en.z) / d * 2.7 * dt; en.g.position.x = en.x; en.g.position.z = en.z; }
        else {
          en.atkCd -= dt;
          if (en.atkCd <= 0) {
            en.atkCd = 2.2;
            if (player.dodgeT <= 0) {
              player.hp = Math.max(0, player.hp - en.atk); dmgFloat(player.x, 2, player.z, '-' + en.atk, '#f87171');
              if (player.hp <= 0) { player.hp = player.maxHp; player.x = -1.2; player.z = 8.8; toast('💫 คืนชีพที่จุดเริ่มต้น'); }
            }
          }
        }
      }
      pv.set(en.x, en.isBoss ? 3.4 : 2.4, en.z).project(camera);
      if (pv.z > 1 || d > 28) el.style.opacity = '0';
      else {
        el.style.opacity = '1';
        el.style.left = ((pv.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        el.style.top = ((-pv.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        el.querySelector('.np-fill').style.width = (en.hp / en.maxHp * 100) + '%';
      }
    });

    // Projectiles & Particles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i]; pr.life -= dt;
      pr.m.position.x += pr.vx * dt; pr.m.position.y += pr.vy * dt; pr.m.position.z += pr.vz * dt;
      let hit = false;
      for (const en of enemies) {
        if (en.alive && Math.hypot(en.x - pr.m.position.x, en.z - pr.m.position.z) < 1.2) { hitEnemy(en, pr.dmg, Math.random() < 0.25); hit = true; break; }
      }
      if (hit || pr.life <= 0) { scene.remove(pr.m); projectiles.splice(i, 1); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i]; pt.life -= dt; pt.vy -= 9 * dt;
      pt.p.position.x += pt.vx * dt; pt.p.position.y += pt.vy * dt; pt.p.position.z += pt.vz * dt;
      pt.p.scale.setScalar(Math.max(0.01, pt.life / 0.55));
      if (pt.life <= 0) { scene.remove(pt.p); particles.splice(i, 1); }
    }

    // Minimap
    mmCtx.clearRect(0, 0, 110, 110);
    const plot = (wx, wz, col, r) => {
      const dx = (wx - player.x) * 2.2, dz = (wz - player.z) * 2.2;
      if (dx * dx + dz * dz > 48 * 48) return;
      mmCtx.fillStyle = col; mmCtx.beginPath(); mmCtx.arc(55 + dx, 55 + dz, r, 0, Math.PI * 2); mmCtx.fill();
    };
    plot(0, -35, '#38bdf8', 4);
    chests.forEach(c => { if (!c.opened) plot(c.x, c.z, '#facc15', 3); });
    enemies.forEach(e => { if (e.alive) plot(e.x, e.z, '#f43f5e', e.isBoss ? 4 : 2.8); });
    mmCtx.save(); mmCtx.translate(55, 55); mmCtx.rotate(-camYaw);
    mmCtx.fillStyle = '#38bdf8'; mmCtx.beginPath(); mmCtx.moveTo(0, -6); mmCtx.lineTo(4.5, 4.5); mmCtx.lineTo(-4.5, 4.5); mmCtx.fill(); mmCtx.restore();

    // Update HUD
    document.getElementById('hud-level').textContent = 'Lv.' + player.level;
    document.getElementById('hud-gold').textContent = '🪙 ' + player.gold;
    document.getElementById('hp-bar').style.width = (player.hp / player.maxHp * 100) + '%';
    document.getElementById('hp-text').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    document.getElementById('energy-bar').style.width = player.energy + '%';
    document.getElementById('energy-text').textContent = Math.round(player.energy) + '%';
    [['cd-e', player.cdE], ['cd-q', player.cdQ], ['cd-r', player.cdR]].forEach(([id, v]) => {
      const el = document.getElementById(id);
      el.style.display = v > 0.05 ? 'flex' : 'none';
      if (v > 0.05) el.textContent = v.toFixed(1);
    });

    renderer.render(scene, camera);
  }

  window.onload = () => { resize(); renderQuest(); lastT = performance.now(); loop(lastT); };
})();
EOF