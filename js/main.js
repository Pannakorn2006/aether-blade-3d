// ==================== HUD, VECTOR ICONS, CHEST LOOT, MODALS & MAIN LOOP (v0.6.0) ====================
let lastFrameTime = 0, fpsCount = 0, fpsTimer = 0, miniTimer = 0, toastTimer = null;

// Clean White Vector SVG Icons
const ICONS = {
  sound: `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`,
  mute:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`,
  lock:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>`,
  orb:   `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M12 2L4.5 9.5 12 22l7.5-12.5L12 2zm0 3.4l4.2 4.1L12 17.6 7.8 9.5 12 5.4z"/></svg>`,
  wave:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M3 16c2.5 0 4-2 6-2s3.5 2 6 2 4-2 6-2v2.5c-2.5 0-4 2-6 2s-3.5-2-6-2-4 2-6 2V16zm0-6c2.5 0 4-2 6-2s3.5 2 6 2 4-2 6-2v2.5c-2.5 0-4 2-6 2s-3.5-2-6-2-4 2-6 2V10z"/></svg>`,
  bolt:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>`,
  vortex:`<svg class="ui-svg" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10h-2.5A7.5 7.5 0 1 1 12 4.5V2zm0 4a6 6 0 1 0 6 6h-2.5A3.5 3.5 0 1 1 12 8.5V6zm0 4.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>`,
  wind:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M4 10h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H4v2zm0 4h14a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H4v-2zm0 4h8v-2H4v2z"/></svg>`,
  fire:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M13.5 2s.8 3.2-1.5 5.5C9.8 9.7 8 11.2 8 14a4 4 0 0 0 8 0c0-1.5-.8-2.9-1.7-4 .3 1.5-.5 2.5-1.5 2.5-.9 0-1.5-.8-1.3-1.8.3-1.6 2-3.4 2-8.7zM12 22a7 7 0 0 1-7-7c0-3.9 3.1-6.5 5.2-9.2C11.4 4.2 12 2 12 2s4.5 3.3 6.2 7.5c.5 1.2.8 2.4.8 3.5a7 7 0 0 1-7 7z"/></svg>`,
  dark:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>`,
  dash:  `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M5 17l4.5-5L5 7h3.5l4.5 5-4.5 5H5zm6.5 0l4.5-5-4.5-5H15l4.5 5-4.5 5h-3.5z"/></svg>`
};

function ensureCinematicGrade() {
  if (document.getElementById("cinematic-vignette")) return;
  const v = document.createElement("div");
  v.id = "cinematic-vignette";
  v.style.cssText = [
    "position:fixed", "inset:0", "pointer-events:none", "z-index:4",
    "background:radial-gradient(ellipse at center, rgba(255,215,160,0.03) 48%, rgba(12,16,34,0.44) 100%)"
  ].join(";");
  document.body.appendChild(v);
}

function getSkillVectorIcon(sk, mKey) {
  if (sk.type === "buff" || sk.type === "strike") return ICONS.bolt;
  if (sk.type === "aoe") return mKey === "fire" ? ICONS.fire : mKey === "dark" ? ICONS.dark : ICONS.vortex;
  if (sk.type === "dash_aoe") return ICONS.dash;
  if (sk.type === "multi") return ICONS.wind;
  if (mKey === "fire") return ICONS.fire;
  if (mKey === "wind") return ICONS.wind;
  if (mKey === "lightning") return ICONS.bolt;
  if (mKey === "dark") return ICONS.dark;
  return ICONS.wave;
}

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
  document.getElementById("btn-mute").innerHTML = SFX.muted ? ICONS.mute : ICONS.sound;
}

function updateHUD() {
  const maxHp = getMaxHP(), maxSt = getMaxST();
  state.hp = Math.min(state.hp, maxHp);
  state.st = Math.min(state.st, maxSt);

  document.getElementById("ui-lv").textContent = "Lv." + state.lv;
  document.getElementById("ui-gold").textContent = state.gold.toLocaleString();
  document.getElementById("ui-exp-fill").style.width = Math.min(100, (state.exp / getExpNeed()) * 100) + "%";
  document.getElementById("ui-zone").textContent = state.island === 1
    ? (G.player && G.player.position.x > 22 ? "ป่าเรืองแสงยามค่ำ" : "ป้อมแสงจันทร์")
    : "ซากวิหารต้องสาป";

  document.getElementById("ui-hp-txt").textContent = `${Math.ceil(state.hp)} / ${maxHp}`;
  document.getElementById("hp-fill").style.width = (state.hp / maxHp) * 100 + "%";
  document.getElementById("ui-st-txt").textContent = `${Math.ceil(state.st)} / ${maxSt}`;
  document.getElementById("st-fill").style.width = (state.st / maxSt) * 100 + "%";

  const dot = document.getElementById("stat-dot");
  dot.style.display = state.statPts > 0 ? "flex" : "none";
  dot.textContent = state.statPts;

  const qBox = document.getElementById("quest-box");
  if (state.quest) {
    const q = QUESTS[state.quest.id];
    qBox.style.display = "block";
    document.getElementById("quest-title").textContent = "◆ " + q.title;
    document.getElementById("quest-prog").textContent = `${state.quest.prog} / ${q.need}`;
  } else qBox.style.display = "none";

  document.getElementById("slot-sword").classList.toggle("active", state.slot === "sword");
  document.getElementById("slot-elem").classList.toggle("active", state.slot === "elem");
  if (state.element) {
    document.getElementById("slot-elem-ico").innerHTML = ICONS[state.element] || ICONS.orb;
    document.getElementById("slot-elem-txt").textContent = ELEMENTS[state.element].name.replace("แก่นธาตุ", "");
  } else {
    document.getElementById("slot-elem-ico").innerHTML = ICONS.orb;
    document.getElementById("slot-elem-txt").textContent = "ธาตุ";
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
    document.getElementById(`s${n}-ico`).innerHTML = locked ? ICONS.lock : getSkillVectorIcon(sk, mKey);
    document.getElementById(`s${n}-lbl`).textContent = locked ? `M.${sk.m}` : sk.name;
  });
}

function openModal(type) {
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  document.getElementById("modal-bg").style.display = "flex";

  if (type === "stats") {
    title.textContent = `สเตตัสตัวละคร (แต้มคงเหลือ: ${state.statPts})`;
    const rows = [
      { k:"st", n:"พลังกาย (Stamina)", d:`+10 ST สูงสุด (ตอนนี้: ${state.stats.st})` },
      { k:"def", n:"ป้องกัน (Defense)", d:`+20 HP สูงสุด (ตอนนี้: ${state.stats.def})` },
      { k:"sword", n:"วิชาดาบ (Sword)", d:`+3% ดาเมจดาบ (ตอนนี้: ${state.stats.sword})` },
      { k:"elem", n:"แก่นธาตุ (Element)", d:`+3% ดาเมจธาตุ (ตอนนี้: ${state.stats.elem})` }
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
    title.textContent = "กระเป๋าและอุปกรณ์ 3D";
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
    title.textContent = isl === 1 ? "ผู้มอบภารกิจ (เกาะเริ่มต้น)" : "ผู้เฝ้าวิหาร (เกาะที่ 2)";
    body.innerHTML = Object.values(QUESTS).filter(q => q.island === isl).map(q => `
      <div class="row-item">
        <div>
          <div style="font-weight:800;font-size:13px;color:#facc15;">${q.title} (แนะนำ Lv.${q.lv}+)</div>
          <div style="font-size:11px;color:#cbd5e1;">รางวัล: ${q.exp} EXP / ${q.gold} Gold</div>
        </div>
        <button class="act-sm gold" onclick="acceptQuest('${q.id}')">รับเควส</button>
      </div>`).join("");
  } else if (type === "shop") {
    title.textContent = `ร้านพ่อค้าอุปกรณ์ (${state.gold} Gold)`;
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
    title.textContent = `ช่างตีเหล็ก (${state.gold} Gold)`;
    body.innerHTML = `
      <div class="row-item">
        <div>
          <div class="r-${w.rarity}" style="font-weight:800;font-size:14px;">${w.name} +${upg}</div>
          <div style="font-size:11px;color:#cbd5e1;">ตีบวก +1 เพิ่ม ATK +6 (ระดับ +5/+8/+10 มีออร่าใบดาบเรืองแสง!)</div>
        </div>
        <button class="act-sm gold" ${upg>=10||state.gold<cost?'disabled':''} onclick="upgradeWeapon()">${upg>=10?'MAX (+10)':`ตีบวก (${cost} G)`}</button>
      </div>`;
  } else if (type === "gacha") {
    title.textContent = `แท่นสุ่มแก่นธาตุ (${state.gold} Gold)`;
    body.innerHTML = `
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
        สุ่มรับพลังแก่นธาตุ 4 ธาตุ: <b class="r-rare">วายุ 50%</b> · <b class="r-epic">เพลิง 30%</b> · <b class="r-legendary">สายฟ้า 15%</b> · <b class="r-mythic">ความมืด 5%</b>
      </div>
      <button class="act-sm gold" style="width:100%;padding:12px;font-size:14px;" ${state.gold<500?'disabled':''} onclick="rollGacha()">สุ่มแก่นธาตุ (500 Gold)</button>`;
  } else if (type === "settings") {
    title.textContent = "ตั้งค่าระบบ";
    const fpsOpts = [30, 45, 60, 120];
    const qualOpts = [
      { id:"smooth", lbl:"ราบรื่น" }, { id:"med", lbl:"กลาง" },
      { id:"high", lbl:"สูง" }, { id:"vhigh", lbl:"สูงมาก" },
      { id:"ultra", lbl:"สูงสุด (เร็วๆ นี้)", soon:true }
    ];
    body.innerHTML = `
      <div class="set-grid">
        <div class="set-tabs">
          <button class="set-tab active">กราฟิก</button>
          <button class="set-tab locked" onclick="showToast('หมวดควบคุมยังไม่เปิดใช้งาน')">ควบคุม (ล็อค)</button>
          <button class="set-tab locked" onclick="showToast('หมวดเสียงยังไม่เปิดใช้งาน')">เสียง (ล็อค)</button>
          <button class="set-tab locked" onclick="showToast('หมวดหน้าจอยังไม่เปิดใช้งาน')">หน้าจอ (ล็อค)</button>
          <button class="set-tab locked" onclick="showToast('หมวดระบบยังไม่เปิดใช้งาน')">ระบบ (ล็อค)</button>
        </div>
        <div class="set-body">
          <div>
            <div class="opt-group-title">ระดับเฟรมเรท (FPS)</div>
            <div class="opt-pills">
              ${fpsOpts.map(f => `<button class="opt-pill ${state.settings.fpsCap===f?'sel':''}" onclick="setFPS(${f})">${f===120?'สูงสุด':f+' FPS'}</button>`).join("")}
            </div>
          </div>
          <div>
            <div class="opt-group-title">คุณภาพกราฟิก (แสงโคมไฟ + เงา + หญ้า 3D)</div>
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
  refreshPlayerAppearance(); enablePlayerShadows(); saveGame(); updateHUD(); openModal("inv");
};
window.acceptQuest = (id) => {
  state.quest = { id, prog: 0 };
  closeModal(); saveGame(); updateHUD(); showToast("รับภารกิจเรียบร้อย!");
};
window.buyItem = (id) => {
  const it = ITEMS[id];
  if (state.gold < it.price || state.owned.includes(id)) return;
  state.gold -= it.price; state.owned.push(id); state.equip[it.slot] = id;
  SFX.play("loot"); refreshPlayerAppearance(); enablePlayerShadows(); saveGame(); updateHUD(); openModal("shop");
};
window.upgradeWeapon = () => {
  const w = ITEMS[state.equip.weapon];
  const upg = state.upgrades[w.id] || 0;
  const cost = 150 + upg * 120;
  if (upg >= 10 || state.gold < cost) return;
  state.gold -= cost; state.upgrades[w.id] = upg + 1;
  SFX.play("levelup"); refreshPlayerAppearance(); enablePlayerShadows(); saveGame(); updateHUD(); openModal("smith");
  showToast(`ตีบวกสำเร็จ! ${w.name} +${upg + 1}`);
};
window.rollGacha = () => {
  if (state.gold < 500) return;
  state.gold -= 500;
  const r = Math.random() * 100;
  let pick = "wind";
  if (r < 5) pick = "dark"; else if (r < 20) pick = "lightning"; else if (r < 50) pick = "fire";
  state.element = pick; state.slot = "elem";
  SFX.play("loot"); refreshPlayerAppearance(); enablePlayerShadows(); saveGame(); updateHUD(); closeModal();
  showToast(`สุ่มได้ ${ELEMENTS[pick].name}!`);
};
window.setFPS = (f) => { state.settings.fpsCap = f; saveGame(); openModal("settings"); };
window.setQuality = (q) => { state.settings.quality = q; applyGraphics(); saveGame(); openModal("settings"); };
window.resetSave = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };

window.doInteract = () => {
  if (!G.activeInteract) return;
  if (G.activeInteract.type === "portal") {
    SFX.play("skill");
    buildIsland(G.activeInteract.destIsland);
    showToast(G.activeInteract.destIsland === 2 ? "เข้าสู่ซากวิหารต้องสาป!" : "กลับสู่ป้อมแสงจันทร์");
  } else if (G.activeInteract.type === "chest") {
    const ch = G.activeInteract.chest;
    if (!ch || ch.opened) return;
    ch.opened = true;
    ch.sparkle.visible = false;
    if (!state.openedChests) state.openedChests = [];
    if (!state.openedChests.includes(ch.id)) state.openedChests.push(ch.id);
    state.gold += ch.goldReward;
    addExp(45);
    SFX.play("loot");
    if (typeof spawnBurst === "function") spawnBurst(ch.mesh.position, 0xffd54f, 3.0);
    showToast(`เปิดหีบสมบัติสำเร็จ! ได้รับ +${ch.goldReward} Gold และ +45 EXP`);
    G.activeInteract = null;
    document.getElementById("interact-btn").style.display = "none";
    saveGame();
    updateHUD();
  } else {
    openModal(G.activeInteract.id);
  }
};

function enablePlayerShadows() {
  if (!G.player) return;
  G.player.traverse(ch => {
    if (ch.isMesh && !ch.userData.isBlobShadow && ch.material && !ch.material.transparent) {
      ch.castShadow = true;
    }
  });
}

function applyGraphics() {
  if (!G.renderer) return;
  const q = state.settings.quality || "high";
  const dprMap = { smooth: 0.78, med: 1.0, high: 1.3, vhigh: Math.min(window.devicePixelRatio || 1, 1.85) };
  G.renderer.setPixelRatio(dprMap[q] || 1.2);
  G.renderer.setSize(window.innerWidth, window.innerHeight, false);

  const wantShadows = (q !== "smooth");
  if (G.renderer.shadowMap.enabled !== wantShadows) {
    G.renderer.shadowMap.enabled = wantShadows;
    if (G.scene) {
      G.scene.traverse(o => { if (o.material && !o.material.isShaderMaterial) o.material.needsUpdate = true; });
    }
  }
  if (G.sunLight) G.sunLight.castShadow = wantShadows;
  if (typeof applyWorldGraphics === "function") applyWorldGraphics();
}

function drawMinimap() {
  const c = document.getElementById("minimap");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 76, 76);
  const scale = 0.85, cx = 38, cy = 38;

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, 0); ctx.lineTo(cx, 76);
  ctx.moveTo(0, cy); ctx.lineTo(76, cy);
  ctx.stroke();

  // Unopened Treasure Chests (Warm Amber)
  if (G.worldAnim && G.worldAnim.chests) {
    ctx.fillStyle = "#ffbb33";
    G.worldAnim.chests.forEach(ch => {
      if (ch.opened) return;
      const dx = (ch.x - G.player.position.x) * scale, dz = (ch.z - G.player.position.z) * scale;
      if (Math.abs(dx) < 35 && Math.abs(dz) < 35) ctx.fillRect(cx + dx - 2.5, cy + dz - 2.5, 5, 5);
    });
  }

  ctx.fillStyle = "#fde047";
  G.npcs.forEach(n => {
    const dx = (n.x - G.player.position.x) * scale, dz = (n.z - G.player.position.z) * scale;
    if (Math.abs(dx) < 35 && Math.abs(dz) < 35) ctx.fillRect(cx + dx - 2.5, cy + dz - 2.5, 5, 5);
  });
  ctx.fillStyle = "#a78bfa";
  G.portals.forEach(p => {
    const dx = (p.x - G.player.position.x) * scale, dz = (p.z - G.player.position.z) * scale;
    if (Math.abs(dx) < 35 && Math.abs(dz) < 35) ctx.fillRect(cx + dx - 3, cy + dz - 3, 6, 6);
  });
  G.enemies.forEach(e => {
    if (!e.alive || e.type === "dummy") return;
    const dx = (e.mesh.position.x - G.player.position.x) * scale, dz = (e.mesh.position.z - G.player.position.z) * scale;
    if (Math.abs(dx) < 35 && Math.abs(dz) < 35) {
      ctx.fillStyle = e.isBoss ? "#fb923c" : "#f87171";
      const s = e.isBoss ? 6 : 4;
      ctx.fillRect(cx + dx - s / 2, cy + dz - s / 2, s, s);
    }
  });
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-G.player.rotation.y + Math.PI);
  ctx.fillStyle = "#7dd3fc";
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(4, 4); ctx.lineTo(0, 2); ctx.lineTo(-4, 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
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
  ensureCinematicGrade();
  const verEl = document.querySelector(".ver-tag");
  if (verEl) verEl.textContent = "v0.6.0";

  G.scene = new THREE.Scene();
  G.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 220);
  G.renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById("game-canvas"),
    antialias: true, powerPreference: "high-performance"
  });
  G.renderer.shadowMap.enabled = (state.settings.quality !== "smooth");
  G.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  G.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  G.renderer.toneMappingExposure = 1.14;

  G.targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  G.targetRing.rotation.x = -Math.PI / 2;
  G.targetRing.visible = false;
  G.scene.add(G.targetRing);

  buildPlayer();
  enablePlayerShadows();
  buildIsland(state.island || 1);
  applyGraphics();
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
    if (typeof updateWorld === "function") updateWorld(dt);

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
