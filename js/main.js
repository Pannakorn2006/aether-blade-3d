(function () {
  'use strict';

  const MODEL_URL = 'models/hero.glb?v=2';
  const MODEL_ROT_Y = Math.PI;
  const MODEL_TARGET_HEIGHT = 1.72;

  // กันหน้าจอซูมบน iOS Safari
  let lastTapTime = 0;
  document.addEventListener('touchend', function (e) {
    const now = Date.now();
    if (now - lastTapTime <= 320) {
      e.preventDefault();
      const btn = e.target.closest('button');
      if (btn) btn.click();
    }
    lastTapTime = now;
  }, { passive: false });

  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
    document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  });

  // หน้าจอโหลด %
  const loadOverlay = document.createElement('div');
  loadOverlay.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(9,16,24,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#e2e8f0;font-family:system-ui,sans-serif;';
  loadOverlay.innerHTML = '<div style="font-size:15px;font-weight:700;color:#7dd3fc;">กำลังโหลดตัวละคร 3D...</div><div id="load-pct" style="font-size:22px;font-weight:800;">0%</div><div style="width:180px;height:6px;background:rgba(255,255,255,0.15);border-radius:99px;overflow:hidden;"><div id="load-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#38bdf8,#c084fc);transition:width 0.15s;"></div></div>';
  document.body.appendChild(loadOverlay);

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

  // ---- Scene & Lighting ----
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1b28);
  scene.fog = new THREE.FogExp2(0x0d1e2d, 0.019);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 150);
  scene.add(new THREE.HemisphereLight(0x7cc8e8, 0x2c221d, 0.85));
  const dirLight = new THREE.DirectionalLight(0xeef6ff, 1.55);
  dirLight.position.set(10, 20, 12);
  scene.add(dirLight);

  function makeFloorTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#29323e'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(10,15,24,0.75)'; ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 128, 128); ctx.strokeRect(128, 0, 128, 128);
    ctx.strokeRect(0, 128, 128, 128); ctx.strokeRect(128, 128, 128, 128);
    ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 18);
    return t;
  }

  // ---- Hero Container ----
  const heroRoot = new THREE.Group();
  heroRoot.position.set(-1.1, 0, 8.2);
  scene.add(heroRoot);

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.44 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  heroRoot.add(shadowDisc);

  const rimWarm = new THREE.PointLight(0xffd7a8, 1.15, 5.5);
  rimWarm.position.set(1.1, 2.0, 1.1);
  heroRoot.add(rimWarm);
  const rimCool = new THREE.PointLight(0x38bdf8, 0.85, 5.0);
  rimCool.position.set(-1.1, 1.6, -0.8);
  heroRoot.add(rimCool);

  let glbModel = null;
  let glbMixer = null;
  const glbActions = { idle: null, move: null, attack: null };
  let activeAction = null;
  let rigBones = null;

  // ระบบจับกระดูก 2 ชั้น: จับจากชื่อ + สแกนจากตำแหน่ง 3D อัตโนมัติ!
  function findBones(model) {
    model.updateMatrixWorld(true);
    const allBones = [];
    model.traverse(o => {
      if (o.isBone) allBones.push(o);
      if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones) {
        o.skeleton.bones.forEach(b => { if (!allBones.includes(b)) allBones.push(b); });
      }
    });
    if (allBones.length === 0) return { total: 0, count: 0, mapped: null };

    const isL = (n) => /(?:^|[\s._:-])(l|left)(?:$|[\s._:-])|left|左/i.test(n);
    const isR = (n) => /(?:^|[\s._:-])(r|right)(?:$|[\s._:-])|right|右/i.test(n);
    const pick = (fn) => allBones.find(b => fn(b.name.toLowerCase())) || null;

    const raw = {
      hips: pick(n => /hips|pelvis|センター|腰/.test(n)),
      spine: pick(n => /spine(?!1|2)|上半身(?!2)/.test(n)),
      chest: pick(n => /chest|spine1|spine2|上半身2/.test(n)),
      head: pick(n => /head(?!_end|top)|頭/.test(n)),
      lUpperArm: pick(n => isL(n) && (/upper.?arm|up.?arm|(?<!fore|lower)arm(?!.*fore|.*lower|.*hand)|腕/.test(n))),
      rUpperArm: pick(n => isR(n) && (/upper.?arm|up.?arm|(?<!fore|lower)arm(?!.*fore|.*lower|.*hand)|腕/.test(n))),
      lLowerArm: pick(n => isL(n) && (/lower.?arm|fore.?arm|elbow|ひじ/.test(n))),
      rLowerArm: pick(n => isR(n) && (/lower.?arm|fore.?arm|elbow|ひじ/.test(n))),
      lUpperLeg: pick(n => isL(n) && (/upper.?leg|up.?leg|thigh|(?<!lower)leg(?!.*lower|.*foot)|足(?!首|先)/.test(n))),
      rUpperLeg: pick(n => isR(n) && (/upper.?leg|up.?leg|thigh|(?<!lower)leg(?!.*lower|.*foot)|足(?!首|先)/.test(n))),
      lLowerLeg: pick(n => isL(n) && (/lower.?leg|calf|shin|knee|ひざ/.test(n))),
      rLowerLeg: pick(n => isR(n) && (/lower.?leg|calf|shin|knee|ひざ/.test(n)))
    };

    // ชั้นที่ 2: ถ้ายังจับแขนหรือขาไม่เจอ ให้สแกนหาจากตำแหน่ง 3D จริงของกระดูก!
    const box = new THREE.Box3().setFromObject(model);
    const minY = box.min.y, totalH = Math.max(0.5, box.max.y - box.min.y);
    const wp = new THREE.Vector3(), cp = new THREE.Vector3();

    if (!raw.lUpperArm || !raw.rUpperArm) {
      const armCands = allBones.filter(b => {
        b.getWorldPosition(wp);
        const h = (wp.y - minY) / totalH;
        const childBone = b.children.find(c => c.isBone);
        if (!childBone || h < 0.62 || h > 0.88 || Math.abs(wp.x) < 0.06) return false;
        childBone.getWorldPosition(cp);
        return Math.abs(cp.x) > Math.abs(wp.x) + 0.05;
      });
      if (!raw.lUpperArm) raw.lUpperArm = armCands.find(b => { b.getWorldPosition(wp); return wp.x < 0; }) || null;
      if (!raw.rUpperArm) raw.rUpperArm = armCands.find(b => { b.getWorldPosition(wp); return wp.x > 0; }) || null;
      if (raw.lUpperArm && !raw.lLowerArm) raw.lLowerArm = raw.lUpperArm.children.find(c => c.isBone) || null;
      if (raw.rUpperArm && !raw.rLowerArm) raw.rLowerArm = raw.rUpperArm.children.find(c => c.isBone) || null;
    }

    if (!raw.lUpperLeg || !raw.rUpperLeg) {
      const legCands = allBones.filter(b => {
        b.getWorldPosition(wp);
        const h = (wp.y - minY) / totalH;
        const childBone = b.children.find(c => c.isBone);
        if (!childBone || h < 0.38 || h > 0.62 || Math.abs(wp.x) < 0.03) return false;
        childBone.getWorldPosition(cp);
        return cp.y < wp.y - 0.08;
      });
      if (!raw.lUpperLeg) raw.lUpperLeg = legCands.find(b => { b.getWorldPosition(wp); return wp.x < 0; }) || null;
      if (!raw.rUpperLeg) raw.rUpperLeg = legCands.find(b => { b.getWorldPosition(wp); return wp.x > 0; }) || null;
      if (raw.lUpperLeg && !raw.lLowerLeg) raw.lLowerLeg = raw.lUpperLeg.children.find(c => c.isBone) || null;
      if (raw.rUpperLeg && !raw.rLowerLeg) raw.rLowerLeg = raw.rUpperLeg.children.find(c => c.isBone) || null;
    }

    const mapped = {};
    let count = 0;
    Object.keys(raw).forEach(k => {
      const b = raw[k];
      if (b) {
        mapped[k] = { bone: b, rx: b.rotation.x, ry: b.rotation.y, rz: b.rotation.z };
        count++;
      }
    });

    // คำนวณทิศการหุบแขนลงอัตโนมัติ
    mapped.lArmSign = -1;
    mapped.rArmSign = 1;
    if (mapped.lUpperArm && mapped.lLowerArm) {
      mapped.lArmSign = mapped.lLowerArm.bone.position.x >= 0 ? -1 : 1;
    }
    if (mapped.rUpperArm && mapped.rLowerArm) {
      mapped.rArmSign = mapped.rLowerArm.bone.position.x <= 0 ? 1 : -1;
    }

    return { total: allBones.length, count, mapped: count >= 2 ? mapped : null };
  }

  function switchAnim(nextAction, fadeSec) {
    if (!nextAction || nextAction === activeAction) return;
    if (activeAction) activeAction.fadeOut(fadeSec || 0.2);
    nextAction.reset().fadeIn(fadeSec || 0.2).play();
    activeAction = nextAction;
  }

  function loadHeroGLB() {
    if (typeof THREE.GLTFLoader === 'undefined') {
      loadOverlay.remove();
      toast('⚠️ ไม่พบ GLTFLoader ใน index.html', 6000);
      return;
    }
    const loader = new THREE.GLTFLoader();
    if (typeof THREE.DRACOLoader !== 'undefined') {
      const dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.3/');
      loader.setDRACOLoader(dracoLoader);
    }

    loader.load(
      MODEL_URL,
      function (gltf) {
        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.y, size.x, size.z, 0.001);
        model.scale.setScalar(MODEL_TARGET_HEIGHT / maxDim);
        model.updateMatrixWorld(true);

        const box2 = new THREE.Box3().setFromObject(model);
        const center2 = new THREE.Vector3();
        box2.getCenter(center2);
        model.position.x -= center2.x;
        model.position.z -= center2.z;
        model.position.y -= box2.min.y;
        model.rotation.y = MODEL_ROT_Y;

        model.traverse(obj => {
          if (obj.isMesh) {
            obj.frustumCulled = false;
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach(m => {
                if (m.metalness > 0.85) m.metalness = 0.45;
                if (m.roughness < 0.2) m.roughness = 0.45;
                m.needsUpdate = true;
              });
            }
          }
        });

        glbModel = new THREE.Group();
        glbModel.add(model);
        heroRoot.add(glbModel);
        loadOverlay.remove();

        if (gltf.animations && gltf.animations.length > 0) {
          glbMixer = new THREE.AnimationMixer(model);
          const clips = gltf.animations;
          const findClip = (regex) => clips.find(c => regex.test(c.name.toLowerCase()));
          const idleClip = findClip(/idle|stand|breath|wait/) || clips[0];
          const moveClip = findClip(/run|walk|jog|move|sprint/) || clips[1] || clips[0];
          const atkClip = findClip(/attack|slash|hit|punch|swing|skill/);
          if (idleClip) glbActions.idle = glbMixer.clipAction(idleClip);
          if (moveClip) glbActions.move = glbMixer.clipAction(moveClip);
          if (atkClip) {
            glbActions.attack = glbMixer.clipAction(atkClip);
            glbActions.attack.setLoop(THREE.LoopOnce);
          }
          switchAnim(glbActions.idle, 0.1);
          toast(`✨ โหลดสำเร็จ (${clips.length} ท่าทาง)`);
        } else {
          const info = findBones(model);
          if (info.mapped) {
            rigBones = info.mapped;
            toast(`✨ เชื่อมต่อกระดูกสำเร็จ (${info.count}/${info.total} ข้อต่อ)`, 4000);
          } else {
            toast('ℹ️ ไฟล์นี้ไม่มีกระดูก — ต้องใส่กระดูกที่ Mixamo ก่อน', 6000);
          }
        }
      },
      function (xhr) {
        if (xhr.total > 0) {
          const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
          const pEl = document.getElementById('load-pct');
          const bEl = document.getElementById('load-bar');
          if (pEl) pEl.textContent = pct + '%';
          if (bEl) bEl.style.width = pct + '%';
        }
      },
      function (err) {
        loadOverlay.remove();
        toast('❌ โหลด hero.glb ไม่ได้: ' + ((err && err.message) || err), 7000);
      }
    );
  }

  // ---- Animate Real GLB Skeleton Bones ----
  let walkBlend = 0;
  let animPhase = 0;
  function animateGLBBones(dt, t, spdRatio) {
    if (!rigBones) return;
    walkBlend = lerp(walkBlend, spdRatio, Math.min(1, dt * 10));
    const b = walkBlend;
    animPhase += dt * (2.6 + b * 8.6);
    const s = Math.sin(animPhase);
    const c = Math.cos(animPhase);

    if (rigBones.lUpperArm) {
      const a = rigBones.lUpperArm;
      a.bone.rotation.z = a.rz + rigBones.lArmSign * (0.72 - b * 0.08);
      a.bone.rotation.x = a.rx - s * 0.58 * b + Math.sin(t * 2) * 0.03 * (1 - b);
    }
    if (rigBones.rUpperArm) {
      const a = rigBones.rUpperArm;
      if (player.atkT > 0) {
        const ap = Math.sin((player.atkT / 0.36) * Math.PI);
        a.bone.rotation.z = a.rz + rigBones.rArmSign * (0.45 - 0.3 * ap);
        a.bone.rotation.x = a.rx - 1.45 * ap;
      } else {
        a.bone.rotation.z = a.rz + rigBones.rArmSign * (0.72 - b * 0.08);
        a.bone.rotation.x = a.rx + s * 0.58 * b - Math.sin(t * 2) * 0.03 * (1 - b);
      }
    }
    if (rigBones.lLowerArm) rigBones.lLowerArm.bone.rotation.x = rigBones.lLowerArm.rx - (0.20 + Math.max(0, -s) * 0.48 * b);
    if (rigBones.rLowerArm) rigBones.rLowerArm.bone.rotation.x = rigBones.rLowerArm.rx - (0.22 + Math.max(0, s) * 0.48 * b);
    if (rigBones.lUpperLeg) rigBones.lUpperLeg.bone.rotation.x = rigBones.lUpperLeg.rx + s * 0.65 * b;
    if (rigBones.rUpperLeg) rigBones.rUpperLeg.bone.rotation.x = rigBones.rUpperLeg.rx - s * 0.65 * b;
    if (rigBones.lLowerLeg) rigBones.lLowerLeg.bone.rotation.x = rigBones.lLowerLeg.rx + Math.max(0, -c * 0.90 + 0.16) * b;
    if (rigBones.rLowerLeg) rigBones.rLowerLeg.bone.rotation.x = rigBones.rLowerLeg.rx + Math.max(0, c * 0.90 + 0.16) * b;
    if (rigBones.hips) {
      rigBones.hips.bone.rotation.y = rigBones.hips.ry + s * 0.08 * b;
      rigBones.hips.bone.rotation.z = rigBones.hips.rz + s * 0.04 * b;
    }
    if (rigBones.spine) {
      rigBones.spine.bone.rotation.y = rigBones.spine.ry - s * 0.12 * b;
      rigBones.spine.bone.rotation.x = rigBones.spine.rx + 0.12 * b + Math.sin(t * 2.2) * 0.018;
    }
    if (rigBones.chest) rigBones.chest.bone.rotation.x = rigBones.chest.rx + 0.05 * b + Math.sin(t * 2.2) * 0.015;
    if (rigBones.head) rigBones.head.bone.rotation.y = rigBones.head.ry + Math.sin(t * 0.9) * 0.05 * (1 - b);
    if (glbModel) glbModel.position.y = Math.abs(s) * 0.055 * b;
  }

  // ---- Build World ----
  const colliders = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(52, 66), new THREE.MeshStandardMaterial({ map: makeFloorTex(), roughness: 0.82 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -9; scene.add(floor);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x182330, roughness: 0.48, metalness: 0.58 });
  const glowCyan = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 1.5 });
  const glowAmber = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 1.6 });

  [10, 0, -10, -20, -30].forEach(pz => {
    [-11.5, 11.5].forEach(px => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 11, 14), metalMat);
      col.position.set(px, 5.5, pz); scene.add(col);
      colliders.push({ x: px, z: pz, r: 1.3 });
      if (Math.abs(pz) % 20 === 0) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), glowAmber);
        lamp.position.set(px + (px > 0 ? -1.4 : 1.4), 0.55, pz); scene.add(lamp);
        const pl = new THREE.PointLight(0xffb454, 1.4, 15); pl.position.set(lamp.position.x, 1.2, pz); scene.add(pl);
      }
    });
  });

  [{ x: 3.6, z: -11 }, { x: -15, z: -8 }, { x: 15, z: -22 }].forEach(cs => {
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), glowCyan);
    crys.scale.set(0.75, 1.65, 0.75); crys.position.set(cs.x, 2.0, cs.z); crys.rotation.z = -0.18; scene.add(crys);
    const l = new THREE.PointLight(0x38bdf8, 2.0, 19); l.position.set(cs.x, 2.5, cs.z); scene.add(l);
    colliders.push({ x: cs.x, z: cs.z, r: 1.3 });
  });

  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.14, 12, 32), glowCyan);
  portalRing.position.set(0, 3.2, -35); scene.add(portalRing);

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
    g.position.set(x, 0, z); g.rotation.y = -0.32; scene.add(g);
    chests.push({ g, lidPivot, spark, x, z, opened: false, prog: 0, name, gold });
  }
  addChest(1.5, 2.2, 'คริสตัลฟื้นฟู', 150);
  addChest(-13.5, -13, 'ดาบแสงดาว +2', 220);
  addChest(13.5, -18, 'แก่นอีเธอร์', 280);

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

  const player = {
    x: -1.1, y: 0, z: 8.2, vx: 0, vz: 0, vy: 0,
    onGround: true, facing: -0.18, curSpeed: 0, maxSpeed: 6.8,
    hp: 3000, maxHp: 3000, energy: 85, maxEnergy: 100, level: 12, exp: 0, expNext: 900,
    gold: 240, atk: 190, aim: false, atkT: 0, dodgeT: 0, cdE: 0, cdQ: 0, cdR: 0
  };
  const quest = { chests: 0, cGoal: 2, kills: 0, kGoal: 3, portal: false };
  const projectiles = [], particles = [];

  const overlay = document.getElementById('world-overlay');
  function toast(msg, ms) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.getElementById('toast-box').appendChild(d); setTimeout(() => d.remove(), ms || 2600);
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
    player.atkT = 0.36; player.facing = camYaw;
    if (glbActions.attack) switchAnim(glbActions.attack, 0.08);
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

  let camYaw = 0, camPitch = 0.03;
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
        camYaw -= (t.clientX - lastCamX) * 0.006;
        camPitch = Math.max(-0.18, Math.min(0.55, camPitch + (t.clientY - lastCamY) * 0.0045));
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

  const keys = {};
  window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
  window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

  document.getElementById('btn-atk').addEventListener('click', attack);
  document.getElementById('btn-jump').addEventListener('click', () => {
    initAudio(); if (player.onGround) { player.vy = 7.6; player.onGround = false; }
  });
  document.getElementById('btn-dodge').addEventListener('click', () => {
    initAudio(); if (player.dodgeT <= 0) { player.dodgeT = 0.28; beep(260, 0.12, 'sine', 0.06, 120); burst(player.x, 1, player.z, 0x7dd3fc, 8); }
  });
  document.getElementById('btn-e').addEventListener('click', () => {
    initAudio(); if (player.cdE > 0) return;
    player.cdE = 5; player.atkT = 0.36; beep(340, 0.3, 'sine', 0.09, 760); burst(player.x, 1.1, player.z, 0x38bdf8, 16);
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

  function lerp(a, b, t) { return a + (b - a) * t; }
  const mmCtx = document.getElementById('minimap-canvas').getContext('2d');
  const npMap = new Map();
  const smoothLookTarget = new THREE.Vector3();

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  let lastT = performance.now();
  let bobPhase = 0;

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

    let ix = joyVec.x, iz = joyVec.y;
    if (keys['w']) iz = -1; if (keys['s']) iz = 1; if (keys['a']) ix = -1; if (keys['d']) ix = 1;
    const inputMag = Math.min(1, Math.hypot(ix, iz));
    let targetVx = 0, targetVz = 0;

    if (inputMag > 0.06 || player.dodgeT > 0) {
      const nx = inputMag > 0.06 ? ix / Math.hypot(ix, iz) : 0;
      const nz = inputMag > 0.06 ? iz / Math.hypot(ix, iz) : -1;
      const dx = nx * Math.cos(camYaw) + nz * Math.sin(camYaw);
      const dz = -nx * Math.sin(camYaw) + nz * Math.cos(camYaw);
      const spd = player.dodgeT > 0 ? player.maxSpeed * 2.1 : player.maxSpeed * inputMag;
      targetVx = dx * spd;
      targetVz = dz * spd;

      const targetFacing = Math.atan2(-dx, -dz);
      let diff = targetFacing - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, dt * 11);
    }

    const accel = inputMag > 0.06 ? 10 : 12;
    player.vx = lerp(player.vx, targetVx, Math.min(1, dt * accel));
    player.vz = lerp(player.vz, targetVz, Math.min(1, dt * accel));
    player.curSpeed = Math.hypot(player.vx, player.vz);

    if (player.curSpeed > 0.02) {
      player.x = Math.max(-21, Math.min(21, player.x + player.vx * dt));
      player.z = Math.max(-37, Math.min(19, player.z + player.vz * dt));
      for (const c of colliders) {
        const rx = player.x - c.x, rz = player.z - c.z, d = Math.hypot(rx, rz);
        if (d < c.r + 0.5 && d > 0.01) {
          player.x = c.x + rx / d * (c.r + 0.5);
          player.z = c.z + rz / d * (c.r + 0.5);
        }
      }
    }

    if (!player.onGround || player.y > 0) {
      player.vy -= 21 * dt; player.y += player.vy * dt;
      if (player.y <= 0) { player.y = 0; player.vy = 0; player.onGround = true; }
    }

    heroRoot.position.set(player.x, player.y, player.z);
    heroRoot.rotation.y = player.facing;
    shadowDisc.position.y = 0.02 - player.y;

    const spdRatio = Math.min(1, player.curSpeed / player.maxSpeed);
    if (glbMixer) {
      glbMixer.update(dt);
      if (player.atkT <= 0.02) {
        if (spdRatio > 0.12 && glbActions.move) {
          switchAnim(glbActions.move, 0.18);
          glbActions.move.timeScale = 0.65 + spdRatio * 0.65;
        } else if (glbActions.idle) {
          switchAnim(glbActions.idle, 0.22);
        }
      }
    } else if (rigBones) {
      animateGLBBones(dt, t, spdRatio);
    } else if (glbModel) {
      bobPhase += dt * (2.5 + spdRatio * 9);
      glbModel.position.y = Math.abs(Math.sin(bobPhase)) * 0.06 * spdRatio;
      glbModel.rotation.x = lerp(glbModel.rotation.x, -0.10 * spdRatio, Math.min(1, dt * 8));
      glbModel.rotation.z = Math.sin(bobPhase) * 0.045 * spdRatio;
    }

    const dist = player.aim ? 2.15 : 2.75;
    const rightOff = player.aim ? 0.72 : 0.64;
    const lx = player.x + Math.cos(camYaw) * rightOff;
    const ly = player.y + (player.aim ? 1.46 : 1.32);
    const lz = player.z - Math.sin(camYaw) * rightOff;

    camera.position.lerp(new THREE.Vector3(
      lx + Math.sin(camYaw) * Math.cos(camPitch) * dist,
      Math.max(0.75, ly + Math.sin(camPitch) * dist),
      lz + Math.cos(camYaw) * Math.cos(camPitch) * dist
    ), Math.min(1, dt * 10));

    smoothLookTarget.lerp(new THREE.Vector3(
      lx - Math.sin(camYaw) * 5.0,
      ly - Math.sin(camPitch) * 2.2 - 0.05,
      lz - Math.cos(camYaw) * 5.0
    ), Math.min(1, dt * 12));
    camera.lookAt(smoothLookTarget);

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
              if (player.hp <= 0) { player.hp = player.maxHp; player.x = -1.1; player.z = 8.2; toast('💫 คืนชีพที่จุดเริ่มต้น'); }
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

  window.onload = () => {
    resize();
    renderQuest();
    loadHeroGLB();
    smoothLookTarget.set(player.x + 0.64, 1.32, player.z - 5);
    camera.position.set(player.x + 0.64, 1.4, player.z + 2.75);
    lastT = performance.now();
    loop(lastT);
  };
})();