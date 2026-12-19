// ==================== GENSHIN-INSPIRED WORLD, REAL LIGHTING & SWAYING 3D GRASS ====================
function makeTex(base, dot1, dot2, grid = false) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Soft painterly brushstrokes instead of noisy pixels
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 ? dot1 : dot2;
    ctx.globalAlpha = 0.28;
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 26;
    const h = 4 + Math.random() * 10;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (grid) {
    ctx.strokeStyle = "rgba(30, 41, 59, 0.22)";
    ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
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

  // Warm sunlit cream limestone base
  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 256);
  g.addColorStop(0, "#f1ede2");
  g.addColorStop(0.7, "#dfd9ca");
  g.addColorStop(1, "#c2bba8");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric stone rings & radial tile seams
  ctx.strokeStyle = "rgba(100, 95, 82, 0.35)";
  ctx.lineWidth = 3;
  [54, 110, 168, 224, 248].forEach(r => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
    ctx.lineTo(cx + Math.cos(a) * 248, cy + Math.sin(a) * 248);
    ctx.stroke();
  }

  // Subtle golden fantasy star crest in center
  ctx.strokeStyle = "rgba(217, 175, 78, 0.55)";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 236, 0, Math.PI * 2); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeWaterTex() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#22a8d8";
  ctx.fillRect(0, 0, 256, 256);

  // Stylized anime water caustics & shimmering streaks
  ctx.strokeStyle = "rgba(224, 247, 255, 0.45)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i++) {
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

function makeSkyDome(topHex, midHex, horizonHex, isNight = false) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.42, midHex);
  grad.addColorStop(0.56, horizonHex);
  grad.addColorStop(1.0, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  if (isNight) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 70; i++) {
      ctx.fillRect(Math.random() * 64, Math.random() * 120, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(142, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  return dome;
}

function makeBlobShadow(r = 0.85) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 16),
    new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: 0.22, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.userData.isBlobShadow = true;
  return m;
}

function enableShadows(obj, cast = true, receive = false) {
  obj.traverse(ch => {
    if (ch.isMesh && !ch.userData.isBlobShadow && !ch.material.transparent) {
      ch.castShadow = cast;
      ch.receiveShadow = receive;
    }
  });
}

// ==================== GPU-ANIMATED 3D GRASS TUFT GEOMETRY ====================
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

    // 2-segment tapered blade (bottom quad + pointed tip)
    const p0 = [ox - dx, 0, oz - dz];
    const p1 = [ox + dx, 0, oz + dz];
    const p2 = [ox - dx * 0.55 + lx * 0.4, h * 0.52, oz - dz * 0.55 + lz * 0.4];
    const p3 = [ox + dx * 0.55 + lx * 0.4, h * 0.52, oz + dz * 0.55 + lz * 0.4];
    const p4 = [ox + lx, h, oz + lz];

    // Triangle 1
    positions.push(...p0, ...p1, ...p3);
    uvs.push(0, 0, 1, 0, 1, 0.52);
    // Triangle 2
    positions.push(...p0, ...p3, ...p2);
    uvs.push(0, 0, 1, 0.52, 0, 0.52);
    // Triangle 3 (Tip)
    positions.push(...p2, ...p3, ...p4);
    uvs.push(0, 0.52, 1, 0.52, 0.5, 1.0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildLushGrassAndFlowers() {
  const MAX_GRASS = 3200;
  const grassGeo = createGrassTuftGeometry();
  const grassMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(0xbce6ff) },
      uFogNear: { value: 48.0 },
      uFogFar: { value: 122.0 }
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
        float gust = sin(uTime * 2.1 + wBase.x * 0.22 + wBase.z * 0.18) * 0.24
                   + sin(uTime * 3.8 + wBase.x * 0.55 - wBase.z * 0.42) * 0.08;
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
        vec3 baseCol = mix(vec3(0.14, 0.42, 0.18), vec3(0.18, 0.48, 0.21), vRand);
        vec3 tipCol  = mix(vec3(0.48, 0.80, 0.24), vec3(0.76, 0.92, 0.34), vRand);
        vec3 col = mix(baseCol, tipCol, smoothstep(0.0, 1.0, vH));
        // Warm golden-sunlight sheen on grass tips (Genshin vibe)
        col += vec3(0.10, 0.11, 0.03) * (vH * vH);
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
  let placed = 0;
  let tries = 0;

  while (placed < MAX_GRASS && tries < MAX_GRASS * 4) {
    tries++;
    const x = -28 + Math.random() * 104;
    const z = -42 + Math.random() * 84;

    // Exclude Village Plaza, River channel, Road path, and Boss Stone Arena
    if (Math.hypot(x, z) < 16.4) continue;
    if (x > 16.0 && x < 24.0) continue;
    if (Math.hypot(x - 58, z) < 11.4) continue;
    if (x > 15 && x < 48 && Math.abs(z) < 2.5) continue;

    const s = 0.78 + Math.random() * 0.72;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.85 + Math.random() * 0.45), s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);

    if (placed % 15 === 0 && flowerPositions.length < 220) {
      flowerPositions.push([x, z]);
    }
    placed++;
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  G.worldGroup.add(grassMesh);

  // Stylized Wildflowers scattered in the meadow
  const flowerGeo = new THREE.OctahedronGeometry(0.13, 0);
  const flowerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerPositions.length);
  flowerMesh.frustumCulled = false;
  const fPalette = [0xfef08a, 0xffffff, 0x93c5fd, 0xf9a8d4, 0xfde047];
  const fCol = new THREE.Color();

  flowerPositions.forEach(([fx, fz], i) => {
    dummy.position.set(fx, 0.32 + Math.random() * 0.14, fz);
    dummy.rotation.set(Math.random(), Math.random() * 3, Math.random());
    dummy.scale.set(1.1, 0.55, 1.1);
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

// ==================== STYLIZED GENSHIN-STYLE TREES & SCENERY ====================
function createLushTree(x, z, isSakura = false, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const trunkMat = new THREE.MeshLambertMaterial({ color: isSakura ? 0x5c3d31 : 0x7c4a26 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.44 * scale, 2.9 * scale, 8), trunkMat);
  trunk.position.y = 1.45 * scale;
  trunk.rotation.z = (Math.random() - 0.5) * 0.08;
  g.add(trunk);

  // Layered cel-style canopy puffs (lighter sunlit top, richer shaded lower clusters)
  const topCol = isSakura ? 0xfbcfe8 : 0x65c946;
  const midCol = isSakura ? 0xf472b6 : 0x2f9e44;
  const botCol = isSakura ? 0xdb2777 : 0x1e7a34;

  const matTop = new THREE.MeshLambertMaterial({ color: topCol, emissive: isSakura ? 0x3b1228 : 0x0f2b0d, emissiveIntensity: 0.2 });
  const matMid = new THREE.MeshLambertMaterial({ color: midCol, emissive: isSakura ? 0x2b0a1c : 0x091f0b, emissiveIntensity: 0.18 });
  const matBot = new THREE.MeshLambertMaterial({ color: botCol });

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

function createLanternPost(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 7), new THREE.MeshLambertMaterial({ color: 0x334155 }));
  pole.position.y = 1.7;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0x334155 }));
  arm.position.set(0.25, 3.3, 0);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  lamp.position.set(0.5, 3.05, 0);
  g.add(pole, arm, lamp);
  enableShadows(g, true, false);
  G.worldGroup.add(g);
}

function createMarketStall(x, z, rotY, canopyColor) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const cloth = new THREE.MeshLambertMaterial({ color: canopyColor });
  const trim = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });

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
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.2, 0.12), trim);
  awning.position.set(0, 2.62, 0.92);
  g.add(roof, awning);

  enableShadows(g, true, true);
  G.worldGroup.add(g);
}

function createAetherFountain(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const trim = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 100 });

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.55, 18), stone);
  basin.position.y = 0.28;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.78, 1.78, 0.08, 18),
    new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82, shininess: 130 })
  );
  water.position.y = 0.52;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.6, 10), stone);
  spire.position.y = 1.1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 20), trim);
  ring.position.y = 2.5;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  crystal.position.y = 2.5;

  g.add(basin, water, spire, ring, crystal);
  enableShadows(g, true, true);
  G.worldGroup.add(g);
  G.worldAnim.fountainCrystal = crystal;
  G.worldAnim.fountainRing = ring;
}

function createScenicBackdrop() {
  // Distant misty mountain ring for Teyvat-like horizon depth
  const mtnMat1 = new THREE.MeshLambertMaterial({ color: 0x6ea6b8 });
  const mtnMat2 = new THREE.MeshLambertMaterial({ color: 0x89bad1 });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 88 + (i % 3) * 10;
    const h = 18 + (i % 4) * 9;
    const r = 14 + (i % 3) * 6;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? mtnMat1 : mtnMat2);
    peak.position.set(16 + Math.cos(ang) * dist, h / 2 - 2, Math.sin(ang) * dist);
    peak.rotation.y = i * 0.7;
    G.worldGroup.add(peak);
  }

  // Drifting stylized clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  G.worldAnim.clouds = [];
  for (let i = 0; i < 9; i++) {
    const cg = new THREE.Group();
    const s = 1.6 + (i % 3) * 0.8;
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 * s, 1), cloudMat);
    p1.scale.set(1.6, 0.55, 1.0);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4 * s, 1), cloudMat);
    p2.position.set(3.2 * s, -0.3, 0.4); p2.scale.set(1.3, 0.5, 0.9);
    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 * s, 1), cloudMat);
    p3.position.set(-3.0 * s, -0.4, -0.3); p3.scale.set(1.2, 0.48, 0.9);
    cg.add(p1, p2, p3);
    cg.position.set(-60 + i * 18, 34 + (i % 3) * 6, -55 + (i % 4) * 34);
    G.worldGroup.add(cg);
    G.worldAnim.clouds.push(cg);
  }

  // Sun Disc + Soft Golden Halo in the sky
  const sunGroup = new THREE.Group();
  sunGroup.position.set(55, 62, 36);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfffde7, fog: false }));
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(7.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.25, fog: false }));
  sunGroup.add(sunDisc, sunHalo);
  G.worldGroup.add(sunGroup);

  // Floating sunlit pollen / wind petals
  const pCount = 90;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = -20 + Math.random() * 88;
    pPos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
    pPos[i * 3 + 2] = -32 + Math.random() * 64;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const windMotes = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xfffbeb, size: 0.22, transparent: true, opacity: 0.78 })
  );
  G.worldGroup.add(windMotes);
  G.worldAnim.windMotes = windMotes;
}

// ==================== NPC, PORTAL & ENEMY BUILDERS ====================
function createNPCMesh(shirtColor, hatColor) {
  const g = new THREE.Group();
  g.add(makeBlobShadow(0.72));
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.3), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  legs.position.y = 0.36;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.4), new THREE.MeshLambertMaterial({ color: shirtColor }));
  torso.position.y = 1.14;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 12), new THREE.MeshLambertMaterial({ color: 0xffe4d0 }));
  head.position.y = 1.86;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.36, 8), new THREE.MeshLambertMaterial({ color: hatColor }));
  hat.position.y = 2.26;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.2), new THREE.MeshLambertMaterial({ color: shirtColor }));
  armL.position.set(-0.46, 1.14, 0);
  const armR = armL.clone(); armR.position.x = 0.46;
  g.add(legs, torso, head, hat, armL, armR);
  enableShadows(g, true, false);
  return g;
}

function createPortalMesh(x, z, color, label, destIsland) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.8), frameMat); pL.position.set(-1.7, 2.1, 0);
  const pR = pL.clone(); pR.position.x = 1.7;
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 0.9), frameMat); top.position.set(0, 4.3, 0);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 10, 24), new THREE.MeshBasicMaterial({ color }));
  ring1.position.y = 2.1;
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  core.position.y = 2.1;
  g.add(pL, pR, top, ring1, core);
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

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85 * scale, 1.15 * scale, 0.55 * scale), new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.85 * scale;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.62 * scale, 0.62 * scale), new THREE.MeshLambertMaterial({ color: type === "skeleton" ? 0xf8fafc : color }));
  head.position.y = 1.75 * scale;
  g.add(body, head);

  if (isBoss) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 * scale, 0.55 * scale, 5),
      new THREE.MeshBasicMaterial({ color: type === "cursed_knight" ? 0xe879f9 : 0xfacc15 })
    );
    crown.position.y = 2.35 * scale;
    g.add(crown);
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
  const isDay = (islandNum === 1);

  // Sky-to-ground bounced Hemisphere Light (gives soft anime shadows, never muddy black)
  const hemi = new THREE.HemisphereLight(
    isDay ? 0xcceeff : 0x7c5cc4,
    isDay ? 0x5ea34e : 0x1b1130,
    isDay ? 0.78 : 0.65
  );
  G.worldGroup.add(hemi);

  // Primary Sun / Moon Directional Light with Real Soft Shadow Frustum
  const sun = new THREE.DirectionalLight(isDay ? 0xfff5db : 0xc4b5fd, isDay ? 1.15 : 0.9);
  sun.position.set(28, 42, 20);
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
  G.worldAnim = { clouds: [] };
  document.getElementById("labels-layer").innerHTML = "";
  document.getElementById("boss-bar").style.display = "none";

  setupIslandLighting(num);

  if (num === 1) {
    G.scene.background = new THREE.Color(0x9bd6ff);
    G.scene.fog = new THREE.Fog(0xbce6ff, 48, 122);

    // 1. Sky Dome, Distant Mountains, Sun & Clouds
    G.worldGroup.add(makeSkyDome("#1c6cd9", "#5cb2ff", "#cdeeff", false));
    createScenicBackdrop();

    // 2. Painterly Meadow Ground (Receives Real Shadows!)
    const grassTex = makeTex("#4f9e3f", "#68b849", "#3c8434");
    grassTex.repeat.set(20, 20);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshLambertMaterial({ map: grassTex })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    G.worldGroup.add(ground);

    // 3. Sparkling River Channel (between Village x<16 and Forest x>24)
    const bankMat = new THREE.MeshLambertMaterial({ color: 0xd6c79c });
    const riverBed = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 130), bankMat);
    riverBed.rotation.x = -Math.PI / 2;
    riverBed.position.set(20, 0.015, 0);
    riverBed.receiveShadow = true;
    G.worldGroup.add(riverBed);

    const waterTex = makeWaterTex();
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 130),
      new THREE.MeshPhongMaterial({
        map: waterTex, color: 0x38bdf8, specular: 0xffffff, shininess: 140,
        transparent: true, opacity: 0.85
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(20, 0.04, 0);
    waterMesh.receiveShadow = true;
    G.worldGroup.add(waterMesh);
    G.worldAnim.waterTex = waterTex;

    // Decorative River Rocks along banks
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    [-26, -18, -10, -5.5, 6, 12, 20, 28].forEach((rz, i) => {
      const side = i % 2 === 0 ? 16.0 : 24.0;
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.25, 0), rockMat);
      rk.scale.set(1.2, 0.65, 1.0);
      rk.position.set(side + (Math.random() - 0.5) * 0.8, 0.25, rz);
      rk.castShadow = true; rk.receiveShadow = true;
      G.worldGroup.add(rk);
    });

    // 4. Ornate Safe Village Stone Plaza + Rim + Aether Fountain
    const plazaTex = makePlazaTex();
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16.6, 0.16, 36),
      new THREE.MeshLambertMaterial({ map: plazaTex })
    );
    plaza.position.set(0, 0.06, 0);
    plaza.receiveShadow = true;
    G.worldGroup.add(plaza);

    // Fountain centerpiece (offset at z = -4.2 so center spawn remains clear)
    createAetherFountain(0, -4.2);

    // Lanterns around plaza & bridge entrance
    createLanternPost(14.6, -3.4);
    createLanternPost(14.6, 3.4);
    createLanternPost(-10.5, -10.5);
    createLanternPost(10.5, -10.5);

    // Market Stalls behind Shop & Blacksmith
    createMarketStall(10.6, -8.8, -Math.PI * 0.25, 0x16a34a);
    createMarketStall(11.6, 8.2, -Math.PI * 0.72, 0xc2410c);

    // 5. Detailed Wooden Bridge with Railings & Corner Lanterns
    const woodTex = makeTex("#9a5320", "#b86b2e", "#783c14", true);
    const bridgeGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 4.8), new THREE.MeshLambertMaterial({ map: woodTex }));
    deck.position.set(20, 0.22, 0);
    deck.receiveShadow = true; deck.castShadow = true;
    bridgeGroup.add(deck);

    const railMat = new THREE.MeshLambertMaterial({ color: 0x6b3612 });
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
    // Bridge end lanterns
    [[15.6, -2.25], [15.6, 2.25], [24.4, -2.25], [24.4, 2.25]].forEach(([lx, lz]) => {
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      glow.position.set(lx, 1.32, lz);
      bridgeGroup.add(glow);
    });
    G.worldGroup.add(bridgeGroup);

    // 6. Adventure Cobblestone/Dirt Path from Bridge to Boss Arena
    const pathTex = makeTex("#cbb994", "#decfa9", "#b5a07a");
    pathTex.repeat.set(8, 1);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 3.8),
      new THREE.MeshLambertMaterial({ map: pathTex })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(36, 0.025, 0);
    road.receiveShadow = true;
    G.worldGroup.add(road);

    // 7. Ancient Boss Stone Arena (x = 58, z = 0)
    const arenaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(11.2, 11.8, 0.18, 28),
      new THREE.MeshLambertMaterial({ map: makeTex("#9ca3af", "#cbd5e1", "#6b7280", true) })
    );
    arenaFloor.position.set(58, 0.06, 0);
    arenaFloor.receiveShadow = true;
    G.worldGroup.add(arenaFloor);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.72, 5.4, 8),
        new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
      );
      pil.position.set(58 + Math.cos(ang) * 11, 2.7, Math.sin(ang) * 11);
      pil.castShadow = true; pil.receiveShadow = true;
      G.worldGroup.add(pil);
    }

    // 8. Lush Multi-Tiered Trees + Sakura Trees near the Village
    const sakuraPos = [[-17, -14, 1.05], [-18, 13, 1.1], [-8, 19, 0.95], [10, -18, 1.0]];
    sakuraPos.forEach(([tx, tz, sc]) => createLushTree(tx, tz, true, sc));

    const lushPos = [
      [-24, -4, 1.15], [12, 20, 1.05], [27, -14, 1.1], [29, 14, 1.0],
      [36, -18, 1.2], [41, 17, 1.15], [46, -13, 1.05], [48, 21, 1.2],
      [56, -16, 1.15], [64, 15, 1.25], [34, -25, 1.1], [52, 25, 1.1]
    ];
    lushPos.forEach(([tx, tz, sc]) => createLushTree(tx, tz, false, sc));

    // 9. Swaying 3D Grass & Wildflowers
    buildLushGrassAndFlowers();
    if (typeof applyWorldGraphics === "function") applyWorldGraphics();

    // 10. NPCs, Portal, Dummy & Enemies
    addNPC("quest", "ผู้มอบภารกิจ", 0, -11.2, 0xeab308, 0xfef08a);
    addNPC("shop", "พ่อค้าอุปกรณ์", 8.8, -7.2, 0x16a34a, 0x4ade80);
    addNPC("smith", "ช่างตีเหล็ก", 9.6, 6.8, 0xea580c, 0xfdba74);
    addNPC("gacha", "แท่นสุ่มแก่นธาตุ", -8.8, -7.5, 0x9333ea, 0xe879f9);
    createPortalMesh(-12.5, 4, 0xc026d3, "วาร์ป: ซากวิหารต้องสาป", 2);

    spawnEnemy("dummy", "หุ่นฟางซ้อมมือ", 1, 9999, 0, 9.8, 10.8, 0xd97706, 1.0, false);
    [[30, -6], [34, 5], [38, -2], [32, 9], [40, 7]].forEach(([ex, ez], i) => {
      spawnEnemy("goblin", "ก๊อบลิน", 1 + i, 95 + i * 20, 12 + i * 2, ex, ez, 0x4ade80, 0.9, false);
    });
    spawnEnemy("goblin_king", "ราชาก๊อบลิน", 15, 950, 38, 58, 0, 0x16a34a, 1.85, true);

    G.player.position.set(0, 0, 4.2);
  } else {
    // ==================== ISLAND 2: CURSED TEMPLE RUINS ====================
    G.scene.background = new THREE.Color(0x130b24);
    G.scene.fog = new THREE.Fog(0x1e1136, 38, 105);
    G.worldGroup.add(makeSkyDome("#090414", "#1b1033", "#2b174d", true));

    const cursedTex = makeTex("#271b3d", "#342452", "#1b122b", true);
    cursedTex.repeat.set(22, 22);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshLambertMaterial({ map: cursedTex })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    G.worldGroup.add(ground);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = 22 + (i % 2) * 14;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5 + (i % 3) * 2, 1.4), new THREE.MeshLambertMaterial({ color: 0x3b2c59 }));
      pil.position.set(28 + Math.cos(ang) * r, 3, Math.sin(ang) * r);
      pil.castShadow = true; pil.receiveShadow = true;
      G.worldGroup.add(pil);
    }

    addNPC("quest2", "ผู้เฝ้าวิหาร", 2, -8, 0x7c3aed, 0xc084fc);
    createPortalMesh(-9, 0, 0x38bdf8, "กลับหมู่บ้านปลอดภัย", 1);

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

  // Adjust grass tuft density dynamically without rebuilding the map
  if (G.worldAnim && G.worldAnim.grassMesh) {
    const capMap = { smooth: 800, med: 1500, high: 2300, vhigh: 3200 };
    G.worldAnim.grassMesh.count = Math.min(G.worldAnim.maxGrass || 3200, capMap[q] || 2300);
  }

  // Toggle soft blob shadows (stronger only when real shadows are off)
  if (G.scene) {
    G.scene.traverse(ch => {
      if (ch.userData && ch.userData.isBlobShadow && ch.material) {
        ch.material.opacity = useRealShadows ? 0.14 : 0.34;
      }
    });
  }
}

function updateWorld(dt) {
  if (!G.worldAnim) return;

  // Keep real-time sun shadow frustum centered around player for crisp shadows everywhere
  if (G.sunLight && G.player) {
    const px = G.player.position.x;
    const pz = G.player.position.z;
    G.sunLight.position.set(px + 24, 38, pz + 18);
    G.sunLight.target.position.set(px, 0, pz);
    G.sunLight.target.updateMatrixWorld();
  }

  // Animate GPU Grass Wind
  if (G.worldAnim.grassMat) {
    G.worldAnim.grassMat.uniforms.uTime.value += dt;
  }

  // Animate Sparkling River Flow
  if (G.worldAnim.waterTex) {
    G.worldAnim.waterTex.offset.y -= dt * 0.28;
  }

  // Animate Aether Fountain Crystal
  if (G.worldAnim.fountainCrystal) {
    const t = performance.now() * 0.002;
    G.worldAnim.fountainCrystal.rotation.y += dt * 1.4;
    G.worldAnim.fountainCrystal.position.y = 2.5 + Math.sin(t) * 0.14;
    G.worldAnim.fountainRing.rotation.x += dt * 0.9;
    G.worldAnim.fountainRing.rotation.y -= dt * 0.7;
  }

  // Slowly Drift Clouds
  if (G.worldAnim.clouds) {
    G.worldAnim.clouds.forEach(c => {
      c.position.x += dt * 0.65;
      if (c.position.x > 110) c.position.x = -75;
    });
  }

  // Gently Drift Wind Motes
  if (G.worldAnim.windMotes) {
    const pos = G.worldAnim.windMotes.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) + dt * 1.3;
      let y = pos.getY(i) + Math.sin(performance.now() * 0.001 + i) * dt * 0.35;
      if (x > 72) x = -22;
      if (y < 0.5) y = 6.2;
      pos.setXYZ(i, x, y, pos.getZ(i));
    }
    pos.needsUpdate = true;
  }
}
