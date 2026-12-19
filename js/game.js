// ==================== MY RANGERS 2D - ENGINE v0.1 (LOBBY + GACHA + LANE BATTLE) ====================
const SAVE_KEY = "my_rangers_2d_v1";

// ฐานข้อมูลตัวละครออริจินัล (ในอนาคตเพิ่ม img: "img/bobo.png" เพื่อใช้รูปจริงได้เลย)
const UNITS = {
  bobo:    { id:"bobo",    name:"หมีเกราะโบโบ้",   role:"แทงก์",     stars:3, cost:55,  hp:440, atk:36, range:44,  spd:68,  cd:1.1, deployCd:2.5, body:"#38bdf8", head:"#b45309", acc:"#facc15", kind:"bear" },
  pingu:   { id:"pingu",   name:"เพนกวินนินจา",    role:"วิ่งไว",     stars:4, cost:75,  hp:310, atk:54, range:48,  spd:102, cd:0.85,deployCd:3.0, body:"#1e293b", head:"#f8fafc", acc:"#f43f5e", kind:"penguin" },
  goomech: { id:"goomech", name:"เจ้าช่างกล",      role:"สมดุล",     stars:2, cost:40,  hp:250, atk:30, range:42,  spd:82,  cd:0.95,deployCd:1.8, body:"#3b82f6", head:"#fef3c7", acc:"#334155", kind:"cap" },
  ruby:    { id:"ruby",    name:"กระต่ายเวทแดง",   role:"ยิงไกล AoE", stars:5, cost:115, hp:270, atk:78, range:215, spd:70,  cd:1.35,deployCd:4.2, body:"#ef4444", head:"#fff1f2", acc:"#fde047", kind:"bunny", proj:"#fb923c", splash:58 },
  neko:    { id:"neko",    name:"แมวสไนเปอร์",     role:"ยิงไกลมาก", stars:4, cost:95,  hp:220, atk:68, range:260, spd:76,  cd:1.2, deployCd:3.6, body:"#f59e0b", head:"#fef08a", acc:"#38bdf8", kind:"cat",   proj:"#38bdf8", splash:0 },
  draco:   { id:"draco",   name:"มังกรทองคำ",      role:"อัลตร้าแทงก์",stars:5, cost:150, hp:760, atk:96, range:64,  spd:64,  cd:1.25,deployCd:5.5, body:"#eab308", head:"#fef08a", acc:"#dc2626", kind:"dragon",splash:65 }
};

const ENEMY_TYPES = [
  { name:"สไลม์ม่วง",   hp:190, atk:20, range:40,  spd:62, cd:1.15, body:"#a855f7", head:"#d8b4fe", acc:"#fde047", kind:"slime" },
  { name:"ก๊อบลินหอก",   hp:290, atk:34, range:52,  spd:74, cd:1.05, body:"#16a34a", head:"#4ade80", acc:"#f97316", kind:"cap" },
  { name:"บอสโกเล็มหิน", hp:720, atk:58, range:58,  spd:46, cd:1.45, body:"#475569", head:"#94a3b8", acc:"#ef4444", kind:"bear" }
];

// ==================== SOUND FX (WEB AUDIO) ====================
const SFX = {
  ctx: null,
  beep(f1, f2, dur, type = "triangle", vol = 0.14) {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === "suspended") this.ctx.resume();
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.01);
    } catch (e) {}
  },
  click()   { this.beep(520, 740, 0.06, "sine", 0.11); },
  deploy()  { this.beep(360, 680, 0.09, "triangle", 0.14); },
  hit()     { this.beep(180, 75,  0.07, "sawtooth", 0.08); },
  missile() { this.beep(620, 90,  0.38, "sawtooth", 0.18); },
  win()     { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, f * 1.02, 0.16, "triangle", 0.15), i * 95)); }
};

// ==================== SAVE & PLAYER DATA ====================
function defaultSave() {
  return {
    lv: 3, xp: 40, feathers: 15, maxFeathers: 5, gems: 60, coins: 800, fp: 0,
    maxStage: 1, expBoost: false, giftClaimed: false,
    upgTower: 1, upgMin: 1,
    owned: { bobo: 1, pingu: 1, goomech: 6, ruby: 1 },
    team: ["bobo", "pingu", "goomech", "ruby", null]
  };
}

let S = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? Object.assign(defaultSave(), JSON.parse(raw)) : defaultSave();
  } catch (e) { return defaultSave(); }
}
function saveData() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}

function getUnitStats(id) {
  const u = UNITS[id];
  const lv = S.owned[id] || 1;
  const mult = 1 + (lv - 1) * 0.16;
  return { ...u, lv, hp: Math.round(u.hp * mult), atk: Math.round(u.atk * mult) };
}

// ==================== CUTE VECTOR CHARACTER SVG (LOBBY & ICONS) ====================
function charSVG(u, size = 56) {
  let ears = "";
  if (u.kind === "bear") ears = `<circle cx="18" cy="18" r="7" fill="${u.head}" stroke="#111" stroke-width="2.5"/><circle cx="46" cy="18" r="7" fill="${u.head}" stroke="#111" stroke-width="2.5"/>`;
  if (u.kind === "bunny") ears = `<ellipse cx="22" cy="13" rx="5" ry="11" fill="${u.body}" stroke="#111" stroke-width="2.5"/><ellipse cx="42" cy="13" rx="5" ry="11" fill="${u.body}" stroke="#111" stroke-width="2.5"/>`;
  if (u.kind === "cat") ears = `<polygon points="15,24 20,9 28,20" fill="${u.head}" stroke="#111" stroke-width="2.5"/><polygon points="49,24 44,9 36,20" fill="${u.head}" stroke="#111" stroke-width="2.5"/>`;
  if (u.kind === "penguin") ears = `<path d="M22,14 Q32,6 42,14" fill="none" stroke="${u.acc}" stroke-width="5" stroke-linecap="round"/>`;
  if (u.kind === "cap") ears = `<path d="M16,22 Q32,8 48,22 Z" fill="${u.acc}" stroke="#111" stroke-width="2.5"/><rect x="34" y="18" width="16" height="4" rx="2" fill="${u.acc}" stroke="#111" stroke-width="2"/>`;
  if (u.kind === "dragon") ears = `<polygon points="16,20 11,6 25,16" fill="${u.acc}" stroke="#111" stroke-width="2.5"/><polygon points="48,20 53,6 39,16" fill="${u.acc}" stroke="#111" stroke-width="2.5"/>`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64">
    <ellipse cx="32" cy="58" rx="16" ry="4" fill="rgba(0,0,0,0.28)"/>
    <rect x="20" y="36" width="24" height="20" rx="8" fill="${u.body}" stroke="#111" stroke-width="2.8"/>
    <circle cx="32" cy="45" r="4" fill="${u.acc}"/>
    ${ears}
    <circle cx="32" cy="27" r="15" fill="${u.head}" stroke="#111" stroke-width="2.8"/>
    <circle cx="26" cy="26" r="2.6" fill="#111"/><circle cx="38" cy="26" r="2.6" fill="#111"/>
    <path d="M28,32 Q32,35 36,32" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

// ==================== LOBBY RENDERING ====================
function renderLobby() {
  document.getElementById("ui-lv").textContent = S.lv;
  document.getElementById("ui-xp-bar").style.width = Math.min(100, (S.xp / (S.lv * 100)) * 100) + "%";
  document.getElementById("ui-feather").textContent = `${S.feathers}/${S.maxFeathers}`;
  document.getElementById("ui-gem").textContent = S.gems;
  document.getElementById("ui-coin").textContent = S.coins;
  document.getElementById("ui-fp").textContent = S.fp;
  document.getElementById("gift-badge").style.display = S.giftClaimed ? "none" : "block";

  const lead = S.team.find(Boolean) || "bobo";
  document.getElementById("ui-avatar").innerHTML = charSVG(UNITS[lead], 38);

  const row = document.getElementById("pedestal-row");
  row.innerHTML = "";
  S.team.forEach((uid, idx) => {
    const slot = document.createElement("div");
    slot.className = "ped-slot";
    slot.onclick = () => openModal("team", idx);
    if (uid && UNITS[uid]) {
      const u = getUnitStats(uid);
      const stars = "★".repeat(u.stars);
      slot.innerHTML = `
        <div class="ped-char" style="animation-delay:${idx * 0.18}s">${charSVG(u, 64)}</div>
        <div class="ped-base"></div>
        <div class="ped-meta">
          <div class="ped-stars">${stars}</div>
          <div class="ped-lv">Lv.${u.lv}</div>
        </div>`;
    } else {
      slot.innerHTML = `
        <div class="ped-char" style="opacity:0.4;font-size:24px">+</div>
        <div class="ped-base"></div>
        <div class="ped-empty">ว่าง (แตะจัดทีม)</div>`;
    }
    row.appendChild(slot);
  });
}

window.refillFeathers = () => {
  SFX.click();
  S.feathers += 5;
  saveData(); renderLobby();
};
window.activateExpBoost = () => {
  SFX.click();
  S.expBoost = !S.expBoost;
  alert(S.expBoost ? "เปิดบูสต์ EXP x2 สำหรับด่านถัดไปแล้ว!" : "ปิดบูสต์ EXP x2");
};

// ==================== MODALS: STAGES, GACHA, TEAM, UPGRADE, GIFT ====================
window.closeModal = () => { SFX.click(); document.getElementById("modal-bg").classList.remove("show"); };

window.openModal = (type, param) => {
  SFX.click();
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  body.innerHTML = "";

  if (type === "stages") {
    title.textContent = "⚔️ MAIN STAGE — เลือกด่าน";
    for (let st = 1; st <= 5; st++) {
      const locked = st > S.maxStage;
      const rwCoin = 180 + st * 90;
      const rwGem = 10 + st * 5;
      body.innerHTML += `
        <div class="card-row" style="opacity:${locked ? 0.45 : 1}">
          <div class="card-info">
            <b>STAGE 1-${st} ${st === 5 ? "👑 BOSS" : ""}</b><br>
            รางวัล: 🪙 ${rwCoin} | 💎 ${rwGem} | ใช้ขนนก 🪶 1
          </div>
          <button class="btn-gold" ${locked ? "disabled" : ""} onclick="startStage(${st})">
            ${locked ? "🔒 ล็อก" : "ลุยเลย!"}
          </button>
        </div>`;
    }
  } else if (type === "gacha") {
    title.textContent = "🗿 GACHA — สุ่มตัวละครใหม่";
    body.innerHTML = `
      <div class="gacha-banner">
        <div style="font-size:34px">💎✨🗿✨💎</div>
        <div style="font-weight:900;color:#fde047;margin:6px 0">ตู้สุ่มเรนเจอร์ระดับ 3★ – 5★</div>
        <div style="font-size:11px;color:#e9d5ff;margin-bottom:10px">เพชรที่มี: 💎 ${S.gems} (สุ่ม 1 ครั้งใช้ 30 💎)</div>
        <button class="btn-gold" onclick="rollGacha()">🎲 สุ่มกาชา (30 💎)</button>
      </div>
      <div id="gacha-out"></div>`;
  } else if (type === "team") {
    title.textContent = "📘 COLLECT & TEAM — จัดทีม 5 แท่น";
    const ownedIds = Object.keys(S.owned);
    ownedIds.forEach(id => {
      const u = getUnitStats(id);
      const inSlot = S.team.indexOf(id);
      const upCost = u.lv * 120;
      body.innerHTML += `
        <div class="card-row">
          <div>${charSVG(u, 46)}</div>
          <div class="card-info">
            <b>${u.name}</b> <span style="color:#facc15">${"★".repeat(u.stars)}</span> Lv.${u.lv}<br>
            ${u.role} | HP ${u.hp} | ATK ${u.atk} | แร่ ${u.cost}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px">
            <button class="btn-blue" onclick="toggleTeamSlot('${id}', ${param ?? -1})">
              ${inSlot >= 0 ? `อยู่แท่น ${inSlot + 1} (ถอด)` : "ใส่เข้าทีม"}
            </button>
            <button class="btn-gold" onclick="levelUpUnit('${id}')">อัป (${upCost}🪙)</button>
          </div>
        </div>`;
    });
  } else if (type === "upgrade") {
    title.textContent = "⬆️ UPGRADE — อัปเกรดฐานทัพ";
    const tCost = S.upgTower * 200;
    const mCost = S.upgMin * 220;
    body.innerHTML = `
      <div class="card-row">
        <div class="card-info"><b>🏰 เลือดป้อม (Lv.${S.upgTower})</b><br>HP ป้อมปัจจุบัน: ${1000 + S.upgTower * 250}</div>
        <button class="btn-gold" onclick="buyUpgrade('tower')">อัปเกรด (${tCost}🪙)</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>💎 ความเร็วผลิตแร่ (Lv.${S.upgMin})</b><br>ผลิตแร่ไวขึ้น +${S.upgMin * 12}%</div>
        <button class="btn-gold" onclick="buyUpgrade('min')">อัปเกรด (${mCost}🪙)</button>
      </div>`;
  } else if (type === "gift") {
    title.textContent = "🎁 GIFTBOX — กล่องของขวัญต้อนรับ";
    body.innerHTML = S.giftClaimed
      ? `<div class="card-row"><div class="card-info">รับของขวัญต้อนรับครบแล้ว ลุยด่านเพื่อสะสมเพชรและเหรียญต่อได้เลย!</div></div>`
      : `<div class="card-row">
           <div class="card-info"><b>🎉 ของขวัญเปิดโปรเจกต์ใหม่</b><br>💎 100 เพชร + 🪙 1,000 เหรียญ + 🪶 10 ขนนก</div>
           <button class="btn-gold" onclick="claimGift()">รับเลย!</button>
         </div>`;
  } else if (type === "settings") {
    title.textContent = "⚙️ SETTINGS";
    body.innerHTML = `
      <div class="card-row">
        <div class="card-info"><b>รีเซ็ตเซฟเกมทั้งหมด</b><br>เริ่มเล่นใหม่ตั้งแต่ Level 3</div>
        <button class="btn-gold" onclick="resetSave()">รีเซ็ต</button>
      </div>`;
  } else {
    title.textContent = "🏆 " + type.toUpperCase();
    body.innerHTML = `<div class="card-row"><div class="card-info"><b>เร็ว ๆ นี้ใน v0.2!</b><br>ตอนนี้ลองกด <b>GIFTBOX</b> รับเพชรไปหมุน <b>GACHA</b> หรือกดแท่น <b>MAIN STAGE</b> ลงด่านสู้จริงได้เลย</div></div>`;
  }
  document.getElementById("modal-bg").classList.add("show");
};

window.claimGift = () => {
  S.gems += 100; S.coins += 1000; S.feathers += 10; S.giftClaimed = true;
  SFX.win(); saveData(); renderLobby(); openModal("gift");
};

window.rollGacha = () => {
  if (S.gems < 30) { alert("เพชรไม่พอ! ลองกดรับเพชรฟรีใน GIFTBOX หรือลงด่านเก็บเพชร"); return; }
  S.gems -= 30;
  const pool = ["bobo", "pingu", "neko", "neko", "ruby", "draco"];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !S.owned[pick];
  S.owned[pick] = (S.owned[pick] || 0) + 1;

  // ถ้ายังมีแท่นว่าง ให้ใส่ลงแท่นให้อัตโนมัติ!
  if (isNew && S.team.includes(null)) {
    S.team[S.team.indexOf(null)] = pick;
  }
  SFX.win(); saveData(); renderLobby(); openModal("gacha");
  const u = UNITS[pick];
  document.getElementById("gacha-out").innerHTML = `
    <div class="card-row" style="border-color:#facc15;background:rgba(250,204,21,0.14)">
      <div>${charSVG(u, 54)}</div>
      <div class="card-info">
        <b>${isNew ? "🆕 ตัวใหม่!" : "⬆️ ซ้ำอัปเลเวล +1!"} ${u.name}</b><br>
        ${"★".repeat(u.stars)} | ${u.role} (Lv.${S.owned[pick]})
      </div>
    </div>`;
};

window.toggleTeamSlot = (id, targetSlot) => {
  SFX.click();
  const idx = S.team.indexOf(id);
  if (idx >= 0) {
    if (S.team.filter(Boolean).length <= 1) { alert("ต้องมีตัวละครในทีมอย่างน้อย 1 ตัว"); return; }
    S.team[idx] = null;
  } else {
    const putIdx = targetSlot >= 0 ? targetSlot : S.team.indexOf(null);
    if (putIdx < 0) { alert("ทีมเต็ม 5 แท่นแล้ว กดถอดตัวเดิมออกก่อน"); return; }
    S.team[putIdx] = id;
  }
  saveData(); renderLobby(); openModal("team", targetSlot);
};

window.levelUpUnit = id => {
  const lv = S.owned[id] || 1;
  const cost = lv * 120;
  if (S.coins < cost) { alert("เหรียญไม่พอ!"); return; }
  S.coins -= cost; S.owned[id] = lv + 1;
  SFX.win(); saveData(); renderLobby(); openModal("team");
};

window.buyUpgrade = kind => {
  const cost = (kind === "tower" ? S.upgTower * 200 : S.upgMin * 220);
  if (S.coins < cost) { alert("เหรียญไม่พอ!"); return; }
  S.coins -= cost;
  if (kind === "tower") S.upgTower++; else S.upgMin++;
  SFX.win(); saveData(); renderLobby(); openModal("upgrade");
};

window.resetSave = () => {
  localStorage.removeItem(SAVE_KEY);
  S = defaultSave();
  renderLobby(); closeModal();
};

// ==================== 2D LANE BATTLE ENGINE (LINE RANGERS STYLE) ====================
const B = {
  active: false, stage: 1, raf: 0, lastT: 0,
  worldW: 1320, camX: 0, auto: false, speed: 1,
  myHp: 1000, myMaxHp: 1000, enHp: 1000, enMaxHp: 1000,
  min: 80, minMax: 180, minLv: 1,
  missileCd: 0, missileMaxCd: 14,
  slotCds: [0, 0, 0, 0, 0],
  units: [], projs: [], fx: [],
  enemySpawnT: 1.5, ended: false
};

window.startStage = st => {
  if (S.feathers < 1) { alert("ขนนกหมด! แตะปุ่ม + ข้างขนนกเพื่อเติมฟรีได้เลย"); return; }
  S.feathers--; saveData(); renderLobby(); closeModal();

  B.active = true; B.ended = false; B.stage = st;
  B.myMaxHp = 1000 + S.upgTower * 250; B.myHp = B.myMaxHp;
  B.enMaxHp = 950 + st * 480; B.enHp = B.enMaxHp;
  B.minLv = 1; B.min = 90; B.minMax = 200;
  B.missileCd = 3; B.slotCds = [0, 0, 0, 0, 0];
  B.units = []; B.projs = []; B.fx = [];
  B.enemySpawnT = 1.2; B.camX = 0;

  document.getElementById("screen-lobby").classList.remove("active");
  document.getElementById("screen-battle").classList.add("active");
  document.getElementById("battle-result").classList.remove("show");
  document.getElementById("b-stage-txt").textContent = `STAGE 1-${st}`;

  buildBattleSlots();
  resizeBattleCanvas();
  B.lastT = performance.now();
  cancelAnimationFrame(B.raf);
  B.raf = requestAnimationFrame(battleLoop);
};

window.exitBattle = () => {
  B.active = false;
  cancelAnimationFrame(B.raf);
  document.getElementById("screen-battle").classList.remove("active");
  document.getElementById("screen-lobby").classList.add("active");
  renderLobby();
};

window.toggleAuto = () => {
  B.auto = !B.auto;
  document.getElementById("btn-auto").classList.toggle("on", B.auto);
};
window.toggleSpeed = () => {
  B.speed = B.speed === 1 ? 2 : 1;
  const b = document.getElementById("btn-speed");
  b.textContent = B.speed + "x";
  b.classList.toggle("on", B.speed === 2);
};

function buildBattleSlots() {
  const wrap = document.getElementById("battle-slots");
  wrap.innerHTML = "";
  S.team.forEach((uid, i) => {
    const btn = document.createElement("button");
    btn.className = "b-slot";
    btn.id = "bslot-" + i;
    if (uid && UNITS[uid]) {
      const u = getUnitStats(uid);
      btn.innerHTML = `${charSVG(u, 44)}<span class="bs-cost">💎${u.cost}</span><div class="bs-cd" id="bcd-${i}" style="display:none"></div>`;
      btn.onclick = () => deployUnit(i);
    } else {
      btn.classList.add("disabled");
      btn.innerHTML = `<span style="font-size:10px;opacity:0.5">ว่าง</span>`;
    }
    wrap.appendChild(btn);
  });
}

function deployUnit(slotIdx) {
  if (!B.active || B.ended) return;
  const uid = S.team[slotIdx];
  if (!uid || B.slotCds[slotIdx] > 0) return;
  const u = getUnitStats(uid);
  if (B.min < u.cost) return;

  B.min -= u.cost;
  B.slotCds[slotIdx] = u.deployCd;
  SFX.deploy();

  B.units.push({
    team: 0, x: 135, yOff: (Math.random() - 0.5) * 34,
    hp: u.hp, maxHp: u.hp, atk: u.atk, range: u.range, spd: u.spd, cd: u.cd,
    atkT: 0, anim: 0, hurtT: 0,
    body: u.body, head: u.head, acc: u.acc, kind: u.kind, proj: u.proj, splash: u.splash || 0
  });
}

function spawnEnemy() {
  const poolMax = Math.min(ENEMY_TYPES.length, B.stage >= 3 ? 3 : B.stage >= 2 ? 2 : 1);
  const et = ENEMY_TYPES[Math.floor(Math.random() * poolMax)];
  const mult = 1 + (B.stage - 1) * 0.28;
  B.units.push({
    team: 1, x: B.worldW - 135, yOff: (Math.random() - 0.5) * 34,
    hp: Math.round(et.hp * mult), maxHp: Math.round(et.hp * mult),
    atk: Math.round(et.atk * mult), range: et.range, spd: et.spd, cd: et.cd,
    atkT: 0, anim: 0, hurtT: 0,
    body: et.body, head: et.head, acc: et.acc, kind: et.kind, proj: null, splash: 0
  });
}

window.upgradeBattleMineral = () => {
  if (B.minLv >= 8) return;
  const cost = 50 + B.minLv * 40;
  if (B.min < cost) return;
  B.min -= cost;
  B.minLv++;
  B.minMax = 180 + B.minLv * 65;
  SFX.win();
};

window.fireMissile = () => {
  if (!B.active || B.ended || B.missileCd > 0) return;
  B.missileCd = B.missileMaxCd;
  SFX.missile();
  const dmg = 140 + S.lv * 30;
  B.units.forEach(u => {
    if (u.team === 1) {
      u.hp -= dmg; u.x = Math.min(B.worldW - 120, u.x + 75); u.hurtT = 0.2;
      addDmgText(u.x, -48, dmg, "#fde047");
    }
  });
  B.fx.push({ type: "beam", life: 0.4, maxLife: 0.4 });
};

function addDmgText(x, yOff, val, color = "#fff") {
  B.fx.push({ type: "txt", x, yOff, val, color, life: 0.65, maxLife: 0.65 });
}

// Drag Camera Left / Right on Battle Canvas
const bCanvas = document.getElementById("battle-canvas");
const bCtx = bCanvas.getContext("2d");
let dragOn = false, dragX = 0;

function resizeBattleCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  bCanvas.width = window.innerWidth * dpr;
  bCanvas.height = window.innerHeight * dpr;
  bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", () => { if (B.active) resizeBattleCanvas(); });

bCanvas.addEventListener("pointerdown", e => { dragOn = true; dragX = e.clientX; });
window.addEventListener("pointermove", e => {
  if (!dragOn || !B.active) return;
  B.camX -= (e.clientX - dragX) * 1.2;
  dragX = e.clientX;
});
window.addEventListener("pointerup", () => { dragOn = false; });

function endBattle(victory) {
  B.ended = true;
  const title = document.getElementById("res-title");
  const rew = document.getElementById("res-rewards");
  if (victory) {
    SFX.win();
    const cGain = 180 + B.stage * 90;
    const gGain = 10 + B.stage * 5;
    const xGain = (55 + B.stage * 25) * (S.expBoost ? 2 : 1);
    S.coins += cGain; S.gems += gGain; S.xp += xGain; S.expBoost = false;
    while (S.xp >= S.lv * 100) { S.xp -= S.lv * 100; S.lv++; S.feathers += 5; }
    if (B.stage >= S.maxStage && S.maxStage < 5) S.maxStage++;
    saveData();
    title.textContent = "🎉 VICTORY!";
    title.style.color = "#facc15";
    rew.innerHTML = `ได้รับรางวัล: 🪙 +${cGain} &nbsp;|&nbsp; 💎 +${gGain} &nbsp;|&nbsp; EXP +${xGain}`;
  } else {
    title.textContent = "💀 DEFEAT";
    title.style.color = "#f87171";
    rew.innerHTML = "ลองอัปเกรดตัวละครหรือสุ่มกาชาเพิ่มพลังแล้วกลับมาลุยใหม่!";
  }
  document.getElementById("battle-result").classList.add("show");
}

function battleLoop(now) {
  if (!B.active) return;
  B.raf = requestAnimationFrame(battleLoop);
  const rawDt = Math.min(0.05, (now - B.lastT) / 1000);
  B.lastT = now;
  const dt = rawDt * B.speed;

  if (!B.ended) {
    // Mineral regen
    const minRate = (18 + B.minLv * 7) * (1 + S.upgMin * 0.12);
    B.min = Math.min(B.minMax, B.min + minRate * dt);
    if (B.missileCd > 0) B.missileCd = Math.max(0, B.missileCd - dt);

    // Cooldowns & Auto-Deploy
    for (let i = 0; i < 5; i++) {
      if (B.slotCds[i] > 0) B.slotCds[i] = Math.max(0, B.slotCds[i] - dt);
      if (B.auto && S.team[i] && B.slotCds[i] <= 0 && B.min >= getUnitStats(S.team[i]).cost) {
        deployUnit(i);
      }
    }
    if (B.auto && B.missileCd <= 0 && B.units.some(u => u.team === 1)) fireMissile();

    // Enemy wave spawner
    B.enemySpawnT -= dt;
    if (B.enemySpawnT <= 0) {
      spawnEnemy();
      B.enemySpawnT = Math.max(1.3, 3.4 - B.stage * 0.38) + Math.random() * 1.1;
    }

    // Update Units
    for (let i = B.units.length - 1; i >= 0; i--) {
      const u = B.units[i];
      u.anim += dt * 8;
      if (u.hurtT > 0) u.hurtT -= dt;
      if (u.atkT > 0) u.atkT -= dt;

      // Find nearest target in range
      let target = null, bestD = u.range;
      for (const o of B.units) {
        if (o.team === u.team || o.hp <= 0) continue;
        const d = u.team === 0 ? (o.x - u.x) : (u.x - o.x);
        if (d >= -18 && d <= bestD) { bestD = d; target = o; }
      }
      const towerDist = u.team === 0 ? (B.worldW - 95 - u.x) : (u.x - 95);

      if (target || towerDist <= u.range) {
        if (u.atkT <= 0) {
          u.atkT = u.cd;
          if (u.proj) {
            const tx = target ? target.x : (u.team === 0 ? B.worldW - 95 : 95);
            B.projs.push({ team: u.team, x: u.x, tx, yOff: u.yOff, atk: u.atk, color: u.proj, splash: u.splash, spd: 390 });
          } else if (target) {
            target.hp -= u.atk; target.hurtT = 0.14;
            SFX.hit(); addDmgText(target.x, target.yOff - 32, u.atk, u.team === 0 ? "#fde047" : "#f87171");
          } else {
            if (u.team === 0) B.enHp = Math.max(0, B.enHp - u.atk);
            else B.myHp = Math.max(0, B.myHp - u.atk);
            SFX.hit();
          }
        }
      } else {
        u.x += (u.team === 0 ? 1 : -1) * u.spd * dt;
      }
      if (u.hp <= 0) B.units.splice(i, 1);
    }

    // Update Projectiles
    for (let i = B.projs.length - 1; i >= 0; i--) {
      const p = B.projs[i];
      p.x += (p.team === 0 ? 1 : -1) * p.spd * dt;
      const reached = p.team === 0 ? p.x >= p.tx : p.x <= p.tx;
      if (reached) {
        let hitAny = false;
        B.units.forEach(o => {
          if (o.team !== p.team && Math.abs(o.x - p.x) <= Math.max(28, p.splash)) {
            o.hp -= p.atk; o.hurtT = 0.14; hitAny = true;
            addDmgText(o.x, o.yOff - 30, p.atk, "#fb923c");
          }
        });
        if (!hitAny && Math.abs(p.x - (B.worldW - 95)) < 60 && p.team === 0) {
          B.enHp = Math.max(0, B.enHp - p.atk);
        }
        B.fx.push({ type: "boom", x: p.x, yOff: p.yOff, color: p.color, r: Math.max(18, p.splash * 0.7), life: 0.22, maxLife: 0.22 });
        SFX.hit();
        B.projs.splice(i, 1);
      }
    }

    if (B.enHp <= 0) endBattle(true);
    else if (B.myHp <= 0) endBattle(false);
  }

  // Update FX & HUD
  for (let i = B.fx.length - 1; i >= 0; i--) {
    B.fx[i].life -= dt;
    if (B.fx[i].life <= 0) B.fx.splice(i, 1);
  }
  updateBattleHUD();
  drawBattleScene();
}

function updateBattleHUD() {
  document.getElementById("b-my-hp").style.width = (B.myHp / B.myMaxHp * 100) + "%";
  document.getElementById("b-en-hp").style.width = (B.enHp / B.enMaxHp * 100) + "%";
  document.getElementById("b-min-txt").textContent = `${Math.floor(B.min)}/${B.minMax}`;
  document.getElementById("b-min-fill").style.width = (B.min / B.minMax * 100)
