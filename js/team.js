// ==================== MY RANGERS 2D - v0.4 TEAM/UPGRADE SCREEN + STARTER MISSILE TURRET ====================
(function () {
  if (typeof UNITS === "undefined" || typeof S === "undefined") return;

  // ฐานข้อมูลสกินป้อมยิงจรวดเริ่มต้น (3 แบบ)
  const TURRET_SKINS = {
    starter: {
      id: "starter", name: "ป้อมจรวดเริ่มต้น MK-1", desc: "ป้อมยิงจรวดมาตรฐาน ยิงจรวด 3 นัดพร้อมกัน",
      cost: 0, rockets: 3, dmgMult: 1.0, cdCut: 0,
      body: "#f8fafc", trim: "#dc2626", pod: "#b91c1c", glow: "#facc15", rocketCol: "#fb923c"
    },
    stealth: {
      id: "stealth", name: "ป้อมมิสไซล์สเตลธ์", desc: "ยิงจรวด 4 นัด ดาเมจจรวดแรงขึ้น +30%",
      cost: 700, rockets: 4, dmgMult: 1.3, cdCut: 1.2,
      body: "#334155", trim: "#0284c7", pod: "#0f172a", glow: "#38bdf8", rocketCol: "#38bdf8"
    },
    space: {
      id: "space", name: "ป้อมพลาสมาอวกาศ", desc: "ยิงจรวดพลาสมา 5 นัด ดาเมจ +65% คูลดาวน์ไวขึ้น",
      cost: 1500, rockets: 5, dmgMult: 1.65, cdCut: 2.5,
      body: "#312e81", trim: "#c026d3", pod: "#1e1b4b", glow: "#e879f9", rocketCol: "#e879f9"
    }
  };

  function ensureTeamData() {
    if (!S.turretLv) S.turretLv = 1;
    if (!S.turretSkin) S.turretSkin = "starter";
    if (!S.ownedSkins) S.ownedSkins = { starter: true };
    if (!Array.isArray(S.expCards)) {
      S.expCards = [
        { id: "e1", name: "ลีโอนาร์ด", stars: 4, lvGain: 1, sell: 180 },
        { id: "e2", name: "ลีโอนาร์ด", stars: 4, lvGain: 1, sell: 180 },
        { id: "e3", name: "ลีโอนาร์ด", stars: 4, lvGain: 1, sell: 180 },
        { id: "e4", name: "ลีโอนาร์ด", stars: 4, lvGain: 1, sell: 180 },
        { id: "e5", name: "ลีโอนาร์ด", stars: 5, lvGain: 2, sell: 320 }
      ];
    }
    if (!S.teamSets) {
      S.teamSets = [
        [...S.team],
        [...S.team],
        [...S.team]
      ];
    }
    if (typeof S.activeTeamSet !== "number") S.activeTeamSet = 0;
    if (!S.activeAB) S.activeAB = "A";
  }

  ensureTeamData();

  function getTurretSkin() {
    return TURRET_SKINS[S.turretSkin] || TURRET_SKINS.starter;
  }

  // ==================== SVG ป้อมยิงจรวดเริ่มต้น (สไตล์ LINE Rangers + ทหาร) ====================
  function turretSVG(skinId, size = 76) {
    const sk = TURRET_SKINS[skinId] || TURRET_SKINS.starter;
    return `<svg width="${size}" height="${size}" viewBox="0 0 80 76">
      <ellipse cx="40" cy="70" rx="26" ry="5" fill="rgba(0,0,0,0.32)"/>
      <!-- ฐานป้อมเหล็ก -->
      <rect x="14" y="48" width="44" height="18" rx="6" fill="${sk.body}" stroke="#111" stroke-width="2.8"/>
      <rect x="18" y="54" width="36" height="6" rx="2" fill="${sk.trim}" stroke="#111" stroke-width="1.8"/>
      <!-- พลปืนจิ๋วหมวกเขียวด้านหลัง -->
      <circle cx="15" cy="48" r="8" fill="#4ade80" stroke="#111" stroke-width="2.4"/>
      <path d="M8 46 Q15 36 22 46 Z" fill="#15803d" stroke="#111" stroke-width="2"/>
      <circle cx="13" cy="48" r="1.4" fill="#111"/><circle cx="17" cy="48" r="1.4" fill="#111"/>
      <!-- หัวป้อมนักบินยุทธวิธี -->
      <circle cx="36" cy="34" r="15" fill="${sk.body}" stroke="#111" stroke-width="2.8"/>
      <path d="M22 28 C22 14 50 14 50 28 Z" fill="${sk.trim}" stroke="#111" stroke-width="2.5"/>
      <polygon points="36,10 41,22 31,22" fill="${sk.glow}" stroke="#111" stroke-width="2"/>
      <!-- แว่นกันลมนักยิงจรวด -->
      <rect x="27" y="27" width="21" height="8" rx="4" fill="#0f172a" stroke="#111" stroke-width="2"/>
      <rect x="30" y="29" width="6" height="3.5" rx="1.5" fill="#38bdf8"/>
      <rect x="39" y="29" width="6" height="3.5" rx="1.5" fill="#38bdf8"/>
      <!-- ปาก/จงอยหน้าป้อม -->
      <ellipse cx="38" cy="40" rx="7" ry="4" fill="#facc15" stroke="#111" stroke-width="2"/>
      <!-- รังยิงจรวด 6 ช่องด้านขวา -->
      <rect x="50" y="22" width="24" height="28" rx="5" fill="${sk.pod}" stroke="#111" stroke-width="2.8"/>
      <rect x="46" y="30" width="8" height="12" rx="2" fill="#94a3b8" stroke="#111" stroke-width="2"/>
      <circle cx="57" cy="29" r="3" fill="${sk.glow}"/><circle cx="67" cy="29" r="3" fill="${sk.glow}"/>
      <circle cx="57" cy="36" r="3" fill="${sk.glow}"/><circle cx="67" cy="36" r="3" fill="${sk.glow}"/>
      <circle cx="57" cy="43" r="3" fill="${sk.glow}"/><circle cx="67" cy="43" r="3" fill="${sk.glow}"/>
    </svg>`;
  }

  // SVG กบทหาร EXP (สไตล์การ์ดลีโอนาร์ดสีเขียว)
  function expTrainerSVG(size = 54) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64">
      <circle cx="21" cy="18" r="9" fill="#22c55e" stroke="#14532d" stroke-width="2.6"/>
      <circle cx="43" cy="18" r="9" fill="#22c55e" stroke="#14532d" stroke-width="2.6"/>
      <circle cx="21" cy="18" r="4" fill="#fff"/><circle cx="21" cy="18" r="2.2" fill="#111"/>
      <circle cx="43" cy="18" r="4" fill="#fff"/><circle cx="43" cy="18" r="2.2" fill="#111"/>
      <ellipse cx="32" cy="34" rx="20" ry="16" fill="#22c55e" stroke="#14532d" stroke-width="2.8"/>
      <path d="M22 33 Q32 41 42 33" fill="none" stroke="#14532d" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="32" cy="47" r="13" fill="#facc15" stroke="#78350f" stroke-width="2.6"/>
      <text x="32" y="51" text-anchor="middle" font-size="11" font-weight="900" fill="#7c2d12">EXP</text>
    </svg>`;
  }

  function unitElementIcon(uid) {
    const map = {
      marine: { bg: "#22c55e", ico: "🍃" },
      shield: { bg: "#0ea5e9", ico: "💧" },
      sniper: { bg: "#22c55e", ico: "🍃" },
      rpg:    { bg: "#ef4444", ico: "🔥" },
      commander: { bg: "#eab308", ico: "☀️" },
      ghost:  { bg: "#9333ea", ico: "🌙" },
      mech:   { bg: "#0ea5e9", ico: "💧" }
    };
    return map[uid] || { bg: "#0ea5e9", ico: "💧" };
  }

  // ==================== CSS หน้าอัพเกรดทีม (ตรงตามภาพอ้างอิง) ====================
  const style = document.createElement("style");
  style.textContent = `
    #screen-team-up {
      display: none; position: fixed; inset: 0; z-index: 65;
      flex-direction: column; overflow: hidden;
      background: #472512; color: #fff;
    }
    #screen-team-up.show { display: flex; }

    /* โซนด้านบน: กำแพงอิฐสีครีมทอง */
    .tu-wall {
      position: relative; flex: 1; min-height: 0;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 6px 12px 8px;
      background-color: #e4c58f;
      background-image:
        linear-gradient(180deg, rgba(255,244,218,0.55) 0%, rgba(196,154,96,0.35) 100%),
        repeating-linear-gradient(0deg, rgba(120,76,34,0.16) 0 2px, transparent 2px 34px),
        repeating-linear-gradient(90deg, rgba(120,76,34,0.12) 0 2px, transparent 2px 72px);
      border-bottom: 4px solid #6e4120;
    }

    /* แถวบนสุด: ปุ่มย้อนกลับ + ทีม + เปลี่ยนสล็อต + เพชร/เหรียญ */
    .tu-top {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .tu-top-l { display: flex; align-items: center; gap: 8px; }
    .tu-back {
      width: 34px; height: 34px; border-radius: 50%; cursor: pointer;
      background: linear-gradient(180deg, #fef08a, #eab308);
      border: 2.5px solid #2b1506; color: #1c0f06;
      font-size: 18px; font-weight: 900; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 0 #2b1506;
    }
    .tu-back:active { transform: scale(0.92); }
    .tu-title {
      font-size: 22px; font-weight: 900; color: #38bdf8;
      text-shadow: -2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #0f172a;
    }
    .tu-swap-tip {
      background: #4b2d1b; border: 2px solid #2a1509; border-radius: 10px;
      padding: 4px 10px; font-size: 11px; font-weight: 900; color: #fef3c7; cursor: pointer;
      box-shadow: 0 2px 0 #2a1509;
    }
    .tu-swap-tip.on { background: #dc2626; border-color: #fef08a; }

    .tu-top-r { display: flex; align-items: center; gap: 7px; }
    .tu-res {
      position: relative; display: flex; align-items: center; gap: 5px;
      background: rgba(18, 22, 32, 0.88); border: 2px solid #475569; border-radius: 99px;
      padding: 2px 4px 2px 7px; height: 28px; font-size: 12px; font-weight: 900; cursor: pointer;
    }
    .tu-promo {
      position: absolute; bottom: -12px; left: 4px;
      background: #dc2626; border: 1.5px solid #fff; border-radius: 99px;
      padding: 0 6px; font-size: 8px; font-weight: 900; white-space: nowrap;
    }
    .tu-drop-blue {
      width: 34px; height: 30px; border-radius: 9px; cursor: pointer;
      background: linear-gradient(180deg, #38bdf8, #0284c7);
      border: 2.5px solid #0c4a6e; color: #fff; font-size: 14px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
    }

    /* แถวที่ 2: ดาว A/B + แต้ม P + ไอคอนป้อม + กลุ่ม + เลือกทีม 1 */
    .tu-subbar {
      display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: nowrap;
      margin-top: 2px;
    }
    .tu-ab-btn {
      width: 38px; height: 34px; border-radius: 10px; cursor: pointer;
      background: linear-gradient(180deg, #fde047, #ca8a04);
      border: 2.5px solid #451a03; color: #451a03; font-size: 15px; font-weight: 900;
      box-shadow: 0 2px 0 #451a03; flex-shrink: 0;
    }
    .tu-buff-pill {
      display: flex; align-items: center; gap: 10px;
      background: rgba(94, 56, 28, 0.86); border: 2px solid #593317;
      border-radius: 99px; padding: 3px 12px; font-size: 11.5px; font-weight: 900; color: #fef3c7;
      cursor: pointer;
    }
    .tu-b-item { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .tu-bang {
      width: 15px; height: 15px; border-radius: 50%; background: #dc2626; color: #fff;
      font-size: 10px; display: inline-flex; align-items: center; justify-content: center;
    }
    .tu-grp-btn {
      background: linear-gradient(180deg, #9a6539, #6b3f1d);
      border: 2px solid #3f210b; border-radius: 9px; padding: 5px 14px;
      color: #fff; font-size: 11.5px; font-weight: 900; cursor: pointer;
    }
    .tu-team-sel {
      background: linear-gradient(180deg, #fff5dc, #e7d0a3);
      border: 2px solid #8a5c32; border-radius: 9px; padding: 4px 10px;
      color: #4a2a11; font-size: 11.5px; font-weight: 900; cursor: pointer;
    }

    /* แถวแท่นยืน 6 แท่น (ป้อมจรวดซ้ายสุด + ทหาร 5 แท่น) */
    .tu-ped-stage {
      display: flex; align-items: flex-end; justify-content: space-around; gap: 4px;
      padding: 4px 2px 0; flex: 1;
    }
    .tu-ped {
      position: relative; flex: 1; max-width: 118px;
      display: flex; flex-direction: column; align-items: center; cursor: pointer;
      transition: transform 0.12s;
    }
    .tu-ped.selected { transform: translateY(-4px); }
    .tu-ped.selected .tu-disc { box-shadow: 0 0 0 3px #fde047, 0 0 16px #facc15, 0 5px 0 #1e293b !important; }
    .tu-hero {
      height: 66px; margin-bottom: -14px; z-index: 3;
      display: flex; align-items: flex-end; justify-content: center;
      animation: charIdle 1.4s ease-in-out infinite;
    }
    .tu-el-orb {
      position: absolute; left: 4px; bottom: 38px; z-index: 5;
      width: 20px; height: 20px; border-radius: 50%; border: 2px solid #fff;
      display: flex; align-items: center; justify-content: center; font-size: 11px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.45);
    }
    .tu-disc {
      width: 96px; height: 30px; border-radius: 50%; z-index: 2;
      display: flex; align-items: flex-end; justify-content: center; padding-bottom: 1px;
      border: 2.5px solid #2b1506;
    }
    .tu-disc.turret {
      background: radial-gradient(ellipse at 50% 35%, #f8fafc 0%, #cbd5e1 52%, #64748b 100%);
      box-shadow: inset 0 -4px 0 #94a3b8, 0 5px 0 #334155, 0 7px 10px rgba(0,0,0,0.35);
    }
    .tu-disc.normal {
      background: radial-gradient(ellipse at 50% 35%, #fde047 0%, #ca8a04 55%, #713f12 100%);
      box-shadow: inset 0 -4px 0 #7e22ce, 0 5px 0 #451a03;
    }
    .tu-disc.ultra {
      background: radial-gradient(ellipse at 50% 35%, #67e8f9 0%, #0284c7 55%, #1e3a8a 100%);
      box-shadow: inset 0 -4px 0 #a855f7, 0 5px 0 #172554;
    }
    .tu-disc.hyper {
      background: radial-gradient(ellipse at 50% 35%, #f9a8d4 0%, #db2777 55%, #701a75 100%);
      box-shadow: inset 0 -4px 0 #facc15, 0 5px 0 #4a044e;
    }
    .tu-disc-stars {
      font-size: 10px; color: #fde047; letter-spacing: -1px;
      text-shadow: 0 1.5px 0 #000;
    }
    .tu-cost {
      margin-top: 3px; font-size: 11px; font-weight: 900; color: #451a03;
      display: inline-flex; align-items: center; gap: 2px;
      text-shadow: 0 1px 0 rgba(255,255,255,0.65);
    }
    .tu-turret-tag {
      margin-top: 3px; font-size: 10px; font-weight: 900; color: #fff;
      background: #b91c1c; border: 1.5px solid #fde047; border-radius: 99px; padding: 0 7px;
    }

    /* คานไม้คั่นกลาง */
    .tu-midbar {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      background: linear-gradient(180deg, #b88450 0%, #875529 100%);
      border-bottom: 3px solid #3a1d0b; padding: 4px 10px;
    }
    .tu-mid-l, .tu-mid-r { display: flex; align-items: center; gap: 6px; }
    .tu-count-pill {
      background: rgba(58, 29, 11, 0.72); border-radius: 99px; padding: 3px 10px;
      font-size: 11px; font-weight: 900; color: #fef3c7;
    }
    .tu-wood-btn {
      background: linear-gradient(180deg, #8b542b, #5a3114);
      border: 2px solid #341807; border-radius: 8px; padding: 3px 10px;
      color: #fff; font-size: 11px; font-weight: 900; cursor: pointer;
    }
    .tu-wood-btn.skin { background: linear-gradient(180deg, #9a4a1c, #5c260a); border-color: #fde047; color: #fef08a; }
    .tu-wood-btn.sell { background: linear-gradient(180deg, #c2410c, #7c2d12); }
    .tu-wood-btn.sell.on { background: #ef4444; border-color: #fff; }

    /* ถาดการ์ดด้านล่าง (เลื่อนแนวนอน) */
    .tu-tray {
      height: 122px; background: linear-gradient(180deg, #4b2814, #2f170a);
      padding: 8px 10px; display: flex; align-items: center; gap: 9px;
      overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch;
      touch-action: pan-x;
    }
    .tu-card {
      position: relative; flex: 0 0 156px; height: 102px; border-radius: 13px;
      padding: 6px 8px; cursor: pointer;
      display: flex; flex-direction: column; justify-content: space-between;
      border: 2.5px solid #14532d;
      box-shadow: inset 0 2px 0 rgba(255,255,255,0.28), 0 4px 0 rgba(0,0,0,0.45);
    }
    .tu-card:active { transform: scale(0.95); }
    .tu-card.exp-card {
      background: linear-gradient(180deg, #34a853 0%, #1e7e34 100%);
      border-color: #0d471d;
    }
    .tu-card.unit-card {
      background: linear-gradient(180deg, #2563eb 0%, #1e3a8a 100%);
      border-color: #0f172a;
    }
    .tu-card.in-team { border-color: #facc15; box-shadow: 0 0 10px rgba(250,204,21,0.5), 0 4px 0 #1e293b; }
    .tu-card-top { display: flex; justify-content: space-between; align-items: center; }
    .tu-c-stars { font-size: 11px; color: #fde047; text-shadow: 0 1.5px 0 #451a03; letter-spacing: -1px; }
    .tu-c-info {
      width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.55);
      background: rgba(0,0,0,0.35); color: #fff; font-size: 11px; font-weight: 900;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .tu-card-mid { display: flex; align-items: center; gap: 6px; }
    .tu-c-ico {
      width: 54px; height: 54px; border-radius: 10px;
      background: rgba(0,0,0,0.25); border: 1.5px solid rgba(255,255,255,0.25);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .tu-c-txt { flex: 1; font-size: 11.5px; font-weight: 900; line-height: 1.25; }
    .tu-c-sub { font-size: 10px; color: #fef08a; margin-top: 2px; }
    .tu-team-tag {
      position: absolute; bottom: 5px; right: 7px;
      background: #facc15; color: #451a03; border-radius: 99px;
      padding: 0 6px; font-size: 9px; font-weight: 900;
    }

    #tu-toast {
      position: fixed; left: 50%; top: 48px; transform: translateX(-50%); z-index: 95;
      background: rgba(15,23,42,0.92); border: 2px solid #facc15; color: #fef08a;
      padding: 5px 14px; border-radius: 99px; font-size: 12px; font-weight: 900;
      opacity: 0; pointer-events: none; transition: opacity 0.18s; white-space: nowrap;
    }
    #tu-toast.show { opacity: 1; }

    /* Compact Mobile Landscape (iPhone Safari) */
    @media (max-height: 450px) {
      .tu-wall { padding: 4px 8px 4px; }
      .tu-back { width: 28px; height: 28px; font-size: 15px; }
      .tu-title { font-size: 17px; }
      .tu-swap-tip { padding: 2px 8px; font-size: 9.5px; }
      .tu-res { height: 24px; font-size: 10.5px; }
      .tu-promo { bottom: -10px; font-size: 7.5px; }
      .tu-drop-blue { width: 28px; height: 24px; font-size: 12px; }
      .tu-subbar { gap: 5px; }
      .tu-ab-btn { width: 32px; height: 26px; font-size: 13px; }
      .tu-buff-pill { padding: 2px 8px; gap: 6px; font-size: 10px; }
      .tu-grp-btn, .tu-team-sel { padding: 2px 8px; font-size: 10px; }
      .tu-hero { height: 52px; margin-bottom: -11px; }
      .tu-disc { width: 78px; height: 23px; }
      .tu-el-orb { width: 17px; height: 17px; bottom: 28px; font-size: 9px; }
      .tu-cost, .tu-turret-tag { font-size: 9.5px; margin-top: 2px; }
      .tu-midbar { padding: 3px 8px; }
      .tu-count-pill, .tu-wood-btn { font-size: 9.5px; padding: 2px 7px; }
      .tu-tray { height: 96px; padding: 5px 8px; gap: 7px; }
      .tu-card { flex: 0 0 134px; height: 82px; padding: 4px 6px; }
      .tu-c-ico { width: 44px; height: 44px; }
      .tu-c-txt { font-size: 10px; }
      .tu-c-sub { font-size: 9px; }
    }
  `;
  document.head.appendChild(style);

  // สร้างหน้าจอ Team & Upgrade
  const scr = document.createElement("div");
  scr.id = "screen-team-up";
  scr.innerHTML = `
    <div class="tu-wall">
      <div class="tu-top">
        <div class="tu-top-l">
          <button class="tu-back" id="tu-back-btn">←</button>
          <span class="tu-title">ทีม</span>
          <button class="tu-swap-tip" id="tu-swap-btn">เปลี่ยนสล็อต</button>
        </div>
        <div class="tu-top-r">
          <div class="tu-res" onclick="openModal('gacha')">
            <span>💎</span><span id="tu-gems">60</span><span class="r-plus">+</span>
            <span class="tu-promo">โปรโมชั่น</span>
          </div>
          <div class="tu-res" id="tu-coin-pill">
            <span>🪙</span><span id="tu-coins">800</span><span class="r-plus">+</span>
          </div>
          <button class="tu-drop-blue" id="tu-turret-quick">▼</button>
        </div>
      </div>

      <div class="tu-subbar">
        <button class="tu-ab-btn" id="tu-ab-btn">★ A</button>
        <div class="tu-buff-pill" id="tu-buff-pill">
          <span class="tu-b-item"><span class="ub-p-dot" style="background:#22c55e;color:#fff;width:15px;height:15px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9px">P</span> <span id="tu-p-txt">25 (12%)</span> <span class="tu-bang">!</span></span>
          <span class="tu-b-item">🚀 <span id="tu-tr-lv">Lv.1</span> <span class="tu-bang">!</span></span>
          <span class="tu-b-item"><span style="color:#facc15">G</span> <span id="tu-g-txt">1/1</span> <span class="tu-bang">!</span></span>
        </div>
        <button class="tu-grp-btn" id="tu-grp-btn">กลุ่ม</button>
        <select class="tu-team-sel" id="tu-team-sel">
          <option value="0">ทีม 1</option>
          <option value="1">ทีม 2</option>
          <option value="2">ทีม 3</option>
        </select>
      </div>

      <div class="tu-ped-stage" id="tu-ped-stage"></div>
    </div>

    <div class="tu-midbar">
      <div class="tu-mid-l">
        <div class="tu-count-pill" id="tu-count-txt">รวม 10/2000</div>
        <button class="tu-wood-btn skin" id="tu-skin-btn">สกินป้อมปราการ</button>
      </div>
      <div class="tu-mid-r">
        <button class="tu-wood-btn" id="tu-sort-btn">จัดเรียง ▼</button>
        <button class="tu-wood-btn" id="tu-filter-btn">ฟิลเตอร์: ทั้งหมด</button>
        <button class="tu-wood-btn sell" id="tu-sell-btn">ขาย</button>
      </div>
    </div>

    <div class="tu-tray" id="tu-tray"></div>
  `;
  document.body.appendChild(scr);

  const toastEl = document.createElement("div");
  toastEl.id = "tu-toast";
  document.body.appendChild(toastEl);

  let selectedSlot = 0; // แท่นทหาร 0..4 ที่กำลังเลือกอยู่
  let swapMode = false;
  let sellMode = false;
  let filterMode = "all"; // "all" | "exp" | "units"
  let sortMode = "lv";    // "lv" | "stars" | "cost"
  let toastTimer = null;

  function showTuToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
  }

  function closeTeamUpgrade() {
    SFX.click();
    sellMode = false;
    swapMode = false;
    scr.classList.remove("show");
    renderLobby();
  }

  window.openTeamUpgrade = function () {
    ensureTeamData();
    SFX.click();
    sellMode = false;
    swapMode = false;
    renderTeamUpgrade();
    scr.classList.add("show");
  };

  function renderTeamUpgrade() {
    ensureTeamData();
    const sk = getTurretSkin();

    document.getElementById("tu-gems").textContent = S.gems;
    document.getElementById("tu-coins").textContent = S.coins;
    document.getElementById("tu-ab-btn").textContent = "★ " + S.activeAB;
    document.getElementById("tu-team-sel").value = String(S.activeTeamSet);
    document.getElementById("tu-tr-lv").textContent = "Lv." + S.turretLv;
    document.getElementById("tu-swap-btn").classList.toggle("on", swapMode);
    document.getElementById("tu-sell-btn").classList.toggle("on", sellMode);

    // คำนวณแต้ม P รวมทั้งทีม
    let totalP = 0;
    S.team.forEach(uid => {
      if (uid && UNITS[uid]) {
        const u = getUnitStats(uid);
        totalP += 5 + (u.plus || 0) * 2 + (u.evo || 0) * 10 + u.lv;
      }
    });
    const bonusPct = Math.min(100, Math.round(totalP * 0.4));
    document.getElementById("tu-p-txt").textContent = `${totalP} (${bonusPct}%)`;

    const totalItems = Object.keys(S.owned).length + S.expCards.length;
    document.getElementById("tu-count-txt").textContent = `รวม ${totalItems}/2000`;

    const filterLabel = { all: "ทั้งหมด", exp: "การ์ด EXP", units: "ทหาร" };
    document.getElementById("tu-filter-btn").textContent = "ฟิลเตอร์: " + filterLabel[filterMode];

    // ===== วาดแท่นทั้ง 6 แท่น (ซ้ายสุด = ป้อมยิงจรวดเริ่มต้น + 5 แท่นทหาร) =====
    const stage = document.getElementById("tu-ped-stage");
    stage.innerHTML = "";

    // แท่น 0: ป้อมยิงจรวดเริ่มต้น
    const tPed = document.createElement("div");
    tPed.className = "tu-ped";
    tPed.innerHTML = `
      <div class="tu-hero">${turretSVG(S.turretSkin, 68)}</div>
      <div class="tu-disc turret"></div>
      <div class="tu-turret-tag">🚀 ป้อม Lv.${S.turretLv}</div>
    `;
    tPed.onclick = () => openTurretModal();
    stage.appendChild(tPed);

    // แท่น 1-5: ทหารในทีม
    S.team.forEach((uid, idx) => {
      const ped = document.createElement("div");
      ped.className = "tu-ped" + (idx === selectedSlot ? " selected" : "");
      if (uid && UNITS[uid]) {
        const u = getUnitStats(uid);
        const el = unitElementIcon(uid);
        const tierCls = u.evo === 2 ? "hyper" : u.evo === 1 ? "ultra" : "normal";
        ped.innerHTML = `
          <div class="tu-hero" style="animation-delay:${idx * 0.14}s">${charSVG(u, 60)}</div>
          <div class="tu-el-orb" style="background:${el.bg}">${el.ico}</div>
          <div class="tu-disc ${tierCls}"><span class="tu-disc-stars">${"★".repeat(Math.min(5, u.stars))}</span></div>
          <div class="tu-cost">💎 ${u.cost}</div>
        `;
        ped.onclick = () => {
          SFX.click();
          if (swapMode) {
            if (selectedSlot !== idx) {
              const tmp = S.team[selectedSlot];
              S.team[selectedSlot] = S.team[idx];
              S.team[idx] = tmp;
              S.teamSets[S.activeTeamSet] = [...S.team];
              saveData();
              showTuToast(`สลับแท่น ${selectedSlot + 1} ↔ ${idx + 1} แล้ว`);
            }
            selectedSlot = idx;
            swapMode = false;
            renderTeamUpgrade();
          } else if (selectedSlot === idx && typeof openUnitBook === "function") {
            openUnitBook(uid, idx);
          } else {
            selectedSlot = idx;
            renderTeamUpgrade();
            showTuToast(`เลือก ${u.name} (แตะซ้ำเพื่อเปิดสมุด หรือแตะการ์ดเขียวเพิ่ม EXP)`);
          }
        };
      } else {
        ped.innerHTML = `
          <div class="tu-hero" style="opacity:0.4;font-size:22px">+</div>
          <div class="tu-disc normal"></div>
          <div class="tu-cost">ว่าง</div>
        `;
        ped.onclick = () => { selectedSlot = idx; renderTeamUpgrade(); showTuToast(`เลือกแท่น ${idx + 1} — แตะทหารด้านล่างเพื่อใส่ทีม`); };
      }
      stage.appendChild(ped);
    });

    // ===== วาดถาดการ์ดด้านล่าง (การ์ด EXP สีเขียว + การ์ดทหารทั้งหมด) =====
    const tray = document.getElementById("tu-tray");
    tray.innerHTML = "";

    // 1. การ์ด ลีโอนาร์ดทหาร (เพิ่ม EXP !) สีเขียวเหมือนในภาพ
    if (filterMode === "all" || filterMode === "exp") {
      S.expCards.forEach((ec, cIdx) => {
        const card = document.createElement("div");
        card.className = "tu-card exp-card";
        card.innerHTML = `
          <div class="tu-card-top">
            <span class="tu-c-stars">${"★".repeat(ec.stars)}</span>
            <button class="tu-c-info">i</button>
          </div>
          <div class="tu-card-mid">
            <div class="tu-c-ico">${expTrainerSVG(46)}</div>
            <div class="tu-c-txt">
              <div>${ec.name}</div>
              <div class="tu-c-sub">${sellMode ? `ขาย +${ec.sell}🪙` : `เพิ่ม EXP ! (+${ec.lvGain} Lv)`}</div>
            </div>
          </div>
        `;
        card.querySelector(".tu-c-info").onclick = e => {
          e.stopPropagation();
          showTuToast(`การ์ดฝึกพิเศษ: ใช้เพิ่มเลเวล +${ec.lvGain} ให้ทหารบนแท่นที่เลือกฟรี!`);
        };
        card.onclick = () => {
          if (sellMode) {
            S.coins += ec.sell;
            S.expCards.splice(cIdx, 1);
            SFX.win(); saveData(); renderTeamUpgrade();
            showTuToast(`ขายการ์ดลีโอนาร์ดได้ 🪙 +${ec.sell}!`);
            return;
          }
          const targetUid = S.team[selectedSlot];
          if (!targetUid || !UNITS[targetUid]) {
            showTuToast("แตะเลือกทหารบนแท่นก่อนใช้การ์ด EXP!");
            return;
          }
          S.owned[targetUid] = (S.owned[targetUid] || 1) + ec.lvGain;
          S.expCards.splice(cIdx, 1);
          SFX.win(); saveData(); renderTeamUpgrade();
          showTuToast(`⬆️ ${UNITS[targetUid].name} อัปเป็น Lv.${S.owned[targetUid]}!`);
        };
        tray.appendChild(card);
      });
    }

    // 2. การ์ดทหารทั้งหมดในคลัง
    if (filterMode === "all" || filterMode === "units") {
      const ownedList = Object.keys(S.owned).map(id => getUnitStats(id));
      ownedList.sort((a, b) => sortMode === "stars" ? b.stars - a.stars : sortMode === "cost" ? a.cost - b.cost : b.lv - a.lv);

      ownedList.forEach(u => {
        const inIdx = S.team.indexOf(u.id);
        const card = document.createElement("div");
        card.className = "tu-card unit-card" + (inIdx >= 0 ? " in-team" : "");
        card.innerHTML = `
          <div class="tu-card-top">
            <span class="tu-c-stars">${"★".repeat(Math.min(5, u.stars))}</span>
            <button class="tu-c-info">i</button>
          </div>
          <div class="tu-card-mid">
            <div class="tu-c-ico">${charSVG(u, 46)}</div>
            <div class="tu-c-txt">
              <div>${u.name}</div>
              <div class="tu-c-sub">Lv.${u.lv} | 💎${u.cost}</div>
            </div>
          </div>
          ${inIdx >= 0 ? `<span class="tu-team-tag">แท่น ${inIdx + 1}</span>` : ""}
        `;
        card.querySelector(".tu-c-info").onclick = e => {
          e.stopPropagation();
          if (typeof openUnitBook === "function") openUnitBook(u.id, inIdx);
        };
        card.onclick = () => {
          SFX.click();
          if (sellMode) { showTuToast("ไม่สามารถขายทหารหลักได้ (ขายได้เฉพาะการ์ด EXP)"); return; }
          if (inIdx >= 0) {
            selectedSlot = inIdx;
            renderTeamUpgrade();
            if (typeof openUnitBook === "function") openUnitBook(u.id, inIdx);
          } else {
            S.team[selectedSlot] = u.id;
            S.teamSets[S.activeTeamSet] = [...S.team];
            saveData(); renderTeamUpgrade();
            showTuToast(`ใส่ ${u.name} ลงแท่น ${selectedSlot + 1} แล้ว!`);
          }
        };
        tray.appendChild(card);
      });
    }
  }

  // ==================== หน้าต่างอัปเกรดป้อมยิงจรวด & สกินป้อมปราการ ====================
  function openTurretModal() {
    SFX.click();
    const title = document.getElementById("modal-title");
    const body = document.getElementById("modal-body");
    const sk = getTurretSkin();
    const turretCost = S.turretLv * 250;
    const towerCost = S.upgTower * 200;
    const minCost = S.upgMin * 220;
    const missileDmg = Math.round((150 + S.turretLv * 45) * sk.dmgMult);

    title.textContent = "🚀 ป้อมยิงจรวด & สกินป้อมปราการ";
    body.innerHTML = `
      <div class="card-row" style="border-color:#facc15;background:rgba(250,204,21,0.12)">
        <div>${turretSVG(S.turretSkin, 64)}</div>
        <div class="card-info">
          <b>${sk.name} (Lv.${S.turretLv})</b><br>
          ยิงจรวด ${sk.rockets} ลูก | ดาเมจลูกละ ~${missileDmg}<br>
          <span style="color:#7dd3fc">กดปุ่ม 🚀 ในสนามรบเพื่อสั่งป้อมยิงจรวด!</span>
        </div>
        <button class="btn-gold" id="tm-up-turret">อัปป้อม (${turretCost}🪙)</button>
      </div>

      <div class="card-row">
        <div class="card-info"><b>🏰 เลือดป้อมฐานทัพ (Lv.${S.upgTower})</b><br>HP ป้อม: ${1000 + S.upgTower * 250}</div>
        <button class="btn-gold" id="tm-up-tower">อัปเกรด (${towerCost}🪙)</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>💎 ความเร็วผลิตแร่ (Lv.${S.upgMin})</b><br>ผลิตแร่ไวขึ้น +${S.upgMin * 12}%</div>
        <button class="btn-gold" id="tm-up-min">อัปเกรด (${minCost}🪙)</button>
      </div>

      <div style="font-size:12px;font-weight:900;color:#fde047;margin-top:4px">🎨 เลือกสกินป้อมยิงจรวด</div>
      ${Object.values(TURRET_SKINS).map(s => {
        const owned = !!S.ownedSkins[s.id];
        const eq = S.turretSkin === s.id;
        return `
          <div class="card-row">
            <div>${turretSVG(s.id, 48)}</div>
            <div class="card-info"><b>${s.name}</b><br>${s.desc}</div>
            <button class="${eq ? "btn-blue" : "btn-gold"}" data-skin="${s.id}">
              ${eq ? "ใช้อยู่ ✓" : owned ? "เลือกใช้" : `ซื้อ ${s.cost}🪙`}
            </button>
          </div>`;
      }).join("")}
    `;

    document.getElementById("tm-up-turret").onclick = () => {
      if (S.coins < turretCost) { showTuToast("เหรียญไม่พอ!"); return; }
      S.coins -= turretCost; S.turretLv++;
      SFX.win(); saveData(); renderTeamUpgrade(); openTurretModal();
      showTuToast(`🚀 อัปเกรดป้อมยิงจรวดเป็น Lv.${S.turretLv}!`);
    };
    document.getElementById("tm-up-tower").onclick = () => {
      if (S.coins < towerCost) { showTuToast("เหรียญไม่พอ!"); return; }
      S.coins -= towerCost; S.upgTower++;
      SFX.win(); saveData(); renderTeamUpgrade(); openTurretModal();
    };
    document.getElementById("tm-up-min").onclick = () => {
      if (S.coins < minCost) { showTuToast("เหรียญไม่พอ!"); return; }
      S.coins -= minCost; S.upgMin++;
      SFX.win(); saveData(); renderTeamUpgrade(); openTurretModal();
    };
    body.querySelectorAll("[data-skin]").forEach(btn => {
      btn.onclick = () => {
        const s = TURRET_SKINS[btn.dataset.skin];
        if (!S.ownedSkins[s.id]) {
          if (S.coins < s.cost) { showTuToast("เหรียญไม่พอซื้อสกินนี้!"); return; }
          S.coins -= s.cost; S.ownedSkins[s.id] = true;
        }
        S.turretSkin = s.id;
        SFX.win(); saveData(); renderTeamUpgrade(); openTurretModal();
        showTuToast(`เปลี่ยนเป็น ${s.name} แล้ว!`);
      };
    });

    document.getElementById("modal-bg").classList.add("show");
  }

  // ผูกปุ่มควบคุมทั้งหมดบนหน้าจออัพเกรดทีม
  document.getElementById("tu-back-btn").onclick = closeTeamUpgrade;
  document.getElementById("tu-skin-btn").onclick = openTurretModal;
  document.getElementById("tu-turret-quick").onclick = openTurretModal;
  document.getElementById("tu-buff-pill").onclick = openTurretModal;
  document.getElementById("tu-coin-pill").onclick = openTurretModal;

  document.getElementById("tu-swap-btn").onclick = () => {
    SFX.click();
    swapMode = !swapMode;
    renderTeamUpgrade();
    showTuToast(swapMode ? "โหมดสลับตำแหน่ง: แตะอีกแท่นเพื่อสลับกับแท่นที่เลือก" : "ปิดโหมดสลับตำแหน่ง");
  };

  document.getElementById("tu-ab-btn").onclick = () => {
    SFX.click();
    S.activeAB = S.activeAB === "A" ? "B" : "A";
    saveData(); renderTeamUpgrade();
    showTuToast(`สลับเป็นชุดทีม ${S.activeAB} แล้ว`);
  };

  document.getElementById("tu-team-sel").onchange = e => {
    SFX.click();
    S.teamSets[S.activeTeamSet] = [...S.team];
    S.activeTeamSet = Number(e.target.value);
    S.team = [...(S.teamSets[S.activeTeamSet] || S.team)];
    saveData(); renderTeamUpgrade();
    showTuToast(`เปลี่ยนเป็น ทีม ${S.activeTeamSet + 1}`);
  };

  document.getElementById("tu-grp-btn").onclick = () => {
    SFX.click();
    showTuToast("โบนัสกลุ่มทหาร: จัดครบ 5 นาย พลังโจมตีรวม +10%!");
  };

  document.getElementById("tu-sort-btn").onclick = () => {
    SFX.click();
    sortMode = sortMode === "lv" ? "stars" : sortMode === "stars" ? "cost" : "lv";
    const lbl = { lv: "เลเวล", stars: "ดาว", cost: "ค่าแร่" };
    document.getElementById("tu-sort-btn").textContent = "จัดเรียง: " + lbl[sortMode];
    renderTeamUpgrade();
  };

  document.getElementById("tu-filter-btn").onclick = () => {
    SFX.click();
    filterMode = filterMode === "all" ? "exp" : filterMode === "exp" ? "units" : "all";
    renderTeamUpgrade();
  };

  document.getElementById("tu-sell-btn").onclick = () => {
    SFX.click();
    sellMode = !sellMode;
    renderTeamUpgrade();
    showTuToast(sellMode ? "โหมดขาย: แตะการ์ดลีโอนาร์ดสีเขียวเพื่อขายเป็นเหรียญ" : "ออกจากโหมดขาย");
  };

  // ==================== เชื่อมปุ่ม UPGRADE ในหน้าล็อบบี้ให้เปิดหน้านี้เลย ====================
  const origOpenModal = window.openModal;
  window.openModal = function (type, param) {
    if (type === "upgrade") {
      openTeamUpgrade();
      return;
    }
    origOpenModal(type, param);
  };

  // รีเฟรชหน้าทีมอัตโนมัติหลังจากปิดสมุดข้อมูลตัวละคร
  const ubClose = document.getElementById("ub-close-btn");
  if (ubClose) {
    ubClose.addEventListener("click", () => {
      if (scr.classList.contains("show")) setTimeout(renderTeamUpgrade, 60);
    });
  }

  // ==================== อัปเกรดสนามรบ: ตั้งป้อมยิงจรวดบนฐาน MY BASE + ยิงจรวดแบบ LINE Rangers ====================
  let turretRecoil = 0;

  const origDrawTower = drawTower;
  drawTower = function (x, y, c1, c2, label) {
    origDrawTower(x, y, c1, c2, label);
    if (label !== "MY BASE") return;

    // วาดป้อมยิงจรวดเริ่มต้นตั้งอยู่บนยอดป้อมฝั่งผู้เล่น!
    const sk = getTurretSkin();
    const kick = turretRecoil * 10;
    if (turretRecoil > 0) turretRecoil = Math.max(0, turretRecoil - 0.08);

    bCtx.save();
    bCtx.translate(x - kick, y - 108);

    // ฐานเหล็กของป้อมจรวด
    bCtx.fillStyle = "#94a3b8"; bCtx.strokeStyle = "#111"; bCtx.lineWidth = 2.4;
    bCtx.beginPath(); bCtx.roundRect(-24, -4, 48, 12, 4); bCtx.fill(); bCtx.stroke();

    // ตัวป้อมนักบิน
    bCtx.fillStyle = sk.body;
    bCtx.beginPath(); bCtx.arc(-4, -18, 14, 0, Math.PI * 2); bCtx.fill(); bCtx.stroke();
    bCtx.fillStyle = sk.trim;
    bCtx.beginPath(); bCtx.arc(-4, -21, 14, Math.PI, 0); bCtx.closePath(); bCtx.fill(); bCtx.stroke();
    // แว่นตา
    bCtx.fillStyle = "#0f172a"; bCtx.fillRect(-6, -22, 14, 6);
    bCtx.fillStyle = "#38bdf8"; bCtx.fillRect(-3, -21, 9, 3.5);

    // รังจรวด 6 ท่อยิงไปทางขวา
    bCtx.fillStyle = sk.pod;
    bCtx.beginPath(); bCtx.roundRect(8, -32, 24, 24, 4); bCtx.fill(); bCtx.stroke();
    bCtx.fillStyle = sk.glow;
    for (let r = 0; r < 3; r++) {
      bCtx.beginPath(); bCtx.arc(27, -26 + r * 6.5, 2.3, 0, Math.PI * 2); bCtx.fill();
    }
    bCtx.restore();
  };

  // แทนที่ท่ามิสไซล์เดิมด้วย "ฝูงจรวดพุ่งโค้งจากป้อมเริ่มต้น" แบบ LINE Rangers!
  window.fireMissile = function () {
    if (!B.active || B.ended || B.missileCd > 0) return;
    const sk = getTurretSkin();
    B.missileCd = Math.max(6, B.missileMaxCd - sk.cdCut);
    turretRecoil = 1.0;
    SFX.missile();

    const enemies = B.units.filter(u => u.team === 1 && u.hp > 0).sort((a, b) => a.x - b.x);
    const baseDmg = Math.round((150 + S.turretLv * 45) * sk.dmgMult);

    for (let i = 0; i < sk.rockets; i++) {
      const targetEnemy = enemies[i % Math.max(1, enemies.length)];
      const tx = targetEnemy ? targetEnemy.x + (Math.random() - 0.5) * 40 : 420 + i * 130;
      B.fx.push({
        type: "lr_rocket",
        sx: 122, tx: Math.min(B.worldW - 95, tx),
        yOff: (Math.random() - 0.5) * 28,
        arcH: 70 + i * 24,
        dmg: baseDmg,
        color: sk.rocketCol,
        hitDone: false,
        life: 0.65 + i * 0.12,
        maxLife: 0.65 + i * 0.12
      });
    }
  };

  // วาดจรวดพุ่งโค้ง + แรงระเบิดต่อเนื่องในสนามรบ
  const origDrawBattleScene = drawBattleScene;
  drawBattleScene = function () {
    origDrawBattleScene();
    const H = window.innerHeight;
    const laneY = H * 0.64;

    bCtx.save();
    bCtx.translate(-B.camX, 0);
    for (const f of B.fx) {
      if (f.type !== "lr_rocket") continue;
      const p = Math.max(0, Math.min(1, 1 - f.life / f.maxLife));
      const rx = f.sx + (f.tx - f.sx) * p;
      const ry = (laneY - 122) * (1 - p) + (laneY + f.yOff) * p - Math.sin(p * Math.PI) * f.arcH;

      // ควันท้ายจรวด
      bCtx.fillStyle = "rgba(255,255,255,0.55)";
      bCtx.beginPath(); bCtx.arc(rx - 14, ry + 3, 6 * (1 - p * 0.4), 0, Math.PI * 2); bCtx.fill();
      bCtx.fillStyle = f.color;
      bCtx.beginPath(); bCtx.arc(rx - 8, ry + 1, 5, 0, Math.PI * 2); bCtx.fill();

      // ตัวลูกจรวด
      bCtx.fillStyle = "#f8fafc"; bCtx.strokeStyle = "#111"; bCtx.lineWidth = 2;
      bCtx.beginPath(); bCtx.roundRect(rx - 10, ry - 4, 18, 8, 3); bCtx.fill(); bCtx.stroke();
      bCtx.fillStyle = "#ef4444";
      bCtx.beginPath(); bCtx.moveTo(rx + 8, ry - 4); bCtx.lineTo(rx + 16, ry); bCtx.lineTo(rx + 8, ry + 4); bCtx.closePath(); bCtx.fill();

      // ทำดาเมจ + ระเบิดวงกว้างทันทีเมื่อจรวดตกกระทบพื้น
      if (!f.hitDone && p >= 0.92) {
        f.hitDone = true;
        SFX.hit();
        B.units.forEach(u => {
          if (u.team === 1 && Math.abs(u.x - f.tx) <= 95) {
            u.hp -= f.dmg;
            u.x = Math.min(B.worldW - 115, u.x + 55);
            u.hurtT = 0.22;
            addDmgText(u.x, u.yOff - 36, f.dmg, "#fde047");
          }
        });
        if (Math.abs(f.tx - (B.worldW - 95)) < 85) {
          B.enHp = Math.max(0, B.enHp - Math.round(f.dmg * 0.45));
        }
        B.fx.push({ type: "boom", x: f.tx, yOff: f.yOff, color: f.color, r: 58, life: 0.32, maxLife: 0.32 });
      }
    }
    bCtx.restore();
  };

  // แจกการ์ดลีโอนาร์ดทหาร (เพิ่ม EXP !) ฟรี +1 ใบทุกครั้งที่ชนะด่าน
  if (typeof endBattle === "function") {
    const origEndBattle = endBattle;
    endBattle = function (victory) {
      if (victory) {
        ensureTeamData();
        S.expCards.push({ id: "e" + Date.now(), name: "ลีโอนาร์ด", stars: B.stage >= 4 ? 5 : 4, lvGain: B.stage >= 4 ? 2 : 1, sell: 180 });
        saveData();
      }
      origEndBattle(victory);
      if (victory) {
        const rew = document.getElementById("res-rewards");
        if (rew) rew.innerHTML += `<br><span style="color:#4ade80;font-weight:900">+ การ์ดลีโอนาร์ด (เพิ่ม EXP !) x1</span>`;
      }
    };
  }
})();
