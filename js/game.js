// ==================== MY RANGERS 2D - ENGINE v0.2 (MILITARY SQUAD + SPACE VORTEX) ====================
const SAVE_KEY = "my_rangers_2d_v2";

// ฐานข้อมูลฮีโร่ทหาร 5 ตัวหลัก + 2 ตัวลับในกาชา
const UNITS = {
  marine: {
    id: "marine", name: "พลรบจู่โจม", role: "แนวหน้าสมดุล", stars: 3,
    cost: 45, hp: 340, atk: 38, range: 95, spd: 82, cd: 0.9, deployCd: 2.0,
    uniform: "#3f6212", vest: "#1f2937", skin: "#f5cba7", helmet: "#365314", acc: "#facc15",
    kind: "marine", proj: "#fde047", splash: 0
  },
  shield: {
    id: "shield", name: "หน่วยโล่จู่โจม", role: "แทงก์กันดาเมจ", stars: 4,
    cost: 70, hp: 620, atk: 42, range: 46, spd: 66, cd: 1.15, deployCd: 3.0,
    uniform: "#1e293b", vest: "#0f172a", skin: "#f5cba7", helmet: "#334155", acc: "#38bdf8",
    kind: "shield", proj: null, splash: 0
  },
  sniper: {
    id: "sniper", name: "พลซุ่มยิงเรคอน", role: "ยิงไกลคริแรง", stars: 4,
    cost: 90, hp: 250, atk: 88, range: 270, spd: 76, cd: 1.35, deployCd: 3.5,
    uniform: "#4d7c0f", vest: "#27272a", skin: "#f5cba7", helmet: "#3f6212", acc: "#ef4444",
    kind: "sniper", proj: "#38bdf8", splash: 0
  },
  rpg: {
    id: "rpg", name: "พลยิงจรวด RPG", role: "ยิงระเบิด AoE", stars: 5,
    cost: 120, hp: 310, atk: 86, range: 215, spd: 68, cd: 1.5, deployCd: 4.3,
    uniform: "#57534e", vest: "#292524", skin: "#eab676", helmet: "#dc2626", acc: "#f97316",
    kind: "rpg", proj: "#fb923c", splash: 68
  },
  commander: {
    id: "commander", name: "ผู้บัญชาการทัพ", role: "หัวหน้าทัพ AoE", stars: 5,
    cost: 145, hp: 560, atk: 96, range: 175, spd: 74, cd: 1.15, deployCd: 5.0,
    uniform: "#1e3a8a", vest: "#0f172a", skin: "#f5cba7", helmet: "#172554", acc: "#facc15",
    kind: "commander", proj: "#c084fc", splash: 55
  },
  // ตัวพิเศษในตู้กาชา
  ghost: {
    id: "ghost", name: "หน่วยรบพิเศษโกสต์", role: "ยิงรัวลอบสังหาร", stars: 5,
    cost: 110, hp: 390, atk: 76, range: 185, spd: 96, cd: 0.72, deployCd: 3.8,
    uniform: "#18181b", vest: "#27272a", skin: "#e2e8f0", helmet: "#09090b", acc: "#22d3ee",
    kind: "ghost", proj: "#22d3ee", splash: 0
  },
  mech: {
    id: "mech", name: "หุ่นรบจักรกล MK-9", role: "อัลตร้าแทงก์", stars: 5,
    cost: 170, hp: 920, atk: 115, range: 140, spd: 58, cd: 1.3, deployCd: 5.8,
    uniform: "#475569", vest: "#0ea5e9", skin: "#94a3b8", helmet: "#1e293b", acc: "#facc15",
    kind: "mech", proj: "#38bdf8", splash: 74
  }
};

const ENEMY_TYPES = [
  { name: "เอเลี่ยนสไลม์", hp: 210, atk: 22, range: 42, spd: 64, cd: 1.15, uniform: "#7e22ce", skin: "#d8b4fe", acc: "#fde047" },
  { name: "ทหารต่างดาว", hp: 340, atk: 36, range: 65, spd: 74, cd: 1.05, uniform: "#991b1b", skin: "#fca5a5", acc: "#38bdf8" },
  { name: "บอสหุ่นอวกาศ", hp: 820, atk: 62, range: 70, spd: 48, cd: 1.4, uniform: "#334155", skin: "#94a3b8", acc: "#ef4444" }
];

// ==================== SOUND FX ====================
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
    name: "COMMANDER",
    lv: 3, xp: 45, feathers: 15, maxFeathers: 5, gems: 60, coins: 800, fp: 0,
    maxStage: 1, expBoost: false, giftClaimed: false,
    upgTower: 1, upgMin: 1,
    owned: { marine: 1, shield: 1, sniper: 2, rpg: 1, commander: 1 },
    team: ["marine", "shield", "sniper", "rpg", "commander"]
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

// ==================== CHIBI MILITARY HERO SVG RENDERER ====================
function charSVG(u, size = 60) {
  let headgear = "";
  let faceExtra = "";
  let weapon = "";

  if (u.kind === "marine") {
    headgear = `
      <path d="M16 25 C16 12 48 12 48 25 Z" fill="${u.helmet}" stroke="#111" stroke-width="2.6"/>
      <rect x="20" y="17" width="24" height="6" rx="3" fill="#1e293b" stroke="#111" stroke-width="2"/>
      <rect x="23" y="18.5" width="7" height="3" rx="1" fill="#38bdf8"/>
      <rect x="34" y="18.5" width="7" height="3" rx="1" fill="#38bdf8"/>`;
    weapon = `
      <rect x="34" y="39" width="24" height="6" rx="2" fill="#1e293b" stroke="#111" stroke-width="2"/>
      <rect x="42" y="44" width="5" height="8" rx="1" fill="#334155" stroke="#111" stroke-width="1.8"/>`;
  } else if (u.kind === "shield") {
    headgear = `
      <path d="M15 26 C15 11 49 11 49 26 Z" fill="${u.helmet}" stroke="#111" stroke-width="2.6"/>
      <rect x="19" y="21" width="26" height="8" rx="3" fill="#0ea5e9" stroke="#111" stroke-width="2"/>`;
    weapon = `
      <rect x="37" y="27" width="18" height="29" rx="4" fill="#1e293b" stroke="#111" stroke-width="2.6"/>
      <rect x="41" y="32" width="10" height="6" rx="1.5" fill="#38bdf8" stroke="#111" stroke-width="1.6"/>
      <rect x="40" y="43" width="12" height="3" fill="#facc15"/>`;
  } else if (u.kind === "sniper") {
    headgear = `
      <path d="M14 28 C14 9 50 9 50 28 L46 33 L18 33 Z" fill="${u.helmet}" stroke="#111" stroke-width="2.5"/>
      <circle cx="37" cy="26" r="4.5" fill="#ef4444" stroke="#111" stroke-width="2"/>`;
    weapon = `
      <rect x="28" y="40" width="33" height="5" rx="1.5" fill="#18181b" stroke="#111" stroke-width="2"/>
      <rect x="37" y="35" width="11" height="4" rx="1" fill="#475569" stroke="#111" stroke-width="1.6"/>`;
  } else if (u.kind === "rpg") {
    headgear = `
      <path d="M16 23 C18 11 46 11 50 21 C44 25 22 26 16 23 Z" fill="${u.helmet}" stroke="#111" stroke-width="2.5"/>
      <circle cx="24" cy="18" r="2.2" fill="#fde047"/>`;
    faceExtra = `
      <rect x="20" y="24" width="10" height="5" rx="2" fill="#09090b"/>
      <rect x="34" y="24" width="10" height="5" rx="2" fill="#09090b"/>
      <line x1="30" y1="26" x2="34" y2="26" stroke="#09090b" stroke-width="2"/>`;
    weapon = `
      <rect x="24" y="32" width="34" height="9" rx="3" fill="#3f6212" stroke="#111" stroke-width="2.4"/>
      <polygon points="56,30 63,36.5 56,43" fill="#f97316" stroke="#111" stroke-width="2"/>`;
  } else if (u.kind === "commander") {
    headgear = `
      <path d="M14 21 L20 11 H44 L50 21 Z" fill="${u.helmet}" stroke="#111" stroke-width="2.5"/>
      <rect x="16" y="20" width="32" height="4.5" rx="2" fill="#09090b"/>
      <polygon points="32,12 34,16 38,16 35,18.5 36,22 32,20 28,22 29,18.5 26,16 30,16" fill="#facc15"/>`;
    weapon = `
      <rect x="34" y="38" width="24" height="7" rx="2.5" fill="#312e81" stroke="#111" stroke-width="2.2"/>
      <rect x="46" y="39.5" width="10" height="3.5" fill="#c084fc"/>`;
  } else if (u.kind === "ghost") {
    headgear = `
      <path d="M16 25 C16 12 48 12 48 25 Z" fill="#18181b" stroke="#111" stroke-width="2.5"/>
      <rect x="19" y="23" width="26" height="12" rx="5" fill="#09090b"/>`;
    faceExtra = `
      <path d="M24 31 H40 M27 29 V34 M32 29 V34 M37 29 V34" stroke="#f8fafc" stroke-width="1.6"/>
      <circle cx="26" cy="26" r="2.6" fill="#22d3ee"/><circle cx="38" cy="26" r="2.6" fill="#22d3ee"/>`;
    weapon = `<rect x="34" y="39" width="25" height="6" rx="2" fill="#0f172a" stroke="#22d3ee" stroke-width="2"/>`;
  } else {
    headgear = `
      <rect x="16" y="12" width="32" height="22" rx="7" fill="${u.helmet}" stroke="#111" stroke-width="2.6"/>
      <rect x="20" y="19" width="24" height="7" rx="3" fill="#38bdf8" stroke="#111" stroke-width="2"/>`;
    weapon = `
      <rect x="38" y="35" width="22" height="10" rx="3" fill="#334155" stroke="#111" stroke-width="2.4"/>
      <circle cx="57" cy="40" r="3" fill="#facc15"/>`;
  }

  const eyes = (u.kind === "ghost" || u.kind === "mech" || u.kind === "rpg")
    ? faceExtra
    : `<circle cx="26" cy="27" r="2.5" fill="#111"/><circle cx="38" cy="27" r="2.5" fill="#111"/>
       <path d="M29 33 Q32 35 35 33" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round"/>`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64">
    <ellipse cx="32" cy="59" rx="17" ry="4" fill="rgba(0,0,0,0.3)"/>
    <rect x="22" y="51" width="7" height="7" rx="2" fill="#111"/>
    <rect x="35" y="51" width="7" height="7" rx="2" fill="#111"/>
    <rect x="19" y="35" width="26" height="19" rx="7" fill="${u.uniform}" stroke="#111" stroke-width="2.6"/>
    <rect x="22" y="37" width="20" height="13" rx="3" fill="${u.vest}" stroke="#111" stroke-width="1.8"/>
    <rect x="28" y="40" width="8" height="4" rx="1" fill="${u.acc}"/>
    ${u.kind !== "mech" ? `<circle cx="32" cy="27" r="14" fill="${u.skin}" stroke="#111" stroke-width="2.6"/>` : ""}
    ${headgear}
    ${eyes}
    ${weapon}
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

  const lead = S.team[4] || S.team.find(Boolean) || "commander";
  document.getElementById("ui-avatar").innerHTML = charSVG(UNITS[lead], 36);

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
        <div class="ped-char" style="animation-delay:${idx * 0.16}s">${charSVG(u, 68)}</div>
        <div class="ped-base"></div>
        <div class="ped-meta">
          <div class="ped-stars">${stars}</div>
          <div class="ped-lv">Lv.${u.lv}</div>
        </div>`;
    } else {
      slot.innerHTML = `
        <div class="ped-char" style="opacity:0.45;font-size:24px">+</div>
        <div class="ped-base"></div>
        <div class="ped-meta"><div class="ped-lv">ว่าง</div></div>`;
    }
    row.appendChild(slot);
  });
}

window.refillFeathers = () => {
  SFX.click(); S.feathers += 5; saveData(); renderLobby();
};
window.activateExpBoost = () => {
  SFX.click(); S.expBoost = !S.expBoost;
  alert(S.expBoost ? "เปิดบูสต์ EXP x2 สำหรับด่านถัดไปแล้ว!" : "ปิดบูสต์ EXP x2");
};

// ==================== MODALS: PROFILE, STAGES, GACHA, TEAM, UPGRADE, GIFT ====================
window.closeModal = () => { SFX.click(); document.getElementById("modal-bg").classList.remove("show"); };

window.openModal = (type, param) => {
  SFX.click();
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  body.innerHTML = "";

  if (type === "profile") {
    title.textContent = "🎖️ COMMANDER PROFILE";
    const lead = S.team[4] || S.team.find(Boolean) || "commander";
    body.innerHTML = `
      <div class="card-row">
        <div style="background:#0369a1;border:2px solid #facc15;border-radius:12px;padding:4px">${charSVG(UNITS[lead], 56)}</div>
        <div class="card-info">
          <b>${S.name}</b> — Level ${S.lv}<br>
          EXP: ${S.xp} / ${S.lv * 100}<br>
          ด่านสูงสุดที่ปลดล็อก: STAGE 1-${S.maxStage} | ทหารในคลัง: ${Object.keys(S.owned).length} นาย
        </div>
      </div>
      <div class="card-row">
        <div class="card-info"><b>เปลี่ยนชื่อผู้บัญชาการ</b></div>
        <button class="btn-gold" onclick="renameCommander()">เปลี่ยนชื่อ</button>
      </div>`;
  } else if (type === "stages") {
    title.textContent = "🌌 MAIN STAGE — ประตูมิติอวกาศ";
    for (let st = 1; st <= 5; st++) {
      const locked = st > S.maxStage;
      const rwCoin = 180 + st * 90;
      const rwGem = 12 + st * 6;
      body.innerHTML += `
        <div class="card-row" style="opacity:${locked ? 0.45 : 1}">
          <div class="card-info">
            <b>STAGE 1-${st} ${st === 5 ? "👾 SPACE BOSS" : ""}</b><br>
            รางวัล: 🪙 ${rwCoin} | 💎 ${rwGem} | ใช้ขนนก 🪶 1
          </div>
          <button class="btn-gold" ${locked ? "disabled" : ""} onclick="startStage(${st})">
            ${locked ? "🔒 ล็อก" : "บุกเลย!"}
          </button>
        </div>`;
    }
  } else if (type === "gacha") {
    title.textContent = "🗿 GACHA — สุ่มฮีโร่ทหารระดับสูง";
    body.innerHTML = `
      <div class="gacha-banner">
        <div style="font-size:32px">💎✨🪖✨💎</div>
        <div style="font-weight:900;color:#fde047;margin:6px 0">ตู้สุ่มหน่วยรบพิเศษ 3★ – 5★ (มีโกสต์ & หุ่นรบ MK-9!)</div>
        <div style="font-size:11px;color:#e9d5ff;margin-bottom:10px">เพชรที่มี: 💎 ${S.gems} (สุ่ม 1 ครั้งใช้ 30 💎)</div>
        <button class="btn-gold" onclick="rollGacha()">🎲 สุ่มกาชา (30 💎)</button>
      </div>
      <div id="gacha-out"></div>`;
  } else if (type === "team") {
    title.textContent = "📘 COLLECT & SQUAD — จัดทีมทหาร 5 แท่น";
    Object.keys(S.owned).forEach(id => {
      const u = getUnitStats(id);
      const inSlot = S.team.indexOf(id);
      const upCost = u.lv * 120;
      body.innerHTML += `
        <div class="card-row">
          <div>${charSVG(u, 48)}</div>
          <div class="card-info">
            <b>${u.name}</b> <span style="color:#facc15">${"★".repeat(u.stars)}</span> Lv.${u.lv}<br>
            ${u.role} | HP ${u.hp} | ATK ${u.atk} | แร่ ${u.cost}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px">
            <button class="btn-blue" onclick="toggleTeamSlot('${id}', ${param ?? -1})">
              ${inSlot >= 0 ? `แท่น ${inSlot + 1} (ถอด)` : "ใส่เข้าทีม"}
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
        <div class="card-info"><b>🏰 ป้อมฐานทัพ (Lv.${S.upgTower})</b><br>HP ป้อมปัจจุบัน: ${1000 + S.upgTower * 250}</div>
        <button class="btn-gold" onclick="buyUpgrade('tower')">อัปเกรด (${tCost}🪙)</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>💎 ความเร็วผลิตแร่ (Lv.${S.upgMin})</b><br>ผลิตแร่ไวขึ้น +${S.upgMin * 12}%</div>
        <button class="btn-gold" onclick="buyUpgrade('min')">อัปเกรด (${mCost}🪙)</button>
      </div>`;
  } else if (type === "gift") {
    title.textContent = "🎁 GIFTBOX — กล่องเสบียงต้อนรับ";
    body.innerHTML = S.giftClaimed
      ? `<div class="card-row"><div class="card-info">รับเสบียงต้อนรับครบแล้ว ลุยด่านประตูอวกาศเก็บเพชรต่อได้เลย!</div></div>`
      : `<div class="card-row">
           <div class="card-info"><b>🎉 เสบียงเปิดทัพ v0.2</b><br>💎 120 เพชร + 🪙 1,000 เหรียญ + 🪶 10 ขนนก</div>
           <button class="btn-gold" onclick="claimGift()">รับเลย!</button>
         </div>`;
  } else if (type === "settings") {
    title.textContent = "⚙️ SETTINGS";
    body.innerHTML = `
      <div class="card-row">
        <div class="card-info"><b>รีเซ็ตเซฟเกมทั้งหมด</b><br>เริ่มเล่นใหม่ตั้งแต่ Level 3 พร้อมทหาร 5 นาย</div>
        <button class="btn-gold" onclick="resetSave()">รีเซ็ต</button>
      </div>`;
  } else {
    title.textContent = "🏆 " + type.toUpperCase();
    body.innerHTML = `<div class="card-row"><div class="card-info"><b>กำลังพัฒนาในแพทช์ถัดไป!</b><br>ตอนนี้กด <b>GIFTBOX</b> รับเพชรสุ่มหา <b>หน่วยโกสต์ / หุ่นรบ MK-9</b> หรือกดหลุมอวกาศ <b>MAIN STAGE</b> ออกรบได้เลย</div></div>`;
  }
  document.getElementById("modal-bg").classList.add("show");
};

window.renameCommander = () => {
  const n = prompt("ตั้งชื่อผู้บัญชาการของคุณ:", S.name);
  if (n && n.trim()) { S.name = n.trim().slice(0, 14); saveData(); openModal("profile"); }
};

window.claimGift = () => {
  S.gems += 120; S.coins += 1000; S.feathers += 10; S.giftClaimed = true;
  SFX.win(); saveData(); renderLobby(); openModal("gift");
};

window.rollGacha = () => {
  if (S.gems < 30) { alert("เพชรไม่พอ! ลองกดรับเพชรฟรีใน GIFTBOX หรือลงด่านเก็บเพชร"); return; }
  S.gems -= 30;
  const pool = ["marine", "shield", "sniper", "rpg", "commander", "ghost", "ghost", "mech"];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !S.owned[pick];
  S.owned[pick] = (S.owned[pick] || 0) + 1;
  if (isNew && S.team.includes(null)) S.team[S.team.indexOf(null)] = pick;

  SFX.win(); saveData(); renderLobby(); openModal("gacha");
  const u = UNITS[pick];
  document.getElementById("gacha-out").innerHTML = `
    <div class="card-row" style="border-color:#facc15;background:rgba(250,204,21,0.14)">
      <div>${charSVG(u, 54)}</div>
      <div class="card-info">
        <b>${isNew ? "🆕 พลรบใหม่!" : "⬆️ ซ้ำอัปเลเวล +1!"} ${u.name}</b><br>
        ${"★".repeat(u.stars)} | ${u.role} (Lv.${S.owned[pick]})
      </div>
    </div>`;
};

window.toggleTeamSlot = (id, targetSlot) => {
  SFX.click();
  const idx = S.team.indexOf(id);
  if (idx >= 0) {
    if (S.team.filter(Boolean).length <= 1) { alert("ต้องมีทหารในทีมอย่างน้อย 1 นาย"); return; }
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

// ==================== 2D LANE BATTLE ENGINE ====================
const B = {
  active: false, stage: 1, raf: 0, lastT: 0,
  worldW: 1320, camX: 0, auto: false, speed: 1,
  myHp: 1000, myMaxHp: 1000, enHp: 1000, enMaxHp: 1000,
  min: 80, minMax: 180, minLv: 1,
  missileCd: 0, missileMaxCd: 14,
  slotCds: [0, 0, 0, 0, 0],
  units: [], projs: [], fx: [],
  enemySpawnT: 1.4, ended: false
};

window.startStage = st => {
  if (S.feathers < 1) { alert("ขนนกหมด! แตะปุ่ม + ข้างขนนกเพื่อเติมฟรีได้เลย"); return; }
  S.feathers--; saveData(); renderLobby(); closeModal();

  B.active = true; B.ended = false; B.stage = st;
  B.myMaxHp = 1000 + S.upgTower * 250; B.myHp = B.myMaxHp;
  B.enMaxHp = 1050 + st * 520; B.enHp = B.enMaxHp;
  B.minLv = 1; B.min = 100; B.minMax = 220;
  B.missileCd = 3; B.slotCds = [0, 0, 0, 0, 0];
  B.units = []; B.projs = []; B.fx = [];
  B.enemySpawnT = 1.1; B.camX = 0;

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
      btn.innerHTML = `${charSVG(u, 46)}<span class="bs-cost">💎${u.cost}</span><div class="bs-cd" id="bcd-${i}" style="display:none"></div>`;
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
    uniform: u.uniform, skin: u.skin, helmet: u.helmet, acc: u.acc,
    kind: u.kind, proj: u.proj, splash: u.splash || 0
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
    uniform: et.uniform, skin: et.skin, helmet: et.uniform, acc: et.acc,
    kind: "enemy", proj: null, splash: 0
  });
}

window.upgradeBattleMineral = () => {
  if (B.minLv >= 8) return;
  const cost = 50 + B.minLv * 40;
  if (B.min < cost) return;
  B.min -= cost; B.minLv++;
  B.minMax = 200 + B.minLv * 65;
  SFX.win();
};

window.fireMissile = () => {
  if (!B.active || B.ended || B.missileCd > 0) return;
  B.missileCd = B.missileMaxCd;
  SFX.missile();
  const dmg = 150 + S.lv * 32;
  B.units.forEach(u => {
    if (u.team === 1) {
      u.hp -= dmg; u.x = Math.min(B.worldW - 120, u.x + 80); u.hurtT = 0.2;
      addDmgText(u.x, -48, dmg, "#fde047");
    }
  });
  B.fx.push({ type: "beam", life: 0.4, maxLife: 0.4 });
};

function addDmgText(x, yOff, val, color = "#fff") {
  B.fx.push({ type: "txt", x, yOff, val, color, life: 0.65, maxLife: 0.65 });
}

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
    const gGain = 12 + B.stage * 6;
    const xGain = (55 + B.stage * 25) * (S.expBoost ? 2 : 1);
    S.coins += cGain; S.gems += gGain; S.xp += xGain; S.expBoost = false;
    while (S.xp >= S.lv * 100) { S.xp -= S.lv * 100; S.lv++; S.feathers += 5; }
    if (B.stage >= S.maxStage && S.maxStage < 5) S.maxStage++;
    saveData();
    title.textContent = "🎉 MISSION CLEAR!";
    title.style.color = "#facc15";
    rew.innerHTML = `ได้รับรางวัล: 🪙 +${cGain} &nbsp;|&nbsp; 💎 +${gGain} &nbsp;|&nbsp; EXP +${xGain}`;
  } else {
    title.textContent = "💀 MISSION FAILED";
    title.style.color = "#f87171";
    rew.innerHTML = "ลองอัปเกรดเลเวลทหารหรือสุ่มกาชาเพิ่มพลังแล้วกลับมาบุกใหม่!";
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
    const minRate = (20 + B.minLv * 7.5) * (1 + S.upgMin * 0.12);
    B.min = Math.min(B.minMax, B.min + minRate * dt);
    if (B.missileCd > 0) B.missileCd = Math.max(0, B.missileCd - dt);

    for (let i = 0; i < 5; i++) {
      if (B.slotCds[i] > 0) B.slotCds[i] = Math.max(0, B.slotCds[i] - dt);
      if (B.auto && S.team[i] && B.slotCds[i] <= 0 && B.min >= getUnitStats(S.team[i]).cost) deployUnit(i);
    }
    if (B.auto && B.missileCd <= 0 && B.units.some(u => u.team === 1)) fireMissile();

    B.enemySpawnT -= dt;
    if (B.enemySpawnT <= 0) {
      spawnEnemy();
      B.enemySpawnT = Math.max(1.2, 3.2 - B.stage * 0.35) + Math.random() * 1.0;
    }

    for (let i = B.units.length - 1; i >= 0; i--) {
      const u = B.units[i];
      u.anim += dt * 8.5;
      if (u.hurtT > 0) u.hurtT -= dt;
      if (u.atkT > 0) u.atkT -= dt;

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
            B.projs.push({ team: u.team, x: u.x, tx, yOff: u.yOff, atk: u.atk, color: u.proj, splash: u.splash, spd: 420 });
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

    for (let i = B.projs.length - 1; i >= 0; i--) {
      const p = B.projs[i];
      p.x += (p.team === 0 ? 1 : -1) * p.spd * dt;
      const reached = p.team === 0 ? p.x >= p.tx : p.x <= p.tx;
      if (reached) {
        let hitAny = false;
        B.units.forEach(o => {
          if (o.team !== p.team && Math.abs(o.x - p.x) <= Math.max(28, p.splash)) {
            o.hp -= p.atk; o.hurtT = 0.14; hitAny = true;
            addDmgText(o.x, o.yOff - 30, p.atk, p.color);
          }
        });
        if (!hitAny && Math.abs(p.x - (B.worldW - 95)) < 60 && p.team === 0) {
          B.enHp = Math.max(0, B.enHp - p.atk);
        }
        B.fx.push({ type: "boom", x: p.x, yOff: p.yOff, color: p.color, r: Math.max(16, p.splash * 0.72), life: 0.22, maxLife: 0.22 });
        SFX.hit();
        B.projs.splice(i, 1);
      }
    }

    if (B.enHp <= 0) endBattle(true);
    else if (B.myHp <= 0) endBattle(false);
  }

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
  document.getElementById("b-min-fill").style.width = (B.min / B.minMax * 100) + "%";
  document.getElementById("b-min-lv").textContent = B.minLv >= 8 ? "MAX" : `Lv.${B.minLv}`;
  document.getElementById("b-min-cost").textContent = B.minLv >= 8 ? "-" : (50 + B.minLv * 40);

  const mBtn = document.getElementById("btn-missile");
  mBtn.classList.toggle("charging", B.missileCd > 0);
  document.getElementById("b-missile-cd").textContent = B.missileCd > 0 ? Math.ceil(B.missileCd) + "s" : "READY!";

  S.team.forEach((uid, i) => {
    if (!uid) return;
    const u = getUnitStats(uid);
    const el = document.getElementById("bslot-" + i);
    const cdEl = document.getElementById("bcd-" + i);
    const canBuy = B.min >= u.cost && B.slotCds[i] <= 0;
    el.classList.toggle("ready", canBuy);
    el.classList.toggle("disabled", !canBuy);
    if (B.slotCds[i] > 0) {
      cdEl.style.display = "flex";
      cdEl.textContent = B.slotCds[i].toFixed(1);
    } else {
      cdEl.style.display = "none";
    }
  });
}

function drawBattleScene() {
  const W = window.innerWidth, H = window.innerHeight;
  const maxCam = Math.max(0, B.worldW - W);
  B.camX = Math.max(0, Math.min(maxCam, B.camX));

  // Space-Twilight Battlefield Backdrop
  const sky = bCtx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1e1b4b"); sky.addColorStop(0.45, "#4c1d95"); sky.addColorStop(0.56, "#4d7c0f"); sky.addColorStop(1, "#2f4f12");
  bCtx.fillStyle = sky; bCtx.fillRect(0, 0, W, H);

  const laneY = H * 0.64;
  bCtx.fillStyle = "#c9b38c"; bCtx.fillRect(0, laneY - 38, W, 78);
  bCtx.fillStyle = "#9a7d4e"; bCtx.fillRect(0, laneY + 36, W, 6);

  bCtx.save();
  bCtx.translate(-B.camX, 0);

  drawTower(95, laneY, "#0284c7", "#38bdf8", "MY BASE");
  drawTower(B.worldW - 95, laneY, "#7e22ce", "#c084fc", "PORTAL");

  const sorted = [...B.units].sort((a, b) => a.yOff - b.yOff);
  for (const u of sorted) {
    const uy = laneY + u.yOff;
    const bob = Math.abs(Math.sin(u.anim)) * 4;
    bCtx.save();
    bCtx.translate(u.x, uy - bob);
    if (u.team === 1) bCtx.scale(-1, 1);

    // Shadow
    bCtx.fillStyle = "rgba(0,0,0,0.3)";
    bCtx.beginPath(); bCtx.ellipse(0, 15 + bob, 16, 5, 0, 0, Math.PI * 2); bCtx.fill();

    // Uniform Body
    bCtx.fillStyle = u.hurtT > 0 ? "#ffffff" : u.uniform;
    bCtx.strokeStyle = "#111"; bCtx.lineWidth = 2.4;
    bCtx.beginPath(); bCtx.roundRect(-13, -10, 26, 22, 7); bCtx.fill(); bCtx.stroke();

    // Head + Military Helmet
    bCtx.fillStyle = u.hurtT > 0 ? "#ffffff" : u.skin;
    bCtx.beginPath(); bCtx.arc(0, -20, 13, 0, Math.PI * 2); bCtx.fill(); bCtx.stroke();

    bCtx.fillStyle = u.hurtT > 0 ? "#ffffff" : u.helmet;
    bCtx.beginPath(); bCtx.arc(0, -23, 14, Math.PI, 0); bCtx.closePath(); bCtx.fill(); bCtx.stroke();

    // Eye / Visor
    bCtx.fillStyle = u.kind === "ghost" || u.kind === "shield" ? "#38bdf8" : "#111";
    bCtx.fillRect(3, -22, 6, 3);

    // Weapon or Riot Shield
    if (u.kind === "shield") {
      bCtx.fillStyle = "#1e293b"; bCtx.fillRect(10, -20, 10, 28); bCtx.strokeRect(10, -20, 10, 28);
      bCtx.fillStyle = "#38bdf8"; bCtx.fillRect(12, -16, 6, 5);
    } else if (u.kind === "rpg") {
      bCtx.fillStyle = "#3f6212"; bCtx.fillRect(0, -14, 24, 7); bCtx.strokeRect(0, -14, 24, 7);
      bCtx.fillStyle = "#f97316"; bCtx.fillRect(22, -15, 6, 9);
    } else {
      bCtx.fillStyle = "#18181b"; bCtx.fillRect(6, -5, u.kind === "sniper" ? 26 : 18, 5);
      bCtx.fillStyle = u.acc; bCtx.fillRect(12, -4, 5, 3);
    }
    bCtx.restore();

    // Mini HP Bar
    const hpR = Math.max(0, u.hp / u.maxHp);
    bCtx.fillStyle = "#000"; bCtx.fillRect(u.x - 16, uy - 44, 32, 5);
    bCtx.fillStyle = u.team === 0 ? "#4ade80" : "#ef4444";
    bCtx.fillRect(u.x - 15, uy - 43, 30 * hpR, 3);
  }

  for (const p of B.projs) {
    bCtx.fillStyle = p.color;
    bCtx.beginPath(); bCtx.arc(p.x, laneY + p.yOff - 14, p.splash ? 7 : 4.5, 0, Math.PI * 2); bCtx.fill();
  }

  for (const f of B.fx) {
    const a = f.life / f.maxLife;
    if (f.type === "boom") {
      bCtx.fillStyle = f.color; bCtx.globalAlpha = a * 0.72;
      bCtx.beginPath(); bCtx.arc(f.x, laneY + f.yOff - 10, f.r * (1.3 - a * 0.4), 0, Math.PI * 2); bCtx.fill();
      bCtx.globalAlpha = 1;
    } else if (f.type === "beam") {
      bCtx.fillStyle = `rgba(250, 204, 21, ${a * 0.75})`;
      bCtx.fillRect(95, laneY - 34, B.worldW - 190, 42);
    } else if (f.type === "txt") {
      bCtx.font = "900 13px sans-serif"; bCtx.textAlign = "center";
      bCtx.fillStyle = f.color; bCtx.globalAlpha = a;
      bCtx.fillText("-" + f.val, f.x, laneY + f.yOff - (1 - a) * 26);
      bCtx.globalAlpha = 1;
    }
  }
  bCtx.restore();
}

function drawTower(x, y, c1, c2, label) {
  bCtx.fillStyle = c1; bCtx.strokeStyle = "#111"; bCtx.lineWidth = 3;
  bCtx.beginPath(); bCtx.roundRect(x - 36, y - 96, 72, 118, 10); bCtx.fill(); bCtx.stroke();
  bCtx.fillStyle = c2; bCtx.fillRect(x - 28, y - 84, 56, 22);
  bCtx.fillStyle = "#fff"; bCtx.font = "900 10px sans-serif"; bCtx.textAlign = "center";
  bCtx.fillText(label, x, y - 69);
}

renderLobby();
