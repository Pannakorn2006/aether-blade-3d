// ==================== MY RANGERS 2D - v0.3 CHARACTER DETAIL BOOK + GEAR + EVOLVE ====================
(function () {
  if (typeof UNITS === "undefined" || typeof S === "undefined") return;

  // ข้อมูลธาตุ สายตัวละคร ทักษะ ความสามารถ และประวัติของทหารแต่ละนาย
  const ELEMENTS = {
    water: { name: "น้ำ",  color: "#0ea5e9", aura: "rgba(56,189,248,0.45)", icon: "💧", tip: "ธาตุน้ำ: ชนะทางธาตุไฟ (+30% ดาเมจ)" },
    fire:  { name: "ไฟ",   color: "#ef4444", aura: "rgba(249,115,22,0.45)", icon: "🔥", tip: "ธาตุไฟ: ชนะทางธาตุไม้ (+30% ดาเมจ)" },
    wood:  { name: "ไม้",  color: "#22c55e", aura: "rgba(74,222,128,0.45)", icon: "🍃", tip: "ธาตุไม้: ชนะทางธาตุน้ำ (+30% ดาเมจ)" },
    light: { name: "แสง",  color: "#eab308", aura: "rgba(250,204,21,0.45)", icon: "☀️", tip: "ธาตุแสง: ชนะทางธาตุมืด (+35% ดาเมจ)" },
    dark:  { name: "มืด",  color: "#9333ea", aura: "rgba(168,85,247,0.45)", icon: "🌙", tip: "ธาตุมืด: ชนะทางธาตุแสง (+35% ดาเมจ)" }
  };

  const ROLE_TYPES = {
    agi: { name: "ความว่องไว", icon: "⚡", color: "#38bdf8", tip: "สายความว่องไว: โจมตีและเคลื่อนที่คล่องตัว เติมแนวหน้าไว" },
    str: { name: "พลังชีวิต",  icon: "🛡️", color: "#22c55e", tip: "สายพลังชีวิต: เลือดและพลังป้องกันสูง ยืนชนแนวหน้าได้นาน" },
    int: { name: "พลังโจมตี",  icon: "🎯", color: "#f97316", tip: "สายพลังโจมตี: ยิงไกลและทำดาเมจสกิลรุนแรง" }
  };

  const UNIT_EXT = {
    marine: {
      el: "wood", type: "agi", def: 120,
      story: "ทหารราบจู่โจมรุ่นแรกของหน่วยแนวหน้า เชี่ยวชาญการบุกทะลวงและคุมพื้นที่ด้วยปืนไรเฟิลจู่โจม",
      skills: [
        { name: "ยิงชุดจู่โจม", desc: "ยิงกระสุนรัวใส่เป้าหมาย สร้างความเสียหาย 180% ของพลังโจมตี", icon: "🔫", bg: "#1d4ed8" },
        { name: "ระเบิดแสงแฟลช", desc: "ปลดล็อกขั้นสูงสุด: ทำให้ศัตรูแนวหน้าชะงักและลดพลังป้องกัน", icon: "💥", bg: "#7c3aed" }
      ],
      abilities: [
        { name: "ใจสู้แนวหน้า", desc: "ลดค่าแร่ในการปล่อยตัวลงเล็กน้อยเมื่ออัปเลเวลสูง", icon: "🎖️", bg: "#047857" },
        { name: "เกราะนาโนไฮเปอร์", desc: "ปลดล็อกขั้นไฮเปอร์: ลดดาเมจที่ได้รับลง 20%", icon: "🛡️", bg: "#be185d" }
      ]
    },
    shield: {
      el: "water", type: "str", def: 280,
      story: "หน่วยโล่กันกระสุนผู้ยืนต้านกองทัพต่างดาวแถวหน้าสุด ไม่เคยถอยแม้ศัตรูจะถาโถมเข้ามา",
      skills: [
        { name: "กำแพงโล่เหล็ก", desc: "สร้างเกราะป้องกันและลดความเสียหายรอบตัว 35%", icon: "🛡️", bg: "#0284c7" },
        { name: "กระแทกโล่คลื่นพลัง", desc: "ปลดล็อกขั้นสูงสุด: ผลักศัตรูกระเด็นถอยหลังเป็นกลุ่ม", icon: "🌊", bg: "#2563eb" }
      ],
      abilities: [
        { name: "ต้านแรงกระแทก", desc: "ป้องกันการโดนผลักถอยหลังในสนามรบ", icon: "⚓", bg: "#0f766e" },
        { name: "ฟื้นฟูสนามรบ", desc: "ปลดล็อกขั้นไฮเปอร์: ฟื้นฟู HP ตนเองต่อเนื่อง", icon: "💚", bg: "#15803d" }
      ]
    },
    sniper: {
      el: "wood", type: "int", def: 95,
      story: "พลซุ่มยิงเงาแห่งกองพันเรคอน สามารถเจาะเกราะศัตรูจากระยะไกลก่อนที่ศัตรูจะรู้ตัว",
      skills: [
        { name: "กระสุนเจาะเกราะ", desc: "ยิงเลเซอร์ทะลุแนวหน้า ทำดาเมจ 260% พร้อมโอกาสติดคริ", icon: "🎯", bg: "#dc2626" },
        { name: "ชี้เป้าดาวเทียม", desc: "ปลดล็อกขั้นสูงสุด: เพิ่มความแม่นยำและดาเมจคริติคอลทั้งทีม", icon: "📡", bg: "#0369a1" }
      ],
      abilities: [
        { name: "สายตาเหยี่ยว", desc: "เพิ่มระยะการโจมตีและโอกาสติดคริติคอล +15%", icon: "👁️", bg: "#b45309" },
        { name: "พรางตัวสมบูรณ์", desc: "ปลดล็อกขั้นไฮเปอร์: หลบหลีกการโจมตีระยะไกล", icon: "🌿", bg: "#166534" }
      ]
    },
    rpg: {
      el: "fire", type: "int", def: 135,
      story: "ผู้เชี่ยวชาญอาวุธหนักประจำหมวด เพียงจรวดลูกเดียวก็สามารถกวาดกองทัพสไลม์และแนวรับศัตรูได้ทั้งแถว",
      skills: [
        { name: "หัวรบเพลิงทำลายล้าง", desc: "ยิงจรวดระเบิดวงกว้าง ทำดาเมจ 240% ใส่ศัตรูทั้งหมดในรัศมี", icon: "🚀", bg: "#ea580c" },
        { name: "ปูพรมปืนใหญ่", desc: "ปลดล็อกขั้นสูงสุด: เรียกห่ากระสุนระเบิดต่อเนื่อง 3 นัด", icon: "🔥", bg: "#b91c1c" }
      ],
      abilities: [
        { name: "ดินปืนสูตรพิเศษ", desc: "เพิ่มรัศมีระเบิด AoE กว้างขึ้น", icon: "💣", bg: "#9a3412" },
        { name: "ทำลายป้อมปราการ", desc: "ปลดล็อกขั้นไฮเปอร์: ทำดาเมจใส่ป้อมศัตรูแรงขึ้น 40%", icon: "🏰", bg: "#7f1d1d" }
      ]
    },
    commander: {
      el: "light", type: "agi", def: 210,
      story: "ผู้บัญชาการสูงสุดผู้ถือปืนพลาสมาต้นแบบ คอยสั่งการและปลุกใจทหารทั้งกองทัพให้รุกคืบสู่ประตูมิติ",
      skills: [
        { name: "คำสั่งบุกทะลวง", desc: "เพิ่มพลังโจมตีและความเร็วให้พันธมิตรใกล้เคียง", icon: "⭐", bg: "#ca8a04" },
        { name: "ลำแสงวงโคจร", desc: "ปลดล็อกขั้นสูงสุด: ยิงลำแสงพลาสมาจากอวกาศกวาดทั้งเลน", icon: "⚡", bg: "#7e22ce" }
      ],
      abilities: [
        { name: "รัศมีผู้นำ", desc: "เพิ่มค่าพลังพื้นฐานทุกด้าน +10%", icon: "👑", bg: "#a16207" },
        { name: "ปลุกใจขั้นสุด", desc: "ปลดล็อกขั้นไฮเปอร์: ลดคูลดาวน์การปล่อยตัว 25%", icon: "✨", bg: "#9333ea" }
      ]
    },
    ghost: {
      el: "dark", type: "agi", def: 145,
      story: "หน่วยรบพิเศษลึกลับภายใต้หน้ากากหัวกะโหลก เคลื่อนไหวเร็วราวกับเงาและยิงสังหารเป้าหมายอย่างแม่นยำ",
      skills: [
        { name: "กระสุนเงาต่อเนื่อง", desc: "ยิงรัวความเร็วสูงใส่ศัตรูแนวหลัง", icon: "💀", bg: "#312e81" },
        { name: "หมอกควันล่องหน", desc: "ปลดล็อกขั้นสูงสุด: เพิ่มหลบหลีก 50% ชั่วคราว", icon: "🌫️", bg: "#1e293b" }
      ],
      abilities: [
        { name: "นักล่าเงา", desc: "ความเร็วโจมตีสูงกว่าทหารทั่วไป", icon: "🗡️", bg: "#4c1d95" },
        { name: "เจาะเกราะมืด", desc: "ปลดล็อกขั้นไฮเปอร์: โจมตีทะลุพลังป้องกันศัตรู", icon: "🌙", bg: "#581c87" }
      ]
    },
    mech: {
      el: "water", type: "str", def: 360,
      story: "หุ่นรบจักรกล MK-9 หุ้มเกราะไทเทเนียมผสมพลังงานอวกาศ สร้างขึ้นเพื่อบดขยี้บอสจากต่างมิติ",
      skills: [
        { name: "ปืนใหญ่พลาสมาคู่", desc: "ยิงคลื่นพลังงานกวาดล้างศัตรูข้างหน้า", icon: "🤖", bg: "#0369a1" },
        { name: "โอเวอร์ไดรฟ์", desc: "ปลดล็อกขั้นสูงสุด: อมตะชั่วคราวและเพิ่มพลังโจมตี 2 เท่า", icon: "⚙️", bg: "#0284c7" }
      ],
      abilities: [
        { name: "เกราะไทเทเนียม", desc: "พลังป้องกันสูงสุดในกองทัพ", icon: "🔩", bg: "#334155" },
        { name: "เตาปฏิกรณ์อวกาศ", desc: "ปลดล็อกขั้นไฮเปอร์: ระเบิดพลังเมื่อ HP ต่ำกว่า 30%", icon: "💠", bg: "#1d4ed8" }
      ]
    }
  };

  // คลังอุปกรณ์ 3 ช่อง (อาวุธ / เกราะ / เครื่องประดับ)
  const GEAR_DB = {
    weapon: [
      { id: "w1", name: "ปืนไรเฟิลยุทธวิธี", stars: 4, atk: 24, hp: 0,   def: 0,  cost: 0,   bg: "#1e293b", ico: "🔫" },
      { id: "w2", name: "ลำกล้องสไนเปอร์ทอง", stars: 5, atk: 58, hp: 0,   def: 15, cost: 350, bg: "#78350f", ico: "🎯" },
      { id: "w3", name: "ปืนพลาสมาอวกาศ",    stars: 6, atk: 115,hp: 40,  def: 25, cost: 800, bg: "#4c1d95", ico: "⚡" }
    ],
    armor: [
      { id: "a1", name: "เสื้อเกราะเคฟลาร์",  stars: 4, atk: 0,  hp: 120, def: 45, cost: 0,   bg: "#0f766e", ico: "🦺" },
      { id: "a2", name: "ชุดเกราะนาวิกโยธิน", stars: 5, atk: 10, hp: 280, def: 95, cost: 350, bg: "#1d4ed8", ico: "🛡️" },
      { id: "a3", name: "เกราะไทเทเนียมอวกาศ",stars: 6, atk: 25, hp: 540, def: 180,cost: 800, bg: "#0e7490", ico: "🧥" }
    ],
    acc: [
      { id: "c1", name: "เข็มกลัดเหรียญกล้าหาญ", stars: 4, atk: 12, hp: 60,  def: 30, cost: 0,   bg: "#9d174d", ico: "🏅" },
      { id: "c2", name: "นาฬิกาจับเวลาทหาร",    stars: 5, atk: 28, hp: 140, def: 65, cost: 350, bg: "#b45309", ico: "⌚" },
      { id: "c3", name: "แกนพลังงานอวกาศ",      stars: 6, atk: 65, hp: 300, def: 130,cost: 800, bg: "#6d28d9", ico: "💎" }
    ]
  };

  function ensureMeta(uid) {
    if (!S.unitMeta) S.unitMeta = {};
    if (!S.ownedGears) S.ownedGears = { w1: true, a1: true, c1: true };
    if (!S.unitMeta[uid]) {
      S.unitMeta[uid] = {
        plus: 0,
        evo: 0, // 0 = ปกติ, 1 = อัพเกรดขั้นสูงสุด (Ultra), 2 = เรนเจอร์ขั้นไฮเปอร์ (Hyper)
        locked: false,
        gears: { weapon: "w1", armor: "a1", acc: "c1" },
        gearLv: { weapon: 5, armor: 5, acc: 5 }, // 5 = MAX
        talents: { atk: 0, hp: 0, min: 0 }
      };
    }
    return S.unitMeta[uid];
  }

  function findGear(slot, gid) {
    return (GEAR_DB[slot] || []).find(g => g.id === gid) || GEAR_DB[slot][0];
  }

  function fmtNum(n) {
    if (n >= 100000) return Math.round(n / 1000) + "K";
    if (n >= 10000) return (n / 1000).toFixed(1) + "K";
    return String(Math.round(n));
  }

  function speedLabel(val, isAtk) {
    if (isAtk) {
      if (val <= 0.8) return "เร็วมาก";
      if (val <= 1.05) return "เร็ว";
      if (val <= 1.35) return "ปกติ";
      return "ช้า";
    } else {
      if (val >= 92) return "เร็วมาก";
      if (val >= 78) return "เร็ว";
      if (val >= 65) return "ปกติ";
      return "ช้า";
    }
  }

  // ==================== เชื่อมค่าพลังจากสมุด (Gear + Potential + Evolve + Talent) เข้าโหมดสู้จริง ====================
  const origGetUnitStats = getUnitStats;
  getUnitStats = function (id) {
    const base = origGetUnitStats(id);
    const meta = ensureMeta(id);
    const ext = UNIT_EXT[id] || UNIT_EXT.marine;

    const w = findGear("weapon", meta.gears.weapon);
    const a = findGear("armor",  meta.gears.armor);
    const c = findGear("acc",    meta.gears.acc);
    const wMult = 0.6 + (meta.gearLv.weapon || 1) * 0.12;
    const aMult = 0.6 + (meta.gearLv.armor  || 1) * 0.12;
    const cMult = 0.6 + (meta.gearLv.acc    || 1) * 0.12;

    const gearAtk = Math.round(w.atk * wMult + a.atk * aMult + c.atk * cMult);
    const gearHp  = Math.round(w.hp  * wMult + a.hp  * aMult + c.hp  * cMult);
    const gearDef = Math.round(w.def * wMult + a.def * aMult + c.def * cMult);

    const plusMult = 1 + meta.plus * 0.12;
    const evoMult  = meta.evo === 2 ? 1.75 : meta.evo === 1 ? 1.38 : 1.0;
    const talAtk   = 1 + (meta.talents.atk || 0) * 0.08;
    const talHp    = 1 + (meta.talents.hp  || 0) * 0.10;
    const costCut  = Math.min(30, (meta.talents.min || 0) * 6);

    const finalAtk  = Math.round((base.atk * plusMult * evoMult + gearAtk) * talAtk);
    const finalHp   = Math.round((base.hp  * plusMult * evoMult + gearHp)  * talHp);
    const finalDef  = Math.round((ext.def  * (1 + (base.lv - 1) * 0.12) * plusMult * evoMult) + gearDef);
    const finalCost = Math.max(20, base.cost - costCut);
    const maxLv     = 100 + meta.plus * 5 + meta.evo * 20;

    return {
      ...base,
      hp: finalHp,
      atk: finalAtk,
      def: finalDef,
      cost: finalCost,
      stars: Math.min(8, base.stars + meta.evo),
      maxLv,
      plus: meta.plus,
      evo: meta.evo,
      gearAtk, gearHp, gearDef
    };
  };

  // ==================== สร้าง CSS + HTML ของสมุดข้อมูลตัวละคร 2 หน้า ====================
  const style = document.createElement("style");
  style.textContent = `
    #unit-book-bg {
      display: none; position: fixed; inset: 0; z-index: 80;
      background: rgba(8, 12, 22, 0.72); backdrop-filter: blur(4px);
      align-items: center; justify-content: center; padding: 10px;
    }
    #unit-book-bg.show { display: flex; }

    .ub-wrap {
      position: relative;
      width: min(670px, 88vw);
      height: min(392px, 90vh);
      display: flex; align-items: stretch;
      animation: ubPop 0.18s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    @keyframes ubPop { from{transform:scale(0.9);opacity:0} to{transform:scale(1);opacity:1} }

    .ub-book {
      position: relative; flex: 1; display: flex;
      background: linear-gradient(180deg, #fffaf0 0%, #f7ebd2 100%);
      border: 4px solid #5a3820; border-radius: 16px;
      box-shadow: 0 14px 36px rgba(0,0,0,0.75), inset 0 0 0 3px #e7d3ad;
      overflow: hidden; color: #432818;
    }
    /* สันสมุดตรงกลาง */
    .ub-book::after {
      content: ""; position: absolute; top: 0; bottom: 0; left: 45%;
      width: 24px; transform: translateX(-50%); pointer-events: none;
      background: linear-gradient(90deg, rgba(120,76,40,0) 0%, rgba(120,76,40,0.16) 45%, rgba(90,54,24,0.28) 52%, rgba(120,76,40,0) 100%);
    }

    /* ปุ่มปิดวงกลมสีเหลืองมุมขวาบน */
    .ub-close {
      position: absolute; top: -12px; right: 34px; z-index: 15;
      width: 38px; height: 38px; border-radius: 50%; cursor: pointer;
      background: radial-gradient(circle at 35% 30%, #fef08a, #facc15 62%, #d97706 100%);
      border: 3px solid #2b1506; color: #1c0f06;
      font-size: 20px; font-weight: 900; line-height: 1;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.55);
    }
    .ub-close:active { transform: scale(0.9); }

    /* แท็บคั่นหน้าด้านขวา 3 แท็บ */
    .ub-tabs {
      width: 56px; display: flex; flex-direction: column; gap: 6px;
      padding-top: 34px; margin-left: -4px; z-index: 6;
    }
    .ub-tab {
      height: 58px; border-radius: 0 12px 12px 0; cursor: pointer;
      border: 2.5px solid #1e293b; border-left: none;
      background: linear-gradient(180deg, #4b5563, #27272a);
      color: #e5e7eb; font-size: 10px; font-weight: 900;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      box-shadow: 2px 3px 6px rgba(0,0,0,0.45);
      transition: transform 0.1s;
    }
    .ub-tab .ut-i { font-size: 17px; line-height: 1; }
    .ub-tab.active {
      background: linear-gradient(180deg, #22c55e, #15803d);
      border-color: #14532d; color: #fff; transform: translateX(3px);
    }

    /* ===== หน้าซ้าย ===== */
    .ub-left {
      width: 45%; padding: 10px 14px 10px 12px;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
      position: relative; z-index: 2;
    }
    .ub-stars {
      font-size: 18px; color: #facc15; letter-spacing: -1px; line-height: 1;
      filter: drop-shadow(0 1.5px 0 #713f12);
    }
    .ub-name {
      font-size: 16px; font-weight: 900; color: #3b2314; margin: 1px 0; text-align: center;
    }
    .ub-el-row {
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 900;
    }
    .ub-el-ico {
      width: 20px; height: 20px; border-radius: 50%; display: inline-flex;
      align-items: center; justify-content: center; font-size: 12px;
      border: 1.5px solid #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.35);
    }
    .ub-q {
      width: 17px; height: 17px; border-radius: 50%; border: none; cursor: pointer;
      background: #dc2626; color: #fff; font-size: 10px; font-weight: 900;
      display: inline-flex; align-items: center; justify-content: center;
    }

    .ub-stage {
      position: relative; width: 142px; height: 118px;
      display: flex; align-items: center; justify-content: center;
    }
    .ub-aura {
      position: absolute; width: 126px; height: 92px; border-radius: 50%;
      filter: blur(4px); opacity: 0.9; animation: ubAura 2.4s ease-in-out infinite;
    }
    @keyframes ubAura { 0%,100%{transform:scale(0.95)} 50%{transform:scale(1.06)} }
    .ub-hero-svg { position: relative; z-index: 2; animation: charIdle 1.4s ease-in-out infinite; }
    .ub-evo-tag {
      position: absolute; top: 0; left: 0; z-index: 4;
      padding: 1px 6px; border-radius: 99px; font-size: 9px; font-weight: 900; color: #fff;
      box-shadow: 0 2px 4px rgba(0,0,0,0.35);
    }

    /* แถวอุปกรณ์ 3 ช่อง + ปุ่ม > */
    .ub-gear-row {
      display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%;
    }
    .ub-gslot {
      position: relative; width: 46px; height: 46px; border-radius: 10px; cursor: pointer;
      border: 2.5px solid #292524; color: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      box-shadow: inset 0 2px 0 rgba(255,255,255,0.28), 0 2px 4px rgba(0,0,0,0.3);
    }
    .ub-gslot:active { transform: scale(0.92); }
    .ub-gico { font-size: 21px; line-height: 1; }
    .ub-gstars { font-size: 8px; color: #fde047; letter-spacing: -1px; line-height: 1; margin-top: 1px; }
    .ub-gmax {
      position: absolute; top: -6px; right: -5px;
      background: #9333ea; border: 1.5px solid #fff; border-radius: 99px;
      padding: 0 4px; font-size: 7.5px; font-weight: 900; color: #fff;
    }
    .ub-gnext {
      width: 30px; height: 34px; border-radius: 9px; cursor: pointer;
      background: linear-gradient(180deg, #fde047, #eab308);
      border: 2px solid #713f12; color: #451a03; font-size: 16px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 2px 0 #713f12;
    }

    .ub-left-btns { display: flex; gap: 8px; width: 100%; margin-top: 4px; }
    .ub-btn {
      flex: 1; height: 40px; border-radius: 10px; border: 2px solid rgba(0,0,0,0.35);
      color: #fff; font-size: 12px; font-weight: 900; line-height: 1.05; cursor: pointer;
      text-shadow: 0 1.5px 2px rgba(0,0,0,0.55);
      box-shadow: inset 0 2px 0 rgba(255,255,255,0.35), 0 3px 0 rgba(0,0,0,0.32);
    }
    .ub-btn:active { transform: translateY(2px); }
    .ub-btn.red   { background: linear-gradient(180deg, #ef4444, #b91c1c); }
    .ub-btn.cyan  { background: linear-gradient(180deg, #22d3ee, #0284c7); }
    .ub-btn.slate { background: linear-gradient(180deg, #64748b, #334155); }
    .ub-btn.pink  { background: linear-gradient(180deg, #e879f9, #a21caf); }

    /* ===== หน้าขวา ===== */
    .ub-right {
      width: 55%; padding: 10px 14px 10px 18px;
      display: flex; flex-direction: column; justify-content: space-between;
      position: relative; z-index: 2; overflow: hidden;
    }
    .ub-r-top { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 900; }
    .ub-lv-txt { color: #b91c1c; white-space: nowrap; }
    .ub-lv-txt span { color: #7c2d12; font-size: 11px; }
    .ub-plus {
      background: linear-gradient(180deg, #c026d3, #7e22ce); color: #fff;
      border-radius: 99px; padding: 1px 7px; font-size: 11px; font-weight: 900;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    }
    .ub-exp-pill {
      flex: 1; height: 18px; border-radius: 99px; background: #e8dab8;
      border: 1.5px solid #bfa77a; position: relative; overflow: hidden;
      display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: #3b2314;
    }
    .ub-exp-fill { position: absolute; left: 0; top: 0; bottom: 0; background: #86efac; opacity: 0.7; }
    .ub-exp-pill span { position: relative; z-index: 2; }
    .ub-p-badge {
      background: #92400e; color: #fef08a; border-radius: 99px; padding: 2px 8px;
      font-size: 11px; font-weight: 900; display: inline-flex; align-items: center; gap: 4px;
    }
    .ub-p-dot {
      width: 15px; height: 15px; border-radius: 50%; background: #22c55e; color: #fff;
      display: inline-flex; align-items: center; justify-content: center; font-size: 9px;
    }

    .ub-sub-row { display: flex; align-items: center; gap: 6px; }
    .ub-pill-tan {
      background: #efe2c1; border: 1.5px solid #d4bf92; border-radius: 99px;
      padding: 2px 8px; font-size: 11px; font-weight: 900; color: #5c3a21;
      display: inline-flex; align-items: center; gap: 4px;
    }
    .ub-min-cost { font-size: 13px; font-weight: 900; color: #b91c1c; display: inline-flex; align-items: center; gap: 3px; }
    .ub-detail-btn {
      margin-left: auto; background: #e6d3a7; border: 1.5px solid #b59966; border-radius: 99px;
      padding: 2px 8px; font-size: 10.5px; font-weight: 900; color: #5c3a21; cursor: pointer;
    }

    .ub-stats-3 {
      display: flex; justify-content: space-between; align-items: center;
      border-top: 1px dashed #d6c299; border-bottom: 1px dashed #d6c299;
      padding: 4px 2px; font-size: 13px; font-weight: 900; color: #7c2d12;
    }
    .ub-st-item { display: flex; align-items: center; gap: 4px; }

    .ub-info-box {
      background: #efe2c4; border-radius: 9px; padding: 5px 10px;
      display: flex; flex-direction: column; gap: 3px; font-size: 11px; font-weight: 800; color: #6e4e34;
    }
    .ub-info-line { display: flex; justify-content: space-between; }
    .ub-info-line b { color: #3b2314; }

    .ub-slot-strip {
      background: #efe2c4; border-radius: 9px; padding: 4px 8px;
      display: flex; align-items: center; justify-content: space-between;
      font-size: 11px; font-weight: 800; color: #6e4e34;
    }
    .ub-icons-3 { display: flex; gap: 5px; }
    .ub-sq {
      width: 32px; height: 32px; border-radius: 7px; border: 2px solid #5c3a21;
      display: flex; align-items: center; justify-content: center; font-size: 16px;
      cursor: pointer; position: relative;
    }
    .ub-sq.locked { opacity: 0.42; filter: grayscale(0.5); background: #d6c49e !important; color: #6b543c; }

    .ub-right-btns { display: flex; align-items: center; gap: 6px; }
    .ub-lock-btn {
      width: 34px; height: 34px; border-radius: 50%; cursor: pointer;
      background: #e5d7b8; border: 2px solid #b59d72; font-size: 15px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .ub-lock-btn.on { background: #fde047; border-color: #a16207; }

    /* Sub-pages (Story / Talent / Gear Picker / Details) */
    .ub-subpage { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 2px; }
    .ub-card {
      background: #efe2c4; border: 1.5px solid #d4bf92; border-radius: 10px; padding: 7px 9px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px;
    }
    .ub-card b { color: #3b2314; font-size: 12px; }
    .ub-mini-act {
      padding: 5px 9px; border-radius: 7px; border: 1.5px solid #713f12; cursor: pointer;
      background: linear-gradient(180deg, #fde047, #eab308); color: #451a03;
      font-size: 10.5px; font-weight: 900; white-space: nowrap;
    }
    .ub-mini-act.eq { background: linear-gradient(180deg, #4ade80, #16a34a); border-color: #14532d; color: #fff; }

    #ub-toast {
      position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 25;
      background: rgba(15, 23, 42, 0.92); border: 1.5px solid #facc15; color: #fef08a;
      padding: 5px 12px; border-radius: 99px; font-size: 11px; font-weight: 900;
      opacity: 0; pointer-events: none; transition: opacity 0.18s; white-space: nowrap; max-width: 92%;
      overflow: hidden; text-overflow: ellipsis;
    }
    #ub-toast.show { opacity: 1; }

    /* ปรับขนาดพอดีจอ iPhone แนวนอน ไม่ล้นขอบ */
    @media (max-height: 460px) {
      .ub-wrap { height: min(352px, 92vh); width: min(650px, 90vw); }
      .ub-close { width: 32px; height: 32px; font-size: 16px; top: -8px; right: 32px; }
      .ub-tabs { width: 48px; padding-top: 26px; gap: 4px; }
      .ub-tab { height: 48px; font-size: 9px; }
      .ub-tab .ut-i { font-size: 14px; }
      .ub-left { padding: 7px 10px; }
      .ub-right { padding: 7px 10px 7px 14px; }
      .ub-stars { font-size: 15px; }
      .ub-name { font-size: 14px; }
      .ub-stage { height: 92px; }
      .ub-gslot { width: 40px; height: 40px; }
      .ub-gico { font-size: 18px; }
      .ub-btn { height: 34px; font-size: 11px; }
      .ub-sq { width: 27px; height: 27px; font-size: 14px; }
      .ub-stats-3 { font-size: 12px; padding: 3px 2px; }
      .ub-info-box, .ub-slot-strip { padding: 3px 8px; font-size: 10px; }
      .ub-r-top { font-size: 11.5px; }
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "unit-book-bg";
  overlay.innerHTML = `
    <div class="ub-wrap">
      <button class="ub-close" id="ub-close-btn">✕</button>
      <div class="ub-book">
        <div class="ub-left" id="ub-left"></div>
        <div class="ub-right" id="ub-right"></div>
        <div id="ub-toast"></div>
      </div>
      <div class="ub-tabs">
        <button class="ub-tab active" data-tab="basic"><span class="ut-i">👤</span><span>พื้นฐาน</span></button>
        <button class="ub-tab" data-tab="story"><span class="ut-i">📖</span><span>สตอรี่</span></button>
        <button class="ub-tab" data-tab="talent"><span class="ut-i">👑</span><span>พรสวรรค์</span></button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  let curUid = null;
  let curSlot = -1;
  let curTab = "basic"; // "basic" | "story" | "talent" | "gear" | "detail"
  let curGearSlot = "weapon";
  let toastT = null;

  function showToast(msg) {
    const el = document.getElementById("ub-toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function closeBook() {
    SFX.click();
    overlay.classList.remove("show");
    renderLobby();
  }

  overlay.addEventListener("click", e => { if (e.target === overlay) closeBook(); });
  document.getElementById("ub-close-btn").onclick = closeBook;

  overlay.querySelectorAll(".ub-tab").forEach(btn => {
    btn.onclick = () => {
      SFX.click();
      curTab = btn.dataset.tab;
      renderBook();
    };
  });

  window.openUnitBook = (uid, slotIdx = -1) => {
    if (!uid || !UNITS[uid]) return;
    SFX.click();
    curUid = uid;
    curSlot = slotIdx;
    curTab = "basic";
    renderBook();
    overlay.classList.add("show");
  };

  function renderBook() {
    const u = getUnitStats(curUid);
    const meta = ensureMeta(curUid);
    const ext = UNIT_EXT[curUid] || UNIT_EXT.marine;
    const el = ELEMENTS[ext.el];
    const rt = ROLE_TYPES[ext.type];

    // อัปเดตสถานะปุ่มแท็บด้านขวา
    overlay.querySelectorAll(".ub-tab").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === curTab || (curTab === "detail" && b.dataset.tab === "basic"));
    });

    // ===== RENDER หน้าซ้าย =====
    const wG = findGear("weapon", meta.gears.weapon);
    const aG = findGear("armor",  meta.gears.armor);
    const cG = findGear("acc",    meta.gears.acc);
    const evoBadge = meta.evo === 2
      ? `<div class="ub-evo-tag" style="background:#c026d3">HYPER</div>`
      : meta.evo === 1
      ? `<div class="ub-evo-tag" style="background:#2563eb">ULTRA</div>`
      : "";

    const lvCost = u.lv * 120;
    const plusCost = (meta.plus + 1) * 280;

    document.getElementById("ub-left").innerHTML = `
      <div style="text-align:center">
        <div class="ub-stars">${"★".repeat(u.stars)}</div>
        <div class="ub-name">${u.name}</div>
        <div class="ub-el-row">
          <span class="ub-el-ico" style="background:${el.color}">${el.icon}</span>
          <span>${el.name}</span>
          <button class="ub-q" id="ub-el-q">?</button>
        </div>
      </div>

      <div class="ub-stage">
        ${evoBadge}
        <div class="ub-aura" style="background:radial-gradient(circle, ${el.aura} 0%, transparent 72%)"></div>
        <div class="ub-hero-svg">${charSVG(u, 96)}</div>
      </div>

      <div class="ub-gear-row">
        ${[
          { key: "weapon", g: wG, lv: meta.gearLv.weapon },
          { key: "armor",  g: aG, lv: meta.gearLv.armor  },
          { key: "acc",    g: cG, lv: meta.gearLv.acc    }
        ].map(x => `
          <div class="ub-gslot" data-gslot="${x.key}" style="background:${x.g.bg}">
            <span class="ub-gmax">${x.lv >= 5 ? "MAX" : "Lv." + x.lv}</span>
            <span class="ub-gico">${x.g.ico}</span>
            <span class="ub-gstars">${"★".repeat(Math.min(5, x.g.stars))}</span>
          </div>
        `).join("")}
        <button class="ub-gnext" id="ub-open-gear">❯</button>
      </div>

      <div class="ub-left-btns">
        <button class="ub-btn red" id="ub-lv-up">เพิ่มระดับ<br><span style="font-size:9px;opacity:0.9">🪙 ${lvCost}</span></button>
        <button class="ub-btn cyan" id="ub-plus-up">เพิ่มศักยภาพ<br><span style="font-size:9px;opacity:0.9">🪙 ${plusCost}</span></button>
      </div>
    `;

    document.getElementById("ub-el-q").onclick = () => showToast(el.tip);
    document.getElementById("ub-open-gear").onclick = () => { SFX.click(); curTab = "gear"; renderBook(); };
    document.querySelectorAll(".ub-gslot").forEach(gs => {
      gs.onclick = () => { SFX.click(); curGearSlot = gs.dataset.gslot; curTab = "gear"; renderBook(); };
    });

    document.getElementById("ub-lv-up").onclick = () => {
      if (u.lv >= u.maxLv) { showToast("เลเวลเต็มแล้ว! กด 'เพิ่มศักยภาพ' เพื่อปลดเพดาน"); return; }
      if (S.coins < lvCost) { showToast("เหรียญไม่พอ! (มี 🪙 " + S.coins + ")"); return; }
      S.coins -= lvCost;
      S.owned[curUid] = u.lv + 1;
      SFX.win(); saveData(); renderBook();
      showToast(`อัปเลเวลเป็น Lv.${u.lv + 1} สำเร็จ!`);
    };

    document.getElementById("ub-plus-up").onclick = () => {
      if (meta.plus >= 20) { showToast("ศักยภาพสูงสุด +20 แล้ว!"); return; }
      if (S.coins < plusCost) { showToast("เหรียญไม่พอ! (ต้องใช้ 🪙 " + plusCost + ")"); return; }
      S.coins -= plusCost;
      meta.plus++;
      SFX.win(); saveData(); renderBook();
      showToast(`เพิ่มศักยภาพเป็น +${meta.plus} (เพดาน Lv.+5, พลัง +12%)!`);
    };

    // ===== RENDER หน้าขวา ตามแท็บที่เลือก =====
    const rightEl = document.getElementById("ub-right");

    if (curTab === "basic") {
      const pScore = Math.min(100, 1 + meta.plus * 2 + meta.evo * 10);
      const expPct = Math.min(100, Math.round((u.lv / u.maxLv) * 100));
      const sk1 = ext.skills[0], sk2 = ext.skills[1];
      const ab1 = ext.abilities[0], ab2 = ext.abilities[1];

      rightEl.innerHTML = `
        <div class="ub-r-top">
          <div class="ub-lv-txt">Lv.${u.lv}<span>/${u.maxLv}</span></div>
          <div class="ub-plus">+${meta.plus}</div>
          <div class="ub-exp-pill">
            <div class="ub-exp-fill" style="width:${expPct}%"></div>
            <span>${expPct}%</span>
          </div>
          <div class="ub-p-badge"><span class="ub-p-dot">P</span>${pScore}</div>
        </div>

        <div class="ub-sub-row">
          <span class="ub-pill-tan">${rt.icon} ${rt.name} <button class="ub-q" id="ub-type-q">?</button></span>
          <span class="ub-min-cost">💎 ${u.cost}</span>
          <button class="ub-detail-btn" id="ub-detail-btn">▼ รายละเอียด</button>
        </div>

        <div class="ub-stats-3">
          <div class="ub-st-item">⚔️ <span>${fmtNum(u.atk)}</span></div>
          <div class="ub-st-item">❤️ <span>${fmtNum(u.hp)}</span></div>
          <div class="ub-st-item">🛡️ <span>${fmtNum(u.def)}</span></div>
        </div>

        <div class="ub-info-box">
          <div class="ub-info-line"><span>ความเร็วในการโจมตี</span><b>${speedLabel(u.cd, true)}</b></div>
          <div class="ub-info-line"><span>ความเร็วการเคลื่อนที่</span><b>${speedLabel(u.spd, false)}</b></div>
        </div>

        <div class="ub-slot-strip">
          <span>ทักษะ</span>
          <div class="ub-icons-3">
            <div class="ub-sq" id="ub-sk-0" style="background:${sk1.bg}">${sk1.icon}</div>
            <div class="ub-sq ${meta.evo >= 1 ? "" : "locked"}" id="ub-sk-1" style="background:${sk2.bg}">${sk2.icon}</div>
            <div class="ub-sq locked" id="ub-sk-2">?</div>
          </div>
        </div>

        <div class="ub-slot-strip">
          <span>ความสามารถ</span>
          <div class="ub-icons-3">
            <div class="ub-sq" id="ub-ab-0" style="background:${ab1.bg}">${ab1.icon}</div>
            <div class="ub-sq ${meta.evo >= 2 ? "" : "locked"}" id="ub-ab-1" style="background:${ab2.bg}">${ab2.icon}</div>
            <div class="ub-sq locked" id="ub-ab-2">?</div>
          </div>
        </div>

        <div class="ub-right-btns">
          <button class="ub-btn slate" id="ub-ultra-btn">${meta.evo >= 1 ? "ขั้นสูงสุดแล้ว ✓" : "อัพเกรดขั้นสูงสุด"}</button>
          <button class="ub-btn pink" id="ub-hyper-btn">${meta.evo >= 2 ? "ขั้นไฮเปอร์แล้ว ★" : "เรนเจอร์ขั้นไฮเปอร์"}</button>
          <button class="ub-lock-btn ${meta.locked ? "on" : ""}" id="ub-lock-btn">${meta.locked ? "🔒" : "🔓"}</button>
        </div>
      `;

      document.getElementById("ub-type-q").onclick = () => showToast(rt.tip);
      document.getElementById("ub-detail-btn").onclick = () => { SFX.click(); curTab = "detail"; renderBook(); };
      document.getElementById("ub-sk-0").onclick = () => showToast(`ทักษะ 1: ${sk1.name} — ${sk1.desc}`);
      document.getElementById("ub-sk-1").onclick = () => showToast(`ทักษะ 2: ${sk2.name} — ${sk2.desc}`);
      document.getElementById("ub-sk-2").onclick = () => showToast("ช่องทักษะเสริม (เปิดในแพทช์ถัดไป)");
      document.getElementById("ub-ab-0").onclick = () => showToast(`ความสามารถ: ${ab1.name} — ${ab1.desc}`);
      document.getElementById("ub-ab-1").onclick = () => showToast(`ไฮเปอร์: ${ab2.name} — ${ab2.desc}`);
      document.getElementById("ub-ab-2").onclick = () => showToast("ปลดล็อกความสามารถลับที่แท็บพรสวรรค์");

      document.getElementById("ub-ultra-btn").onclick = () => {
        if (meta.evo >= 1) { showToast("ตัวละครนี้อยู่ในขั้นสูงสุดแล้ว!"); return; }
        if (u.lv < 5) { showToast("ต้องมี Lv.5 ขึ้นไป + ใช้ 🪙 600 เพื่ออัพเกรดขั้นสูงสุด"); return; }
        if (S.coins < 600) { showToast("เหรียญไม่พอ (ต้องใช้ 🪙 600)"); return; }
        S.coins -= 600; meta.evo = 1;
        SFX.win(); saveData(); renderBook();
        showToast("🔥 อัพเกรดขั้นสูงสุด (ULTRA) สำเร็จ! พลัง +38% และปลดล็อกทักษะที่ 2!");
      };

      document.getElementById("ub-hyper-btn").onclick = () => {
        if (meta.evo >= 2) { showToast("ตัวละครนี้อยู่ในขั้นไฮเปอร์แล้ว!"); return; }
        if (meta.evo < 1) { showToast("ต้องกด 'อัพเกรดขั้นสูงสุด' ก่อนจึงจะขึ้นขั้นไฮเปอร์ได้!"); return; }
        if (S.gems < 30) { showToast("ต้องใช้เพชร 💎 30 เพื่อวิวัฒนาการขั้นไฮเปอร์!"); return; }
        S.gems -= 30; meta.evo = 2;
        SFX.win(); saveData(); renderBook();
        showToast("⚡ วิวัฒนาการขั้นไฮเปอร์ (HYPER) สำเร็จ! พลังพุ่ง +75%!");
      };

      document.getElementById("ub-lock-btn").onclick = () => {
        SFX.click(); meta.locked = !meta.locked; saveData(); renderBook();
        showToast(meta.locked ? "🔒 ล็อกตัวละครไว้แล้ว" : "🔓 ปลดล็อกตัวละคร");
      };
    } else if (curTab === "detail") {
      rightEl.innerHTML = `
        <div class="ub-r-top" style="justify-content:space-between">
          <span class="ub-lv-txt">📊 รายละเอียดค่าพลังทั้งหมด</span>
          <button class="ub-detail-btn" id="ub-back-basic">▲ ย้อนกลับ</button>
        </div>
        <div class="ub-subpage">
          <div class="ub-info-box">
            <div class="ub-info-line"><span>พลังโจมตีรวม (โบนัสอุปกรณ์ +${u.gearAtk})</span><b>${u.atk}</b></div>
            <div class="ub-info-line"><span>พลังชีวิตรวม (โบนัสอุปกรณ์ +${u.gearHp})</span><b>${u.hp}</b></div>
            <div class="ub-info-line"><span>พลังป้องกันรวม (โบนัสอุปกรณ์ +${u.gearDef})</span><b>${u.def}</b></div>
            <div class="ub-info-line"><span>ระยะยิง / โจมตี</span><b>${u.range} px</b></div>
            <div class="ub-info-line"><span>คูลดาวน์การปล่อยตัว</span><b>${u.deployCd} วินาที</b></div>
            <div class="ub-info-line"><span>รัศมีระเบิด (AoE)</span><b>${u.splash ? u.splash + " px" : "เป้าหมายเดี่ยว"}</b></div>
            <div class="ub-info-line"><span>ระดับวิวัฒนาการ</span><b>${meta.evo === 2 ? "HYPER" : meta.evo === 1 ? "ULTRA" : "ปกติ"}</b></div>
          </div>
          <div class="ub-card">
            <div><b>🪙 เหรียญของคุณ: ${S.coins}</b><br>💎 เพชร: ${S.gems}</div>
            <button class="ub-mini-act" id="ub-swap-btn">🔄 เปลี่ยนตัวบนแท่น</button>
          </div>
        </div>
      `;
      document.getElementById("ub-back-basic").onclick = () => { SFX.click(); curTab = "basic"; renderBook(); };
      document.getElementById("ub-swap-btn").onclick = () => { closeBook(); openModal("team", curSlot); };
    } else if (curTab === "story") {
      rightEl.innerHTML = `
        <div class="ub-r-top"><span class="ub-lv-txt">📖 ประวัติหน่วยรบ — ${u.name}</span></div>
        <div class="ub-subpage">
          <div class="ub-info-box" style="padding:10px;line-height:1.45;font-size:11.5px">
            ${ext.story}
          </div>
          <div class="ub-card">
            <div><b>ตำแหน่งในทีม</b><br>บทบาท: ${u.role} | ธาตุ${el.name}</div>
            <button class="ub-mini-act" id="ub-swap-story">🔄 จัดทีม/สลับแท่น</button>
          </div>
        </div>
      `;
      document.getElementById("ub-swap-story").onclick = () => { closeBook(); openModal("team", curSlot); };
    } else if (curTab === "talent") {
      const t = meta.talents;
      const rows = [
        { k: "atk", name: "⚔️ พรสวรรค์โจมตี (+8%/ขั้น)", lv: t.atk || 0, cost: ((t.atk || 0) + 1) * 180 },
        { k: "hp",  name: "❤️ พรสวรรค์พลังชีวิต (+10%/ขั้น)", lv: t.hp || 0, cost: ((t.hp || 0) + 1) * 180 },
        { k: "min", name: "💎 พรสวรรค์ลดค่าแร่ (-6/ขั้น)", lv: t.min || 0, cost: ((t.min || 0) + 1) * 240 }
      ];
      rightEl.innerHTML = `
        <div class="ub-r-top"><span class="ub-lv-txt">👑 พรสวรรค์พิเศษ (🪙 ${S.coins})</span></div>
        <div class="ub-subpage">
          ${rows.map(r => `
            <div class="ub-card">
              <div><b>${r.name}</b><br>ระดับปัจจุบัน: Lv.${r.lv} / 5</div>
              <button class="ub-mini-act" data-tk="${r.k}" data-tc="${r.cost}">${r.lv >= 5 ? "MAX" : "อัป 🪙" + r.cost}</button>
            </div>
          `).join("")}
        </div>
      `;
      rightEl.querySelectorAll("[data-tk]").forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.tk, c = Number(btn.dataset.tc);
          if ((meta.talents[k] || 0) >= 5) { showToast("พรสวรรค์นี้เต็ม MAX แล้ว!"); return; }
          if (S.coins < c) { showToast("เหรียญไม่พอ!"); return; }
          S.coins -= c; meta.talents[k] = (meta.talents[k] || 0) + 1;
          SFX.win(); saveData(); renderBook();
          showToast("อัปเกรดพรสวรรค์สำเร็จ!");
        };
      });
    } else if (curTab === "gear") {
      const slotNames = { weapon: "🔫 อาวุธ", armor: "🛡️ เกราะ", acc: "🏅 เครื่องประดับ" };
      const list = GEAR_DB[curGearSlot];
      const eqId = meta.gears[curGearSlot];
      rightEl.innerHTML = `
        <div class="ub-r-top" style="justify-content:space-between">
          <span class="ub-lv-txt">🧰 อุปกรณ์สวมใส่ (🪙 ${S.coins})</span>
          <button class="ub-detail-btn" id="ub-gear-back">◀ กลับ</button>
        </div>
        <div style="display:flex;gap:5px;margin:2px 0">
          ${["weapon", "armor", "acc"].map(k => `
            <button class="ub-detail-btn" data-gcat="${k}" style="margin:0;${curGearSlot === k ? "background:#facc15;color:#451a03" : ""}">${slotNames[k]}</button>
          `).join("")}
        </div>
        <div class="ub-subpage">
          ${list.map(g => {
            const owned = !!S.ownedGears[g.id];
            const isEq = eqId === g.id;
            const statTxt = [g.atk ? `ATK+${g.atk}` : "", g.hp ? `HP+${g.hp}` : "", g.def ? `DEF+${g.def}` : ""].filter(Boolean).join(" | ");
            return `
              <div class="ub-card">
                <div style="font-size:22px">${g.ico}</div>
                <div style="flex:1">
                  <b>${g.name}</b> <span style="color:#ca8a04">${"★".repeat(g.stars)}</span><br>
                  <span style="color:#6e4e34">${statTxt}</span>
                </div>
                <button class="ub-mini-act ${isEq ? "eq" : ""}" data-gid="${g.id}">
                  ${isEq ? "ใส่อยู่ ✓" : owned ? "สวมใส่" : "ซื้อ 🪙" + g.cost}
                </button>
              </div>`;
          }).join("")}
        </div>
      `;
      document.getElementById("ub-gear-back").onclick = () => { SFX.click(); curTab = "basic"; renderBook(); };
      rightEl.querySelectorAll("[data-gcat]").forEach(b => {
        b.onclick = () => { SFX.click(); curGearSlot = b.dataset.gcat; renderBook(); };
      });
      rightEl.querySelectorAll("[data-gid]").forEach(b => {
        b.onclick = () => {
          const g = findGear(curGearSlot, b.dataset.gid);
          if (!S.ownedGears[g.id]) {
            if (S.coins < g.cost) { showToast("เหรียญไม่พอซื้ออุปกรณ์นี้!"); return; }
            S.coins -= g.cost; S.ownedGears[g.id] = true;
          }
          meta.gears[curGearSlot] = g.id;
          meta.gearLv[curGearSlot] = 5;
          SFX.win(); saveData(); renderBook();
          showToast(`สวมใส่ ${g.name} เรียบร้อย!`);
        };
      });
    }
  }

  // ==================== ผูกปุ่มกดที่ตัวละครบนแท่นทั้ง 5 ให้เปิดสมุดตัวละครทันที ====================
  const origRenderLobby = renderLobby;
  renderLobby = function () {
    origRenderLobby();
    const slots = document.querySelectorAll("#pedestal-row .ped-slot");
    slots.forEach((el, idx) => {
      const uid = S.team[idx];
      if (uid && UNITS[uid]) {
        el.onclick = () => openUnitBook(uid, idx);
      }
    });
  };

  // เรียกซ้ำทันทีเพื่อผูกอีเวนต์กับ 5 แท่นในหน้าล็อบบี้
  renderLobby();
})();
