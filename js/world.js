// ==================== WORLD BUILDER (TEXTURES, ISLANDS, NPCS, ENEMIES) ====================
function makeTex(base, dot1, dot2, grid = false) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 ? dot1 : dot2;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 4, 4);
  }
  if (grid) {
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); }
    for (let y = 0; y <= 128; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBlobShadow(r = 0.85) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

function createNPCMesh(shirtColor, hatColor) {
  const g = new THREE.Group();
  g.add(makeBlobShadow(0.75));
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.32), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  legs.position.y = 0.36;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.86, 0.42), new THREE.MeshLambertMaterial({ color: shirtColor }));
  torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), new THREE.MeshLambertMaterial({ color: 0xfde68a }));
  head.position.y = 1.88;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.36, 6), new THREE.MeshLambertMaterial({ color: hatColor }));
  hat.position.y = 2.3;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), new THREE.MeshLambertMaterial({ color: shirtColor }));
  armL.position.set(-0.48, 1.15, 0);
  const armR = armL.clone(); armR.position.x = 0.48;
  g.add(legs, torso, head, hat, armL, armR);
  return g;
}

function createPortalMesh(x, z, color, label, destIsland) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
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
  g.add(makeBlobShadow(0.8 * scale));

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

function buildIsland(num) {
  state.island = num;
  if (G.worldGroup) G.scene.remove(G.worldGroup);
  G.worldGroup = new THREE.Group();
  G.scene.add(G.worldGroup);

  G.npcs = []; G.enemies = []; G.portals = []; G.lootDrops = []; G.vfxList = [];
  document.getElementById("labels-layer").innerHTML = "";
  document.getElementById("boss-bar").style.display = "none";

  if (num === 1) {
    G.scene.background = new THREE.Color(0x60a5fa);
    G.scene.fog = new THREE.Fog(0x7dd3fc, 45, 115);

    const grassTex = makeTex("#3f9b42", "#4db350", "#328235");
    grassTex.repeat.set(24, 24);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshLambertMaterial({ map: grassTex }));
    ground.rotation.x = -Math.PI / 2;
    G.worldGroup.add(ground);

    const stoneTex = makeTex("#cbd5e1", "#e2e8f0", "#94a3b8", true);
    stoneTex.repeat.set(6, 6);
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.14, 28), new THREE.MeshLambertMaterial({ map: stoneTex }));
    plaza.position.set(0, 0.05, 0);
    G.worldGroup.add(plaza);

    const woodTex = makeTex("#92400e", "#b45309", "#78350f", true);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 4.4), new THREE.MeshLambertMaterial({ map: woodTex }));
    bridge.position.set(20, 0.1, 0);
    G.worldGroup.add(bridge);

    const treePos = [[-22,-18],[-24,14],[-12,24],[12,22],[28,-16],[34,15],[44,-18],[48,18],[58,-14],[62,16],[38,-24],[52,24]];
    treePos.forEach(([tx, tz]) => {
      const t = new THREE.Group(); t.position.set(tx, 0, tz);
      t.add(makeBlobShadow(1.4));
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 7), new THREE.MeshLambertMaterial({ color: 0x78350f }));
      trunk.position.y = 1.3;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 7), new THREE.MeshLambertMaterial({ color: 0x15803d }));
      leaves.position.y = 4.2;
      t.add(trunk, leaves);
      G.worldGroup.add(t);
    });

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 5.2, 8), new THREE.MeshLambertMaterial({ color: 0x64748b }));
      pil.position.set(58 + Math.cos(ang) * 11, 2.6, Math.sin(ang) * 11);
      G.worldGroup.add(pil);
    }

    addNPC("quest", "❗ ผู้มอบภารกิจ", 0, -10, 0xeab308, 0xfef08a);
    addNPC("shop", "🛡️ พ่อค้าอุปกรณ์", 8.5, -7, 0x16a34a, 0x4ade80);
    addNPC("smith", "⚒️ ช่างตีเหล็ก", 9.5, 6.5, 0xea580c, 0xfdba74);
    addNPC("gacha", "🔮 แท่นสุ่มแก่นธาตุ", -8.5, -7.5, 0x9333ea, 0xe879f9);
    createPortalMesh(-12.5, 4, 0xc026d3, "🌀 วาร์ป: ซากวิหารต้องสาป", 2);

    spawnEnemy("dummy", "หุ่นฟางซ้อมมือ", 1, 9999, 0, 10, 10.5, 0xd97706, 1.0, false);
    [[30,-6],[34,5],[38,-2],[32,9],[40,7]].forEach(([ex, ez], i) => {
      spawnEnemy("goblin", "ก๊อบลิน", 1 + i, 95 + i * 20, 12 + i * 2, ex, ez, 0x4ade80, 0.9, false);
    });
    spawnEnemy("goblin_king", "👑 ราชาก๊อบลิน", 15, 950, 38, 58, 0, 0x16a34a, 1.85, true);

    G.player.position.set(0, 0, 3);
  } else {
    G.scene.background = new THREE.Color(0x130b24);
    G.scene.fog = new THREE.Fog(0x1e1136, 38, 100);

    const cursedTex = makeTex("#271b3d", "#342452", "#1b122b", true);
    cursedTex.repeat.set(22, 22);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshLambertMaterial({ map: cursedTex }));
    ground.rotation.x = -Math.PI / 2;
    G.worldGroup.add(ground);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = 22 + (i % 2) * 14;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5 + (i % 3) * 2, 1.4), new THREE.MeshLambertMaterial({ color: 0x3b2c59 }));
      pil.position.set(28 + Math.cos(ang) * r, 3, Math.sin(ang) * r);
      G.worldGroup.add(pil);
    }

    addNPC("quest2", "❗ ผู้เฝ้าวิหาร", 2, -8, 0x7c3aed, 0xc084fc);
    createPortalMesh(-9, 0, 0x38bdf8, "🌀 กลับหมู่บ้านปลอดภัย", 1);

    [[22,-7],[26,6],[31,-3],[28,9],[34,5]].forEach(([ex, ez], i) => {
      spawnEnemy("skeleton", "โครงกระดูกต้องสาป", 18 + i, 380 + i * 50, 34 + i * 4, ex, ez, 0xe2e8f0, 1.05, false);
    });
    spawnEnemy("cursed_knight", "⚔️ จอมอัศวินต้องสาป", 30, 2600, 72, 52, 0, 0x581c87, 2.0, true);

    G.player.position.set(-2, 0, 2);
  }

  updateHUD();
}
