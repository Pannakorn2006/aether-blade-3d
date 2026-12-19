// ==================== HUD, MODALS, MINIMAP & MAIN LOOP ====================
let lastFrameTime = 0, fpsCount = 0, fpsTimer = 0, miniTimer = 0, toastTimer = null;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.opacity = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = "0"; }, 2600);
}

function spawnDmgText(worldPos, txt, color) {
  const v = worldPos.clone(); v.y += 2.1;
  v.project(G.camera);
  if (v.z > 1) return;
  const x = (v.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const d = document.createElement("div");
  d.className = "dmg-num";
  d.style.left = x + "px"; d.style.top = y + "px"; d.style.color = color;
  d.textContent = txt;
  document.getElementById("labels-layer").appendChild(d);
  setTimeout(() => d.remove(), 750);
}

function selectSlot(slot) {
  if (slot === "elem" && !state.element) {
    showToast("ยังไม่มีแก่นธาตุ ไปสุ่มที่แท่นบูชาในหมู่บ้าน (500 Gold)");
    return;
  }
  state.slot = slot;
  refreshPlayerAppearance();
  updateHUD();
}

function toggleMute() {
  SFX.muted = !SFX.muted;
  document.getElementById("btn-mute").textContent = SFX.muted ? "🔇" : "🔊";
}

function updateHUD() {
  const maxHp = getMaxHP(), maxSt = getMaxST();
  state.hp = Math.min(state.hp, maxHp);
  state.st = Math.min(state.st, maxSt);

  document.getElementById("ui-lv").textContent = "LV " + state.lv;
  document.getElementById("ui-gold").textContent = state.gold.toLocaleString();
  document.getElementById("ui-exp-fill").style.width = Math.min(100, (state.exp / getExpNeed()) * 100) + "%";
  document.getElementById("ui-zone").textContent = state.island === 1
    ? (G.player && G.player.position.x > 18 ? "ป่าฝึกหัด" : "หมู่บ้านปลอดภัย")
    : "ซากวิหารต้องสาป";

  document.getElementById("ui-hp-txt").textContent = `${Math.ceil(state.hp)}/${maxHp}`;
  document.getElementById("hp-fill").style.width = (state.hp / maxHp) * 100 + "%";
  document.getElementById("ui-st-txt").textContent = `${Math.ceil(state.st)}/${maxSt}`;
  document.getElementById("st-fill").style.width = (state.st / maxSt) * 100 + "%";

  const dot = document.getElementById("stat-dot");
  dot.style.display = state.statPts > 0 ? "inline-block" : "none";
  dot.textContent = state.statPts;

  const qBox = document.getElementById("quest-box");
  if (state.quest) {
    const q = QUESTS[state.quest.id];
    qBox.style.display = "block";
    document.getElementById("quest-title").textContent = "📜 " + q.title;
    document.getElementById("quest-prog").textContent = `คืบหน้า: ${state.quest.prog} / ${q.need}`;
  } else qBox.style.display = "none";

  document.getElementById("slot-sword").classList.toggle("active", state.slot === "sword");
  document.getElementById("slot-elem").classList.toggle("active", state.slot === "elem");
  if (state.element) {
    document.getElementById("slot-elem-ico").textContent = ELEMENTS[state.element].ico;
    document.getElementById("slot-elem-txt").textContent = ELEMENTS[state.element].name.replace("แก่นธาตุ", "");
  } else {
    document.getElementById("slot-elem-ico").textContent = "🔮";
    document.getElementById("slot-elem-txt").textContent = "ว่าง";
  }

  const mKey = state.slot === "elem" && state.element ? state.element : "sword";
  const mObj = state.mastery[mKey];
  document.getElementById("ui-m-lbl").textContent = `${mKey.toUpperCase()} M.${mObj.lv}`;
  document.getElementById("m-fill").style.width = Math.min(100, (mObj.exp / (mObj.lv * 40)) * 100) + "%";

  const sks = getActiveSkillList();
  sks.forEach((sk, i) => {
    const n = i + 1;
    const btn = document.getElementById("btn-s" + n);
    const locked = mObj.lv < sk.m;
    btn.classList.toggle("locked", locked);
    document.getElementById(`s${n}-ico`).textContent = locked ? "🔒" : sk.ico;
    document.getElementById(`s${n}-lbl`).textContent = locked ? `M.${sk.m}` : sk.name;
  });
}

function openModal(type) {
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  document.getElementById("modal-bg").style.display = "flex";

  if (type === "stats") {
    title.textContent = `📊 อัปสเตตัส (แต้มคงเหลือ: ${state.statPts})`;
    const rows = [
      { k:"st", n:"⚡ พลังกาย (Stamina)", d:`+10 ST สูงสุด (ตอนนี้: ${state.stats.st})` },
      { k:"def", n:"🛡️ ป้องกัน (Defense)", d:`+20 HP สูงสุด (ตอนนี้: ${state.stats.def})` },
      { k:"sword", n:"⚔️ วิชาดาบ (Sword)", d:`+3% ดาเมจดาบ (ตอนนี้: ${state.stats.sword})` },
      { k:"elem", n:"🔮 แก่นธาตุ (Element)", d:`+3% ดาเมจธาตุ (ตอนนี้: ${state.stats.elem})` }
    ];
    body.innerHTML = rows.map(r => `
      <div class="row-item">
        <div><div style="font-weight:800;font-size:13px;">${r.n}</div><div style="font-size:11px;color:#94a3b8;">${r.d}</div></div>
        <div style="display:flex;gap:5px;">
          <button class="act-sm" ${state.statPts<1?'disabled':''} onclick="addStat('${r.k}',1)">+1</button>
          <button class="act-sm green" ${state.statPts<5?'disabled':''} onclick="addStat('${r.k}',5)">+5</button>
        </div>
      </div>`).join("") + `<div style="text-align:right;margin-top:10px;"><button class="act-sm red" onclick="resetSave()">รีเซ็ตข้อมูลเซฟ</button></div>`;
  } else if (type === "inv") {
    title.textContent = "🎒 กระเป๋าและอุปกรณ์ 3D";
    body.innerHTML = state.owned.map(id => {
      const it = ITEMS[id]; if (!it) return "";
      const eq = state.equip[it.slot] === id;
      const upg = it.slot === "weapon" && (state.upgrades[id] || 0) > 0 ? ` +${state.upgrades[id]}` : "";
      return `<div class="row-item">
        <div>
          <div class="r-${it.rarity}" style="font-weight:800;font-size:13px;">${it.name}${upg}</div>
          <div style="font-size:11px;color:#94a3b8;">${it.atk ? `ATK +${it.atk} ` : ""}${it.hp ? `HP +${it.hp}` : ""}</div>
        </div>
        <button class="act-sm ${eq?'green':''}" ${eq?'disabled':''} onclick="equipItem('${id}')">${eq?'สวมใส่อยู่':'สวมใส่'}</button>
      </div>`;
    }).join("");
  } else if (type === "quest" || type === "quest2") {
    const isl = type === "quest" ? 1 : 2;
    title.textContent = isl === 1 ? "❗ ผู้มอบภารกิจ (เกาะเริ่มต้น)" : "❗ ผู้เฝ้าวิหาร (เกาะที่ 2)";
    body.innerHTML = Object.values(QUESTS).filter(q => q.island === isl).map(q => `
      <div class="row-item">
        <div>
          <div style="font-weight:800;font-size:13px;color:#facc15;">${q.title} (แนะนำ Lv.${q.lv}+)</div>
          <div style="font-size:11px;color:#cbd5e1;">รางวัล: ${q.exp} EXP / ${q.gold} Gold</div>
        </div>
        <button class="act-sm gold" onclick="acceptQuest('${q.id}')">รับเควส</button>
      </div>`).join("");
  } else if (type === "shop") {
    title.textContent = `🛡️ ร้านพ่อค้าอุปกรณ์ (🪙 ${state.gold})`;
    body.innerHTML = Object.values(ITEMS).filter(i => i.price > 0).map(it => {
      const has = state.owned.includes(it.id);
      return `<div class="row-item">
        <div>
          <div class="r-${it.rarity}" style="font-weight:800;font-size:13px;">${it.name}</div>
          <div style="font-size:11px;color:#94a3b8;">${it.atk?`ATK +${it.atk} `:''}${it.hp?`HP +${it.hp}`:''}</div>
        </div>
        <button class="act-sm gold" ${has||state.gold<it.price?'disabled':''} onclick="buyItem('${it.id}')">${has?'มีแล้ว':`${it.price} G`}</button>
      </div>`;
    }).join("");
  } else if (type === "smith") {
    const w = ITEMS[state.equip.weapon];
    const upg = state.upgrades[w.id] || 0;
    const cost = 150 + upg * 120;
    title.textContent = `⚒️ ช่างตีเหล็ก (🪙 ${state.gold})`;
    body.innerHTML = `
      <div class="row-item">
        <div>
          <div class="r-${w.rarity}" style="font-weight:800;font-size:14px;">${w.name} +${upg}</div>
          <div style="font-size:11px;color:#cbd5e1;">ตีบวก +1 เพิ่ม ATK +6 (ระดับ +5/+8/+10 มีออร่าใบดาบเรืองแสง!)</div>
        </div>
        <button class="act-sm gold" ${upg>=10||state.gold<cost?'disabled':''} onclick="upgradeWeapon()">${upg>=10?'MAX (+10)':`ตีบวก (${cost} G)`}</button>
      </div>`;
  } else if (type === "gacha") {
    title.textContent = `🔮 แท่นสุ่มแก่นธาตุ (🪙 ${state.gold})`;
    body.innerHTML = `
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
        สุ่มรับพลังแก่นธาตุ 4 ธาตุ: <b class="r-rare">วายุ 50%</b> · <b class="r-epic">เพลิง 30%</b> · <b class="r-legendary">สายฟ้า 15%</b> · <b class="r-mythic">ความมืด 5%</b>
      </div>
      <button class="act-sm gold" style="width:100%;padding:12px;font-size:14px;" ${state.gold<500?'disabled':''} onclick="rollGacha()">🎲 สุ่มแก่นธาตุ (500 Gold)</button>`;
  } else if (type === "settings") {
    title.textContent = "⚙️ ตั้งค่าระบบ";
    const fpsOpts = [30, 45, 60, 120];
    const qualOpts = [
      { id:"smooth", lbl:"ราบรื่น" }, { id:"med", lbl:"กลาง" },
      { id:"high", lbl:"สูง" }, { id:"vhigh", lbl:"สูงมาก" },
      { id:"ultra", lbl:"สูงสุด 🔒 เร็วๆ นี้", soon:true }
    ];
    body.innerHTML = `
      <div class="set-grid">
        <div class="set-tabs">
          <button class="set-tab active">🎨 กราฟิก</button>
          <button class="set-tab locked" onclick="showToast('🔒 หมวดควบคุมยังไม่เปิดใช้งาน')">🔒 ควบคุม</button>
          <button class="set-tab locked" onclick="showToast('🔒 หมวดเสียงยังไม่เปิดใช้งาน')">🔒 เสียง</button>
          <button class="set-tab locked" onclick="showToast('🔒 หมวดหน้าจอยังไม่เปิดใช้งาน')">🔒 หน้าจอ</button>
          <button class="set-tab locked" onclick="showToast('🔒 หมวดระบบยังไม่เปิดใช้งาน')">🔒 ระบบ</button>
        </div>
        <div class="set-body">
          <div>
            <div class="opt-group-title">ระดับเฟรมเรท (FPS)</div>
            <div class="opt-pills">
              ${fpsOpts.map(f => `<button class="opt-pill ${state.settings.fpsCap===f?'sel':''}" onclick="setFPS(${f})">${f===120?'สูงสุด':f+' FPS'}</button>`).join("")}
            </div>
          </div>
          <div>
            <div class="opt-group-title">คุณภาพกราฟิก</div>
            <div class="opt-pills">
              ${qualOpts.map(q => q.soon
                ? `<button class="opt-pill soon" onclick="showToast('กราฟิกระดับสูงสุด: เร็วๆ นี้ ยังไม่เปิดให้ใช้งาน')">${q.lbl}</button>`
                : `<button class="opt-pill ${state.settings.quality===q.id?'sel':''}" onclick="setQuality('${q.id}')">${q.lbl}</button>`
              ).join("")}
            </div>
          </div>
        </div>
      </div>`;
  }
}

function closeModal() { document.getElementById("modal-bg").style.display = "none"; }

window.addStat = (k, n) => {
  if (state.statPts < n) return;
  state.statPts -= n; state.stats[k] += n;
  if (k === "def") state.hp += n * 20;
  if (k === "st") state.st += n * 10;
  saveGame(); updateHUD(); openModal("stats");
};
window.equipItem = (id) => {
  const it = ITEMS[id]; state.equip[it.slot] = id;
  refreshPlayerAppearance(); saveGame(); updateHUD(); openModal("inv");
};
window.acceptQuest = (id) => {
  state.quest = { id, prog: 0 };
  closeModal(); saveGame(); updateHUD(); showToast("📜 รับภารกิจเรียบร้อย!");
};
window.buyItem = (id) => {
  const it = ITEMS[id];
  if (state.gold < it.price || state.owned.includes(id)) return;
  state.gold -= it.price; state.owned.push(id); state.equip[it.slot] = id;
  SFX.play("loot"); refreshPlayerAppearance(); saveGame(); updateHUD(); openModal("shop");
};
window.upgradeWeapon = () => {
  const w = ITEMS[state.equip.weapon];
  const upg = state.upgrades[w.id] || 0;
  const cost = 150 + upg * 120;
  if (upg >= 10 || state.gold < cost) return;
  state.gold -= cost; state.upgrades[w.id] = upg + 1;
  SFX.play("levelup"); refreshPlayerAppearance(); saveGame(); updateHUD(); openModal("smith");
  showToast(`⚒️ ตีบวกสำเร็จ! ${w.name} +${upg + 1}`);
};
window.rollGacha = () => {
  if (state.gold < 500) return;
  state.gold -= 500;
  const r = Math.random() * 100;
  let pick = "wind";
  if (r < 5) pick = "dark"; else if (r < 20) pick = "lightning"; else if (r < 50) pick = "fire";
  state.element = pick; state.slot = "elem";
  SFX.play("loot"); refreshPlayerAppearance(); saveGame(); updateHUD(); closeModal();
  showToast(`✨ สุ่มได้ ${ELEMENTS[pick].ico} ${ELEMENTS[pick].name}!`);
};
window.setFPS = (f) => { state.settings.fpsCap = f; saveGame(); openModal("settings"); };
window.setQuality = (q) => { state.settings.quality = q; applyGraphics(); saveGame(); openModal("settings"); };
window.resetSave = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
window.doInteract = () => {
  if (!G.activeInteract) return;
  if (G.activeInteract.type === "portal") {
    SFX.play("skill");
    buildIsland(G.activeInteract.destIsland);
    showToast(G.activeInteract.destIsland === 2 ? "🌀 เข้าสู่ซากวิหารต้องสาป!" : "🏡 กลับสู่หมู่บ้านปลอดภัย");
  } else {
    openModal(G.activeInteract.id);
  }
};

function applyGraphics() {
  if (!G.renderer) return;
  const q = state.settings.quality;
  const dprMap = { smooth: 0.75, med: 1.0, high: 1.35, vhigh: Math.min(window.devicePixelRatio || 1, 2) };
  G.renderer.setPixelRatio(dprMap[q] || 1.2);
  G.renderer.setSize(window.innerWidth, window.innerHeight, false);
}

function drawMinimap() {
  const c = document.getElementById("minimap");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 78, 78);
  const scale = 0.85, cx = 39, cy = 39;

  ctx.fillStyle = "#facc15";
  G.npcs.forEach(n => {
    const dx = (n.x - G.player.position.x) * scale, dz = (n.z - G.player.position.z) * scale;
    if (dx * dx + dz * dz < 1300) { ctx.beginPath(); ctx.arc(cx + dx, cy + dz, 3, 0, 6.28); ctx.fill(); }
  });
  ctx.fillStyle = "#c084fc";
  G.portals.forEach(p => {
    const dx = (p.x - G.player.position.x) * scale, dz = (p.z - G.player.position.z) * scale;
    if (dx * dx + dz * dz < 1300) { ctx.beginPath(); ctx.arc(cx + dx, cy + dz, 3.5, 0, 6.28); ctx.fill(); }
  });
  G.enemies.forEach(e => {
    if (!e.alive || e.type === "dummy") return;
    const dx = (e.mesh.position.x - G.player.position.x) * scale, dz = (e.mesh.position.z - G.player.position.z) * scale;
    if (dx * dx + dz * dz < 1300) {
      ctx.fillStyle = e.isBoss ? "#f97316" : "#ef4444";
      ctx.beginPath(); ctx.arc(cx + dx, cy + dz, e.isBoss ? 4 : 2.5, 0, 6.28); ctx.fill();
    }
  });
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, 6.28); ctx.fill();
}

function updateLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  const projectLabel = (el, pos, yOff, maxDist) => {
    const dist = G.player.position.distanceTo(pos);
    if (dist > maxDist) { el.style.display = "none"; return; }
    const v = pos.clone(); v.y += yOff; v.project(G.camera);
    if (v.z > 1) { el.style.display = "none"; return; }
    el.style.display = "block";
    el.style.left = (v.x * 0.5 + 0.5) * w + "px";
    el.style.top = (-v.y * 0.5 + 0.5) * h + "px";
  };

  G.npcs.forEach(n => projectLabel(n.el, n.mesh.position, 2.7, 11.5));
  G.enemies.forEach(e => {
    if (!e.alive) return;
    e.hpFill.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + "%";
    projectLabel(e.el, e.mesh.position, 2.5 * e.scale, e.isBoss ? 24 : 15);
  });
}

function startGame() {
  loadSave();
  const verEl = document.querySelector(".ver-tag");
  if (verEl) verEl.textContent = GAME_VERSION;

  G.scene = new THREE.Scene();
  G.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 160);
  G.renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById("game-canvas"),
    antialias: true, powerPreference: "high-performance"
  });
  applyGraphics();

  G.scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const dir = new THREE.DirectionalLight(0xfffbeb, 0.85);
  dir.position.set(25, 45, 20);
  G.scene.add(dir);

  G.targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  G.targetRing.rotation.x = -Math.PI / 2;
  G.targetRing.visible = false;
  G.scene.add(G.targetRing);

  buildPlayer();
  buildIsland(state.island || 1);
  setupInputs();

  window.addEventListener("resize", () => {
    G.camera.aspect = window.innerWidth / window.innerHeight;
    G.camera.updateProjectionMatrix();
    applyGraphics();
  });

  function loop(now) {
    requestAnimationFrame(loop);
    const minInterval = state.settings.fpsCap >= 120 ? 0 : 1000 / state.settings.fpsCap;
    const elapsed = now - lastFrameTime;
    if (elapsed < minInterval - 1) return;
    const dt = Math.min(0.05, elapsed / 1000);
    lastFrameTime = now;

    fpsCount++; fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      document.getElementById("ui-fps").textContent = Math.round(fpsCount / fpsTimer) + " FPS";
      fpsCount = 0; fpsTimer = 0;
    }

    updatePlayer(dt);
    updateCombatAndAI(dt);

    miniTimer += dt;
    if (miniTimer >= 0.08) { miniTimer = 0; drawMinimap(); updateHUD(); }
    updateLabels();
    G.renderer.render(G.scene, G.camera);
  }
  requestAnimationFrame(loop);
}

// Safe Three.js Multi-CDN Loader
(function loadThree() {
  const cdns = [
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
    "https://unpkg.com/three@0.128.0/build/three.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"
  ];
  let idx = 0;
  function tryNext() {
    if (typeof THREE !== "undefined") { startGame(); return; }
    if (idx >= cdns.length) {
      document.getElementById("err-banner").style.display = "flex";
      return;
    }
    const s = document.createElement("script");
    s.src = cdns[idx++];
    s.onload = () => { if (typeof THREE !== "undefined") startGame(); else tryNext(); };
    s.onerror = tryNext;
    document.head.appendChild(s);
  }
  tryNext();
})();
