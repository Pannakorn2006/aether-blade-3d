// ==================== MY RANGERS 2D - v0.5 MAIN STAGE MAP (3 ZONES + LOCK & COLOR UNLOCK ANIM) ====================
(function () {
  if (typeof UNITS === "undefined" || typeof S === "undefined") return;

  const TOTAL_STAGES = 36;
  const ZONES = [
    { id: 1, name: "หุบเขาแห่งสายลม", start: 1,  end: 12, sign: [515, 905], chest: [405, 845], reward: { coins: 800,  gems: 40, exp5: 1 } },
    { id: 2, name: "ป่าลึกลับ",        start: 13, end: 24, sign: [650, 668], chest: [805, 622], reward: { coins: 1400, gems: 60, exp5: 2 } },
    { id: 3, name: "สวนสนุกแห่งความมืด", start: 25, end: 36, sign: [575, 345], chest: [662, 275], reward: { coins: 2500, gems: 100, exp5: 3 } }
  ];

  // พิกัดทั้ง 36 ด่านบนแผนที่ viewBox 1200 x 1080 (เริ่มล่างขึ้นบนเหมือนแผนที่ในภาพ)
  const NODES = {
    1:  [485, 1005], 2:  [390, 968],  3:  [292, 952],  4:  [198, 932],  5:  [124, 882],  6:  [112, 812],
    7:  [162, 756],  8:  [248, 742],  9:  [342, 752],  10: [438, 768],  11: [536, 780],  12: [642, 784],
    13: [744, 774],  14: [842, 762],  15: [942, 746],  16: [1038, 712], 17: [1092, 642], 18: [1062, 562],
    19: [988, 508],  20: [892, 488],  21: [792, 498],  22: [702, 530],  23: [622, 568],  24: [544, 540],
    25: [484, 444],  26: [384, 428],  27: [284, 418],  28: [188, 386],  29: [132, 318],  30: [176, 240],
    31: [272, 198],  32: [380, 186],  33: [494, 200],  34: [604, 180],  35: [702, 144],  36: [816, 134]
  };

  // ไอคอนรางวัลย่อยใต้บางด่าน (โชว์เหมือนป้ายEVENT/ไอเท็มด้านล่างเหรียญ)
  const STAGE_DROPS = {
    6: "🎭", 12: "🏆", 18: "🛡️", 21: "🎟️", 23: "⚡", 24: "🏆",
    27: "🎖️", 30: "🎫", 33: "💎", 35: "🔥", 36: "👑"
  };

  const DIFFS = {
    normal:  { id: "normal",  label: "NORMAL",  th: "ปกติ",    hpMult: 1.0, atkMult: 1.0, rwMult: 1.0, badgeColor: "#facc15" },
    hard:    { id: "hard",    label: "HARD",    th: "ยาก",     hpMult: 1.85, atkMult: 1.55, rwMult: 1.65, badgeColor: "#fb923c" },
    extreme: { id: "extreme", label: "EXTREME", th: "สุดขีด",  hpMult: 3.1, atkMult: 2.35, rwMult: 2.6, badgeColor: "#c084fc" }
  };

  function ensureStageData() {
    if (!S.stageProg) {
      const legacyUnlocked = Math.max(1, Math.min(TOTAL_STAGES, S.maxStage || 1));
      S.stageProg = {
        normal:  { cleared: Math.max(0, legacyUnlocked - 1), unlocked: legacyUnlocked },
        hard:    { cleared: 0, unlocked: 1 },
        extreme: { cleared: 0, unlocked: 1 }
      };
    }
    if (!S.stageProg.normal)  S.stageProg.normal  = { cleared: 0, unlocked: 1 };
    if (!S.stageProg.hard)    S.stageProg.hard    = { cleared: 0, unlocked: 1 };
    if (!S.stageProg.extreme) S.stageProg.extreme = { cleared: 0, unlocked: 1 };
    if (!S.claimedChests) S.claimedChests = {};
    if (!S.curDiff || !DIFFS[S.curDiff]) S.curDiff = "normal";
  }

  ensureStageData();

  function isExtremeUnlocked() {
    return S.stageProg.normal.cleared >= 36 || S.stageProg.hard.cleared >= 12;
  }

  function isBossStage(st) {
    return st % 12 === 0;
  }

  function isMiniBossStage(st) {
    return st % 6 === 0 && !isBossStage(st);
  }

  function getZoneOf(st) {
    return ZONES.find(z => st >= z.start && st <= z.end) || ZONES[0];
  }

  function stageLabel(st) {
    const z = getZoneOf(st);
    return `${z.id}-${st - z.start + 1}`;
  }

  // สร้างเส้นโค้ง SVG จากจุด d1 -> d2
  function makeSegPath(i) {
    const p1 = NODES[i], p2 = NODES[i + 1];
    const mx = (p1[0] + p2[0]) / 2;
    const my = (p1[1] + p2[1]) / 2;
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    const curve = (i % 2 === 0 ? 1 : -1) * 0.14;
    const cx = mx - dy * curve;
    const cy = my + dx * curve;
    return `M ${p1[0]} ${p1[1]} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2[0]} ${p2[1]}`;
  }

  // เสียงปลดล็อคด่าน + แตกกุญแจ + เปิดหีบ
  function playUnlockSFX() {
    try {
      SFX.beep(260, 110, 0.08, "sawtooth", 0.16);
      setTimeout(() => SFX.beep(660, 1120, 0.14, "triangle", 0.16), 90);
      setTimeout(() => SFX.beep(523, 523, 0.12, "triangle", 0.14), 220);
      setTimeout(() => SFX.beep(659, 659, 0.12, "triangle", 0.14), 310);
      setTimeout(() => SFX.beep(784, 784, 0.14, "triangle", 0.15), 400);
      setTimeout(() => SFX.beep(1046, 1080, 0.28, "triangle", 0.18), 490);
    } catch (e) {}
  }

  function playLockShakeSFX() {
    try {
      SFX.beep(190, 120, 0.08, "square", 0.1);
      setTimeout(() => SFX.beep(150, 100, 0.08, "square", 0.09), 70);
    } catch (e) {}
  }

  // ==================== CSS แผนที่สเตจหลัก ====================
  const style = document.createElement("style");
  style.textContent = `
    #screen-stage-map {
      display: none; position: fixed; inset: 0; z-index: 45;
      overflow: hidden; background: #0d1d34; color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Thai", sans-serif;
    }
    #screen-stage-map.show { display: block; }

    /* พื้นที่เลื่อนขึ้น-ลงของแผนที่ */
    #sm-scroll {
      position: absolute; inset: 0;
      overflow-y: auto; overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
      background: linear-gradient(180deg, #0b1630 0%, #102a52 28%, #1d5742 52%, #59a834 80%, #3d8720 100%);
    }
    #sm-world {
      position: relative; width: 100%;
      aspect-ratio: 1200 / 1080;
      min-height: 540px;
      margin: 0 auto;
    }
    #sm-svg {
      position: absolute; inset: 0; width: 100%; height: 100%;
      display: block; pointer-events: none;
    }

    /* เส้นทางเชื่อมด่าน */
    .sm-seg-outline { fill: none; stroke-linecap: round; transition: stroke 0.5s ease; }
    .sm-seg-fill    { fill: none; stroke-linecap: round; transition: stroke 0.55s ease, filter 0.55s ease; }
    .sm-seg-glow {
      fill: none; stroke: #fef08a; stroke-linecap: round;
      filter: drop-shadow(0 0 8px #facc15);
      pointer-events: none;
    }

    /* ป้ายไม้ชื่อโซน */
    .sm-sign {
      position: absolute; transform: translate(-50%, -50%);
      background: linear-gradient(180deg, #8b5a2b 0%, #5c3416 100%);
      border: 2.5px solid #2b1407; border-radius: 9px;
      padding: 4px 12px; text-align: center; pointer-events: none; z-index: 6;
      box-shadow: inset 0 2px 0 rgba(255,225,180,0.35), 0 4px 8px rgba(0,0,0,0.5);
      font-size: 11px; font-weight: 900; color: #fef3c7; line-height: 1.15;
      text-shadow: 0 1.5px 0 #2b1407; white-space: nowrap;
    }
    .sm-sign::before {
      content: ""; position: absolute; left: 50%; bottom: -9px; transform: translateX(-50%);
      width: 10px; height: 9px; background: #4a2810; border: 2px solid #2b1407; border-top: none;
    }

    /* หีบสมบัติ 100% ประจำโซน */
    .sm-chest {
      position: absolute; transform: translate(-50%, -50%); z-index: 10;
      display: flex; flex-direction: column; align-items: center; cursor: pointer;
      background: none; border: none; padding: 0; color: #fff;
    }
    .sm-chest:active { transform: translate(-50%, -50%) scale(0.9); }
    .sm-chest-pct {
      font-size: 11px; font-weight: 900; color: #fde047; margin-bottom: -4px;
      text-shadow: -1.5px -1.5px 0 #3b1705, 1.5px -1.5px 0 #3b1705, -1.5px 1.5px 0 #3b1705, 1.5px 1.5px 0 #3b1705;
      white-space: nowrap;
    }
    .sm-chest-ico {
      font-size: 28px; line-height: 1;
      filter: drop-shadow(0 3px 5px rgba(0,0,0,0.65));
    }
    .sm-chest.locked .sm-chest-ico { filter: grayscale(0.85) brightness(0.82) drop-shadow(0 3px 4px rgba(0,0,0,0.5)); }
    .sm-chest.ready .sm-chest-ico { animation: smChestBounce 1s ease-in-out infinite; filter: drop-shadow(0 0 12px #facc15); }
    .sm-chest.opened .sm-chest-ico { opacity: 0.72; }
    @keyframes smChestBounce { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-5px) scale(1.08)} }

    /* เหรียญด่าน (ปกติ / บอส / ล็อค) */
    .sm-node {
      position: absolute; transform: translate(-50%, -50%); z-index: 12;
      display: flex; flex-direction: column; align-items: center;
      background: none; border: none; padding: 0; cursor: pointer;
    }
    .sm-coin {
      position: relative; width: 42px; height: 34px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 900; color: #451a03;
      border: 2.5px solid #3f1d06;
      background: radial-gradient(ellipse at 38% 30%, #fef08a 0%, #eab308 55%, #b45309 100%);
      box-shadow: 0 5px 0 #6e3609, 0 8px 12px rgba(0,0,0,0.48), inset 0 2px 2px rgba(255,255,255,0.65);
      transition: filter 0.6s ease, transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1), background 0.55s ease, box-shadow 0.55s ease;
    }
    .sm-coin-num {
      text-shadow: 0 1px 0 rgba(255,255,255,0.6);
      position: relative; z-index: 2;
    }
    /* ด่านบอสสีแดงหน้าปีศาจ */
    .sm-node.boss .sm-coin {
      width: 48px; height: 39px; color: #fef08a; font-size: 13px;
      background: radial-gradient(ellipse at 38% 28%, #f87171 0%, #dc2626 52%, #7f1d1d 100%);
      border-color: #2b0707;
      box-shadow: 0 5px 0 #450a0a, 0 8px 14px rgba(0,0,0,0.55), inset 0 2px 2px rgba(255,220,220,0.45);
    }
    .sm-node.boss .sm-coin-num { text-shadow: 0 1.5px 2px #000; }
    .sm-boss-horns {
      position: absolute; top: -7px; left: 50%; transform: translateX(-50%);
      font-size: 10px; line-height: 1; pointer-events: none; z-index: 1;
      filter: drop-shadow(0 1px 2px #000);
    }

    /* ด่านผ่านแล้ว */
    .sm-node.cleared .sm-coin {
      box-shadow: 0 5px 0 #6e3609, 0 0 10px rgba(74,222,128,0.45), 0 8px 12px rgba(0,0,0,0.45);
    }
    .sm-clr-mark {
      position: absolute; top: -8px; right: -6px; z-index: 6;
      width: 17px; height: 17px; border-radius: 50%;
      background: #16a34a; border: 1.5px solid #fff; color: #fff;
      font-size: 10px; font-weight: 900; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 1px 4px rgba(0,0,0,0.5);
    }

    /* ด่านปัจจุบันที่กำลังจะตี: วงเรืองแสงสีทองกระพริบ */
    .sm-node.current .sm-coin {
      animation: smCurrentPulse 1.3s ease-in-out infinite;
    }
    @keyframes smCurrentPulse {
      0%,100% { box-shadow: 0 5px 0 #6e3609, 0 0 0 3px rgba(253,224,71,0.85), 0 0 18px rgba(250,204,21,0.85); transform: scale(1); }
      50%     { box-shadow: 0 5px 0 #6e3609, 0 0 0 6px rgba(253,224,71,0.35), 0 0 26px rgba(250,204,21,1); transform: scale(1.08); }
    }

    /* ด่านที่ยังไม่เล่น: เทาขาว-ดำ + แม่กุญแจ */
    .sm-node.locked .sm-coin {
      filter: grayscale(1) brightness(0.72) contrast(0.95);
      box-shadow: 0 4px 0 #334155, 0 6px 10px rgba(0,0,0,0.42);
    }
    .sm-node.locked .sm-ev,
    .sm-node.locked .sm-drop {
      filter: grayscale(1) opacity(0.62);
    }
    .sm-lock-ico {
      position: absolute; inset: 0; z-index: 5;
      display: flex; align-items: center; justify-content: center;
      font-size: 17px; pointer-events: none;
      filter: drop-shadow(0 2px 3px rgba(0,0,0,0.85));
    }

    /* ป้าย EVENT สีแดง-ชมพู และไอคอนดรอปด้านล่างเหรียญ */
    .sm-ev {
      margin-top: 2px; padding: 0 6px; border-radius: 99px;
      background: linear-gradient(180deg, #ec4899, #be123c);
      border: 1px solid #fecdd3; font-size: 7.5px; font-weight: 900; color: #fff;
      line-height: 1.35; letter-spacing: 0.2px; white-space: nowrap;
      box-shadow: 0 1.5px 3px rgba(0,0,0,0.5);
      transition: filter 0.6s ease;
    }
    .sm-drop {
      margin-top: 1px; width: 22px; height: 22px; border-radius: 5px;
      background: rgba(255,255,255,0.92); border: 1.5px solid #475569;
      display: flex; align-items: center; justify-content: center; font-size: 12px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.45);
      transition: filter 0.6s ease;
    }

    /* อนิเมชั่นปลดล็อค: สั่นกุญแจ -> ระเบิด -> เปลี่ยนเป็นสีสด */
    .sm-lock-ico.shaking { animation: smLockShake 0.48s ease-in-out; }
    @keyframes smLockShake {
      0%,100% { transform: scale(1) rotate(0deg); }
      15% { transform: scale(1.18) rotate(-18deg); }
      30% { transform: scale(1.22) rotate(18deg); }
      45% { transform: scale(1.28) rotate(-22deg); }
      60% { transform: scale(1.32) rotate(22deg); }
      80% { transform: scale(1.42) rotate(-10deg); filter: brightness(2) drop-shadow(0 0 12px #fde047); }
    }
    .sm-lock-ico.burst { animation: smLockBurst 0.42s ease-out forwards; }
    @keyframes smLockBurst {
      0%   { opacity: 1; transform: scale(1.35) translateY(0); filter: brightness(2.5); }
      100% { opacity: 0; transform: scale(2.3) translateY(-28px) rotate(35deg); filter: brightness(3); }
    }
    .sm-node.color-pop .sm-coin {
      animation: smColorPop 0.72s cubic-bezier(0.2, 1.45, 0.35, 1);
    }
    @keyframes smColorPop {
      0%   { filter: grayscale(1) brightness(0.72); transform: scale(0.88); }
      45%  { filter: grayscale(0) brightness(1.55) saturate(1.5); transform: scale(1.34); }
      100% { filter: grayscale(0) brightness(1) saturate(1); transform: scale(1); }
    }

    .sm-ring-wave {
      position: absolute; left: 50%; top: 17px; width: 42px; height: 42px;
      border-radius: 50%; border: 4px solid #fef08a; pointer-events: none; z-index: 20;
      transform: translate(-50%, -50%) scale(0.4);
      box-shadow: 0 0 16px #facc15;
      animation: smRingWave 0.7s ease-out forwards;
    }
    @keyframes smRingWave {
      0%   { opacity: 1; transform: translate(-50%, -50%) scale(0.45); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(2.7); border-width: 1px; }
    }
    .sm-spark {
      position: absolute; left: 50%; top: 17px; width: 7px; height: 7px; border-radius: 50%;
      pointer-events: none; z-index: 22;
      animation: smSparkFly 0.65s ease-out forwards;
    }
    @keyframes smSparkFly {
      0%   { opacity: 1; transform: translate(-50%, -50%) scale(1.2); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.2); }
    }

    /* พินอวาตาร์ฮีโร่ผู้เล่นยืนบนด่านปัจจุบัน */
    #sm-avatar-pin {
      position: absolute; z-index: 24; pointer-events: none;
      width: 34px; height: 34px; transform: translate(-50%, -138%);
      border-radius: 9px; border: 2px solid #fde047;
      background: linear-gradient(180deg, #0284c7, #1e3a8a);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.65), 0 0 12px rgba(56,189,248,0.65);
      transition: left 0.55s cubic-bezier(0.3, 1.35, 0.5, 1), top 0.55s cubic-bezier(0.3, 1.35, 0.5, 1);
      animation: smPinFloat 1.5s ease-in-out infinite;
    }
    #sm-avatar-pin::after {
      content: ""; position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%);
      border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 6px solid #fde047;
    }
    @keyframes smPinFloat { 0%,100%{margin-top:0} 50%{margin-top:-5px} }

    /* หมอกบาง ๆ คลุมโซนที่ยังไม่ปลดล็อค */
    .sm-zone-mist {
      position: absolute; left: 0; right: 0; pointer-events: none; z-index: 4;
      background: rgba(15, 23, 42, 0.34);
      transition: opacity 0.8s ease;
    }
    .sm-zone-mist.clear { opacity: 0; }

    /* ===== แถบ HUD ด้านบน ===== */
    .sm-top {
      position: absolute; top: 8px; left: 10px; right: 10px; z-index: 30;
      display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;
      pointer-events: none;
    }
    .sm-top-l, .sm-top-r { display: flex; align-items: center; gap: 7px; pointer-events: auto; }
    .sm-back {
      width: 36px; height: 36px; border-radius: 50%; cursor: pointer;
      background: linear-gradient(180deg, #fef08a, #eab308);
      border: 2.5px solid #2b1506; color: #1c0f06; font-size: 19px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 0 #2b1506;
    }
    .sm-back:active { transform: scale(0.92); }
    .sm-title {
      font-size: 22px; font-weight: 900; color: #38bdf8; letter-spacing: 0.4px;
      text-shadow: -2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #0f172a;
      white-space: nowrap;
    }
    .sm-res {
      position: relative; display: flex; align-items: center; gap: 5px;
      background: rgba(15, 23, 42, 0.88); border: 2px solid #475569; border-radius: 99px;
      padding: 2px 4px 2px 7px; height: 28px; font-size: 11.5px; font-weight: 900; cursor: pointer;
      white-space: nowrap;
    }
    .sm-promo {
      position: absolute; bottom: -11px; left: 50%; transform: translateX(-50%);
      background: #dc2626; border: 1.5px solid #fff; border-radius: 99px;
      padding: 0 6px; font-size: 7.5px; font-weight: 900; white-space: nowrap;
    }
    .sm-drop-btn {
      width: 34px; height: 30px; border-radius: 9px; cursor: pointer;
      background: linear-gradient(180deg, #38bdf8, #0284c7);
      border: 2.5px solid #0c4a6e; color: #fff; font-size: 13px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
    }

    /* ===== แถบความยาก & ปุ่มไปที่สเตจด้านล่าง ===== */
    .sm-bottom {
      position: absolute; bottom: 8px; left: 12px; right: 12px; z-index: 30;
      display: flex; align-items: flex-end; justify-content: space-between; gap: 8px;
      pointer-events: none;
    }
    .sm-diffs {
      display: flex; background: rgba(15,23,42,0.88); border: 2.5px solid #1e293b;
      border-radius: 11px; padding: 3px; gap: 3px; pointer-events: auto;
      box-shadow: 0 4px 12px rgba(0,0,0,0.55);
    }
    .sm-diff-btn {
      padding: 6px 14px; border-radius: 8px; border: none; cursor: pointer;
      background: linear-gradient(180deg, #94a3b8, #64748b);
      color: #1e293b; font-size: 12px; font-weight: 900; letter-spacing: 0.4px;
      display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
    }
    .sm-diff-btn.active.normal  { background: linear-gradient(180deg, #fef08a, #eab308); color: #451a03; box-shadow: inset 0 2px 0 rgba(255,255,255,0.65); }
    .sm-diff-btn.active.hard    { background: linear-gradient(180deg, #fdba74, #ea580c); color: #431407; }
    .sm-diff-btn.active.extreme { background: linear-gradient(180deg, #e879f9, #9333ea); color: #fff; }
    .sm-diff-btn.locked { opacity: 0.72; color: #334155; }

    .sm-jump-wrap { position: relative; pointer-events: auto; }
    .sm-jump-btn {
      background: linear-gradient(180deg, #1e293b, #0f172a);
      border: 2.5px solid #475569; border-radius: 10px;
      color: #f8fafc; font-size: 12px; font-weight: 900;
      padding: 7px 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;
      box-shadow: 0 4px 10px rgba(0,0,0,0.55); white-space: nowrap;
    }
    #sm-jump-menu {
      display: none; position: absolute; right: 0; bottom: 42px; min-width: 196px;
      background: rgba(15, 23, 42, 0.96); border: 2px solid #facc15; border-radius: 11px;
      padding: 5px; flex-direction: column; gap: 4px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.7);
    }
    #sm-jump-menu.show { display: flex; }
    .sm-jm-item {
      background: rgba(255,255,255,0.08); border: none; border-radius: 7px;
      padding: 7px 10px; color: #fff; font-size: 11.5px; font-weight: 800; text-align: left; cursor: pointer;
    }
    .sm-jm-item:active { background: rgba(250,204,21,0.3); }

    /* Popup รายละเอียดด่านก่อนกดเข้าสู้ */
    #sm-popup-bg {
      display: none; position: absolute; inset: 0; z-index: 48;
      background: rgba(5, 10, 20, 0.65); backdrop-filter: blur(3px);
      align-items: center; justify-content: center; padding: 12px;
    }
    #sm-popup-bg.show { display: flex; }
    .sm-popup {
      width: min(390px, 92vw); border-radius: 16px; overflow: hidden;
      background: linear-gradient(180deg, #fffaf0, #f5e6c8); color: #3b2314;
      border: 3.5px solid #5c3416; box-shadow: 0 12px 32px rgba(0,0,0,0.72);
    }
    .sm-p-head {
      display: flex; justify-content: space-between; align-items: center;
      background: linear-gradient(180deg, #7c4221, #4a240e);
      color: #fde047; padding: 9px 13px; font-size: 15px; font-weight: 900;
      border-bottom: 2px solid #f59e0b;
    }
    .sm-p-close {
      width: 26px; height: 26px; border-radius: 50%; border: 2px solid #fff;
      background: #dc2626; color: #fff; font-weight: 900; cursor: pointer;
    }
    .sm-p-body { padding: 12px; display: flex; flex-direction: column; gap: 9px; font-size: 12px; font-weight: 800; }
    .sm-p-box {
      background: #efe2c4; border: 1.5px solid #d4bf92; border-radius: 10px; padding: 8px 10px;
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .sm-go-btn {
      width: 100%; height: 42px; border-radius: 10px; cursor: pointer;
      background: linear-gradient(180deg, #fde047, #d97706);
      border: 2.5px solid #451a03; color: #451a03; font-size: 15px; font-weight: 900;
      box-shadow: 0 3px 0 #451a03;
    }
    .sm-go-btn:active { transform: translateY(2px); }

    #sm-toast {
      position: absolute; left: 50%; top: 54px; transform: translateX(-50%); z-index: 49;
      background: rgba(15, 23, 42, 0.94); border: 2px solid #facc15; color: #fef08a;
      padding: 5px 14px; border-radius: 99px; font-size: 11.5px; font-weight: 900;
      opacity: 0; pointer-events: none; transition: opacity 0.2s; white-space: nowrap;
      box-shadow: 0 4px 12px rgba(0,0,0,0.6);
    }
    #sm-toast.show { opacity: 1; }

    /* Compact Mobile Landscape (iPhone Safari) */
    @media (max-height: 450px) {
      .sm-top { top: 5px; left: 8px; right: 8px; }
      .sm-back { width: 30px; height: 30px; font-size: 16px; }
      .sm-title { font-size: 17px; }
      .sm-res { height: 24px; font-size: 10px; }
      .sm-promo { bottom: -9px; font-size: 7px; }
      .sm-drop-btn { width: 28px; height: 24px; }
      .sm-coin { width: 32px; height: 26px; font-size: 11px; border-width: 2px; }
      .sm-node.boss .sm-coin { width: 37px; height: 30px; font-size: 11px; }
      .sm-lock-ico { font-size: 14px; }
      .sm-ev { font-size: 6.5px; padding: 0 4px; }
      .sm-drop { width: 17px; height: 17px; font-size: 10px; }
      .sm-sign { font-size: 9.5px; padding: 3px 8px; }
      .sm-chest-ico { font-size: 23px; }
      .sm-chest-pct { font-size: 9.5px; }
      #sm-avatar-pin { width: 27px; height: 27px; }
      .sm-bottom { bottom: 6px; left: 8px; right: 8px; }
      .sm-diff-btn { padding: 4px 10px; font-size: 10.5px; }
      .sm-jump-btn { padding: 5px 10px; font-size: 10.5px; }
    }
  `;
  document.head.appendChild(style);

  // ==================== SVG ฉากแผนที่ตกแต่งครบ 3 โซน (1200 x 1080) ====================
  function buildWorldDecorSVG() {
    let segsHTML = "";
    for (let i = 1; i < TOTAL_STAGES; i++) {
      const d = makeSegPath(i);
      segsHTML += `
        <path id="sm-out-${i}" class="sm-seg-outline" d="${d}" stroke="#3a2818" stroke-width="26"/>
        <path id="sm-fill-${i}" class="sm-seg-fill" d="${d}" stroke="#d9ae67" stroke-width="18"/>
      `;
    }

    return `<svg id="sm-svg" viewBox="0 0 1200 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="gSkyWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b1736"/>
          <stop offset="30%" stop-color="#143773"/>
          <stop offset="46%" stop-color="#1d5f9e"/>
          <stop offset="56%" stop-color="#2c7ab8"/>
          <stop offset="100%" stop-color="#0b2847"/>
        </linearGradient>
        <radialGradient id="gMeadow" cx="32%" cy="82%" r="55%">
          <stop offset="0%" stop-color="#9be15d"/>
          <stop offset="65%" stop-color="#62ba2f"/>
          <stop offset="100%" stop-color="#3c8a1e"/>
        </radialGradient>
        <radialGradient id="gForest" cx="76%" cy="56%" r="48%">
          <stop offset="0%" stop-color="#459e40"/>
          <stop offset="65%" stop-color="#226630"/>
          <stop offset="100%" stop-color="#133d24"/>
        </radialGradient>
        <linearGradient id="gRiver" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stop-color="#0c4a6e"/>
          <stop offset="40%" stop-color="#0284c7"/>
          <stop offset="75%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#0e7490"/>
        </linearGradient>
        <filter id="gEyeGlow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>

      <!-- โซนบน: ท้องฟ้า/อวกาศ + แม่น้ำสีน้ำเงิน -->
      <rect x="0" y="0" width="1200" height="1080" fill="url(#gSkyWater)"/>
      <!-- ดวงดาวและแสงสีโซนบน -->
      <circle cx="90" cy="60" r="2.2" fill="#fde047" opacity="0.85"/>
      <circle cx="240" cy="82" r="1.8" fill="#fff" opacity="0.7"/>
      <circle cx="610" cy="52" r="2.5" fill="#7dd3fc" opacity="0.8"/>
      <circle cx="950" cy="70" r="2.2" fill="#f0abfc" opacity="0.85"/>
      <circle cx="1090" cy="95" r="2" fill="#fde047" opacity="0.8"/>

      <!-- พื้นที่เกาะโซน 3 สวนสนุกแห่งความมืด -->
      <path d="M 40,210 Q 190,115 410,120 Q 650,90 880,100 Q 1080,110 1160,235 Q 1130,360 950,340 Q 750,335 610,365 Q 410,470 180,445 Q 45,390 40,210 Z" fill="#1e293b" stroke="#0f172a" stroke-width="6"/>
      <path d="M 65,215 Q 205,130 410,136 Q 640,108 875,116 Q 1060,124 1130,232 Q 1095,332 945,318 Q 755,312 605,342 Q 415,442 190,420 Q 75,375 65,215 Z" fill="#2c3e66"/>

      <!-- แม่น้ำคั่นระหว่างโซน 3 กับโซน 1-2 -->
      <path d="M 0,435 Q 220,400 440,460 Q 670,515 920,455 Q 1090,420 1200,475 L 1200,565 Q 1040,515 840,555 Q 590,595 360,520 Q 160,465 0,525 Z" fill="url(#gRiver)"/>
      <path d="M 110,462 Q 200,448 290,470 M 540,502 Q 660,518 760,498 M 940,482 Q 1050,465 1140,488" stroke="rgba(224,242,254,0.55)" stroke-width="4" fill="none" stroke-linecap="round"/>

      <!-- สะพานไม้ข้ามแม่น้ำ (เชื่อมด่าน 24 -> 25) -->
      <g transform="translate(476,472) rotate(-25)">
        <rect x="-20" y="-44" width="40" height="88" rx="4" fill="#92400e" stroke="#2b1407" stroke-width="3.5"/>
        <path d="M-20,-28 H20 M-20,-10 H20 M-20,8 H20 M-20,26 H20" stroke="#451a03" stroke-width="2.5"/>
        <rect x="-24" y="-46" width="6" height="92" rx="2" fill="#d97706" stroke="#2b1407" stroke-width="2"/>
        <rect x="18" y="-46" width="6" height="92" rx="2" fill="#d97706" stroke="#2b1407" stroke-width="2"/>
      </g>

      <!-- โซนกลาง: พื้นป่าลึกลับ -->
      <path d="M 470,495 Q 720,425 990,435 Q 1140,455 1200,520 L 1200,900 L 500,900 Q 430,680 470,495 Z" fill="url(#gForest)"/>
      <!-- โซนล่าง: เนินทุ่งหญ้าหุบเขาแห่งสายลม -->
      <path d="M 0,680 Q 170,620 420,690 Q 650,730 820,820 Q 1000,880 1200,910 L 1200,1080 L 0,1080 Z" fill="url(#gMeadow)"/>
      <path d="M 0,680 Q 170,620 420,690 Q 650,730 820,820" fill="none" stroke="#a3e635" stroke-width="7" opacity="0.7"/>

      <!-- ===== แลนด์มาร์กโซน 1: ภูเขาหินหุบเขาแห่งสายลมมีดวงตาเรืองแสง ===== -->
      <g transform="translate(300,842)">
        <ellipse cx="0" cy="48" rx="92" ry="22" fill="rgba(0,0,0,0.22)"/>
        <!-- ยอดหินซ้าย-ขวา -->
        <path d="M-82,42 L-64,-22 L-38,18 L-28,-62 L32,-62 L62,-12 L84,42 Z" fill="#8b6b4a" stroke="#3a2614" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M-28,-62 L32,-62 L46,-26 L-40,-26 Z" fill="#4d7c0f" stroke="#24420a" stroke-width="3.5"/>
        <!-- ดวงตาสีเหลืองเรืองแสงข้างในถ้ำ -->
        <ellipse cx="8" cy="4" rx="7" ry="12" fill="#fef08a" filter="url(#gEyeGlow)"/>
        <ellipse cx="28" cy="4" rx="7" ry="12" fill="#fef08a" filter="url(#gEyeGlow)"/>
        <!-- รังไข่ขาวน่ารักทางซ้าย -->
        <ellipse cx="-44" cy="22" rx="18" ry="16" fill="#f8fafc" stroke="#334155" stroke-width="2.8"/>
        <path d="M-62,22 L-54,14 L-44,24 L-34,13 L-26,22" fill="none" stroke="#475569" stroke-width="2.4"/>
        <!-- พุ่มหญ้ารอบฐาน -->
        <circle cx="-68" cy="36" r="14" fill="#3f8f1c" stroke="#1e4a0c" stroke-width="2.5"/>
        <circle cx="70" cy="34" r="15" fill="#4ea322" stroke="#1e4a0c" stroke-width="2.5"/>
      </g>

      <!-- ก้อนหิน + หน้าผาขอบซ้าย-ขวา โซน 1 -->
      <path d="M 0,680 L 75,650 L 145,715 L 85,785 L 0,775 Z" fill="#a87c4f" stroke="#3b2611" stroke-width="4"/>
      <path d="M 730,858 L 795,830 L 845,882 L 800,928 L 718,910 Z" fill="#b48c59" stroke="#3f2b15" stroke-width="4"/>
      <path d="M 1055,890 L 1165,835 L 1200,900 L 1200,1080 L 980,1080 Z" fill="#1b3a2d"/>
      <!-- ทรายหน้าบอส 12 -->
      <ellipse cx="645" cy="805" rx="70" ry="26" fill="#e9d5a6" stroke="#c2a467" stroke-width="2.5" opacity="0.9"/>
      <polygon points="655,795 668,756 680,795" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>

      <!-- ===== แลนด์มาร์กโซน 2: ต้นไม้ยักษ์กลวงป่าลึกลับ + เห็ดม่วง ===== -->
      <g transform="translate(905,612)">
        <ellipse cx="0" cy="60" rx="108" ry="26" fill="rgba(0,0,0,0.28)"/>
        <path d="M-64,58 L-48,-52 L-82,-76 L-40,-82 L-22,-104 L18,-96 L48,-108 L56,-72 L86,-58 L46,-26 L68,58 Z" fill="#7c5634" stroke="#2d1c0d" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- ช่องโพรงไม้และดวงตาสีทอง -->
        <path d="M-32,58 Q-30,10 0,8 Q30,10 32,58 Z" fill="#3a2512" stroke="#1f1207" stroke-width="3"/>
        <ellipse cx="-14" cy="-16" rx="8" ry="11" fill="#fef08a" filter="url(#gEyeGlow)"/>
        <ellipse cx="14" cy="-16" rx="8" ry="11" fill="#fef08a" filter="url(#gEyeGlow)"/>
        <!-- เห็ดม่วงลายจุดด้านขวา -->
        <rect x="64" y="16" width="14" height="32" rx="5" fill="#e2e8f0" stroke="#334155" stroke-width="2.5"/>
        <ellipse cx="71" cy="14" rx="28" ry="18" fill="#7e22ce" stroke="#2e1065" stroke-width="3"/>
        <circle cx="58" cy="10" r="4.5" fill="#d8b4fe"/><circle cx="78" cy="7" r="5" fill="#d8b4fe"/><circle cx="72" cy="20" r="3.5" fill="#d8b4fe"/>
        <!-- ใบไม้งอกยอดต้นไม้ -->
        <circle cx="-38" cy="-84" r="18" fill="#4ade80" stroke="#14532d" stroke-width="2.5"/>
        <circle cx="24" cy="-94" r="20" fill="#22c55e" stroke="#14532d" stroke-width="2.5"/>
      </g>

      <!-- กลุ่มต้นสนขอบป่า -->
      <polygon points="1030,490 1075,380 1120,490" fill="#14532d" stroke="#052e16" stroke-width="3"/>
      <polygon points="1100,535 1152,415 1200,535" fill="#166534" stroke="#052e16" stroke-width="3"/>
      <polygon points="10,965 55,860 100,965" fill="#166534" stroke="#052e16" stroke-width="3"/>

      <!-- ===== แลนด์มาร์กโซน 3: เต็นท์สวนสนุก/ประตูอวกาศแห่งความมืด ===== -->
      <g transform="translate(350,312)">
        <ellipse cx="0" cy="48" rx="95" ry="24" fill="rgba(0,0,0,0.35)"/>
        <!-- เต็นท์ละครสัตว์ลายแดงขาว -->
        <path d="M-76,40 L-62,-18 L0,-76 L62,-18 L76,40 Z" fill="#7f1d1d" stroke="#0f172a" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M0,-76 L-28,40 L-8,40 Z" fill="#f8fafc" opacity="0.88"/>
        <path d="M0,-76 L16,40 L38,40 Z" fill="#f8fafc" opacity="0.88"/>
        <!-- ธงและเสายอดเต็นท์ -->
        <line x1="0" y1="-76" x2="0" y2="-102" stroke="#facc15" stroke-width="4"/>
        <polygon points="0,-102 26,-92 0,-82" fill="#facc15" stroke="#451a03" stroke-width="2"/>
        <!-- ซุ้มประตูมืดเรืองแสง -->
        <path d="M-24,40 Q0,-4 24,40 Z" fill="#090d1f" stroke="#facc15" stroke-width="3"/>
        <text x="0" y="28" text-anchor="middle" font-size="22" font-weight="900" fill="#fde047" filter="url(#gEyeGlow)">?</text>
        <!-- ป้ายไฟ CIRCUS -->
        <rect x="-42" y="-12" width="84" height="19" rx="5" fill="#1e1b4b" stroke="#f43f5e" stroke-width="2.5"/>
        <text x="0" y="2" text-anchor="middle" font-size="11" font-weight="900" fill="#fde047" letter-spacing="2">CIRCUS</text>
      </g>

      <!-- ออร่าหลุมอวกาศหลังบอสใหญ่ด่าน 36 -->
      <g transform="translate(816,134)">
        <circle cx="0" cy="0" r="56" fill="#7c3aed" opacity="0.32" filter="url(#gEyeGlow)"/>
        <circle cx="0" cy="0" r="42" fill="none" stroke="#c084fc" stroke-width="3.5" stroke-dasharray="10 8"/>
      </g>

      <!-- เส้นทางเดินเชื่อมด่านทั้ง 36 ด่าน (35 ช่วง) -->
      <g id="sm-paths-layer">${segsHTML}</g>
      <g id="sm-glow-layer"></g>
    </svg>`;
  }

  // ==================== สร้างหน้าจอ Stage Map ====================
  const scr = document.createElement("div");
  scr.id = "screen-stage-map";
  scr.innerHTML = `
    <div id="sm-scroll">
      <div id="sm-world">
        ${buildWorldDecorSVG()}
        <div class="sm-zone-mist" id="sm-mist-2" style="top:37%;height:29%"></div>
        <div class="sm-zone-mist" id="sm-mist-3" style="top:0;height:39%"></div>
        <div id="sm-decor-layer"></div>
        <div id="sm-nodes-layer"></div>
        <div id="sm-avatar-pin"></div>
      </div>
    </div>

    <!-- Top Bar -->
    <div class="sm-top">
      <div class="sm-top-l">
        <button class="sm-back" id="sm-back-btn">←</button>
        <span class="sm-title">สเตจหลัก</span>
      </div>
      <div class="sm-top-r">
        <div class="sm-res" id="sm-feather-pill">
          <span>🪶</span><span id="sm-feather">15/5</span><span class="r-plus">+</span>
        </div>
        <div class="sm-res" id="sm-gem-pill">
          <span>💎</span><span id="sm-gem">60</span><span class="r-plus">+</span>
          <span class="sm-promo">โปรโมชั่น</span>
        </div>
        <div class="sm-res" id="sm-coin-pill">
          <span>🪙</span><span id="sm-coin">800</span><span class="r-plus">+</span>
        </div>
        <button class="sm-drop-btn" id="sm-top-jump">▼</button>
      </div>
    </div>

    <!-- Bottom Difficulty + Quick Jump -->
    <div class="sm-bottom">
      <div class="sm-diffs">
        <button class="sm-diff-btn normal" data-diff="normal">🙂 NORMAL</button>
        <button class="sm-diff-btn hard" data-diff="hard">HARD</button>
        <button class="sm-diff-btn extreme" data-diff="extreme">EXTREME</button>
      </div>
      <div class="sm-jump-wrap">
        <div id="sm-jump-menu">
          <button class="sm-jm-item" data-jump="cur">📍 ไปด่านล่าสุดที่ปลดล็อค</button>
          <button class="sm-jm-item" data-jump="z1">🌿 หุบเขาแห่งสายลม (1–12)</button>
          <button class="sm-jm-item" data-jump="z2">🌲 ป่าลึกลับ (13–24)</button>
          <button class="sm-jm-item" data-jump="z3">🎪 สวนสนุกแห่งความมืด (25–36)</button>
        </div>
        <button class="sm-jump-btn" id="sm-jump-btn"><span>ไปที่สเตจ</span><span>▲</span></button>
      </div>
    </div>

    <!-- Stage Entry Popup -->
    <div id="sm-popup-bg">
      <div class="sm-popup">
        <div class="sm-p-head">
          <span id="sm-p-title">สเตจ 1</span>
          <button class="sm-p-close" id="sm-p-close">✕</button>
        </div>
        <div class="sm-p-body" id="sm-p-body"></div>
      </div>
    </div>

    <div id="sm-toast"></div>
  `;
  document.body.appendChild(scr);

  let cameFromMap = false;
  let toastT = null;
  let isAnimating = false;

  function showToast(msg) {
    const el = document.getElementById("sm-toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function refreshHUD() {
    document.getElementById("sm-feather").textContent = `${S.feathers}/${S.maxFeathers}`;
    document.getElementById("sm-gem").textContent = S.gems;
    document.getElementById("sm-coin").textContent = S.coins;

    scr.querySelectorAll(".sm-diff-btn").forEach(btn => {
      const d = btn.dataset.diff;
      btn.classList.toggle("active", d === S.curDiff);
      if (d === "extreme") {
        const open = isExtremeUnlocked();
        btn.classList.toggle("locked", !open);
        btn.innerHTML = open ? "💀 EXTREME" : "🔒 EXTREME";
      }
    });
  }

  function scrollToStage(st, smooth = false) {
    const scroller = document.getElementById("sm-scroll");
    const world = document.getElementById("sm-world");
    const pt = NODES[st] || NODES[1];
    const targetY = (pt[1] / 1080) * world.offsetHeight - scroller.clientHeight * 0.52;
    scroller.scrollTo({ top: Math.max(0, targetY), behavior: smooth ? "smooth" : "auto" });
  }

  function placeAvatarAt(st) {
    const pin = document.getElementById("sm-avatar-pin");
    const pt = NODES[st] || NODES[1];
    const lead = S.team.find(Boolean) || "commander";
    pin.innerHTML = charSVG(UNITS[lead], 28);
    pin.style.left = (pt[0] / 12) + "%";
    pin.style.top = (pt[1] / 10.8) + "%";
  }

  function renderStageMap(overrideUnlocked = null) {
    ensureStageData();
    refreshHUD();

    const diff = S.curDiff;
    const prog = S.stageProg[diff];
    // ถ้าระหว่างรอเล่นอนิเมชั่นปลดล็อค ให้วาดด่านปลายทางเป็น "ล็อคสีเทา" ก่อน!
    const visUnlocked = overrideUnlocked !== null ? overrideUnlocked : prog.unlocked;

    // 1. หมอกคลุมโซนที่ยังไม่ไปถึง (คงความสวยของฉากไว้)
    document.getElementById("sm-mist-2").classList.toggle("clear", visUnlocked >= 13);
    document.getElementById("sm-mist-3").classList.toggle("clear", visUnlocked >= 25);

    // 2. สีเส้นทางแต่ละช่วง (สว่างสีทรายทอง = ปลดล็อคแล้ว / หม่นสีหินเทา = ยังล็อค)
    for (let i = 1; i < TOTAL_STAGES; i++) {
      const outEl = document.getElementById(`sm-out-${i}`);
      const fillEl = document.getElementById(`sm-fill-${i}`);
      const unlockedSeg = (i + 1) <= visUnlocked;
      outEl.setAttribute("stroke", unlockedSeg ? "#4a2c14" : "#253042");
      fillEl.setAttribute("stroke", unlockedSeg ? "#e4ba75" : "#707a8a");
    }

    // 3. ป้ายชื่อโซน + หีบสมบัติ 100%
    const decor = document.getElementById("sm-decor-layer");
    decor.innerHTML = "";
    ZONES.forEach(z => {
      const sign = document.createElement("div");
      sign.className = "sm-sign";
      sign.style.left = (z.sign[0] / 12) + "%";
      sign.style.top  = (z.sign[1] / 10.8) + "%";
      sign.textContent = z.name;
      decor.appendChild(sign);

      const zoneCleared = Math.max(0, Math.min(12, prog.cleared - (z.start - 1)));
      const pct = Math.round((zoneCleared / 12) * 100);
      const chestKey = `${diff}_z${z.id}`;
      const opened = !!S.claimedChests[chestKey];
      const ready = pct >= 100 && !opened;

      const ch = document.createElement("button");
      ch.className = "sm-chest " + (opened ? "opened" : ready ? "ready" : "locked");
      ch.style.left = (z.chest[0] / 12) + "%";
      ch.style.top  = (z.chest[1] / 10.8) + "%";
      ch.innerHTML = `<span class="sm-chest-pct">${opened ? "เปิดแล้ว" : pct + "%"}</span><span class="sm-chest-ico">${opened ? "📭" : "🧰"}</span>`;
      ch.onclick = () => {
        if (opened) { showToast(`รับหีบสมบัติ 100% โซน${z.name}แล้ว`); return; }
        if (!ready) { showToast(`เคลียร์${z.name}ให้ครบ 12 ด่าน (${zoneCleared}/12) เพื่อเปิดหีบ!`); return; }
        S.claimedChests[chestKey] = true;
        S.coins += z.reward.coins;
        S.gems += z.reward.gems;
        if (Array.isArray(S.expCards)) {
          for (let k = 0; k < z.reward.exp5; k++) {
            S.expCards.push({ id: "cz" + Date.now() + k, name: "ลีโอนาร์ด", stars: 5, lvGain: 2, sell: 320 });
          }
        }
        SFX.win(); saveData(); renderStageMap();
        showToast(`🎁 รับรางวัล 100%! +${z.reward.coins}🪙 +${z.reward.gems}💎 +กบEXP 5★ x${z.reward.exp5}`);
      };
      decor.appendChild(ch);
    });

    // 4. วาดเหรียญด่านทั้ง 36 ด่าน
    const layer = document.getElementById("sm-nodes-layer");
    layer.innerHTML = "";
    for (let st = 1; st <= TOTAL_STAGES; st++) {
      const pt = NODES[st];
      const boss = isBossStage(st);
      const locked = st > visUnlocked;
      const cleared = st <= prog.cleared;
      const current = st === visUnlocked && !cleared;

      const node = document.createElement("button");
      node.id = `sm-node-${st}`;
      node.className = "sm-node" + (boss ? " boss" : "") + (locked ? " locked" : cleared ? " cleared" : " current");
      node.style.left = (pt[0] / 12) + "%";
      node.style.top  = (pt[1] / 10.8) + "%";

      const drop = STAGE_DROPS[st];
      node.innerHTML = `
        <div class="sm-coin">
          ${boss ? `<span class="sm-boss-horns">😈</span>` : ""}
          <span class="sm-coin-num">${st}</span>
          ${cleared ? `<span class="sm-clr-mark">✓</span>` : ""}
          ${locked ? `<span class="sm-lock-ico" id="sm-lock-${st}">🔒</span>` : ""}
        </div>
        <span class="sm-ev">${boss ? "BOSS" : "EVENT"}</span>
        ${drop ? `<span class="sm-drop">${drop}</span>` : ""}
      `;

      node.onclick = () => {
        if (isAnimating) return;
        if (st > prog.unlocked) {
          playLockShakeSFX();
          const lEl = document.getElementById(`sm-lock-${st}`);
          if (lEl) {
            lEl.classList.remove("shaking");
            void lEl.offsetWidth;
            lEl.classList.add("shaking");
          }
          showToast(`🔒 ต้องชนะด่าน ${st - 1} ก่อนเพื่อปลดล็อคด่าน ${st}!`);
          return;
        }
        SFX.click();
        openStagePopup(st);
      };
      layer.appendChild(node);
    }

    placeAvatarAt(visUnlocked);
  }

  // ==================== อนิเมชั่นปลดล็อคด่านใหม่ (กุญแจแตก -> สีขึ้นสด -> ตัวละครกระโดด) ====================
  function playUnlockAnimation(fromSt, toSt) {
    isAnimating = true;
    // เริ่มจากวาดให้ด่านปลายทางยังเป็น "ล็อคสีเทา" อยู่ก่อน
    renderStageMap(fromSt);
    setTimeout(() => scrollToStage(toSt, true), 120);

    // 1. กวาดแสงสีทองวิ่งตามเส้นทางเชื่อม from -> to
    const segD = makeSegPath(fromSt);
    const glowLayer = document.getElementById("sm-glow-layer");
    glowLayer.innerHTML = `<path id="sm-anim-path" class="sm-seg-glow" d="${segD}" stroke-width="10"/>`;
    const animPath = document.getElementById("sm-anim-path");
    const len = animPath && animPath.getTotalLength ? animPath.getTotalLength() : 140;
    if (animPath) {
      animPath.style.strokeDasharray = len;
      animPath.style.strokeDashoffset = len;
      animPath.style.transition = "stroke-dashoffset 0.52s ease-out";
      requestAnimationFrame(() => {
        setTimeout(() => { animPath.style.strokeDashoffset = "0"; }, 220);
      });
    }

    // เปลี่ยนสีเส้นทางใต้แสงทองให้เป็นสีทรายสว่าง
    setTimeout(() => {
      const outEl = document.getElementById(`sm-out-${fromSt}`);
      const fillEl = document.getElementById(`sm-fill-${fromSt}`);
      if (outEl) outEl.setAttribute("stroke", "#4a2c14");
      if (fillEl) fillEl.setAttribute("stroke", "#e4ba75");
    }, 450);

    // 2. เขย่าแม่กุญแจบนด่านใหม่
    const lockEl = document.getElementById(`sm-lock-${toSt}`);
    const nodeEl = document.getElementById(`sm-node-${toSt}`);
    setTimeout(() => {
      if (lockEl) lockEl.classList.add("shaking");
      playLockShakeSFX();
    }, 520);

    // 3. แม่กุญแจระเบิด + ประกายดาวกระจาย + ปลดล็อคสีสด!
    setTimeout(() => {
      playUnlockSFX();
      if (lockEl) {
        lockEl.classList.remove("shaking");
        lockEl.classList.add("burst");
      }
      if (nodeEl) {
        // วงคลื่นแสง
        const wave = document.createElement("div");
        wave.className = "sm-ring-wave";
        nodeEl.appendChild(wave);
        // ประกายดาว 12 ดวงระเบิดรอบเหรียญ
        const colors = ["#fef08a", "#38bdf8", "#f472b6", "#4ade80", "#ffffff"];
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2;
          const dist = 34 + Math.random() * 26;
          const sp = document.createElement("div");
          sp.className = "sm-spark";
          sp.style.background = colors[k % colors.length];
          sp.style.boxShadow = `0 0 8px ${colors[k % colors.length]}`;
          sp.style.setProperty("--tx", (Math.cos(ang) * dist).toFixed(1) + "px");
          sp.style.setProperty("--ty", (Math.sin(ang) * dist).toFixed(1) + "px");
          nodeEl.appendChild(sp);
        }
        // ลบสถานะ locked -> เปลี่ยนเป็นสีสดเด้งดึ๋ง!
        nodeEl.classList.remove("locked");
        nodeEl.classList.add("current", "color-pop");
      }
      // เปิดหมอกโซนถ้าข้ามเข้าโซนใหม่!
      if (toSt === 13) document.getElementById("sm-mist-2").classList.add("clear");
      if (toSt === 25) document.getElementById("sm-mist-3").classList.add("clear");
    }, 980);

    // 4. ตัวละครฮีโร่กระโดดไปยืนบนด่านใหม่ที่เพิ่งปลดล็อค!
    setTimeout(() => {
      placeAvatarAt(toSt);
      const z = getZoneOf(toSt);
      if (toSt === 13 || toSt === 25) {
        showToast(`🎉 เปิดโซนใหม่ "${z.name}" พร้อมด่าน ${toSt} แล้ว!`);
      } else {
        showToast(`🔓 ปลดล็อคด่าน ${toSt} (${DIFFS[S.curDiff].label}) แล้ว!`);
      }
    }, 1220);

    // 5. เคลียร์เอฟเฟกต์ชั่วคราวให้คลิกเล่นต่อได้
    setTimeout(() => {
      glowLayer.innerHTML = "";
      isAnimating = false;
      renderStageMap();
      // ถ้าเปิดปลดล็อค EXTREME ใหม่ แจ้งผู้เล่นทันที
      if (toSt === 36 && S.curDiff === "normal") {
        showToast("💀 ปลดล็อคบอสใหญ่ด่าน 36 แล้ว! เคลียร์เพื่อเปิด EXTREME");
      }
    }, 1820);
  }

  // ==================== Popup ก่อนกดลุยด่าน ====================
  function openStagePopup(st) {
    const z = getZoneOf(st);
    const diff = DIFFS[S.curDiff];
    const boss = isBossStage(st);
    const mini = isMiniBossStage(st);
    const cGain = Math.round((180 + st * 90) * diff.rwMult);
    const gGain = Math.round((12 + st * 6) * diff.rwMult);
    const xGain = Math.round((55 + st * 25) * diff.rwMult);
    const alreadyCleared = st <= S.stageProg[S.curDiff].cleared;

    document.getElementById("sm-p-title").textContent = `${boss ? "😈 BOSS " : "⚔️ "}สเตจ ${st} — ${diff.label}`;
    document.getElementById("sm-p-body").innerHTML = `
      <div class="sm-p-box">
        <div>
          <div style="font-size:13px;font-weight:900;color:#7c2d12">${z.name} (${stageLabel(st)})</div>
          <div style="font-size:10.5px;color:#6e4e34">${boss ? "บอสประจำโซน HP สูงมาก!" : mini ? "มีมินิบอสเฝ้าด่าน" : "กองทัพเอเลี่ยนและหุ่นอวกาศ"}</div>
        </div>
        <span style="padding:3px 9px;border-radius:99px;background:${alreadyCleared ? "#16a34a" : diff.badgeColor};color:${alreadyCleared ? "#fff" : "#3b1705"};font-size:10.5px;font-weight:900">
          ${alreadyCleared ? "เคลียร์แล้ว ✓" : "ยังไม่เคลียร์"}
        </span>
      </div>
      <div class="sm-p-box" style="flex-direction:column;align-items:flex-start;gap:4px">
        <div style="font-size:11px;color:#7c2d12">รางวัลเมื่อชนะ (${diff.th})</div>
        <div style="font-size:13px;font-weight:900">🪙 +${cGain} &nbsp;|&nbsp; 💎 +${gGain} &nbsp;|&nbsp; EXP +${xGain}</div>
        <div style="font-size:10.5px;color:#15803d">+ การ์ดลีโอนาร์ด (เพิ่ม EXP !) x${boss ? 2 : 1}</div>
      </div>
      <button class="sm-go-btn" id="sm-fight-btn">⚔️ ลุยด่าน ${st} (ใช้ 🪶 1)</button>
    `;
    document.getElementById("sm-fight-btn").onclick = () => {
      document.getElementById("sm-popup-bg").classList.remove("show");
      cameFromMap = true;
      window.startStage(st);
    };
    document.getElementById("sm-popup-bg").classList.add("show");
  }

  document.getElementById("sm-p-close").onclick = () => {
    SFX.click();
    document.getElementById("sm-popup-bg").classList.remove("show");
  };
  document.getElementById("sm-popup-bg").addEventListener("click", e => {
    if (e.target.id === "sm-popup-bg") document.getElementById("sm-popup-bg").classList.remove("show");
  });

  // ==================== เปิด / ปิด หน้าจอแผนที่ ====================
  window.openStageMap = function () {
    ensureStageData();
    SFX.click();
    scr.classList.add("show");
    document.getElementById("sm-jump-menu").classList.remove("show");

    const pend = S.pendingUnlock;
    if (pend && pend.diff === S.curDiff && pend.to <= TOTAL_STAGES) {
      S.pendingUnlock = null;
      saveData();
      playUnlockAnimation(pend.from, pend.to);
    } else {
      renderStageMap();
      setTimeout(() => scrollToStage(S.stageProg[S.curDiff].unlocked, false), 40);
    }
  };

  function closeStageMap() {
    SFX.click();
    cameFromMap = false;
    scr.classList.remove("show");
    document.getElementById("sm-popup-bg").classList.remove("show");
    renderLobby();
  }

  document.getElementById("sm-back-btn").onclick = closeStageMap;
  document.getElementById("sm-feather-pill").onclick = () => { refillFeathers(); refreshHUD(); };
  document.getElementById("sm-gem-pill").onclick = () => openModal("gacha");
  document.getElementById("sm-coin-pill").onclick = () => openModal("upgrade");

  // สลับความยาก NORMAL / HARD / EXTREME
  scr.querySelectorAll(".sm-diff-btn").forEach(btn => {
    btn.onclick = () => {
      const d = btn.dataset.diff;
      if (d === "extreme" && !isExtremeUnlocked()) {
        playLockShakeSFX();
        showToast("🔒 เคลียร์ NORMAL ด่าน 36 หรือ HARD ด่าน 12 เพื่อปลดล็อค EXTREME!");
        return;
      }
      SFX.click();
      S.curDiff = d;
      saveData();
      renderStageMap();
      setTimeout(() => scrollToStage(S.stageProg[d].unlocked, true), 40);
      showToast(`สลับเป็นโหมด ${DIFFS[d].label} (${DIFFS[d].th})`);
    };
  });

  // เมนูปุ่ม "ไปที่สเตจ ▲"
  const jm = document.getElementById("sm-jump-menu");
  const toggleJM = () => { SFX.click(); jm.classList.toggle("show"); };
  document.getElementById("sm-jump-btn").onclick = toggleJM;
  document.getElementById("sm-top-jump").onclick = toggleJM;
  jm.querySelectorAll(".sm-jm-item").forEach(it => {
    it.onclick = () => {
      SFX.click();
      jm.classList.remove("show");
      const target = it.dataset.jump;
      if (target === "cur") scrollToStage(S.stageProg[S.curDiff].unlocked, true);
      else if (target === "z1") scrollToStage(6, true);
      else if (target === "z2") scrollToStage(18, true);
      else if (target === "z3") scrollToStage(31, true);
    };
  });

  // ==================== เชื่อมเข้ากับ Lobby, startStage, endBattle และ exitBattle ====================
  const origOpenModal = window.openModal;
  window.openModal = function (type, param) {
    if (type === "stages") {
      openStageMap();
      return;
    }
    origOpenModal(type, param);
  };

  const origStartStage = window.startStage;
  window.startStage = function (st) {
    origStartStage(st);
    if (!B.active) return; // กรณีขนนกไม่พอ

    scr.classList.remove("show");
    const diff = DIFFS[S.curDiff];
    const boss = isBossStage(st);
    const mini = isMiniBossStage(st);

    // ปรับความยากป้อมศัตรูให้เข้ากับโหมด NORMAL / HARD / EXTREME และทั้ง 36 ด่าน
    B.enMaxHp = Math.round((950 + st * 390) * diff.hpMult * (boss ? 1.45 : mini ? 1.2 : 1.0));
    B.enHp = B.enMaxHp;
    document.getElementById("b-stage-txt").textContent = `${diff.label} ${st}`;

    // ถ้าเป็นด่านบอส ปล่อยบอสใหญ่ยืนเฝ้าหน้าป้อมทันที!
    if (boss || mini) {
      const bScale = (1 + (st - 1) * 0.19) * diff.hpMult;
      B.units.push({
        team: 1, x: B.worldW - 190, yOff: 0,
        hp: Math.round((boss ? 1900 : 1100) * bScale),
        maxHp: Math.round((boss ? 1900 : 1100) * bScale),
        atk: Math.round((boss ? 92 : 64) * (1 + (st - 1) * 0.1) * diff.atkMult),
        range: boss ? 86 : 68, spd: boss ? 34 : 44, cd: 1.35,
        atkT: 0, anim: 0, hurtT: 0,
        uniform: boss ? "#7f1d1d" : "#475569",
        skin: boss ? "#f87171" : "#94a3b8",
        helmet: boss ? "#450a0a" : "#1e293b",
        acc: "#facc15", kind: "enemy", proj: boss ? "#ef4444" : null, splash: boss ? 55 : 0
      });
    }
  };

  if (typeof endBattle === "function") {
    const origEndBattle = endBattle;
    endBattle = function (victory) {
      origEndBattle(victory);
      if (!victory) return;

      ensureStageData();
      const diff = S.curDiff;
      const dCfg = DIFFS[diff];
      const prog = S.stageProg[diff];
      const st = B.stage;

      // โบนัสความยากเพิ่ม (HARD / EXTREME)
      if (dCfg.rwMult > 1) {
        const extraC = Math.round((180 + st * 90) * (dCfg.rwMult - 1));
        const extraG = Math.round((12 + st * 6) * (dCfg.rwMult - 1));
        S.coins += extraC; S.gems += extraG;
        const rew = document.getElementById("res-rewards");
        if (rew) rew.innerHTML += `<br><span style="color:#fde047;font-weight:900">โบนัสโหมด ${dCfg.label}: 🪙 +${extraC} | 💎 +${extraG}</span>`;
      }

      // บอสแจกการ์ดลีโอนาร์ดเพิ่มอีก 1 ใบ!
      if (isBossStage(st) && Array.isArray(S.expCards)) {
        S.expCards.push({ id: "bs" + Date.now(), name: "ลีโอนาร์ด", stars: 5, lvGain: 2, sell: 320 });
      }

      // อัปเดตการปลดล็อคด่าน + ตั้งคิวอนิเมชั่นปลดล็อคตอนกลับหน้าแผนที่!
      if (st > prog.cleared) prog.cleared = st;
      if (st >= prog.unlocked && st < TOTAL_STAGES) {
        prog.unlocked = st + 1;
        S.pendingUnlock = { diff, from: st, to: st + 1 };
      }
      S.maxStage = Math.max(S.maxStage || 1, S.stageProg.normal.unlocked);
      saveData();
    };
  }

  const origExitBattle = window.exitBattle;
  window.exitBattle = function () {
    origExitBattle();
    if (cameFromMap) {
      openStageMap();
    }
  };

  // ซิงค์ตัวเลขทรัพยากรอัตโนมัติเวลาเปิดหน้าแผนที่ค้างไว้
  const origRenderLobby = renderLobby;
  renderLobby = function () {
    origRenderLobby();
    if (scr.classList.contains("show")) refreshHUD();
  };
})();
