(function () {
  'use strict';

  // กันหน้าจอซูมบน iOS Safari (Double-tap & Pinch Zoom) แต่ยังกดปุ่มโจมตีรัวๆ ได้ปกติ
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

  // ---- Scene & Cinematic Lighting ----
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f2232);
  scene.fog = new THREE.FogExp2(0x102435, 0.017);

  // FOV 46° เพื่อมุมมองภาพยนตร์แบบในรูปตัวอย่าง (เห็นมิติลึก ไม่บานหลอกตา)
  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 150);

  scene.add(new THREE.HemisphereLight(0x88d4f2, 0x4a382c, 1.15));
  const dirLight = new THREE.DirectionalLight(0xdaf0ff, 1.25);
  dirLight.position.set(12, 22, 14);
  scene.add(dirLight);

  function makeFloorTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#313a46'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(12,18,28,0.68)'; ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 128, 128); ctx.strokeRect(128, 0, 128, 128);
    ctx.strokeRect(0, 128, 128, 128); ctx.strokeRect(128, 128, 128, 128);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.14)'; ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 18);
    return t;
  }

  // ---- High-Detail 18-Joint Articulated Anime RPG Hero ----
  function createHero() {
    const root = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cab0, roughness: 0.52, metalness: 0.04 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xebb978, roughness: 0.42, metalness: 0.12 });
    const hairDark = new THREE.MeshStandardMaterial({ color: 0xd49c58, roughness: 0.5, metalness: 0.1 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.44, metalness: 0.32 });
    const coatInner = new THREE.MeshStandardMaterial({ color: 0x2a354b, roughness: 0.55, metalness: 0.2 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0x94b8d8, roughness: 0.3, metalness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2bc6b, roughness: 0.28, metalness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0xb2b6cc, roughness: 0.62, metalness: 0.05 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e222e, roughness: 0.45, metalness: 0.35 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.38, metalness: 0.4 });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.85, roughness: 0.18, metalness: 0.4
    });

    // 1. Pelvis (สะโพก - จุดศูนย์กลางการถ่ายน้ำหนัก)
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.90;
    root.add(pelvis);

    const hipCore = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), coatMat);
    hipCore.scale.set(1.12, 0.78, 0.76);
    pelvis.add(hipCore);

    // 2. Waist (เอว - บิดสวนทางกับสะโพกตอนเดิน)
    const waist = new THREE.Group();
    waist.position.y = 0.06;
    pelvis.add(waist);

    const waistMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.145, 0.18, 18), coatMat);
    waistMesh.scale.set(1.06, 1, 0.72);
    waistMesh.position.y = 0.09;
    waist.add(waistMesh);

    // เข็มขัด + หัวเข็มขัดทอง
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 10, 22), strapMat);
    belt.rotation.x = Math.PI / 2; belt.scale.set(1.08, 0.76, 1); belt.position.y = 0.02;
    waist.add(belt);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
    buckle.position.set(0, 0.02, -0.115);
    waist.add(buckle);

    // ชายเสื้อโค้ตแยก 3 ชิ้น (ขยับตามแรงขาและการวิ่ง!)
    function makeCoatFlap(wTop, wBot, h, rotY, zOff, xOff) {
      const piv = new THREE.Group();
      piv.position.set(xOff, 0.02, zOff);
      const pts = [
        new THREE.Vector2(wBot, 0),
        new THREE.Vector2((wTop + wBot) * 0.52, h * 0.5),
        new THREE.Vector2(wTop, h)
      ];
      const geo = new THREE.LatheGeometry(pts, 10, -0.55, 1.1);
      const mesh = new THREE.Mesh(geo, coatMat);
      mesh.position.y = -h;
      mesh.rotation.y = rotY;
      piv.add(mesh);
      // ขอบเงินชายเสื้อ
      const trim = new THREE.Mesh(new THREE.TorusGeometry(wBot, 0.008, 6, 12, 1.1), silverMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.z = rotY - 0.55;
      trim.position.y = -h + 0.01;
      piv.add(trim);
      pelvis.add(piv);
      return piv;
    }
    const coatBack = makeCoatFlap(0.145, 0.21, 0.36, 0, 0.02, 0);
    const coatL = makeCoatFlap(0.135, 0.19, 0.31, -Math.PI * 0.45, 0, -0.02);
    const coatR = makeCoatFlap(0.135, 0.19, 0.31, Math.PI * 0.45, 0, 0.02);

    // 3. Chest (อก & ลำตัวบน - โน้มตัวและหายใจ)
    const chest = new THREE.Group();
    chest.position.y = 0.18;
    waist.add(chest);

    const chestPts = [
      new THREE.Vector2(0.132, 0),
      new THREE.Vector2(0.175, 0.14),
      new THREE.Vector2(0.195, 0.26),
      new THREE.Vector2(0.135, 0.34),
      new THREE.Vector2(0.072, 0.37)
    ];
    const chestGeo = new THREE.LatheGeometry(chestPts, 22);
    chestGeo.scale(1.08, 1, 0.73);
    const chestMesh = new THREE.Mesh(chestGeo, coatMat);
    chest.add(chestMesh);

    // ปกคอเสื้อ 2 ชั้น + สายสร้อยทองพาดไหล่หลัง (เหมือนในรูป!)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 10, 22), coatInner);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.34;
    chest.add(collar);
    const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.008, 8, 22), goldMat);
    collarTrim.rotation.x = Math.PI / 2; collarTrim.position.y = 0.362;
    chest.add(collarTrim);

    const chainBack = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.31, 0.04),
      new THREE.Vector3(-0.08, 0.21, 0.135),
      new THREE.Vector3(0.06, 0.25, 0.13),
      new THREE.Vector3(0.18, 0.32, 0.04)
    ]), 18, 0.011, 8, false), goldMat);
    chest.add(chainBack);

    // 4. Neck & Head (คอ + ศีรษะ + ทรงผมอนิเมะมีมิติ 14 ช่อ + ผมเปีย 9 ข้อต่อ)
    const neck = new THREE.Group();
    neck.position.y = 0.36;
    chest.add(neck);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.11, 14), skinMat);
    neckMesh.position.y = 0.05;
    neck.add(neckMesh);

    const head = new THREE.Group();
    head.position.y = 0.19;
    neck.add(head);

    // ใบหน้าเรียวทรงอนิเมะ
    const headGeo = new THREE.SphereGeometry(0.178, 22, 18);
    const hPos = headGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      let x = hPos.getX(i), y = hPos.getY(i), z = hPos.getZ(i);
      if (y < 0) {
        const f = Math.max(0.55, 1 + y * 1.55);
        x *= f; z *= Math.max(0.65, f);
      }
      hPos.setXYZ(i, x * 0.94, y * 1.04, z * 0.96);
    }
    headGeo.computeVertexNormals();
    head.add(new THREE.Mesh(headGeo, skinMat));

    // ดวงตาเรืองแสงด้านหน้า (-Z)
    [-0.058, 0.058].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), cyanMat);
      eye.position.set(ex, -0.015, -0.155); eye.scale.set(1, 1.25, 0.4);
      head.add(eye);
    });

    // ฐานผม + ปอยผมรอบหัว 14 ช่อ (ทำให้ด้านหลังหัวมีมิติเหมือนในรูป ไม่ใช่ลูกบอลเกลี้ยงๆ)
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.192, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
    hairCap.position.set(0, 0.018, 0.012);
    head.add(hairCap);

    // ปอยผมชี้โค้งบนหัว (Ahoge)
    const ahoge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.195, 0.01),
      new THREE.Vector3(0.04, 0.245, -0.01),
      new THREE.Vector3(0.11, 0.215, 0.02)
    ]), 10, 0.012, 6, false), hairMat);
    head.add(ahoge);

    // ช่อผมด้านข้าง-ด้านหลัง-หน้าม้า 14 ช่อ
    const strands = [
      // ด้านหลังซ้าย-ขวา (มองเห็นชัดจากมุมเหนือไหล่!)
      { x: -0.13, y: 0.04, z: 0.11, rx: -0.22, rz: 0.34, len: 0.24, r: 0.058, mat: hairMat },
      { x: 0.13, y: 0.04, z: 0.11, rx: -0.22, rz: -0.34, len: 0.24, r: 0.058, mat: hairMat },
      { x: -0.07, y: 0.02, z: 0.15, rx: -0.16, rz: 0.18, len: 0.22, r: 0.052, mat: hairDark },
      { x: 0.07, y: 0.02, z: 0.15, rx: -0.16, rz: -0.18, len: 0.22, r: 0.052, mat: hairDark },
      { x: -0.16, y: 0.06, z: 0.03, rx: -0.05, rz: 0.42, len: 0.23, r: 0.054, mat: hairMat },
      { x: 0.16, y: 0.06, z: 0.03, rx: -0.05, rz: -0.42, len: 0.23, r: 0.054, mat: hairMat },
      // ปอยผมปัดข้างใบหู
      { x: -0.15, y: 0.01, z: -0.06, rx: 0.14, rz: 0.26, len: 0.27, r: 0.048, mat: hairMat },
      { x: 0.15, y: 0.01, z: -0.06, rx: 0.14, rz: -0.26, len: 0.27, r: 0.048, mat: hairMat },
      { x: -0.12, y: -0.03, z: 0.09, rx: -0.28, rz: 0.28, len: 0.18, r: 0.042, mat: hairDark },
      { x: 0.12, y: -0.03, z: 0.09, rx: -0.28, rz: -0.28, len: 0.18, r: 0.042, mat: hairDark },
      // หน้าม้า
      { x: 0, y: 0.07, z: -0.15, rx: 0.30, rz: 0, len: 0.19, r: 0.052, mat: hairMat },
      { x: -0.09, y: 0.06, z: -0.13, rx: 0.24, rz: 0.18, len: 0.20, r: 0.046, mat: hairMat },
      { x: 0.09, y: 0.06, z: -0.13, rx: 0.24, rz: -0.18, len: 0.20, r: 0.046, mat: hairMat },
      { x: 0, y: 0.09, z: 0.14, rx: -0.35, rz: 0, len: 0.18, r: 0.06, mat: hairMat }
    ];
    strands.forEach(s => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(s.r, s.len, 8), s.mat);
      cone.position.set(s.x, s.y - s.len * 0.32, s.z);
      cone.rotation.set(Math.PI + s.rx, 0, s.rz);
      head.add(cone);
    });

    // ปิ่นขนนกคริสตัลสีฟ้าเรืองแสงฝั่งขวา (เหมือนในรูป!)
    const pin1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.15, 0.13),
      new THREE.Vector3(0.17, 0.08, 0.08),
      new THREE.Vector3(0.19, -0.04, 0.02)
    ]), 10, 0.015, 6, false), cyanMat);
    head.add(pin1);
    const pin2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 0.12, 0.12),
      new THREE.Vector3(0.20, 0.03, 0.06)
    ]), 8, 0.01, 6, false), silverMat);
    head.add(pin2);

    // ผมเปียถักสลับซ้าย-ขวา 9 ข้อต่อ + ปลายผมเรียวแหลม
    const braid = [];
    let pNode = head;
    for (let i = 0; i < 9; i++) {
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? -0.02 : 0, i === 0 ? -0.01 : -0.085, i === 0 ? 0.165 : 0.008);
      const sc = 1 - i * 0.08;
      if (i < 8) {
        const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.048 * sc, 10, 8), hairMat);
        l1.scale.set(0.85, 1.35, 0.72); l1.position.set(-0.019 * sc, -0.04, 0); l1.rotation.z = 0.32;
        const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.048 * sc, 10, 8), hairDark);
        l2.scale.set(0.85, 1.35, 0.72); l2.position.set(0.019 * sc, -0.045, 0.005); l2.rotation.z = -0.32;
        seg.add(l1, l2);
        if (i === 7) {
          const tie = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 12), cyanMat);
          tie.rotation.x = Math.PI / 2; tie.position.y = -0.055;
          seg.add(tie);
        }
      } else {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 8), hairMat);
        tip.rotation.x = Math.PI; tip.position.y = -0.07;
        seg.add(tip);
      }
      pNode.add(seg); braid.push(seg); pNode = seg;
    }

    // 5. Arms (ไหล่ -> ต้นแขน -> ข้อศอก -> แขนล่าง -> ข้อมือ -> มือ)
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.215, 0.29, 0);
      chest.add(shoulder);

      // เกราะไหล่โค้ง + แถบทอง
      const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), coatMat);
      shCap.scale.set(1.1, 0.9, 1.0);
      shoulder.add(shCap);
      const shTrim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.009, 6, 14), goldMat);
      shTrim.rotation.y = Math.PI / 2; shTrim.position.x = side * 0.015;
      shoulder.add(shTrim);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.043, 0.26, 14), coatMat);
      upperArm.position.y = -0.13;
      shoulder.add(upperArm);

      // ข้อศอก (Elbow Joint)
      const elbow = new THREE.Group();
      elbow.position.y = -0.26;
      shoulder.add(elbow);
      elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), coatMat));

      const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.034, 0.24, 14), coatMat);
      foreArm.position.y = -0.12;
      elbow.add(foreArm);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 6, 14), silverMat);
      cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.225;
      elbow.add(cuff);

      // ข้อมือ + มือ (Wrist Joint)
      const wrist = new THREE.Group();
      wrist.position.y = -0.245;
      elbow.add(wrist);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skinMat);
      hand.scale.set(0.82, 1.18, 0.65); hand.position.y = -0.025;
      wrist.add(hand);

      // ผ้าคลุมพลังงานสีฟ้าที่แขนซ้าย (เหมือนในรูป!)
      if (side === -1) {
        const wingRibbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.04, 0.02, 0.02),
          new THREE.Vector3(-0.09, -0.18, 0.05),
          new THREE.Vector3(-0.06, -0.44, 0.02)
        ]), 12, 0.024, 8, false), cyanMat);
        shoulder.add(wingRibbon);
      }

      return { shoulder, elbow, wrist };
    }
    const lArm = makeArm(-1);
    const rArm = makeArm(1);

    // ดาบคริสตัลติดข้อมือขวา
    const weapon = new THREE.Group();
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.20, 8), goldMat);
    weapon.add(hilt);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 6, 12), goldMat);
    guard.position.y = 0.1; guard.scale.set(1.2, 0.5, 0.6);
    weapon.add(guard);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.98, 4), cyanMat);
    blade.scale.set(1, 1, 0.24); blade.position.y = 0.58;
    weapon.add(blade);
    weapon.position.set(0, -0.04, -0.02);
    weapon.rotation.x = -Math.PI * 0.48;
    rArm.wrist.add(weapon);

    // 6. Legs (สะโพก -> ต้นขา -> หัวเข่า -> น่อง/บูท -> ข้อเท้า -> ปลายเท้า)
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.095, -0.02, 0);
      pelvis.add(hip);
      hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), pantsMat));

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.42, 16), pantsMat);
      thigh.position.y = -0.21;
      hip.add(thigh);

      // สายรัดต้นขาขวา (เหมือนในรูป!)
      if (side === 1) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.013, 8, 16), strapMat);
        strap.rotation.x = Math.PI / 2; strap.position.y = -0.11;
        hip.add(strap);
      }

      // หัวเข่า (Knee Joint)
      const knee = new THREE.Group();
      knee.position.y = -0.42;
      hip.add(knee);
      knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.053, 12, 10), pantsMat));

      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.041, 0.36, 16), bootMat);
      calf.position.y = -0.18;
      knee.add(calf);

      const bootTop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), silverMat);
      bootTop.rotation.x = Math.PI / 2; bootTop.position.y = -0.02;
      knee.add(bootTop);

      // ข้อเท้า (Ankle Joint)
      const ankle = new THREE.Group();
      ankle.position.y = -0.37;
      knee.add(ankle);
      ankle.add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), bootMat));

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), bootMat);
      foot.scale.set(0.95, 0.58, 1.85);
      foot.position.set(0, -0.032, -0.045);
      ankle.add(foot);

      return { hip, knee, ankle };
    }
    const lLeg = makeLeg(-1);
    const rLeg = makeLeg(1);

    // ไฟเสริมมิติรอบตัวละคร (Warm Rim + Soft Fill)
    const rimLight = new THREE.PointLight(0xffdcb0, 1.0, 5.5);
    rimLight.position.set(0.75, 2.05, 1.15);
    root.add(rimLight);

    const coolRim = new THREE.PointLight(0x38bdf8, 0.65, 4.5);
    coolRim.position.set(-0.9, 1.5, -0.6);
    root.add(coolRim);

    return {
      root, pelvis, waist, chest, neck, head,
      lArm, rArm, lLeg, rLeg, weapon,
      coatBack, coatL, coatR, braid,
      phase: 0, walkBlend: 0
    };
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
        const pl = new THREE.PointLight(0xffb454, 1.3, 15); pl.position.set(lamp.position.x, 1.2, pz); scene.add(pl);
      }
    });
  });

  [{ x: 3.6, z: -11 }, { x: -15, z: -8 }, { x: 15, z: -22 }].forEach(cs => {
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), glowCyan);
    crys.scale.set(0.75, 1.65, 0.75); crys.position.set(cs.x, 2.0, cs.z); crys.rotation.z = -0.18; scene.add(crys);
    const l = new THREE.PointLight(0x38bdf8, 1.9, 19); l.position.set(cs.x, 2.5, cs.z); scene.add(l);
    colliders.push({ x: cs.x, z: cs.z, r: 1.3 });
  });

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
    g.position.set(x, 0, z); g.rotation.y = -0.32; scene.add(g);
    chests.push({ g, lidPivot, spark, x, z, opened: false, prog: 0, name, gold });
  }
  addChest(1.5, 2.2, 'คริสตัลฟื้นฟู', 150);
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

  // ---- Player & Smooth Velocity State ----
  const hero = createHero();
  hero.root.position.set(-1.1, 0, 8.2); scene.add(hero.root);
  const player = {
    x: -1.1, y: 0, z: 8.2, vx: 0, vz: 0, vy: 0,
    onGround: true, facing: -0.18, curSpeed: 0, maxSpeed: 6.8,
    hp: 3000, maxHp: 3000, energy: 85, maxEnergy: 100, level: 12, exp: 0, expNext: 900,
    gold: 240, atk: 190, aim: false, atkT: 0, dodgeT: 0, cdE: 0, cdQ: 0, cdR: 0
  };
  const quest = { chests: 0, cGoal: 2, kills: 0, kGoal: 3, portal: false };
  const projectiles = [], particles = [];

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
    player.atkT = 0.34; player.facing = camYaw;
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

  // ---- Multi-Touch Controls ----
  let camYaw = 0, camPitch = 0.03; // มุมมองระดับสายตา-เหนือไหล่เหมือนในรูป!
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

  // ---- Smooth Articulated Locomotion Engine ----
  function lerp(a, b, t) { return a + (b - a) * t; }

  function updateHeroAnimation(dt, t, speedRatio) {
    // ผสมความแรงของการเดินอย่างนุ่มนวล (0 = ยืนนิ่ง, 1 = วิ่งเต็มสปีด)
    hero.walkBlend = lerp(hero.walkBlend, Math.min(1, speedRatio), Math.min(1, dt * 10));
    const b = hero.walkBlend;

    // ความถี่ก้าวเดินปรับตามความเร็วของจอยสติ๊ก (ดันเบา = เดินช้า, ดันสุด = วิ่ง)
    hero.phase += dt * (2.6 + b * 8.4);
    const p = hero.phase;
    const sinP = Math.sin(p);
    const cosP = Math.cos(p);

    // 1. สะโพกขึ้นลง + โยกซ้ายขวาตามน้ำหนักเท้า
    const bobY = b * (Math.abs(sinP) * 0.065 - 0.02) + (1 - b) * Math.sin(t * 2.1) * 0.012;
    hero.pelvis.position.y = 0.90 + bobY;
    hero.pelvis.rotation.z = sinP * 0.055 * b;
    hero.pelvis.rotation.y = sinP * 0.09 * b;

    // 2. เอว + อก บิดสวนทางกับสะโพก และโน้มตัวไปข้างหน้าเวลาวิ่ง
    hero.waist.rotation.y = -sinP * 0.13 * b;
    hero.chest.rotation.x = lerp(0.02, 0.14, b) + Math.sin(t * 2.1) * 0.015;
    hero.chest.rotation.z = -sinP * 0.035 * b;

    // 3. หัว & คอ ทรงตัวนิ่งนุ่มนวล (ไม่สั่นตามไหล่)
    hero.neck.rotation.x = -hero.chest.rotation.x * 0.65;
    hero.head.rotation.y = Math.sin(t * 0.9) * 0.04 * (1 - b);

    // 4. ขาซ้าย-ขวา: สะโพก + งอเข่า + กระดกข้อเท้าสมจริง
    const stride = 0.62 * b;
    const lHipX = sinP * stride;
    const rHipX = -sinP * stride;
    const lKneeX = Math.max(0, -cosP * 0.88 + 0.22) * b + 0.04 * (1 - b);
    const rKneeX = Math.max(0, cosP * 0.88 + 0.22) * b + 0.04 * (1 - b);
    const lAnkleX = (-sinP * 0.28 - lKneeX * 0.35) * b;
    const rAnkleX = (sinP * 0.28 - rKneeX * 0.35) * b;

    hero.lLeg.hip.rotation.x = lHipX;
    hero.rLeg.hip.rotation.x = rHipX;
    hero.lLeg.knee.rotation.x = lKneeX;
    hero.rLeg.knee.rotation.x = rKneeX;
    hero.lLeg.ankle.rotation.x = lAnkleX;
    hero.rLeg.ankle.rotation.x = rAnkleX;

    // 5. แขนซ้าย-ขวา: แกว่งสวนทางขา + งอข้อศอกธรรมชาติ (และท่าโจมตี)
    hero.lArm.shoulder.rotation.x = -sinP * 0.52 * b + Math.sin(t * 1.8) * 0.03 * (1 - b);
    hero.lArm.shoulder.rotation.z = 0.08 + b * 0.06;
    hero.lArm.elbow.rotation.x = -(0.22 + Math.max(0, -sinP) * 0.45 * b);

    if (player.atkT > 0) {
      const ap = Math.sin((player.atkT / 0.34) * Math.PI);
      hero.rArm.shoulder.rotation.x = -1.75 * ap;
      hero.rArm.shoulder.rotation.z = -0.45 * ap;
      hero.rArm.elbow.rotation.x = -0.35 - 0.55 * ap;
      hero.rArm.wrist.rotation.x = -0.4 * ap;
    } else {
      // ท่ายืนพักแขนขวาจะงอศอกยกนิดๆ คล้ายในรูปตัวอย่าง!
      hero.rArm.shoulder.rotation.x = sinP * 0.52 * b - 0.14 * (1 - b);
      hero.rArm.shoulder.rotation.z = -0.10 - b * 0.05;
      hero.rArm.elbow.rotation.x = -(0.46 * (1 - b) + (0.25 + Math.max(0, sinP) * 0.45) * b);
      hero.rArm.wrist.rotation.x = 0;
    }

    // 6. ชายเสื้อโค้ต 3 ชิ้น พลิ้วตามการก้าวขา
    hero.coatBack.rotation.x = 0.06 + b * (0.26 + Math.abs(cosP) * 0.12);
    hero.coatL.rotation.z = -0.05 - Math.max(0, -lHipX) * 0.35;
    hero.coatR.rotation.z = 0.05 + Math.max(0, -rHipX) * 0.35;

    // 7. ผมเปีย 9 ข้อต่อ พลิ้วเป็นคลื่นตามแรงเฉื่อย
    hero.braid.forEach((seg, i) => {
      const lag = i * 0.42;
      seg.rotation.z = Math.sin(p - lag) * (0.025 + b * 0.095);
      seg.rotation.x = 0.02 + b * (0.055 + i * 0.008);
    });
  }

  const mmCtx = document.getElementById('minimap-canvas').getContext('2d');
  const npMap = new Map();
  const smoothLookTarget = new THREE.Vector3();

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

    // Input & Smooth Acceleration / Deceleration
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

    // อัตราเร่งและเบรกแบบนุ่มนวล (Smooth Inertia)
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

    hero.root.position.set(player.x, player.y, player.z);
    hero.root.rotation.y = player.facing;
    updateHeroAnimation(dt, t, player.curSpeed / player.maxSpeed);

    // มุมกล้องแบบในรูปตัวอย่าง (Over-the-Shoulder ระดับสายตา-อก ตัวละครอยู่ซ้ายกลาง เห็นเข่าถึงหัว)
    const dist = player.aim ? 2.15 : 2.75;
    const rightOff = player.aim ? 0.72 : 0.64;
    const lx = player.x + Math.cos(camYaw) * rightOff;
    const ly = player.y + (player.aim ? 1.46 : 1.32);
    const lz = player.z - Math.sin(camYaw) * rightOff;

    const desiredCam = new THREE.Vector3(
      lx + Math.sin(camYaw) * Math.cos(camPitch) * dist,
      Math.max(0.75, ly + Math.sin(camPitch) * dist),
      lz + Math.cos(camYaw) * Math.cos(camPitch) * dist
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 10));

    const desiredLook = new THREE.Vector3(
      lx - Math.sin(camYaw) * 5.0,
      ly - Math.sin(camPitch) * 2.2 - 0.05,
      lz - Math.cos(camYaw) * 5.0
    );
    smoothLookTarget.lerp(desiredLook, Math.min(1, dt * 12));
    camera.lookAt(smoothLookTarget);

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

    // Enemies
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

  window.onload = () => {
    resize();
    renderQuest();
    smoothLookTarget.set(player.x + 0.64, 1.32, player.z - 5);
    camera.position.set(player.x + 0.64, 1.4, player.z + 2.75);
    lastT = performance.now();
    loop(lastT);
  };
})();