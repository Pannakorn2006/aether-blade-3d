// ==================== GAME DATA, AUDIO & SHARED STATE ====================
const GAME_VERSION = "v0.5.4";
const SAVE_KEY = "aether_blade_v053";

const ITEMS = {
  // Weapons
  w_iron: { id:"w_iron", slot:"weapon", name:"ดาบเหล็กฝึกหัด", rarity:"common", atk:0, color:0xdbeafe, len:1.35, price:0 },
  w_wind: { id:"w_wind", slot:"weapon", name:"คาตานะวายุ", rarity:"rare", atk:14, color:0x34d399, len:1.6, price:350 },
  w_ogre: { id:"w_ogre", slot:"weapon", name:"ดาบยักษ์ราชาก๊อบลิน", rarity:"legendary", atk:34, color:0xfacc15, len:1.85, price:0 },
  w_cursed: { id:"w_cursed", slot:"weapon", name:"ดาบวิญญาณต้องสาป", rarity:"mythic", atk:62, color:0xe879f9, len:2.0, price:0 },
  // Headgear
  h_none: { id:"h_none", slot:"head", name:"ไม่สวมใส่", rarity:"common", hp:0, color:0x1e293b, price:0 },
  h_band: { id:"h_band", slot:"head", name:"ผ้าคาดหน้านักรบ", rarity:"rare", hp:60, color:0x3b82f6, price:250 },
  h_crown: { id:"h_crown", slot:"head", name:"มงกุฎราชาก๊อบลิน", rarity:"legendary", hp:160, color:0xfacc15, price:0 },
  h_knight: { id:"h_knight", slot:"head", name:"เกราะเศียรอัศวินมืด", rarity:"mythic", hp:320, color:0xc026d3, price:0 },
  // Cloaks
  c_none: { id:"c_none", slot:"cloak", name:"ผ้าคลุมนักผจญภัย", rarity:"common", atk:0, hp:0, color:0x1d4ed8, price:0 },
  c_crimson: { id:"c_crimson", slot:"cloak", name:"ผ้าคลุมอัศวินเพลิง", rarity:"epic", atk:10, hp:80, color:0xdc2626, price:500 },
  c_shadow: { id:"c_shadow", slot:"cloak", name:"ผ้าคลุมเงาต้องสาป", rarity:"mythic", atk:25, hp:200, color:0x7e22ce, price:0 }
};

const ELEMENTS = {
  wind: {
    id:"wind", name:"แก่นธาตุวายุ", ico:"🌪️", color:0x34d399, weight:50, rarity:"rare",
    skills: [
      { name:"พายุหมุน", ico:"🌪️", st:20, cd:4, m:1, dmg:1.6, type:"proj" },
      { name:"คมมีดวายุ", ico:"🍃", st:30, cd:7, m:15, dmg:2.2, type:"multi" },
      { name:"โบยบินวายุ", ico:"🪽", st:25, cd:8, m:30, dmg:2.5, type:"dash_aoe" }
    ]
  },
  fire: {
    id:"fire", name:"แก่นธาตุเพลิง", ico:"🔥", color:0xf97316, weight:30, rarity:"epic",
    skills: [
      { name:"ลูกบอลเพลิง", ico:"🔥", st:20, cd:4, m:1, dmg:1.8, type:"proj" },
      { name:"เสาเพลิงปะทุ", ico:"🌋", st:35, cd:8, m:15, dmg:2.6, type:"aoe" },
      { name:"พุ่งอัคคี", ico:"☄️", st:25, cd:9, m:30, dmg:2.9, type:"dash_aoe" }
    ]
  },
  lightning: {
    id:"lightning", name:"แก่นธาตุสายฟ้า", ico:"⚡", color:0x38bdf8, weight:15, rarity:"legendary",
    skills: [
      { name:"สายฟ้าฟาด", ico:"⚡", st:25, cd:4.5, m:1, dmg:2.1, type:"strike" },
      { name:"วงแหวนสายฟ้า", ico:"💠", st:35, cd:8, m:15, dmg:2.8, type:"aoe" },
      { name:"วาร์ปสายฟ้า", ico:"🌩️", st:30, cd:9, m:30, dmg:3.2, type:"dash_aoe" }
    ]
  },
  dark: {
    id:"dark", name:"แก่นธาตุความมืด", ico:"🌑", color:0xc026d3, weight:5, rarity:"mythic",
    skills: [
      { name:"บอลความมืด", ico:"🌑", st:25, cd:4, m:1, dmg:2.5, type:"proj" },
      { name:"หลุมดำปะทุ", ico:"🕳️", st:40, cd:8.5, m:15, dmg:3.4, type:"aoe" },
      { name:"เงาสังหาร", ico:"👁️", st:35, cd:10, m:30, dmg:4.0, type:"dash_aoe" }
    ]
  }
};

const SWORD_SKILLS = [
  { name:"คลื่นลม", ico:"🌊", st:20, cd:4, m:1, dmg:1.5, type:"proj" },
  { name:"ชาร์จดาบ", ico:"⚡", st:20, cd:10, m:1, dmg:0, type:"buff" },
  { name:"พายุคมดาบ", ico:"🌀", st:35, cd:8, m:15, dmg:2.8, type:"aoe" }
];

const QUESTS = {
  q_goblin: { id:"q_goblin", island:1, title:"กำจัดก๊อบลิน", target:"goblin", need:5, lv:1, exp:120, gold:160 },
  q_gking:  { id:"q_gking",  island:1, title:"ปราบราชาก๊อบลิน", target:"goblin_king", need:1, lv:10, exp:420, gold:600 },
  q_skel:   { id:"q_skel",   island:2, title:"กวาดล้างโครงกระดูก", target:"skeleton", need:5, lv:18, exp:560, gold:750 },
  q_cknight:{ id:"q_cknight",island:2, title:"พิชิตจอมอัศวินต้องสาป", target:"cursed_knight", need:1, lv:25, exp:1400, gold:1800 }
};

// Audio Engine (MMORPG Synth)
const SFX = {
  ctx: null, muted: false,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  play(type, combo = 1) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (type === "slash") {
      osc.type = combo === 3 ? "sawtooth" : "triangle";
      const f = combo === 1 ? 420 : combo === 2 ? 520 : 260;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + (combo === 3 ? 0.22 : 0.14));
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.23);
    } else if (type === "hit") {
      osc.type = "square";
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.1);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.start(t); osc.stop(t + 0.12);
    } else if (type === "skill") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.15);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.35);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.start(t); osc.stop(t + 0.37);
    } else if (type === "dash") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.15);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.start(t); osc.stop(t + 0.17);
    } else if (type === "levelup" || type === "loot") {
      osc.type = "triangle";
      const notes = type === "loot" ? [523, 659, 784, 1046] : [440, 554, 659, 880];
      notes.forEach((n, i) => osc.frequency.setValueAtTime(n, t + i * 0.08));
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.start(t); osc.stop(t + 0.43);
    }
  }
};

// Persistent Player State
const state = {
  lv: 1, exp: 0, gold: 100, statPts: 0,
  stats: { st: 0, def: 0, sword: 0, elem: 0 },
  hp: 120, st: 100,
  slot: "sword",
  element: null,
  mastery: { sword: { lv: 1, exp: 0 }, wind: { lv: 1, exp: 0 }, fire: { lv: 1, exp: 0 }, lightning: { lv: 1, exp: 0 }, dark: { lv: 1, exp: 0 } },
  owned: ["w_iron", "h_none", "c_none"],
  equip: { weapon: "w_iron", head: "h_none", cloak: "c_none" },
  upgrades: { w_iron: 0 },
  quest: null,
  island: 1,
  settings: { fpsCap: 60, quality: "high" }
};

// Shared Runtime Engine References
const G = {
  scene: null, camera: null, renderer: null, worldGroup: null,
  player: null, pParts: {}, targetRing: null,
  npcs: [], enemies: [], vfxList: [], lootDrops: [], portals: [],
  activeInteract: null,
  camYaw: 0, camPitch: 0.42,
  joyVec: { x: 0, y: 0 }, keys: {},
  comboStep: 0, comboTimer: 0, atkAnim: 0, atkType: 1,
  dashTimer: 0, swordBuffTimer: 0,
  cds: { s1: 0, s2: 0, s3: 0, dash: 0 },
  runCycle: 0, ringTimer: 0, ringTarget: null
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    Object.assign(state, d);
    state.stats = Object.assign({ st:0, def:0, sword:0, elem:0 }, d.stats || {});
    state.equip = Object.assign({ weapon:"w_iron", head:"h_none", cloak:"c_none" }, d.equip || {});
    state.upgrades = Object.assign({ w_iron:0 }, d.upgrades || {});
    state.settings = Object.assign({ fpsCap:60, quality:"high" }, d.settings || {});
    state.mastery = Object.assign({ sword:{lv:1,exp:0}, wind:{lv:1,exp:0}, fire:{lv:1,exp:0}, lightning:{lv:1,exp:0}, dark:{lv:1,exp:0} }, d.mastery || {});
  } catch (e) {}
}

function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}

function getMaxHP() {
  const hItem = ITEMS[state.equip.head] || ITEMS.h_none;
  const cItem = ITEMS[state.equip.cloak] || ITEMS.c_none;
  return 100 + (state.lv - 1) * 15 + state.stats.def * 20 + (hItem.hp || 0) + (cItem.hp || 0);
}
function getMaxST() { return 100 + state.stats.st * 10; }
function getExpNeed() { return Math.floor(100 * Math.pow(1.22, state.lv - 1)); }
function getSwordAtk() {
  const w = ITEMS[state.equip.weapon] || ITEMS.w_iron;
  const c = ITEMS[state.equip.cloak] || ITEMS.c_none;
  const upg = state.upgrades[w.id] || 0;
  const base = 18 + (state.lv - 1) * 2.5 + (w.atk || 0) + (c.atk || 0) + upg * 6;
  const buff = G.swordBuffTimer > 0 ? 1.25 : 1.0;
  return Math.round(base * (1 + state.stats.sword * 0.03) * buff);
}
function getElemAtk() {
  const base = 22 + (state.lv - 1) * 3;
  return Math.round(base * (1 + state.stats.elem * 0.03));
}
