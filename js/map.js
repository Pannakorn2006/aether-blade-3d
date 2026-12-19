// ==================== SHIPMENT-STYLE CQB CONTAINER ARENA (MAP & COLLIDERS) ====================
const MAP_LIMIT = 24;
let MAP_COLLIDERS = [];   // AABB boxes for player/bot collision
let MAP_SOLIDS = [];      // Meshes for bullet occlusion raycasting
let BOT_SPAWNS = [];

function makeAsphaltTex() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#3f4650";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  ctx.strokeStyle = "rgba(250, 204, 21, 0.25)";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function makeContainerTex(baseHex, darkHex, stripeHex) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  // Corrugated steel vertical ribs
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = darkHex;
    ctx.fillRect(x, 0, 4, 128);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(x + 4, 0, 2, 128);
  }
  // Tactical stencil stripe & frame
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 56, 256, 14);
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeCrateTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#8a6d46";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#5c4529";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.beginPath();
  ctx.moveTo(8, 8); ctx.lineTo(120, 120);
  ctx.moveTo(120, 8); ctx.lineTo(8, 120);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function addSolidBox(scene, x, y, z, w, h, d, mat, addCollider = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  MAP_SOLIDS.push(mesh);

  if (addCollider) {
    MAP_COLLIDERS.push({
      minX: x - w / 2, maxX: x + w / 2,
      minZ: z - d / 2, maxZ: z + d / 2,
      maxY: y + h / 2,
      cx: x, cz: z, w, d
    });
  }
  return mesh;
}

function buildArenaMap(scene) {
  MAP_COLLIDERS = [];
  MAP_SOLIDS = [];

  // Crisp Daylight Tactical Sky & Haze
  scene.background = new THREE.Color(0x9fc2dc);
  scene.fog = new THREE.Fog(0x9fc2dc, 34, 88);

  // Realistic Daylight + Warm Sun Shadows
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4d6, 1.18);
  sun.position.set(26, 44, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 110;
  const sd = 34;
  sun.shadow.camera.left = -sd;
  sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd;
  sun.shadow.camera.bottom = -sd;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // Asphalt Yard Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshLambertMaterial({ map: makeAsphaltTex() })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  MAP_SOLIDS.push(ground);

  // Materials
  const matRed    = new THREE.MeshLambertMaterial({ map: makeContainerTex("#a83232", "#6e1c1c", "#e2e8f0") });
  const matBlue   = new THREE.MeshLambertMaterial({ map: makeContainerTex("#25528a", "#16355c", "#facc15") });
  const matOlive  = new THREE.MeshLambertMaterial({ map: makeContainerTex("#4b633c", "#2d3d23", "#cbd5e1") });
  const matYellow = new THREE.MeshLambertMaterial({ map: makeContainerTex("#b88a28", "#7a5914", "#1e293b") });
  const matWall   = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const matCrate  = new THREE.MeshLambertMaterial({ map: makeCrateTex() });
  const matSteel  = new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 60 });

  // Outer Perimeter Concrete Walls (50x50 yard)
  const wH = 4.6, lim = MAP_LIMIT + 0.6;
  addSolidBox(scene, 0, wH / 2, -lim, 51, wH, 1.2, matWall, false);
  addSolidBox(scene, 0, wH / 2,  lim, 51, wH, 1.2, matWall, false);
  addSolidBox(scene, -lim, wH / 2, 0, 1.2, wH, 51, matWall, false);
  addSolidBox(scene,  lim, wH / 2, 0, 1.2, wH, 51, matWall, false);

  // ==================== SHIPMENT-INSPIRED SHIPPING CONTAINERS ====================
  // Center Cross Cover Lane (stacked 2nd-floor container for verticality!)
  addSolidBox(scene, -5.8, 1.6,  0, 3.0, 3.2, 7.2, matRed);
  addSolidBox(scene,  5.8, 1.6,  0, 3.0, 3.2, 7.2, matBlue);
  addSolidBox(scene,  0,   4.8,  0, 9.2, 3.2, 3.0, matOlive, false); // Overhead bridge container

  // 4 Quadrant Shipping Containers (flanking lanes)
  addSolidBox(scene, -13.5, 1.6, -12.5, 7.6, 3.2, 3.0, matBlue);
  addSolidBox(scene,  13.5, 1.6, -12.5, 7.6, 3.2, 3.0, matOlive);
  addSolidBox(scene, -13.5, 1.6,  12.5, 7.6, 3.2, 3.0, matYellow);
  addSolidBox(scene,  13.5, 1.6,  12.5, 7.6, 3.2, 3.0, matRed);

  // Stacked Upper Decorative Containers (atmosphere)
  addSolidBox(scene, -13.5, 4.8, -12.5, 7.6, 3.2, 3.0, matRed, false);
  addSolidBox(scene,  13.5, 4.8,  12.5, 7.6, 3.2, 3.0, matBlue, false);

  // Side Vertical Containers along East/West
  addSolidBox(scene, -16.5, 1.6, 0, 3.0, 3.2, 7.2, matOlive);
  addSolidBox(scene,  16.5, 1.6, 0, 3.0, 3.2, 7.2, matYellow);

  // Chest-High Tactical Crates & Headglitch Covers (can peek over!)
  const crates = [
    [0, -9.5, 2.4, 1.35, 1.4],
    [0,  9.5, 2.4, 1.35, 1.4],
    [-9.5, -6.5, 1.5, 1.35, 1.5],
    [ 9.5,  6.5, 1.5, 1.35, 1.5],
    [-9.5,  6.5, 1.5, 1.35, 1.5],
    [ 9.5, -6.5, 1.5, 1.35, 1.5],
    [0, 0, 1.6, 1.25, 1.6]
  ];
  crates.forEach(([cx, cz, w, h, d]) => {
    addSolidBox(scene, cx, h / 2, cz, w, h, d, matCrate);
  });

  // Distant Harbor Cranes / Industrial Silhouette outside yard
  const cranePositions = [[-36, -28], [38, -24], [34, 32], [-34, 30]];
  cranePositions.forEach(([kx, kz]) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 22, 2.2), matSteel);
    tower.position.set(kx, 11, kz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 1.4), matSteel);
    arm.position.set(kx + (kx > 0 ? -7 : 7), 21, kz);
    scene.add(tower, arm);
  });

  // Safe Bot Spawn Points around Arena Perimeter
  BOT_SPAWNS = [
    { x: -19, z: -19 }, { x: 19, z: -19 }, { x: 0, z: -19 },
    { x: -19, z:  19 }, { x: 19, z:  19 }, { x: 0, z:  19 },
    { x: -21, z:   0 }, { x: 21, z:   0 }
  ];
}

// Smooth Circle-vs-AABB Collision Resolution for Player & Bots
function resolveMapCollision(pos, radius = 0.55) {
  pos.x = Math.max(-MAP_LIMIT + radius, Math.min(MAP_LIMIT - radius, pos.x));
  pos.z = Math.max(-MAP_LIMIT + radius, Math.min(MAP_LIMIT - radius, pos.z));

  for (let i = 0; i < MAP_COLLIDERS.length; i++) {
    const b = MAP_COLLIDERS[i];
    if (pos.y > b.maxY - 0.2) continue;
    const nearX = Math.max(b.minX, Math.min(pos.x, b.maxX));
    const nearZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
    const dx = pos.x - nearX;
    const dz = pos.z - nearZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Fallback push out to nearest edge
        const dL = Math.abs(pos.x - b.minX), dR = Math.abs(b.maxX - pos.x);
        const dT = Math.abs(pos.z - b.minZ), dB = Math.abs(b.maxZ - pos.z);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) pos.x = b.minX - radius;
        else if (m === dR) pos.x = b.maxX + radius;
        else if (m === dT) pos.z = b.minZ - radius;
        else pos.z = b.maxZ + radius;
      }
    }
  }
}
