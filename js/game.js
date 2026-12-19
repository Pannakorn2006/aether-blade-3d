// ==================== STRIKE OPS 3D - FPS ENGINE v0.4 (WARZONE 3-PLATE ARMOR + BREAK + DIRECTIONAL DAMAGE) ====================
const GOAL_KILLS = 30;
const MAX_ARMOR = 150;   // 3 Plates x 50
const PLATE_VAL = 50;
const MAX_PLATES = 5;
const BOT_NAMES = ["GHOST-AI", "VIPER-04", "REAPER", "KESTREL", "NOMAD-7", "SPECTRE"];

const WEAPONS = [
  {
    id: "m4", name: "M4A1", dmg: 26, headMult: 2.1, rpm: 680,
    magSize: 30, maxReserve: 150, reloadTime: 1.9, auto: true,
    hipSpread: 0.030, adsSpread: 0.0038, recoilPitch: 0.015, recoilKick: 0.055,
    hipPos: [0.20, -0.20, -0.34], adsPos: [0, -0.095, -0.22], adsFov: 48
  },
  {
    id: "pistol", name: "M1911", dmg: 34, headMult: 2.3, rpm: 340,
    magSize: 12, maxReserve: 60, reloadTime: 1.38, auto: false,
    hipSpread: 0.020, adsSpread: 0.0045, recoilPitch: 0.024, recoilKick: 0.070,
    hipPos: [0.18, -0.185, -0.35], adsPos: [0, -0.048, -0.26], adsFov: 56
  }
];

const SVG_ARMOR_HIT = `<svg viewBox="0 0 32 32" width="24" height="24">
  <path d="M16 3L5 7.5v8.2c0 6.8 4.7 12.6 11 14.3 6.3-1.7 11-7.5 11-14.3V7.5L16 3z"
        fill="rgba(56,189,248,0.85)" stroke="#e0f2fe" stroke-width="2"/>
</svg>`;

const SVG_ARMOR_BREAK = `<svg viewBox="0 0 36 36" width="32" height="32" style="filter:drop-shadow(0 0 8px #38bdf8)">
  <path d="M16.2 3.5L5.2 8.2v8.2c0 6.5 4.2 12.1 10.2 14.1l1.6-6.2-3.4-3.6 3.5-5.2-2.6-3.8 1.7-8.2z"
        fill="#38bdf8" stroke="#ffffff" stroke-width="1.6"/>
  <path d="M19.8 3.5l11 4.7v8.2c0 6.5-4.2 12.1-10.2 14.1l1.2-5.4-3.1-4.1 3.7-5.4-2.5-3.8-.1-8.3z"
        fill="#0ea5e9" stroke="#e0f2fe" stroke-width="1.6"/>
  <polygon points="3,5 7,3 6,8" fill="#bae6fd"/>
  <polygon points="33,6 29,3 30,9" fill="#bae6fd"/>
  <polygon points="29,28 34,26 31,32" fill="#7dd3fc"/>
</svg>`;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function easeOut(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// ==================== SUB-STEPPED SPRING PHYSICS ====================
class Spring {
  constructor(stiffness = 190, damping = 20) {
    this.val = 0; this.vel = 0; this.target = 0;
    this.k = stiffness; this.d = damping;
  }
  impulse(v) { this.vel += v; }
  reset(v = 0) { this.val = v; this.vel = 0; this.target = v; }
  update(dt) {
    const steps = dt > 0.016 ? 2 : 1;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const f = (this.target - this.val) * this.k - this.vel * this.d;
      this.vel += f * h;
      this.val += this.vel * h;
    }
    return this.val;
  }
}

// ==================== HYBRID REAL-SAMPLE (.MP3) + REALISTIC AUDIO ENGINE ====================
const SFX_FILES = {
  m4_shot:     "sfx/m4_shot.mp3",
  pistol_shot: "sfx/pistol_shot.mp3",
  m4_draw:     "sfx/m4_draw.mp3",
  pistol_draw: "sfx/pistol_draw.mp3",
  mag_out:     "sfx/mag_out.mp3",
  mag_in:      "sfx/mag_in.mp3",
  bolt_rack:   "sfx/bolt_rack.mp3",
  plate_in:    "sfx/plate_in.mp3",
  armor_break: "sfx/armor_break.mp3",
  hitmarker:   "sfx/hitmarker.mp3",
  slide:       "sfx/slide.mp3"
};

const SFX = {
  ctx: null, muted: false,
  noiseBuf: null, brownBuf: null,
  master: null, reverb: null, punchCurve: null,
  raw: {}, buffers: {}, decoding: {},

  preload() {
    Object.entries(SFX_FILES).forEach(([key, url]) => {
      fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(buf => {
          if (!buf || buf.byteLength < 512) return;
          this.raw[key] = buf;
          if (this.ctx) this.decodeOne(key);
        })
        .catch(() => {});
    });
  },

  decodeOne(key) {
    if (!this.ctx || !this.raw[key] || this.buffers[key] || this.decoding[key]) return;
    this.decoding[key] = true;
    try {
      this.ctx.decodeAudioData(
        this.raw[key].slice(0),
        decoded => { this.buffers[key] = decoded; this.decoding[key] = false; },
        () => { this.decoding[key] = false; }
      );
    } catch (e) {
      this.decoding[key] = false;
    }
  },

  decodeAll() {
    Object.keys(this.raw).forEach(k => this.decodeOne(k));
  },

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 16;
      comp.ratio.value = 5.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.14;
      comp.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = 0.96;
      master.connect(comp);
      this.master = master;

      const nLen = Math.floor(ctx.sampleRate * 0.7);
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;
      this.noiseBuf = nBuf;

      const bBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const bData = bBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < nLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.96 * b0 + w * 0.16;
        b1 = 0.84 * b1 + w * 0.34;
        b2 = 0.55 * b2 + w * 0.50;
        bData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 0.65));
      }
      this.brownBuf = bBuf;

      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 4.2);
      }
      this.punchCurve = curve;

      const irLen = Math.floor(ctx.sampleRate * 0.78);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const p = i / irLen;
          const decay = Math.pow(1 - p, 2.35);
          const slap = (i > ctx.sampleRate * 0.055 && i < ctx.sampleRate * 0.105) ? 1.55 : 1.0;
          const white = Math.random() * 2 - 1;
          lp = lp * 0.68 + white * 0.32;
          d[i] = lp * decay * slap * 0.65;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = irBuf;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.42;
      conv.connect(revGain);
      revGain.connect(master);
      this.reverb = conv;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.decodeAll();
  },

  playSample(key, vol = 1.0, pMin = 0.96, pMax = 1.04, sendReverb = 0.25, isDistant = false) {
    const buf = this.buffers[key];
    if (!buf || !this.ctx) return false;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = pMin + Math.random() * (pMax - pMin);

    let outNode = src;
    if (isDistant) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1150, t);
      src.connect(lp);
      outNode = lp;
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    outNode.connect(g);
    g.connect(this.master);

    if (sendReverb > 0 && this.reverb) {
      const rg = ctx.createGain();
      rg.gain.value = sendReverb;
      g.connect(rg);
      rg.connect(this.reverb);
    }
    src.start(t);
    return true;
  },

  blast(t, dur, useBrown, filterType, fStart, fEnd, q, vol, toReverb = false, saturate = false) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = useBrown ? this.brownBuf : this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(fStart, t);
    if (fEnd !== fStart) flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur);
    flt.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.003, dur * 0.12));
    g.gain.exponentialRampToValueAtTime(0.0007, t + dur);

    src.connect(flt);
    let tail = flt;
    if (saturate && this.punchCurve) {
      const ws = ctx.createWaveShaper();
      ws.curve = this.punchCurve;
      flt.connect(ws);
      tail = ws;
    }
    tail.connect(g);
    g.connect(this.master);
    if (toReverb && this.reverb) g.connect(this.reverb);
    src.start(t, Math.random() * 0.18);
    src.stop(t + dur + 0.02);
  },

  subPunch(t, dur, fStart, fEnd, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(fStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, fEnd), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  },

  shot(isPistol = false, vol = 1.0, isDistant = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;

    const key = isPistol ? "pistol_shot" : "m4_shot";
    if (this.playSample(key, vol * 1.05, 0.95, 1.05, isDistant ? 0.55 : 0.24, isDistant)) return;

    const t = this.ctx.currentTime;
    const j = 0.95 + Math.random() * 0.1;

    if (isDistant) {
      this.blast(t, 0.24, true, "bandpass", 580 * j, 160, 0.7, 0.55 * vol, true, true);
      this.subPunch(t, 0.11, 95 * j, 32, 0.35 * vol);
      return;
    }

    if (!isPistol) {
      this.blast(t, 0.022, false, "highpass", 1800 * j, 3600, 0.6, 0.52 * vol, false, true);
      this.blast(t, 0.16, true, "lowpass", 1900 * j, 220, 0.8, 0.88 * vol, true, true);
      this.blast(t + 0.012, 0.32, true, "bandpass", 620 * j, 150, 0.65, 0.48 * vol, true, false);
      this.subPunch(t, 0.11, 130 * j, 30, 0.78 * vol);
      this.blast(t + 0.014, 0.026, false, "bandpass", 2900 * j, 2100, 2.2, 0.16 * vol, false, false);
    } else {
      this.blast(t, 0.018, false, "highpass", 2200 * j, 4000, 0.7, 0.45 * vol, false, true);
      this.blast(t, 0.14, true, "lowpass", 1600 * j, 260, 0.9, 0.80 * vol, true, true);
      this.subPunch(t, 0.10, 155 * j, 38, 0.70 * vol);
      this.blast(t + 0.016, 0.028, false, "bandpass", 3400 * j, 2400, 2.4, 0.18 * vol, false, false);
    }
  },

  drawRack(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const key = isPistol ? "pistol_draw" : "m4_draw";
    if (this.playSample(key, 1.0, 0.97, 1.03, 0.14)) return;
    if (this.playSample("bolt_rack", 0.98, isPistol ? 1.12 : 0.98, isPistol ? 1.18 : 1.04, 0.14)) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.095, false, "bandpass", isPistol ? 2000 : 1700, isPistol ? 3200 : 2800, 2.2, 0.26);
    this.blast(t + 0.075, 0.02, false, "bandpass", 3900, 2600, 3.0, 0.24);
  },

  drawRackRelease(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const key = isPistol ? "pistol_draw" : "m4_draw";
    if (this.buffers[key] || this.buffers.bolt_rack) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.055, isPistol ? 205 : 165, 58, 0.38);
    this.blast(t, 0.04, true, "bandpass", 1650, 720, 1.8, 0.40, true, true);
    this.blast(t + 0.012, 0.032, false, "bandpass", 4000, 2600, 2.8, 0.30, true, false);
  },

  // ===== WARZONE ARMOR PLATE INSERT, ARMOR BREAK & LOOT AUDIO =====
  plateVelcro() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("plate_in", 0.95, 0.96, 1.04, 0.08)) return;
    // Tactical vest velcro rip & pouch pull
    const t = this.ctx.currentTime;
    this.blast(t, 0.16, false, "bandpass", 2400, 3800, 1.4, 0.16);
    this.blast(t + 0.08, 0.12, true, "bandpass", 900, 1500, 1.2, 0.18);
  },

  plateLock() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.buffers.plate_in) return; // Avoid double trigger when real plate_in.mp3 played
    // Heavy ceramic ballistic plate sliding down & locking into carrier!
    const t = this.ctx.currentTime;
    this.blast(t, 0.12, true, "bandpass", 750, 1300, 1.5, 0.24);
    this.subPunch(t + 0.07, 0.095, 130, 38, 0.55);
    this.blast(t + 0.07, 0.045, false, "bandpass", 2600, 1400, 2.2, 0.24);
  },

  armorBreak(isSelf = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("armor_break", isSelf ? 0.95 : 1.1, 0.96, 1.05, 0.18)) return;
    // Iconic Warzone Crystalline Ceramic Shatter!
    const t = this.ctx.currentTime;
    this.blast(t, 0.06, false, "highpass", 3400, 6200, 1.1, 0.42, true, true);
    this.blast(t + 0.02, 0.19, false, "bandpass", 4800, 2400, 1.8, 0.34, true, false);
    this.subPunch(t, 0.08, 175, 52, 0.36);
    // Shimmering ceramic shards
    [0.015, 0.042, 0.075, 0.115].forEach((d, idx) => {
      const f = 3800 + idx * 780 + Math.random() * 450;
      this.blast(t + d, 0.045, false, "bandpass", f, f * 0.85, 5.5, 0.16, true);
    });
  },

  armorHitSelf() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.07, 150, 48, 0.34);
    this.blast(t, 0.032, false, "bandpass", 2800, 1600, 2.6, 0.20);
  },

  lootPlate() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.08, true, "bandpass", 1100, 2200, 1.8, 0.18);
    this.subPunch(t + 0.03, 0.055, 680, 920, 0.12);
  },

  magOut(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("mag_out", 0.95, isPistol ? 1.08 : 0.97, isPistol ? 1.16 : 1.03, 0.1)) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.016, false, "bandpass", 3200, 2100, 2.8, 0.22);
    this.blast(t + 0.02, 0.11, true, "bandpass", 1100, 1850, 1.8, 0.24);
    this.subPunch(t + 0.06, 0.04, 145, 65, 0.18);
  },

  magInsert(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.buffers.mag_in) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.075, true, "bandpass", 950, 1750, 1.8, 0.20);
  },

  magSlap(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("mag_in", 1.0, isPistol ? 1.08 : 0.98, isPistol ? 1.15 : 1.03, 0.12)) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.075, isPistol ? 150 : 120, 42, 0.55);
    this.blast(t, 0.045, true, "lowpass", 1200, 320, 1.2, 0.36, false, true);
    this.blast(t + 0.016, 0.022, false, "bandpass", 3400, 2200, 2.6, 0.28);
  },

  boltPull(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("bolt_rack", 1.0, isPistol ? 1.10 : 0.98, isPistol ? 1.18 : 1.04, 0.14)) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.095, false, "bandpass", 1800, 2900, 2.2, 0.24);
    this.blast(t + 0.075, 0.02, false, "bandpass", 3800, 2600, 3.0, 0.22);
  },

  boltRelease(isPistol = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.buffers.bolt_rack) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.055, isPistol ? 200 : 165, 58, 0.36);
    this.blast(t, 0.038, true, "bandpass", 1600, 720, 1.8, 0.38, true, true);
    this.blast(t + 0.012, 0.032, false, "bandpass", 3900, 2600, 2.8, 0.28, true, false);
  },

  magDrop(vol = 1.0) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.04, 175, 70, 0.18 * vol);
    this.blast(t, 0.04, true, "bandpass", 1400, 680, 1.8, 0.20 * vol, true);
  },

  shellBounce(vol = 1.0) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 5400 + Math.random() * 1400;
    this.blast(t, 0.018, false, "bandpass", f, f * 0.9, 6.0, 0.09 * vol);
  },

  step(sprint = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const j = 0.9 + Math.random() * 0.2;
    this.subPunch(t, 0.045, (sprint ? 98 : 80) * j, 34, sprint ? 0.13 : 0.07);
    this.blast(t, 0.04, true, "bandpass", 820 * j, 360, 1.2, sprint ? 0.09 : 0.045);
  },

  land() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.09, 115, 32, 0.28);
    this.blast(t, 0.08, true, "lowpass", 950, 260, 1.0, 0.18);
  },

  slide() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("slide", 0.78, 0.94, 1.06, 0.15)) return;
    const t = this.ctx.currentTime;
    this.subPunch(t, 0.08, 125, 38, 0.22);
    this.blast(t, 0.42, true, "bandpass", 1450, 480, 0.85, 0.22, true);
  },

  weaponSwitch() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.09, true, "bandpass", 650, 1400, 1.2, 0.16);
    this.blast(t + 0.055, 0.025, false, "bandpass", 2800, 1900, 2.4, 0.16);
  },

  hitmarker(isHead = false, isKill = false, hitArmor = false) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    if (this.playSample("hitmarker", isKill ? 1.05 : 0.85, isHead ? 1.25 : hitArmor ? 1.12 : 0.98, isHead ? 1.32 : hitArmor ? 1.18 : 1.03, 0)) {
      if (isKill) this.subPunch(this.ctx.currentTime + 0.015, 0.09, 180, 62, 0.28);
      return;
    }
    const t = this.ctx.currentTime;
    this.blast(t, 0.022, false, "bandpass", isHead ? 3600 : hitArmor ? 3100 : 2400, 1600, 2.2, 0.28);
    if (hitArmor) this.blast(t, 0.024, false, "bandpass", 4400, 3200, 3.8, 0.16);
    if (isHead) this.blast(t, 0.038, false, "highpass", 3400, 5200, 1.2, 0.26, false, true);
    if (isKill) this.subPunch(t + 0.012, 0.085, 190, 65, 0.30);
  },

  empty() {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.blast(t, 0.018, false, "bandpass", 3200, 2000, 3.2, 0.22);
  }
};

SFX.preload();

// ==================== GAME STATE ====================
let scene, camera, renderer, raycaster;
let gunRoot, m4Model, pistolModel, muzzleFlashMesh, muzzleLight;
let VM = {};
let bots = [], fxList = [], plateDrops = [], dmgIndicators = [];
let sensLevels = [
  { name: "ต่ำ", val: 0.0038 },
  { name: "กลาง", val: 0.0056 },
  { name: "สูง", val: 0.0080 }
];
let sensIdx = 1;

const P = {
  pos: null,
  velY: 0,
  wasInAir: false,
  yaw: 0,
  pitch: 0,
  eyeH: 1.66,
  hp: 100,
  armor: MAX_ARMOR,
  plates: 3,
  lastHurt: 0,
  armorFlash: 0,
  alive: true,
  matchOver: false,
  kills: 0,
  deaths: 0,
  streak: 0,
  multiKills: 0,
  multiTimer: 0,
  uavReady: false,
  uavTimer: 0,
  // Weapons & Draw-Rack
  wIdx: 0,
  pendingWIdx: 0,
  switchState: "none",
  switchTimer: 0,
  drawDur: 0.92,
  drawFlags: { pull: false, release: false },
  ammo: [30, 12],
  reserve: [150, 60],
  fireCd: 0,
  reloading: false,
  reloadTimer: 0,
  reloadFlags: { out: false, dropped: false, slide: false, slap: false, pull: false, release: false },
  // Armor Plating State
  plating: false,
  plateTimer: 0,
  plateDur: 1.18,
  plateFlags: { velcro: false, insert: false },
  // Inspect State
  inspecting: false,
  inspectTimer: 0,
  inspectDur: 3.4,
  inspectFlags: { magOut: false, magIn: false, pull: false, release: false, flip: false },
  ads: false,
  adsBlend: 0,
  firing: false,
  semiLocked: false,
  boltKick: 0,
  camShake: 0,
  muzzleTimer: 0,
  // Locomotion
  joyX: 0, joyY: 0,
  keys: {},
  moveSpeedNorm: 0,
  strafeSmooth: 0,
  sprinting: false,
  sprintBlend: 0,
  sliding: false,
  slideBlend: 0,
  slideTimer: 0,
  slideCd: 0,
  slideDir: null,
  bobPhase: 0
};

// ==================== 3D BALLISTIC ARMOR PLATE BUILDER ====================
function buildArmorPlate3D(scale = 1.0) {
  const g = new THREE.Group();
  const matCeramic = new THREE.MeshPhongMaterial({ color: 0x162236, specular: 0x64748b, shininess: 65 });
  const matBlueRim = new THREE.MeshPhongMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.45, specular: 0xbae6fd, shininess: 110 });
  const matStrip   = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Main beveled-look tactical ceramic plate
  const main = new THREE.Mesh(new THREE.BoxGeometry(0.145 * scale, 0.175 * scale, 0.018 * scale), matCeramic);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.095 * scale, 0.032 * scale, 0.019 * scale), matCeramic);
  topCap.position.y = 0.098 * scale;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.152 * scale, 0.180 * scale, 0.012 * scale), matBlueRim);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.014 * scale, 0.022 * scale), matStrip);
  stripe.position.y = 0.035 * scale;
  const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.010 * scale, 0.022 * scale), matStrip);
  stripe2.position.y = -0.02 * scale;

  g.add(trim, main, topCap, stripe, stripe2);
  return g;
}

// ==================== TACTICAL GLOVED ARM & HAND BUILDER ====================
function buildTacticalArm(isLeft) {
  const arm = new THREE.Group();
  const s = isLeft ? 1 : -1;

  const matSleeve = new THREE.MeshPhongMaterial({ color: 0x262d47, specular: 0x475569, shininess: 35 });
  const matTrim   = new THREE.MeshPhongMaterial({ color: 0x6b7280, specular: 0xcbd5e1, shininess: 70 });
  const matAccent = new THREE.MeshPhongMaterial({ color: 0xd4a64a, specular: 0xfef08a, shininess: 110 });
  const matGlove  = new THREE.MeshPhongMaterial({ color: 0x1b202b, specular: 0x64748b, shininess: 55 });
  const matPad    = new THREE.MeshPhongMaterial({ color: 0x333c4d, specular: 0x94a3b8, shininess: 80 });
  const matSkin   = new THREE.MeshLambertMaterial({ color: 0xd8a888 });

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.076), matGlove);
  const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.024), matPad);
  knuckle.position.set(0, 0.022, -0.022);
  arm.add(palm, knuckle);

  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.042, 0.016), matGlove);
    f.position.set(s * 0.032, 0.008, -0.03 + i * 0.018);
    f.rotation.z = s * 0.35;
    arm.add(f);
  }

  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.056), matGlove);
  thumb.position.set(-s * 0.032, 0.016, -0.022);
  thumb.rotation.set(0.18, s * 0.25, 0);
  const thumbTip = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.019, 0.024), matSkin);
  thumbTip.position.set(-s * 0.037, 0.018, -0.052);
  arm.add(thumb, thumbTip);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.045, 10), matSkin);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.004, 0.056);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.043, 0.048, 10), matGlove);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.004, 0.088);
  const cuffAccent = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 6, 14), matAccent);
  cuffAccent.position.set(0, -0.004, 0.068);
  arm.add(wrist, cuff, cuffAccent);

  if (isLeft) {
    const watch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.034), matPad);
    watch.position.set(-0.006, 0.038, 0.082);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    dial.rotation.x = -Math.PI / 2;
    dial.position.set(-0.006, 0.046, 0.082);
    arm.add(watch, dial);
  }

  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.060, 0.54, 10), matSleeve);
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.010, 0.36);
  const armorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.28), matTrim);
  armorPlate.position.set(-s * 0.012, 0.038, 0.27);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), matAccent);
  button.position.set(-s * 0.012, 0.050, 0.16);
  arm.add(forearm, armorPlate, button);

  return arm;
}

// ==================== DETAILED FIRST-PERSON WEAPON MODELS ====================
function buildM4A1() {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshPhongMaterial({ color: 0x1a1f28, specular: 0x64748b, shininess: 75 });
  const gunMetal  = new THREE.MeshPhongMaterial({ color: 0x2f3846, specular: 0x94a3b8, shininess: 90 });
  const railMetal = new THREE.MeshPhongMaterial({ color: 0x222834, specular: 0x7c8ca0, shininess: 85 });
  const tanGrip   = new THREE.MeshPhongMaterial({ color: 0x6b5c47, specular: 0x8c7b65, shininess: 30 });
  const brassMat  = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 140 });
  const accentGold = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  const upperRec = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.30), gunMetal);
  upperRec.position.set(0, 0.014, 0.01);
  const lowerRec = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.046, 0.24), darkMetal);
  lowerRec.position.set(0, -0.026, 0.02);
  const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.045, 0.088), darkMetal);
  magWell.position.set(0, -0.054, -0.06);

  const chamberSlot = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.020, 0.058), new THREE.MeshBasicMaterial({ color: 0x090c12 }));
  chamberSlot.position.set(0, 0.018, -0.032);
  const chamberRound = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.042, 8), brassMat);
  chamberRound.rotation.x = Math.PI / 2;
  chamberRound.position.set(0.026, 0.018, -0.032);
  g.add(chamberSlot, chamberRound);

  const m4Bolt = new THREE.Group();
  const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.022, 0.075), new THREE.MeshPhongMaterial({ color: 0x64748b, specular: 0xffffff, shininess: 120 }));
  boltBody.position.set(0, 0.018, -0.02);
  const chargeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 0.022), darkMetal);
  chargeHandle.position.set(-0.048, 0.022, -0.03);
  m4Bolt.add(boltBody, chargeHandle);
  g.add(m4Bolt);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.066, 0.28), railMetal);
  handguard.position.set(0, 0.008, -0.27);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.52), darkMetal);
  topRail.position.set(0, 0.048, -0.11);
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.016, 0.032), darkMetal);
    vent.position.set(0, 0.018, -0.18 - i * 0.055);
    g.add(vent);
  }
  const peq = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.078), tanGrip);
  peq.position.set(0.042, 0.018, -0.32);
  const peqLed = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
  peqLed.position.set(0.042, 0.022, -0.28);
  g.add(peq, peqLed);

  const rearAccent = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.022), accentGold);
  rearAccent.position.set(0, 0.046, 0.13);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.22, 10), darkMetal);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.010, -0.46);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 0.055, 8), darkMetal);
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.010, -0.58);
  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.024), darkMetal);
  frontPost.position.set(0, 0.058, -0.39);

  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.052), tanGrip);
  pGrip.position.set(0, -0.095, 0.085); pGrip.rotation.x = 0.26;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.092, 0.24), darkMetal);
  stock.position.set(0, -0.008, 0.25);

  const m4Mag = new THREE.Group();
  m4Mag.position.set(0, -0.06, -0.062);
  const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.095, 0.068), tanGrip);
  magTop.position.set(0, -0.045, 0); magTop.rotation.x = 0.14;
  const magBullet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.048, 8), brassMat);
  magBullet.rotation.x = Math.PI / 2;
  magBullet.position.set(0, 0.002, -0.004);
  const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.085, 0.068), darkMetal);
  magBot.position.set(0, -0.118, -0.018); magBot.rotation.x = 0.30;
  const magStripe = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.012, 0.070), accentGold);
  magStripe.position.set(0, -0.135, -0.022); magStripe.rotation.x = 0.30;
  m4Mag.add(magTop, magBullet, magBot, magStripe);
  g.add(m4Mag);

  const optBase = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.020, 0.082), darkMetal);
  optBase.position.set(0, 0.058, -0.02);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.052, 0.054), darkMetal);
  frameL.position.set(-0.026, 0.095, -0.02);
  const frameR = frameL.clone(); frameR.position.x = 0.026;
  const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.006, 0.054), darkMetal);
  frameT.position.set(0, 0.121, -0.02);
  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.046, 0.046),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.13, side: THREE.DoubleSide })
  );
  lens.position.set(0, 0.095, -0.02);
  const redDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2222 })
  );
  redDot.position.set(0, 0.095, -0.02);

  g.add(upperRec, lowerRec, magWell, handguard, topRail, rearAccent, barrel, muzzle, frontPost, pGrip, stock, optBase, frameL, frameR, frameT, lens, redDot);

  const m4LeftArm = buildTacticalArm(true);
  m4LeftArm.position.set(-0.045, -0.032, -0.25);
  m4LeftArm.rotation.set(0.24, -0.58, -0.28);
  // Attach hidden 3D Ceramic Armor Plate inside Left Hand for Plating Animation
  const m4Plate = buildArmorPlate3D(1.0);
  m4Plate.position.set(0.03, -0.065, -0.04);
  m4Plate.rotation.set(0.15, 0.25, 0.05);
  m4Plate.visible = false;
  m4LeftArm.add(m4Plate);
  g.add(m4LeftArm);

  const m4RightArm = buildTacticalArm(false);
  m4RightArm.position.set(0.032, -0.095, 0.10);
  m4RightArm.rotation.set(0.32, 0.25, 0.18);
  g.add(m4RightArm);

  VM.m4Bolt = m4Bolt;
  VM.m4Mag = m4Mag;
  VM.m4ChamberRound = chamberRound;
  VM.m4MagBullet = magBullet;
  VM.m4LeftArm = m4LeftArm;
  VM.m4RightArm = m4RightArm;
  VM.m4Plate = m4Plate;
  VM.m4MagRest = { x: 0, y: -0.06, z: -0.062 };
  VM.m4LeftRest = { x: -0.045, y: -0.032, z: -0.25, rx: 0.24, ry: -0.58, rz: -0.28 };

  return g;
}

function buildPistol() {
  const g = new THREE.Group();
  const slideMat = new THREE.MeshPhongMaterial({ color: 0x2b3340, specular: 0xcbd5e1, shininess: 100 });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0x171c24 });
  const brassMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 140 });
  const glowMat  = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  const innerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), new THREE.MeshPhongMaterial({ color: 0x94a3b8, shininess: 120 }));
  innerBarrel.rotation.x = Math.PI / 2;
  innerBarrel.position.set(0, 0.020, -0.08);
  const pChamberRound = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), brassMat);
  pChamberRound.rotation.x = Math.PI / 2;
  pChamberRound.position.set(0, 0.022, -0.01);
  g.add(innerBarrel, pChamberRound);

  const pistolSlide = new THREE.Group();
  const slideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.044, 0.24), slideMat);
  slideMesh.position.set(0, 0.018, -0.04);
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  frontDot.position.set(0, 0.046, -0.15);
  const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), glowMat);
  rearL.position.set(-0.012, 0.046, 0.068);
  const rearR = rearL.clone(); rearR.position.x = 0.012;
  pistolSlide.add(slideMesh, frontDot, rearL, rearR);
  g.add(pistolSlide);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.026, 0.21), gripMat);
  frame.position.set(0, -0.012, -0.03);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.12, 0.056), gripMat);
  grip.position.set(0, -0.075, 0.045); grip.rotation.x = 0.24;
  g.add(frame, grip);

  const pistolMag = new THREE.Group();
  pistolMag.position.set(0, -0.08, 0.048);
  const pmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.115, 0.044), new THREE.MeshPhongMaterial({ color: 0x475569, shininess: 80 }));
  pmMesh.rotation.x = 0.24;
  pistolMag.add(pmMesh);
  g.add(pistolMag);

  const pRightArm = buildTacticalArm(false);
  pRightArm.position.set(0.026, -0.072, 0.068);
  pRightArm.rotation.set(0.28, 0.20, 0.15);
  g.add(pRightArm);

  const pLeftArm = buildTacticalArm(true);
  pLeftArm.position.set(-0.036, -0.076, 0.052);
  pLeftArm.rotation.set(0.26, -0.42, -0.22);
  const pPlate = buildArmorPlate3D(1.0);
  pPlate.position.set(0.03, -0.065, -0.04);
  pPlate.rotation.set(0.15, 0.25, 0.05);
  pPlate.visible = false;
  pLeftArm.add(pPlate);
  g.add(pLeftArm);

  VM.pistolSlide = pistolSlide;
  VM.pistolMag = pistolMag;
  VM.pChamberRound = pChamberRound;
  VM.pLeftArm = pLeftArm;
  VM.pPlate = pPlate;
  VM.pMagRest = { x: 0, y: -0.08, z: 0.048 };
  VM.pLeftRest = { x: -0.036, y: -0.076, z: 0.052, rx: 0.26, ry: -0.42, rz: -0.22 };

  return g;
}

function setupViewmodel() {
  gunRoot = new THREE.Group();
  m4Model = buildM4A1();
  pistolModel = buildPistol();
  pistolModel.visible = false;

  muzzleFlashMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.92 })
  );
  muzzleFlashMesh.scale.set(1, 1, 2.2);
  muzzleFlashMesh.position.set(0, 0.01, -0.62);
  muzzleFlashMesh.visible = false;

  muzzleLight = new THREE.PointLight(0xffb84d, 0, 10);
  muzzleLight.position.set(0, 0.04, -0.65);

  gunRoot.add(m4Model, pistolModel, muzzleFlashMesh, muzzleLight);
  camera.add(gunRoot);
  scene.add(camera);

  VM.sp = {
    swayX:       new Spring(165, 19),
    swayY:       new Spring(165, 19),
    recoilZ:     new Spring(320, 26),
    recoilX:     new Spring(260, 22),
    recoilZRoll: new Spring(220, 18),
    jumpY:       new Spring(185, 17),
    jumpRot:     new Spring(175, 16),
    camDip:      new Spring(140, 17),
    camRoll:     new Spring(115, 17),
    drawY:       new Spring(210, 22)
  };
}

// ==================== DROPPED ARMOR PLATE PICKUPS, SHELLS & MAGS ====================
function spawnArmorPlateDrop(pos) {
  if (plateDrops.length >= 8) {
    const old = plateDrops.shift();
    scene.remove(old.mesh);
  }
  const g = new THREE.Group();
  const plate = buildArmorPlate3D(2.0);
  plate.rotation.x = 0.25;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.32;
  g.add(plate, ring);
  g.position.set(pos.x, 0.36, pos.z);
  scene.add(g);
  plateDrops.push({ mesh: g, plate, life: 28.0 });
}

function spawnShellCasing() {
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.024, 6),
    new THREE.MeshPhongMaterial({ color: 0xfacc15, specular: 0xffffff, shininess: 120 })
  );
  const localPos = new THREE.Vector3(0.045, 0.02, -0.02);
  gunRoot.localToWorld(localPos);
  shell.position.copy(localPos);

  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const vel = right.multiplyScalar(1.9 + Math.random() * 0.9)
    .add(up.multiplyScalar(1.3 + Math.random() * 0.6));

  scene.add(shell);
  fxList.push({
    mesh: shell, life: 0.72, maxLife: 0.72, type: "phys",
    soundType: "shell", bounced: 0,
    vel, rotVel: new THREE.Vector3(14, 18, 12)
  });
}

function spawnDroppedMagazine(isPistol) {
  const srcMag = isPistol ? VM.pistolMag : VM.m4Mag;
  const worldPos = new THREE.Vector3();
  const worldQuat = new THREE.Quaternion();
  srcMag.getWorldPosition(worldPos);
  srcMag.getWorldQuaternion(worldQuat);

  const drop = srcMag.clone();
  drop.visible = true;
  drop.position.copy(worldPos);
  drop.quaternion.copy(worldQuat);

  const left = new THREE.Vector3(-1, 0, 0).applyQuaternion(camera.quaternion);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const vel = left.multiplyScalar(0.55).add(fwd.multiplyScalar(0.35)).add(new THREE.Vector3(0, -1.2, 0));

  scene.add(drop);
  fxList.push({
    mesh: drop, life: 1.5, maxLife: 1.5, type: "phys",
    soundType: "mag", bounced: 0,
    vel, rotVel: new THREE.Vector3(5.5, 2.5, 4.0)
  });
}

// ==================== RIG RESET + ARMOR PLATING + DRAW-RACK + RELOAD + INSPECT ====================
function resetWeaponRig() {
  if (!VM.m4Mag) return;
  VM.m4Mag.visible = true;
  VM.m4Mag.position.set(VM.m4MagRest.x, VM.m4MagRest.y, VM.m4MagRest.z);
  VM.m4Mag.rotation.set(0, 0, 0);
  VM.m4Bolt.position.z = 0;
  VM.m4LeftArm.position.set(VM.m4LeftRest.x, VM.m4LeftRest.y, VM.m4LeftRest.z);
  VM.m4LeftArm.rotation.set(VM.m4LeftRest.rx, VM.m4LeftRest.ry, VM.m4LeftRest.rz);
  if (VM.m4Plate) VM.m4Plate.visible = false;

  VM.pistolMag.visible = true;
  VM.pistolMag.position.set(VM.pMagRest.x, VM.pMagRest.y, VM.pMagRest.z);
  VM.pistolMag.rotation.set(0, 0, 0);
  VM.pistolSlide.position.z = 0;
  VM.pLeftArm.position.set(VM.pLeftRest.x, VM.pLeftRest.y, VM.pLeftRest.z);
  VM.pLeftArm.rotation.set(VM.pLeftRest.rx, VM.pLeftRest.ry, VM.pLeftRest.rz);
  if (VM.pPlate) VM.pPlate.visible = false;
}

function setProgressBar(show, text = "", pct = 0, isPlating = false) {
  const wrap = document.getElementById("reload-bar-wrap");
  if (!show) {
    wrap.style.display = "none";
    wrap.classList.remove("plating-mode");
    return;
  }
  wrap.style.display = "block";
  wrap.classList.toggle("plating-mode", isPlating);
  document.getElementById("reload-txt").textContent = text;
  document.getElementById("rl-fill").style.width = pct + "%";
}

function cancelPlating() {
  if (!P.plating) return;
  P.plating = false;
  P.plateTimer = 0;
  resetWeaponRig();
  setProgressBar(false);
  document.getElementById("btn-plate").classList.remove("plating");
  if (VM.sp) VM.sp.jumpRot.impulse(0.3);
}

function startPlating() {
  if (!P.alive || P.matchOver || P.reloading || P.switchState !== "none" || P.plating || !m4Model) return;
  if (P.armor >= MAX_ARMOR) {
    showStreakBanner("เกราะเต็ม 3 แผ่นแล้ว");
    return;
  }
  if (P.plates <= 0) {
    SFX.empty();
    showStreakBanner("ไม่มีแผ่นเกราะ! ยิงบอทเพื่อเก็บเกราะ");
    return;
  }
  if (P.inspecting) cancelInspect();
  P.ads = false;
  P.sprinting = false;
  document.getElementById("btn-ads").classList.remove("active");

  P.plating = true;
  P.plateDur = 1.18;
  P.plateTimer = P.plateDur;
  P.plateFlags = { velcro: false, insert: false };
  document.getElementById("btn-plate").classList.add("plating");
  setProgressBar(true, "INSERTING ARMOR PLATE...", 0, true);
}

// Warzone 3D Ceramic Armor Plate Insertion Animation!
function applyWarzonePlatePose(p) {
  const off = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
  const f = P.plateFlags;
  const arm = P.wIdx === 0 ? VM.m4LeftArm : VM.pLeftArm;
  const plate = P.wIdx === 0 ? VM.m4Plate : VM.pPlate;
  const rest = P.wIdx === 0 ? VM.m4LeftRest : VM.pLeftRest;

  // Smoothly tuck weapon down-right out of the way so left hand + armor plate take center stage
  const hold = p < 0.16 ? easeOut(p / 0.16) : p < 0.84 ? 1 : 1 - easeInOut((p - 0.84) / 0.16);
  off.dx =  0.095 * hold;
  off.dy = -0.115 * hold;
  off.dz =  0.045 * hold;
  off.rx = -0.34 * hold;
  off.ry = -0.28 * hold;
  off.rz = -0.26 * hold;

  if (p < 0.24) {
    // Stage 1: Left hand drops to vest pouch & grabs fresh ballistic plate
    if (!f.velcro && p > 0.05) { f.velcro = true; SFX.plateVelcro(); }
    const k = easeInOut(p / 0.24);
    plate.visible = (k > 0.65);
    arm.position.set(lerp(rest.x, -0.30, k), lerp(rest.y, -0.24, k), lerp(rest.z, -0.10, k));
    arm.rotation.set(lerp(rest.rx, 0.35, k), lerp(rest.ry, -0.12, k), lerp(rest.rz, -0.22, k));
  } else if (p < 0.56) {
    // Stage 2: Bring ceramic plate clearly up into view in front of chest carrier
    plate.visible = true;
    const k = easeOut((p - 0.24) / 0.32);
    arm.position.set(lerp(-0.30, -0.22, k), lerp(-0.24, 0.18, k), lerp(-0.10, -0.18, k));
    arm.rotation.set(lerp(0.35, -0.22, k), lerp(-0.12, -0.32, k), lerp(-0.22, -0.06, k));
  } else if (p < 0.82) {
    // Stage 3: Shove ceramic plate straight down into chest carrier with weighty thump!
    const k = easeInOut((p - 0.56) / 0.26);
    plate.visible = (k < 0.72);
    arm.position.set(lerp(-0.22, -0.24, k), lerp(0.18, -0.18, k), lerp(-0.18, -0.06, k));
    arm.rotation.set(lerp(-0.22, 0.42, k), lerp(-0.32, -0.15, k), lerp(-0.06, -0.20, k));
    if (k > 0.48 && !f.insert) {
      f.insert = true;
      SFX.plateLock();
      VM.sp.camDip.impulse(-0.62);
      VM.sp.jumpY.impulse(-0.38);
    }
  } else {
    // Stage 4: Snap left hand back onto weapon (or ready for next plate!)
    plate.visible = false;
    const k = easeInOut((p - 0.82) / 0.18);
    arm.position.set(lerp(-0.24, rest.x, k), lerp(-0.18, rest.y, k), lerp(-0.06, rest.z, k));
    arm.rotation.set(lerp(0.42, rest.rx, k), lerp(-0.15, rest.ry, k), lerp(-0.20, rest.rz, k));
  }
  return off;
}

function startDrawRack(fromSpawn = false) {
  if (!VM.sp) return;
  resetWeaponRig();
  P.switchState = "rack";
  P.drawDur = P.wIdx === 0 ? 0.92 : 0.78;
  P.switchTimer = P.drawDur;
  P.drawFlags = { pull: false, release: false };
  if (fromSpawn) VM.sp.drawY.reset(-0.30);
  VM.sp.drawY.target = 0;
  VM.sp.jumpRot.impulse(0.85);
}

function applyWarzoneDrawRackPose(p) {
  const off = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
  const f = P.drawFlags;

  if (P.wIdx === 0) {
    const lr = VM.m4LeftRest;
    let cant = p < 0.22 ? easeOut(p / 0.22) : p < 0.76 ? 1 : 1 - easeInOut((p - 0.76) / 0.24);
    off.dx = -0.055 * cant; off.dy = 0.025 * cant; off.dz = 0.042 * cant;
    off.rx = 0.20 * cant; off.ry = 0.18 * cant; off.rz = 0.42 * cant;

    if (p < 0.24) {
      const k = easeOut(p / 0.24);
      VM.m4LeftArm.position.set(lerp(-0.14, -0.08, k), lerp(-0.22, 0.02, k), lerp(-0.08, -0.03, k));
      VM.m4LeftArm.rotation.set(lerp(0.45, 0.15, k), -0.35, -0.15);
    } else if (p < 0.56) {
      if (!f.pull) { f.pull = true; SFX.drawRack(false); }
      const pull = easeOut((p - 0.24) / 0.32);
      VM.m4Bolt.position.z = pull * 0.080;
      VM.m4LeftArm.position.set(-0.08, 0.02, -0.03 + pull * 0.082);
      VM.m4LeftArm.rotation.set(0.15, -0.35, -0.15);
      off.dz += pull * 0.028; off.rz += pull * 0.11;
    } else if (p < 0.74) {
      if (!f.release) { f.release = true; SFX.drawRackRelease(false); VM.sp.recoilZ.impulse(-0.55); VM.sp.recoilX.impulse(0.48); }
      const snap = easeOut((p - 0.56) / 0.18);
      VM.m4Bolt.position.z = (1 - snap) * 0.080;
      VM.m4LeftArm.position.set(-0.08, 0.02, 0.052 - snap * 0.04);
      off.dz -= Math.sin(snap * Math.PI) * 0.022;
    } else {
      VM.m4Bolt.position.z = 0;
      const k = easeInOut((p - 0.74) / 0.26);
      VM.m4LeftArm.position.set(lerp(-0.08, lr.x, k), lerp(0.02, lr.y, k), lerp(0.012, lr.z, k));
      VM.m4LeftArm.rotation.set(lerp(0.15, lr.rx, k), lerp(-0.35, lr.ry, k), lerp(-0.15, lr.rz, k));
    }
  } else {
    const lr = VM.pLeftRest;
    let cant = p < 0.22 ? easeOut(p / 0.22) : p < 0.76 ? 1 : 1 - easeInOut((p - 0.76) / 0.24);
    off.dx = -0.045 * cant; off.dy = 0.028 * cant; off.dz = 0.038 * cant;
    off.rx = 0.26 * cant; off.ry = 0.22 * cant; off.rz = 0.46 * cant;

    if (p < 0.24) {
      const k = easeOut(p / 0.24);
      VM.pLeftArm.position.set(lerp(-0.14, -0.04, k), lerp(-0.22, 0.03, k), lerp(0.04, -0.04, k));
      VM.pLeftArm.rotation.set(lerp(0.42, 0.20, k), -0.35, -0.18);
    } else if (p < 0.56) {
      if (!f.pull) { f.pull = true; SFX.drawRack(true); }
      const pull = easeOut((p - 0.24) / 0.32);
      VM.pistolSlide.position.z = pull * 0.068;
      VM.pLeftArm.position.set(-0.04, 0.03, -0.04 + pull * 0.068);
      off.dz += pull * 0.026; off.rz += pull * 0.10;
    } else if (p < 0.74) {
      if (!f.release) { f.release = true; SFX.drawRackRelease(true); VM.sp.recoilZ.impulse(-0.50); VM.sp.recoilX.impulse(0.52); }
      const snap = easeOut((p - 0.56) / 0.18);
      VM.pistolSlide.position.z = (1 - snap) * 0.068;
      VM.pLeftArm.position.set(-0.04, 0.03, 0.028 - snap * 0.02);
      off.dz -= Math.sin(snap * Math.PI) * 0.020;
    } else {
      VM.pistolSlide.position.z = 0;
      const k = easeInOut((p - 0.74) / 0.26);
      VM.pLeftArm.position.set(lerp(-0.04, lr.x, k), lerp(0.03, lr.y, k), lerp(0.008, lr.z, k));
      VM.pLeftArm.rotation.set(lerp(0.20, lr.rx, k), lerp(-0.35, lr.ry, k), lerp(-0.18, lr.rz, k));
    }
  }
  return off;
}

function cancelInspect() {
  if (!P.inspecting) return;
  P.inspecting = false;
  P.inspectTimer = 0;
  resetWeaponRig();
  if (VM.sp) VM.sp.jumpRot.impulse(0.28);
}

function startInspect() {
  if (!P.alive || P.matchOver || P.reloading || P.plating || P.switchState !== "none" || P.inspecting || !m4Model) return;
  P.ads = false;
  P.sprinting = false;
  document.getElementById("btn-ads").classList.remove("active");

  P.inspecting = true;
  P.inspectDur = P.wIdx === 0 ? 3.4 : 2.6;
  P.inspectTimer = P.inspectDur;
  P.inspectFlags = { magOut: false, magIn: false, pull: false, release: false, flip: false };

  const hasRounds = P.ammo[P.wIdx] > 0;
  if (VM.m4ChamberRound) VM.m4ChamberRound.visible = hasRounds;
  if (VM.m4MagBullet) VM.m4MagBullet.visible = hasRounds;
  if (VM.pChamberRound) VM.pChamberRound.visible = hasRounds;

  SFX.weaponSwitch();
}

function applyWarzoneInspectPose(p) {
  const off = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
  const f = P.inspectFlags;

  if (P.wIdx === 0) {
    const lr = VM.m4LeftRest;
    const mr = VM.m4MagRest;

    const poseLeft   = { dx: -0.075, dy: 0.055, dz: 0.048, rx: 0.16, ry:  0.42, rz:  0.50 };
    const posePress  = { dx: -0.058, dy: 0.045, dz: 0.060, rx: 0.12, ry:  0.22, rz:  0.24 };
    const poseRight  = { dx: -0.048, dy: 0.042, dz: 0.032, rx: 0.10, ry: -0.26, rz: -0.52 };

    if (p < 0.16) {
      const k = easeInOut(p / 0.16);
      off.dx = lerp(0, poseLeft.dx, k); off.dy = lerp(0, poseLeft.dy, k); off.dz = lerp(0, poseLeft.dz, k);
      off.rx = lerp(0, poseLeft.rx, k); off.ry = lerp(0, poseLeft.ry, k); off.rz = lerp(0, poseLeft.rz, k);
    } else if (p < 0.46) {
      Object.assign(off, poseLeft);
      const k = (p - 0.16) / 0.30;
      if (k < 0.24) {
        const s = easeInOut(k / 0.24);
        VM.m4LeftArm.position.set(lerp(lr.x, -0.04, s), lerp(lr.y, -0.15, s), lerp(lr.z, -0.06, s));
        VM.m4LeftArm.rotation.set(lerp(lr.rx, 0.42, s), lerp(lr.ry, -0.25, s), lerp(lr.rz, -0.1, s));
      } else if (k < 0.50) {
        if (!f.magOut) { f.magOut = true; SFX.magOut(false); VM.sp.jumpY.impulse(-0.18); }
        const s = easeOut((k - 0.24) / 0.26);
        VM.m4Mag.position.set(mr.x - s * 0.03, mr.y - s * 0.14, mr.z - s * 0.02);
        VM.m4Mag.rotation.set(s * 0.35, 0, s * 0.26);
        VM.m4LeftArm.position.set(-0.04 - s * 0.04, -0.15 - s * 0.14, -0.06 - s * 0.01);
        VM.m4LeftArm.rotation.set(0.42 + s * 0.15, -0.25, -0.1 + s * 0.15);
      } else if (k < 0.74) {
        const sway = Math.sin(((k - 0.50) / 0.24) * Math.PI) * 0.012;
        VM.m4Mag.position.set(mr.x - 0.03, mr.y - 0.14 + sway, mr.z - 0.02);
        VM.m4Mag.rotation.set(0.35, 0, 0.26 + sway * 4);
        VM.m4LeftArm.position.set(-0.08, -0.29 + sway, -0.07);
        off.rz += sway * 2.2;
      } else {
        const s = easeInOut((k - 0.74) / 0.26);
        const inv = 1 - s;
        VM.m4Mag.position.set(mr.x - inv * 0.03, mr.y - inv * 0.14, mr.z - inv * 0.02);
        VM.m4Mag.rotation.set(inv * 0.35, 0, inv * 0.26);
        VM.m4LeftArm.position.set(-0.04 - inv * 0.04, -0.15 - inv * 0.14, -0.06 - inv * 0.01);
        VM.m4LeftArm.rotation.set(0.42 + inv * 0.15, -0.25, -0.1 + inv * 0.15);
        if (s > 0.78 && !f.magIn) { f.magIn = true; SFX.magSlap(false); VM.sp.jumpY.impulse(0.46); VM.sp.recoilX.impulse(0.7); }
        if (s > 0.72) off.dy += Math.sin(((s - 0.72) / 0.28) * Math.PI) * 0.022;
      }
    } else if (p < 0.72) {
      VM.m4Mag.position.set(mr.x, mr.y, mr.z);
      VM.m4Mag.rotation.set(0, 0, 0);
      const k = (p - 0.46) / 0.26;
      const trans = easeInOut(clamp01(k / 0.32));
      off.dx = lerp(poseLeft.dx, posePress.dx, trans); off.dy = lerp(poseLeft.dy, posePress.dy, trans); off.dz = lerp(poseLeft.dz, posePress.dz, trans);
      off.rx = lerp(poseLeft.rx, posePress.rx, trans); off.ry = lerp(poseLeft.ry, posePress.ry, trans); off.rz = lerp(poseLeft.rz, posePress.rz, trans);

      if (k < 0.30) {
        const s = easeOut(k / 0.30);
        VM.m4LeftArm.position.set(lerp(-0.04, -0.08, s), lerp(-0.15, 0.02, s), lerp(-0.06, -0.03, s));
        VM.m4LeftArm.rotation.set(lerp(0.42, 0.15, s), -0.35, -0.15);
      } else if (k < 0.68) {
        if (!f.pull) { f.pull = true; SFX.boltPull(false); }
        const pull = easeOut(clamp01((k - 0.30) / 0.24));
        VM.m4Bolt.position.z = pull * 0.056;
        VM.m4LeftArm.position.set(-0.08, 0.02, -0.03 + pull * 0.058);
        off.dz += pull * 0.018; off.rz -= pull * 0.12;
      } else {
        if (!f.release) { f.release = true; SFX.boltRelease(false); VM.sp.recoilZ.impulse(-0.42); }
        const snap = easeOut((k - 0.68) / 0.32);
        VM.m4Bolt.position.z = (1 - snap) * 0.056;
        VM.m4LeftArm.position.set(-0.08, 0.02, 0.028 - snap * 0.03);
      }
    } else if (p < 0.90) {
      VM.m4Bolt.position.z = 0;
      const k = (p - 0.72) / 0.18;
      if (!f.flip) { f.flip = true; SFX.weaponSwitch(); }
      const handRet = easeInOut(clamp01(k / 0.45));
      VM.m4LeftArm.position.set(lerp(-0.08, lr.x, handRet), lerp(0.02, lr.y, handRet), lerp(-0.002, lr.z, handRet));
      VM.m4LeftArm.rotation.set(lerp(0.15, lr.rx, handRet), lerp(-0.35, lr.ry, handRet), lerp(-0.15, lr.rz, handRet));

      const rollT = easeInOut(clamp01(k / 0.62));
      const floatS = Math.sin(k * Math.PI) * 0.012;
      off.dx = lerp(posePress.dx, poseRight.dx, rollT); off.dy = lerp(posePress.dy, poseRight.dy, rollT) + floatS; off.dz = lerp(posePress.dz, poseRight.dz, rollT);
      off.rx = lerp(posePress.rx, poseRight.rx, rollT); off.ry = lerp(posePress.ry, poseRight.ry, rollT); off.rz = lerp(posePress.rz, poseRight.rz, rollT);
    } else {
      VM.m4LeftArm.position.set(lr.x, lr.y, lr.z);
      VM.m4LeftArm.rotation.set(lr.rx, lr.ry, lr.rz);
      const k = easeInOut((p - 0.90) / 0.10);
      off.dx = lerp(poseRight.dx, 0, k); off.dy = lerp(poseRight.dy, 0, k); off.dz = lerp(poseRight.dz, 0, k);
      off.rx = lerp(poseRight.rx, 0, k); off.ry = lerp(poseRight.ry, 0, k); off.rz = lerp(poseRight.rz, 0, k);
    }
  } else {
    const lr = VM.pLeftRest;
    const poseLeft  = { dx: -0.068, dy: 0.048, dz: 0.052, rx: 0.22, ry:  0.46, rz:  0.44 };
    const poseRight = { dx: -0.045, dy: 0.038, dz: 0.032, rx: 0.14, ry: -0.34, rz: -0.58 };

    if (p < 0.22) {
      const k = easeInOut(p / 0.22);
      off.dx = lerp(0, poseLeft.dx, k); off.dy = lerp(0, poseLeft.dy, k); off.dz = lerp(0, poseLeft.dz, k);
      off.rx = lerp(0, poseLeft.rx, k); off.ry = lerp(0, poseLeft.ry, k); off.rz = lerp(0, poseLeft.rz, k);
    } else if (p < 0.56) {
      Object.assign(off, poseLeft);
      const k = (p - 0.22) / 0.34;
      if (k < 0.28) {
        const s = easeOut(k / 0.28);
        VM.pLeftArm.position.set(lerp(lr.x, -0.04, s), lerp(lr.y, 0.03, s), lerp(lr.z, -0.04, s));
      } else if (k < 0.68) {
        if (!f.pull) { f.pull = true; SFX.boltPull(true); }
        const pull = easeOut(clamp01((k - 0.28) / 0.24));
        VM.pistolSlide.position.z = pull * 0.045;
        VM.pLeftArm.position.set(-0.04, 0.03, -0.04 + pull * 0.045);
        off.dz += pull * 0.015;
      } else {
        if (!f.release) { f.release = true; SFX.boltRelease(true); VM.sp.recoilZ.impulse(-0.38); }
        const snap = easeOut((k - 0.68) / 0.32);
        VM.pistolSlide.position.z = (1 - snap) * 0.045;
        VM.pLeftArm.position.set(lerp(-0.04, lr.x, snap), lerp(0.03, lr.y, snap), lerp(0.005, lr.z, snap));
      }
    } else if (p < 0.84) {
      VM.pistolSlide.position.z = 0;
      VM.pLeftArm.position.set(lr.x, lr.y, lr.z);
      if (!f.flip) { f.flip = true; SFX.weaponSwitch(); }
      const k = (p - 0.56) / 0.28;
      const rollT = easeInOut(clamp01(k / 0.52));
      const floatS = Math.sin(k * Math.PI) * 0.01;
      off.dx = lerp(poseLeft.dx, poseRight.dx, rollT); off.dy = lerp(poseLeft.dy, poseRight.dy, rollT) + floatS; off.dz = lerp(poseLeft.dz, poseRight.dz, rollT);
      off.rx = lerp(poseLeft.rx, poseRight.rx, rollT); off.ry = lerp(poseLeft.ry, poseRight.ry, rollT); off.rz = lerp(poseLeft.rz, poseRight.rz, rollT);
    } else {
      const k = easeInOut((p - 0.84) / 0.16);
      off.dx = lerp(poseRight.dx, 0, k); off.dy = lerp(poseRight.dy, 0, k); off.dz = lerp(poseRight.dz, 0, k);
      off.rx = lerp(poseRight.rx, 0, k); off.ry = lerp(poseRight.ry, 0, k); off.rz = lerp(poseRight.rz, 0, k);
    }
  }
  return off;
}

function applyWarzoneReloadPose(p) {
  const off = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };
  const f = P.reloadFlags;

  if (P.wIdx === 0) {
    const lr = VM.m4LeftRest;
    const mr = VM.m4MagRest;

    let cant = p < 0.14 ? easeOut(p / 0.14) : p < 0.85 ? 1 : 1 - easeInOut((p - 0.85) / 0.15);
    off.dx = -0.055 * cant; off.dy = 0.025 * cant; off.dz = 0.04 * cant;
    off.rx = 0.24 * cant; off.ry = 0.18 * cant; off.rz = 0.48 * cant;

    if (p < 0.16) {
      const k = easeInOut(p / 0.16);
      VM.m4LeftArm.position.set(lerp(lr.x, -0.04, k), lerp(lr.y, -0.15, k), lerp(lr.z, -0.06, k));
      VM.m4LeftArm.rotation.set(lerp(lr.rx, 0.42, k), lerp(lr.ry, -0.25, k), lerp(lr.rz, -0.1, k));
    } else if (p < 0.38) {
      if (!f.out) { f.out = true; SFX.magOut(false); VM.sp.jumpY.impulse(-0.22); }
      const k = easeOut((p - 0.16) / 0.22);
      VM.m4Mag.position.set(mr.x, mr.y - k * 0.24, mr.z - k * 0.04);
      VM.m4Mag.rotation.x = k * 0.32;
      VM.m4LeftArm.position.set(-0.04 - k * 0.07, -0.15 - k * 0.24, -0.06 + k * 0.05);
      VM.m4LeftArm.rotation.set(0.42 + k * 0.25, -0.25, -0.1);
      off.dy -= Math.sin(k * Math.PI) * 0.014;
      if (k > 0.72 && !f.dropped) { f.dropped = true; spawnDroppedMagazine(false); VM.m4Mag.visible = false; }
    } else if (p < 0.65) {
      const k = easeInOut((p - 0.38) / 0.27);
      VM.m4Mag.visible = (k > 0.18);
      const lift = clamp01((k - 0.15) / 0.85);
      VM.m4Mag.position.set(mr.x - (1 - lift) * 0.05, mr.y - (1 - lift) * 0.30, mr.z + (1 - lift) * 0.05);
      VM.m4Mag.rotation.x = (1 - lift) * 0.28;
      VM.m4LeftArm.position.set(-0.11 + lift * 0.07, -0.39 + lift * 0.24, -0.01 - lift * 0.05);
      VM.m4LeftArm.rotation.set(0.65 - lift * 0.25, -0.25, -0.1);
      if (k > 0.54 && !f.slide) { f.slide = true; SFX.magInsert(false); }
      if (k > 0.84 && !f.slap)  { f.slap = true; SFX.magSlap(false); VM.sp.jumpY.impulse(0.55); VM.sp.recoilX.impulse(0.9); }
      if (k > 0.82) { const jolt = Math.sin(((k - 0.82) / 0.18) * Math.PI); off.dy += jolt * 0.026; off.rx += jolt * 0.07; }
    } else if (p < 0.86) {
      VM.m4Mag.visible = true; VM.m4Mag.position.set(mr.x, mr.y, mr.z); VM.m4Mag.rotation.set(0, 0, 0);
      const k = (p - 0.65) / 0.21;
      if (k < 0.30) {
        const s = easeOut(k / 0.30);
        VM.m4LeftArm.position.set(lerp(-0.04, -0.08, s), lerp(-0.15, 0.02, s), lerp(-0.06, -0.03, s));
        VM.m4LeftArm.rotation.set(lerp(0.4, 0.15, s), -0.35, -0.15);
      } else if (k < 0.72) {
        if (!f.pull) { f.pull = true; SFX.boltPull(false); }
        const pull = easeOut((k - 0.30) / 0.42);
        VM.m4Bolt.position.z = pull * 0.078;
        VM.m4LeftArm.position.set(-0.08, 0.02, -0.03 + pull * 0.082);
        off.dz += pull * 0.028; off.rz += pull * 0.10;
      } else {
        if (!f.release) { f.release = true; SFX.boltRelease(false); VM.sp.recoilZ.impulse(-0.55); }
        const snap = easeOut((k - 0.72) / 0.28);
        VM.m4Bolt.position.z = (1 - snap) * 0.078;
        VM.m4LeftArm.position.set(-0.08, 0.02, 0.052 - snap * 0.04);
        off.dz -= Math.sin(snap * Math.PI) * 0.024;
      }
    } else {
      VM.m4Bolt.position.z = 0;
      const k = easeInOut((p - 0.86) / 0.14);
      VM.m4LeftArm.position.set(lerp(-0.08, lr.x, k), lerp(0.02, lr.y, k), lerp(0.01, lr.z, k));
      VM.m4LeftArm.rotation.set(lerp(0.15, lr.rx, k), lerp(-0.35, lr.ry, k), lerp(-0.15, lr.rz, k));
    }
  } else {
    const lr = VM.pLeftRest;
    const mr = VM.pMagRest;

    let cant = p < 0.16 ? easeOut(p / 0.16) : p < 0.84 ? 1 : 1 - easeInOut((p - 0.84) / 0.16);
    off.dx = -0.04 * cant; off.dy = 0.03 * cant; off.rx = 0.34 * cant; off.rz = 0.52 * cant;

    if (p < 0.28) {
      if (!f.out && p > 0.06) { f.out = true; SFX.magOut(true); VM.sp.jumpY.impulse(-0.2); }
      const k = easeOut(p / 0.28);
      VM.pistolMag.position.set(mr.x, mr.y - k * 0.24, mr.z + k * 0.06);
      VM.pLeftArm.position.set(lerp(lr.x, -0.14, k), lerp(lr.y, -0.32, k), lerp(lr.z, 0.08, k));
      if (k > 0.65 && !f.dropped) { f.dropped = true; spawnDroppedMagazine(true); VM.pistolMag.visible = false; }
    } else if (p < 0.60) {
      const k = easeInOut((p - 0.28) / 0.32);
      VM.pistolMag.visible = (k > 0.15);
      const lift = clamp01((k - 0.15) / 0.85);
      VM.pistolMag.position.set(mr.x, mr.y - (1 - lift) * 0.28, mr.z + (1 - lift) * 0.07);
      VM.pLeftArm.position.set(lerp(-0.14, -0.02, lift), lerp(-0.32, -0.14, lift), lerp(0.08, 0.06, lift));
      if (k > 0.50 && !f.slide) { f.slide = true; SFX.magInsert(true); }
      if (k > 0.82 && !f.slap)  { f.slap = true; SFX.magSlap(true); VM.sp.jumpY.impulse(0.6); }
      if (k > 0.80) off.dy += Math.sin(((k - 0.80) / 0.20) * Math.PI) * 0.03;
    } else if (p < 0.86) {
      VM.pistolMag.visible = true; VM.pistolMag.position.set(mr.x, mr.y, mr.z);
      const k = (p - 0.60) / 0.26;
      if (k < 0.35) {
        const s = easeOut(k / 0.35);
        VM.pLeftArm.position.set(lerp(-0.02, -0.04, s), lerp(-0.14, 0.03, s), lerp(0.06, -0.04, s));
      } else if (k < 0.75) {
        if (!f.pull) { f.pull = true; SFX.boltPull(true); }
        const pull = easeOut((k - 0.35) / 0.40);
        VM.pistolSlide.position.z = pull * 0.065;
        VM.pLeftArm.position.set(-0.04, 0.03, -0.04 + pull * 0.065);
        off.dz += pull * 0.025;
      } else {
        if (!f.release) { f.release = true; SFX.boltRelease(true); VM.sp.recoilZ.impulse(-0.5); }
        const snap = easeOut((k - 0.75) / 0.25);
        VM.pistolSlide.position.z = (1 - snap) * 0.065;
        off.dz -= Math.sin(snap * Math.PI) * 0.02;
      }
    } else {
      VM.pistolSlide.position.z = 0;
      const k = easeInOut((p - 0.86) / 0.14);
      VM.pLeftArm.position.set(lerp(-0.04, lr.x, k), lerp(0.03, lr.y, k), lerp(0.02, lr.z, k));
      VM.pLeftArm.rotation.set(lr.rx, lr.ry, lr.rz);
    }
  }
  return off;
}

// ==================== TACTICAL ENEMY BOTS (WITH WARZONE ARMOR) ====================
function createBot(index) {
  const g = new THREE.Group();
  const armorMat = new THREE.MeshLambertMaterial({ color: 0x232933 });
  const vestMat  = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const skinMat  = new THREE.MeshLambertMaterial({ color: 0xdcb89b });

  const botObj = {
    name: BOT_NAMES[index % BOT_NAMES.length],
    mesh: g, hitMeshes: [], hp: 100, armor: 100, alive: true,
    respawnTimer: 0, fireCd: 1.0 + Math.random(), lastShotTime: -10,
    strafeDir: Math.random() < 0.5 ? -1 : 1, strafeTimer: 1.5,
    patrolTarget: new THREE.Vector3(), walkPhase: Math.random() * 6
  };

  function tag(m, isHead = false) {
    m.castShadow = true;
    m.userData = { bot: botObj, isHead };
    botObj.hitMeshes.push(m);
    return m;
  }

  const legL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legL.position.set(-0.18, 0.39, 0);
  const legR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), armorMat));
  legR.position.set(0.18, 0.39, 0);
  const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), vestMat));
  torso.position.set(0, 1.12, 0);
  const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.38), visorMat);
  lightL.position.set(-0.32, 1.4, 0);
  const lightR = lightL.clone(); lightR.position.x = 0.32;
  const armL = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armL.position.set(-0.42, 1.12, 0.12); armL.rotation.x = -0.8;
  const armR = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), armorMat));
  armR.position.set(0.42, 1.12, 0.12); armR.rotation.x = -0.8;
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.75), new THREE.MeshLambertMaterial({ color: 0x111827 }));
  gun.position.set(0.26, 1.18, 0.52);
  const head = tag(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.40, 0.38), skinMat), true);
  head.position.set(0, 1.68, 0);
  const helm = tag(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), armorMat), true);
  helm.position.set(0, 1.82, 0);
  const visor = tag(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.06), visorMat), true);
  visor.position.set(0, 1.70, 0.19);

  g.add(legL, legR, torso, lightL, lightR, armL, armR, gun, head, helm, visor);
  botObj.legL = legL; botObj.legR = legR;
  scene.add(g);
  respawnBot(botObj);
  bots.push(botObj);
}

function respawnBot(bot) {
  let best = BOT_SPAWNS[0], bestD = -1;
  for (let i = 0; i < 4; i++) {
    const sp = BOT_SPAWNS[Math.floor(Math.random() * BOT_SPAWNS.length)];
    const d = Math.hypot(sp.x - P.pos.x, sp.z - P.pos.z);
    if (d > bestD) { bestD = d; best = sp; }
  }
  bot.mesh.position.set(best.x + (Math.random() - 0.5) * 2, 0, best.z + (Math.random() - 0.5) * 2);
  bot.hp = 100;
  bot.armor = 100; // 2 Warzone Armor Plates on Bots
  bot.alive = true;
  bot.mesh.visible = true;
  bot.fireCd = 0.9 + Math.random() * 0.6;
  pickBotPatrol(bot);
}

function pickBotPatrol(bot) {
  bot.patrolTarget.set((Math.random() - 0.5) * 38, 0, (Math.random() - 0.5) * 38);
}

function hasLineOfSight(fromVec, toVec) {
  const dir = toVec.clone().sub(fromVec);
  const dist = dir.length();
  dir.normalize();
  raycaster.set(fromVec, dir);
  raycaster.far = dist;
  return raycaster.intersectObjects(MAP_SOLIDS, false).length === 0;
}

// ==================== DIRECTIONAL DAMAGE INDICATOR (360° LIVE TRACKING) ====================
function addDamageIndicator(attackerPos, isArmorHit) {
  if (!attackerPos) return;
  const container = document.getElementById("dmg-indicators");
  if (!container) return;

  const el = document.createElement("div");
  el.className = "dmg-arc" + (isArmorHit ? " armor-hit" : "");
  container.appendChild(el);

  const item = { x: attackerPos.x, z: attackerPos.z, life: 1.15, maxLife: 1.15, el };
  dmgIndicators.push(item);
  if (dmgIndicators.length > 6) {
    const old = dmgIndicators.shift();
    old.el.remove();
  }
  updateSingleDamageIndicator(item);
}

function updateSingleDamageIndicator(item) {
  const dx = item.x - P.pos.x;
  const dz = item.z - P.pos.z;
  const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
  const rgtX =  Math.cos(P.yaw), rgtZ = -Math.sin(P.yaw);
  const dotF = dx * fwdX + dz * fwdZ;
  const dotR = dx * rgtX + dz * rgtZ;
  const deg = Math.atan2(dotR, dotF) * (180 / Math.PI);
  item.el.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  item.el.style.opacity = clamp01(item.life / item.maxLife).toFixed(2);
}

// ==================== SHOOTING, ARMOR BREAK FEEDBACK & RELOAD ====================
function spawnTracer(startPos, endPos, color = 0xffe066) {
  const geo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  fxList.push({ mesh: line, life: 0.065, maxLife: 0.065, type: "line" });
}

function spawnImpact(pos, color = 0xfef08a, scale = 0.14) {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(scale, 0),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
  );
  m.position.copy(pos);
  scene.add(m);
  fxList.push({ mesh: m, life: 0.16, maxLife: 0.16, type: "pop" });
}

let hmTimeout = null;
function showHitmarker(isHead, isKill, hitArmor = false) {
  const el = document.getElementById("hitmarker");
  el.classList.remove("kill", "head", "armor", "show");
  void el.offsetWidth;
  if (isKill) el.classList.add("kill");
  else if (isHead) el.classList.add("head");
  else if (hitArmor) el.classList.add("armor");
  el.classList.add("show");
  clearTimeout(hmTimeout);
  hmTimeout = setTimeout(() => el.classList.remove("show"), 150);
}

let badgeTimeout = null;
function showArmorBadge(isBreak) {
  const el = document.getElementById("armor-badge");
  if (!el) return;
  el.classList.remove("show-hit", "show-break");
  el.innerHTML = isBreak ? SVG_ARMOR_BREAK : SVG_ARMOR_HIT;
  void el.offsetWidth;
  el.classList.add(isBreak ? "show-break" : "show-hit");
  clearTimeout(badgeTimeout);
  badgeTimeout = setTimeout(() => {
    el.classList.remove("show-hit", "show-break");
  }, isBreak ? 560 : 210);
}

function addKillfeed(killer, victim, weapon, isHead, isEnemyKill = false) {
  const kf = document.getElementById("killfeed");
  const row = document.createElement("div");
  row.className = "kf-row" + (isEnemyKill ? " enemy-kill" : "");
  const hs = isHead ? " 🎯" : "";
  row.innerHTML = `<span style="color:${isEnemyKill ? '#f87171' : '#38bdf8'}">${killer}</span> <span style="color:#94a3b8">[${weapon}${hs}]</span> ${victim}`;
  kf.prepend(row);
  if (kf.children.length > 4) kf.lastChild.remove();
  setTimeout(() => row.remove(), 3600);
}

let streakTimeout = null;
function showStreakBanner(text, color = "#facc15") {
  const el = document.getElementById("streak-banner");
  el.textContent = text;
  el.style.color = color;
  el.style.opacity = "1";
  clearTimeout(streakTimeout);
  streakTimeout = setTimeout(() => { el.style.opacity = "0"; }, 2100);
}

function fireWeapon() {
  if (!P.alive || P.matchOver || P.reloading || P.switchState !== "none" || P.fireCd > 0 || !P.pos) return;
  if (P.inspecting) cancelInspect();
  if (P.plating) cancelPlating();

  const w = WEAPONS[P.wIdx];
  if (P.ammo[P.wIdx] <= 0) {
    SFX.empty();
    startReload();
    return;
  }

  P.ammo[P.wIdx]--;
  P.fireCd = 60 / w.rpm;
  P.sprinting = false;
  if (!w.auto) P.semiLocked = true;

  SFX.shot(w.id === "pistol", 1.0, false);

  const adsMult = P.ads ? 0.62 : 1.0;
  VM.sp.recoilZ.impulse((w.recoilKick * 28) * (P.ads ? 0.8 : 1.0));
  VM.sp.recoilX.impulse((w.id === "pistol" ? 2.4 : 1.55) * adsMult);
  VM.sp.recoilZRoll.impulse((Math.random() - 0.5) * 1.45 * adsMult);
  P.camShake = Math.min(0.012, P.camShake + 0.0055 * adsMult);
  P.boltKick = 1.0;

  P.pitch = Math.min(1.38, P.pitch + w.recoilPitch * adsMult);
  P.yaw += (Math.random() - 0.5) * 0.0065 * adsMult;

  P.muzzleTimer = 0.045;
  muzzleFlashMesh.visible = true;
  muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
  muzzleFlashMesh.position.z = w.id === "m4" ? -0.62 : -0.24;
  muzzleLight.intensity = 2.4;

  spawnShellCasing();

  const ch = document.getElementById("crosshair");
  ch.style.transform = "translate(-50%,-50%) scale(1.28)";
  setTimeout(() => { ch.style.transform = "translate(-50%,-50%) scale(1)"; }, 70);

  const sp = P.ads ? w.adsSpread : P.sliding ? w.hipSpread * 0.55 : w.hipSpread;
  const sx = (Math.random() - 0.5) * sp * 2;
  const sy = (Math.random() - 0.5) * sp * 2;
  raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);
  raycaster.far = 95;

  const wallHits = raycaster.intersectObjects(MAP_SOLIDS, false);
  const wallDist = wallHits.length > 0 ? wallHits[0].distance : 999;

  const aliveHitMeshes = [];
  bots.forEach(b => { if (b.alive) aliveHitMeshes.push(...b.hitMeshes); });
  const botHits = raycaster.intersectObjects(aliveHitMeshes, false);

  const muzzleWorld = new THREE.Vector3();
  muzzleFlashMesh.getWorldPosition(muzzleWorld);
  let endPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 70);

  if (botHits.length > 0 && botHits[0].distance < wallDist) {
    const hit = botHits[0];
    endPoint = hit.point;
    const { bot, isHead } = hit.object.userData;
    const dmg = Math.round(w.dmg * (isHead ? w.headMult : 1.0));

    // Apply damage through Bot Armor first (Warzone style!)
    const hadArmor = bot.armor > 0;
    let armorBroke = false;
    if (hadArmor) {
      if (bot.armor > dmg) {
        bot.armor -= dmg;
      } else {
        const overflow = dmg - bot.armor;
        bot.armor = 0;
        bot.hp -= overflow;
        armorBroke = true;
      }
    } else {
      bot.hp -= dmg;
    }

    const impactColor = armorBroke ? 0x7dd3fc : hadArmor ? 0x38bdf8 : isHead ? 0xfacc15 : 0xef4444;
    spawnImpact(hit.point, impactColor, armorBroke ? 0.24 : isHead ? 0.19 : 0.13);

    const killed = bot.hp <= 0;
    showHitmarker(isHead, killed, hadArmor);
    if (armorBroke) {
      showArmorBadge(true);
      SFX.armorBreak(false);
    } else if (hadArmor) {
      showArmorBadge(false);
      SFX.hitmarker(isHead, killed, true);
    } else {
      SFX.hitmarker(isHead, killed, false);
    }

    if (killed) handleBotKilled(bot, w.name, isHead);
  } else if (wallHits.length > 0) {
    endPoint = wallHits[0].point;
    spawnImpact(wallHits[0].point, 0xffe082, 0.11);
  }

  spawnTracer(muzzleWorld, endPoint, 0xffe066);
  updateAmmoUI();
  if (P.ammo[P.wIdx] === 0 && P.reserve[P.wIdx] > 0) {
    setTimeout(() => { if (!P.reloading && P.ammo[P.wIdx] === 0) startReload(); }, 220);
  }
}

function handleBotKilled(bot, weaponName, isHead) {
  bot.alive = false;
  bot.mesh.visible = false;
  bot.respawnTimer = 3.2;

  // Drop a glowing blue Armor Plate on the ground to loot!
  spawnArmorPlateDrop(bot.mesh.position);

  P.kills++;
  P.streak++;
  P.multiKills = P.multiTimer > 0 ? P.multiKills + 1 : 1;
  P.multiTimer = 4.2;

  addKillfeed("YOU", bot.name, weaponName, isHead, false);

  if (P.streak === 3 && !P.uavReady && P.uavTimer <= 0) {
    P.uavReady = true;
    document.getElementById("btn-uav").style.display = "block";
    showStreakBanner("UAV READY! (3 KILL STREAK)");
  } else if (P.multiKills === 2) showStreakBanner("DOUBLE KILL!");
  else if (P.multiKills === 3) showStreakBanner("TRIPLE KILL!");
  else if (P.multiKills >= 4) showStreakBanner("FURY KILL!");
  else if (isHead) showStreakBanner("HEADSHOT!");

  document.getElementById("ui-kills").textContent = P.kills;
  if (P.kills >= GOAL_KILLS) endMatch(true);
}

function startReload() {
  const w = WEAPONS[P.wIdx];
  if (P.reloading || P.switchState !== "none" || P.ammo[P.wIdx] >= w.magSize || P.reserve[P.wIdx] <= 0) return;
  if (P.inspecting) cancelInspect();
  if (P.plating) cancelPlating();
  P.reloading = true;
  P.reloadTimer = w.reloadTime;
  P.reloadFlags = { out: false, dropped: false, slide: false, slap: false, pull: false, release: false };
  P.ads = false;
  document.getElementById("btn-ads").classList.remove("active");
  setProgressBar(true, "RELOADING...", 0, false);
}

function switchWeapon(idx) {
  if (idx === P.wIdx && P.switchState === "none") return;
  if (!P.alive || !m4Model) return;
  if (P.switchState === "down" && P.pendingWIdx === idx) return;

  if (P.inspecting) cancelInspect();
  if (P.plating) cancelPlating();
  P.reloading = false;
  P.ads = false;
  resetWeaponRig();
  setProgressBar(false);
  document.getElementById("btn-ads").classList.remove("active");

  P.pendingWIdx = idx;
  P.switchState = "down";
  P.switchTimer = 0.14;
  VM.sp.drawY.target = -0.34;
  SFX.weaponSwitch();
}

function cancelSlide(withPop = true) {
  if (!P.sliding) return;
  P.sliding = false;
  P.slideTimer = 0;
  P.slideCd = 0.22;
  if (withPop) {
    VM.sp.jumpY.impulse(0.42);
    VM.sp.jumpRot.impulse(0.95);
    VM.sp.camDip.impulse(0.45);
    SFX.step(true);
  }
}

function triggerSlide() {
  if (!P.alive || !P.pos || P.pos.y > 0.06) return;
  if (P.inspecting) cancelInspect();
  if (P.plating) cancelPlating();
  if (P.sliding) {
    if (P.slideTimer < 0.44) cancelSlide(true);
    return;
  }
  if (P.slideCd > 0) return;

  P.sliding = true;
  P.slideTimer = 0.58;
  const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
  const rgtX = Math.cos(P.yaw), rgtZ = -Math.sin(P.yaw);
  let ix = P.joyX, iy = P.joyY;
  if (P.keys.KeyW || P.keys.ArrowUp) iy -= 1;
  if (P.keys.KeyS || P.keys.ArrowDown) iy += 1;
  if (P.keys.KeyA || P.keys.ArrowLeft) ix -= 1;
  if (P.keys.KeyD || P.keys.ArrowRight) ix += 1;
  const mag = Math.hypot(ix, iy);
  if (mag > 0.2) {
    P.slideDir.set(fwdX * (-iy / mag) + rgtX * (ix / mag), 0, fwdZ * (-iy / mag) + rgtZ * (ix / mag)).normalize();
  } else {
    P.slideDir.set(fwdX, 0, fwdZ).normalize();
  }

  VM.sp.jumpY.impulse(-0.55);
  VM.sp.jumpRot.impulse(-1.35);
  VM.sp.camDip.impulse(-0.85);
  SFX.slide();
}

function triggerJump() {
  if (!P.alive || !P.pos) return;
  if (P.sliding) {
    cancelSlide(true);
    return;
  }
  if (P.pos.y <= 0.03) {
    P.velY = 7.7;
    VM.sp.jumpY.impulse(-0.62);
    VM.sp.jumpRot.impulse(1.65);
    SFX.step(true);
  }
}

function activateUAV() {
  if (!P.uavReady) return;
  P.uavReady = false;
  P.uavTimer = 22.0;
  document.getElementById("btn-uav").style.display = "none";
  document.getElementById("uav-tag").style.display = "block";
  showStreakBanner("UAV ONLINE — ENEMIES REVEALED", "#38bdf8");
  SFX.hitmarker(true, false, false);
}

function hurtPlayer(dmg, attackerName, attackerPos) {
  if (!P.alive || P.matchOver) return;
  P.lastHurt = performance.now() * 0.001;
  VM.sp.recoilX.impulse(0.6);
  VM.sp.camRoll.impulse((Math.random() - 0.5) * 0.65);

  const hadArmor = P.armor > 0;
  let armorAbsorbedAll = false;

  if (hadArmor) {
    if (P.armor > dmg) {
      P.armor -= dmg;
      armorAbsorbedAll = true;
      P.armorFlash = 0.55;
      SFX.armorHitSelf();
    } else {
      const rem = dmg - P.armor;
      P.armor = 0;
      P.hp = Math.max(0, P.hp - rem);
      P.armorFlash = 0.95;
      SFX.armorBreak(true);
      showStreakBanner("เกราะแตก! กดปุ่มเกราะเพื่อใส่ใหม่", "#38bdf8");
    }
  } else {
    P.hp = Math.max(0, P.hp - dmg);
  }

  // Spawn live 360° Directional Damage Indicator pointing toward attacker!
  addDamageIndicator(attackerPos, armorAbsorbedAll);

  if (!armorAbsorbedAll) {
    const vig = document.getElementById("dmg-vignette");
    vig.style.opacity = Math.min(0.95, 0.35 + (1 - P.hp / 100) * 0.65);
  }

  updateHPUI();
  updateArmorUI();

  if (P.hp <= 0) {
    P.alive = false;
    P.deaths++;
    P.streak = 0;
    P.firing = false;
    P.ads = false;
    P.reloading = false;
    P.plating = false;
    P.inspecting = false;
    P.sliding = false;
    P.switchState = "none";
    VM.sp.drawY.reset(0);
    resetWeaponRig();
    setProgressBar(false);
    document.getElementById("btn-plate").classList.remove("plating");
    document.getElementById("ui-deaths").textContent = P.deaths;
    addKillfeed(attackerName, "YOU", "RIFLE", false, true);

    if (P.deaths >= GOAL_KILLS) {
      endMatch(false);
    } else {
      showStreakBanner("ELIMINATED — RESPAWNING...", "#f87171");
      setTimeout(respawnPlayer, 2200);
    }
  }
}

function respawnPlayer() {
  if (P.matchOver) return;
  const sp = BOT_SPAWNS[Math.floor(Math.random() * BOT_SPAWNS.length)];
  P.pos.set(sp.x * 0.85, 0, sp.z * 0.85);
  P.velY = 0; P.wasInAir = false;
  P.hp = 100;
  P.armor = MAX_ARMOR;
  P.plates = 3;
  P.armorFlash = 0;
  P.alive = true;
  P.sliding = false; P.slideBlend = 0;
  P.inspecting = false; P.plating = false; P.reloading = false;
  P.ammo = [WEAPONS[0].magSize, WEAPONS[1].magSize];
  P.reserve = [WEAPONS[0].maxReserve, WEAPONS[1].maxReserve];
  setProgressBar(false);
  document.getElementById("btn-plate").classList.remove("plating");
  document.getElementById("dmg-vignette").style.opacity = 0;
  document.getElementById("armor-vignette").style.opacity = 0;
  dmgIndicators.forEach(d => d.el.remove());
  dmgIndicators = [];
  updateHPUI();
  updateArmorUI();
  updateAmmoUI();
  startDrawRack(true);
}

function endMatch(victory) {
  P.matchOver = true;
  P.firing = false;
  const ov = document.getElementById("overlay-screen");
  document.getElementById("overlay-title").textContent = victory ? "VICTORY" : "DEFEAT";
  document.getElementById("overlay-title").style.color = victory ? "#facc15" : "#f87171";
  document.getElementById("overlay-sub").textContent = `KILLS: ${P.kills}  |  DEATHS: ${P.deaths}`;
  ov.style.display = "flex";
}

window.restartMatch = () => {
  document.getElementById("overlay-screen").style.display = "none";
  P.kills = 0; P.deaths = 0; P.streak = 0; P.uavReady = false; P.uavTimer = 0;
  P.matchOver = false;
  document.getElementById("ui-kills").textContent = "0";
  document.getElementById("ui-deaths").textContent = "0";
  document.getElementById("btn-uav").style.display = "none";
  document.getElementById("uav-tag").style.display = "none";
  plateDrops.forEach(d => scene.remove(d.mesh));
  plateDrops = [];
  respawnPlayer();
  bots.forEach(respawnBot);
};

window.cycleSens = () => {
  sensIdx = (sensIdx + 1) % sensLevels.length;
  document.getElementById("btn-sens").textContent = "ความไว: " + sensLevels[sensIdx].name;
};

window.toggleMute = () => {
  SFX.muted = !SFX.muted;
  document.getElementById("btn-mute").textContent = SFX.muted ? "🔇" : "🔊";
};
window.switchWeapon = switchWeapon;
window.activateUAV = activateUAV;
window.startInspect = startInspect;
window.startPlating = startPlating;

function updateAmmoUI() {
  document.getElementById("ammo-0").innerHTML = `${P.ammo[0]} <span>/ ${P.reserve[0]}</span>`;
  document.getElementById("ammo-1").innerHTML = `${P.ammo[1]} <span>/ ${P.reserve[1]}</span>`;
}
function updateHPUI() {
  const fill = document.getElementById("hp-fill");
  fill.style.width = P.hp + "%";
  fill.classList.toggle("low", P.hp < 35);
}
function updateArmorUI() {
  for (let i = 0; i < 3; i++) {
    const segFill = clamp01((P.armor - i * PLATE_VAL) / PLATE_VAL) * 100;
    const el = document.getElementById(`armor-seg-${i}`);
    if (el) el.style.width = segFill + "%";
  }
  const cnt = document.getElementById("plate-count");
  if (cnt) cnt.textContent = P.plates;
  const btn = document.getElementById("btn-plate");
  if (btn) {
    btn.classList.toggle("empty", P.plates <= 0);
    btn.classList.toggle("needs-plate", P.armor < MAX_ARMOR && P.plates > 0 && !P.plating);
  }
}

// ==================== MOBILE MULTI-TOUCH + PC CONTROLS ====================
function setupInputs() {
  const joy = document.getElementById("joy-zone");
  const knob = document.getElementById("joy-knob");
  const sprintInd = document.getElementById("sprint-ind");
  let joyId = null;

  function updateJoy(cx, cy) {
    const r = joy.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2);
    const dy = cy - (r.top + r.height / 2);
    const maxR = r.width * 0.44;
    const dist = Math.min(Math.hypot(dx, dy), maxR);
    const ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px))`;
    P.joyX = (Math.cos(ang) * dist) / maxR;
    P.joyY = (Math.sin(ang) * dist) / maxR;
    P.sprinting = (P.joyY < -0.74 && !P.ads && !P.firing && !P.reloading && !P.inspecting && !P.plating && P.switchState === "none");
    sprintInd.style.opacity = P.sprinting ? "1" : "0";
  }

  joy.addEventListener("pointerdown", e => { joyId = e.pointerId; joy.setPointerCapture(joyId); updateJoy(e.clientX, e.clientY); SFX.init(); });
  joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY); });
  const endJoy = e => {
    if (e.pointerId === joyId) {
      joyId = null; P.joyX = 0; P.joyY = 0; P.sprinting = false;
      sprintInd.style.opacity = "0";
      knob.style.transform = "translate(-50%,-50%)";
    }
  };
  joy.addEventListener("pointerup", endJoy);
  joy.addEventListener("pointercancel", endJoy);

  const cv = document.getElementById("game-canvas");
  let lookId = null, lookX = 0, lookY = 0;

  function applyLookDelta(dx, dy) {
    const s = sensLevels[sensIdx].val * (P.ads ? 0.56 : 1.0);
    P.yaw -= dx * s;
    P.pitch = Math.max(-1.32, Math.min(1.32, P.pitch - dy * s));
    if (VM.sp) {
      const swayGain = P.ads ? 0.0022 : 0.0082;
      VM.sp.swayX.impulse(Math.max(-0.55, Math.min(0.55, -dx * swayGain)));
      VM.sp.swayY.impulse(Math.max(-0.40, Math.min(0.40, dy * swayGain * 0.8)));
    }
  }

  cv.addEventListener("pointerdown", e => {
    if (e.pointerId === joyId || lookId !== null) return;
    lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
    SFX.init();
  });
  window.addEventListener("pointermove", e => {
    if (e.pointerId === lookId) {
      applyLookDelta(e.clientX - lookX, e.clientY - lookY);
      lookX = e.clientX; lookY = e.clientY;
    }
  });
  const endLook = e => { if (e.pointerId === lookId) lookId = null; };
  window.addEventListener("pointerup", endLook);
  window.addEventListener("pointercancel", endLook);

  const fireR = document.getElementById("btn-fire-r");
  let fireRId = null, frX = 0, frY = 0;
  fireR.addEventListener("pointerdown", e => {
    e.preventDefault(); SFX.init();
    fireRId = e.pointerId; fireR.setPointerCapture(fireRId);
    frX = e.clientX; frY = e.clientY;
    P.firing = true; P.semiLocked = false;
    fireR.classList.add("firing");
    fireWeapon();
  });
  fireR.addEventListener("pointermove", e => {
    if (e.pointerId !== fireRId) return;
    applyLookDelta(e.clientX - frX, e.clientY - frY);
    frX = e.clientX; frY = e.clientY;
  });
  const endFireR = e => {
    if (e.pointerId === fireRId) {
      fireRId = null; P.firing = false; P.semiLocked = false;
      fireR.classList.remove("firing");
    }
  };
  fireR.addEventListener("pointerup", endFireR);
  fireR.addEventListener("pointercancel", endFireR);

  const fireL = document.getElementById("btn-fire-l");
  fireL.addEventListener("pointerdown", e => { e.preventDefault(); SFX.init(); P.firing = true; P.semiLocked = false; fireWeapon(); });
  const endFireL = () => { P.firing = false; P.semiLocked = false; };
  fireL.addEventListener("pointerup", endFireL);
  fireL.addEventListener("pointercancel", endFireL);

  function bindTap(id, fn) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("touchstart", e => { e.preventDefault(); SFX.init(); fn(); }, { passive: false });
    el.addEventListener("mousedown", e => { e.preventDefault(); SFX.init(); fn(); });
  }

  bindTap("btn-ads", () => {
    if (P.reloading || P.switchState !== "none") return;
    if (P.inspecting) cancelInspect();
    if (P.plating) cancelPlating();
    P.ads = !P.ads;
    document.getElementById("btn-ads").classList.toggle("active", P.ads);
    if (VM.sp) VM.sp.jumpRot.impulse(P.ads ? -0.35 : 0.35);
  });
  bindTap("btn-reload", () => startReload());
  bindTap("btn-plate", () => startPlating());
  bindTap("btn-jump", () => triggerJump());
  bindTap("btn-slide", () => triggerSlide());

  document.addEventListener("gesturestart", e => e.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", e => e.preventDefault(), { passive: false });
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });

  window.addEventListener("keydown", e => {
    P.keys[e.code] = true;
    if (e.code === "KeyR") startReload();
    if (e.code === "KeyI" || e.code === "KeyF") startInspect();
    if (e.code === "Digit4" || e.code === "KeyG") startPlating();
    if (e.code === "Digit1") switchWeapon(0);
    if (e.code === "Digit2") switchWeapon(1);
    if (e.code === "KeyC" || e.code === "ControlLeft") triggerSlide();
    if (e.code === "Space") triggerJump();
    if (e.code === "ShiftLeft") P.sprinting = true;
  });
  window.addEventListener("keyup", e => {
    P.keys[e.code] = false;
    if (e.code === "ShiftLeft") P.sprinting = false;
  });
}

// ==================== UPDATE BOTS, RADAR & MAIN LOOP ====================
function updateBots(dt, nowSec) {
  const playerEye = new THREE.Vector3(P.pos.x, P.pos.y + P.eyeH - 0.15, P.pos.z);

  bots.forEach(bot => {
    if (!bot.alive) {
      bot.respawnTimer -= dt;
      if (bot.respawnTimer <= 0) respawnBot(bot);
      return;
    }

    const pos = bot.mesh.position;
    const toPlayer = new THREE.Vector3(P.pos.x - pos.x, 0, P.pos.z - pos.z);
    const dist = toPlayer.length();
    const botEye = new THREE.Vector3(pos.x, 1.58, pos.z);
    const canSee = P.alive && dist < 32 && hasLineOfSight(botEye, playerEye);

    if (canSee) {
      bot.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeTimer = 1.2 + Math.random() * 1.4;
        bot.strafeDir *= -1;
      }

      const nx = toPlayer.x / Math.max(0.1, dist);
      const nz = toPlayer.z / Math.max(0.1, dist);
      const perpX = -nz * bot.strafeDir, perpZ = nx * bot.strafeDir;
      const moveSpd = 3.2;

      if (dist > 11) {
        pos.x += (nx * 0.7 + perpX * 0.5) * moveSpd * dt;
        pos.z += (nz * 0.7 + perpZ * 0.5) * moveSpd * dt;
      } else {
        pos.x += perpX * moveSpd * 0.85 * dt;
        pos.z += perpZ * moveSpd * 0.85 * dt;
      }

      bot.fireCd -= dt;
      if (bot.fireCd <= 0) {
        bot.fireCd = 0.52 + Math.random() * 0.52;
        bot.lastShotTime = nowSec;
        SFX.shot(false, Math.max(0.14, 0.58 - dist * 0.015), true);

        const aimEnd = playerEye.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 1.0,
          (Math.random() - 0.5) * 1.6
        ));
        spawnTracer(botEye.clone().add(new THREE.Vector3(0, -0.25, 0)), aimEnd, 0xfb923c);

        const hitChance = Math.max(0.14, 0.40 - dist * 0.008) * (P.sliding ? 0.45 : 1.0);
        if (Math.random() < hitChance) {
          hurtPlayer(12 + Math.floor(Math.random() * 7), bot.name, pos);
        }
      }
    } else {
      const toPt = bot.patrolTarget.clone().sub(pos);
      toPt.y = 0;
      if (toPt.length() < 2.2) {
        pickBotPatrol(bot);
      } else {
        toPt.normalize();
        pos.x += toPt.x * 4.1 * dt;
        pos.z += toPt.z * 4.1 * dt;
        bot.mesh.rotation.y = Math.atan2(toPt.x, toPt.z);
      }
    }

    resolveMapCollision(pos, 0.55);

    bot.walkPhase += dt * 9;
    bot.legL.rotation.x = Math.sin(bot.walkPhase) * 0.55;
    bot.legR.rotation.x = -Math.sin(bot.walkPhase) * 0.55;
  });
}

function drawRadar(nowSec) {
  const c = document.getElementById("radar");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 92, 92);
  const cx = 46, cy = 46, sc = 1.85;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(P.yaw);

  ctx.fillStyle = "rgba(148, 163, 184, 0.34)";
  MAP_COLLIDERS.forEach(b => {
    const rx = (b.cx - P.pos.x) * sc;
    const rz = (b.cz - P.pos.z) * sc;
    ctx.fillRect(rx - (b.w * sc) / 2, rz - (b.d * sc) / 2, b.w * sc, b.d * sc);
  });

  // Dropped Armor Plates (Small Cyan Squares on Radar!)
  ctx.fillStyle = "#38bdf8";
  plateDrops.forEach(d => {
    const dx = (d.mesh.position.x - P.pos.x) * sc;
    const dz = (d.mesh.position.z - P.pos.z) * sc;
    ctx.fillRect(dx - 2, dz - 2, 4, 4);
  });

  bots.forEach(bot => {
    if (!bot.alive) return;
    const revealed = P.uavTimer > 0 || (nowSec - bot.lastShotTime) < 2.6;
    if (!revealed) return;
    const dx = (bot.mesh.position.x - P.pos.x) * sc;
    const dz = (bot.mesh.position.z - P.pos.z) * sc;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(dx, dz, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, 28, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx - 4, cy + 4);
  ctx.closePath(); ctx.fill();
}

function startFPSGame() {
  if (typeof buildArenaMap !== "function") {
    showStreakBanner("ไม่พบไฟล์ js/map.js กรุณาเช็กชื่อไฟล์บน GitHub");
    return;
  }

  P.pos = new THREE.Vector3(0, 0, 17);
  P.slideDir = new THREE.Vector3();

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.04, 140);
  camera.rotation.order = "YXZ";
  raycaster = new THREE.Raycaster();

  renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById("game-canvas"),
    antialias: true, powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  buildArenaMap(scene);
  setupViewmodel();
  setupInputs();
  for (let i = 0; i < 5; i++) createBot(i);
  updateAmmoUI();
  updateHPUI();
  updateArmorUI();
  startDrawRack(true);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  let lastT = performance.now(), fpsCnt = 0, fpsAcc = 0, radarAcc = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.04, (now - lastT) / 1000);
    lastT = now;
    const nowSec = now * 0.001;

    fpsCnt++; fpsAcc += dt;
    if (fpsAcc >= 0.5) {
      document.getElementById("ui-fps").textContent = Math.round(fpsCnt / fpsAcc) + " FPS";
      fpsCnt = 0; fpsAcc = 0;
    }

    if (P.fireCd > 0) P.fireCd -= dt;
    if (P.slideCd > 0) P.slideCd -= dt;
    if (P.multiTimer > 0) P.multiTimer -= dt;
    if (P.camShake > 0) P.camShake = Math.max(0, P.camShake - dt * 0.065);
    if (P.armorFlash > 0) {
      P.armorFlash = Math.max(0, P.armorFlash - dt * 2.8);
      document.getElementById("armor-vignette").style.opacity = P.armorFlash.toFixed(2);
    }
    if (P.uavTimer > 0) {
      P.uavTimer -= dt;
      if (P.uavTimer <= 0) document.getElementById("uav-tag").style.display = "none";
    }
    if (P.muzzleTimer > 0) {
      P.muzzleTimer -= dt;
      if (P.muzzleTimer <= 0) { muzzleFlashMesh.visible = false; muzzleLight.intensity = 0; }
    }

    // Active Weapon Action Pose: Switch / Draw-Rack / Reload / Armor Plating / Inspect
    let actOff = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0 };

    if (P.switchState === "down") {
      P.switchTimer -= dt;
      if (P.switchTimer <= 0) {
        P.wIdx = P.pendingWIdx;
        m4Model.visible = (P.wIdx === 0);
        pistolModel.visible = (P.wIdx === 1);
        document.getElementById("wcard-0").classList.toggle("active", P.wIdx === 0);
        document.getElementById("wcard-1").classList.toggle("active", P.wIdx === 1);
        startDrawRack(false);
      }
    } else if (P.switchState === "rack") {
      P.switchTimer -= dt;
      const prog = clamp01(1 - P.switchTimer / P.drawDur);
      actOff = applyWarzoneDrawRackPose(prog);
      if (P.switchTimer <= 0) {
        P.switchState = "none";
        resetWeaponRig();
      }
    } else if (P.reloading) {
      const w = WEAPONS[P.wIdx];
      P.reloadTimer -= dt;
      const prog = clamp01(1 - P.reloadTimer / w.reloadTime);
      setProgressBar(true, "RELOADING...", prog * 100, false);
      actOff = applyWarzoneReloadPose(prog);

      if (P.reloadTimer <= 0) {
        const need = w.magSize - P.ammo[P.wIdx];
        const take = Math.min(need, P.reserve[P.wIdx]);
        P.ammo[P.wIdx] += take;
        P.reserve[P.wIdx] -= take;
        P.reloading = false;
        resetWeaponRig();
        setProgressBar(false);
        updateAmmoUI();
      }
    } else if (P.plating) {
      P.plateTimer -= dt;
      const prog = clamp01(1 - P.plateTimer / P.plateDur);
      setProgressBar(true, "ARMOR PLATE...", prog * 100, true);
      actOff = applyWarzonePlatePose(prog);

      if (P.plateTimer <= 0) {
        P.plates = Math.max(0, P.plates - 1);
        P.armor = Math.min(MAX_ARMOR, P.armor + PLATE_VAL);
        updateArmorUI();

        // Warzone "Apply All": auto-chain next plate if still below 3 full plates!
        if (P.armor < MAX_ARMOR && P.plates > 0) {
          P.plateTimer = P.plateDur;
          P.plateFlags = { velcro: false, insert: false };
        } else {
          P.plating = false;
          resetWeaponRig();
          setProgressBar(false);
          document.getElementById("btn-plate").classList.remove("plating");
          updateArmorUI();
        }
      }
    } else if (P.inspecting) {
      P.inspectTimer -= dt;
      const prog = clamp01(1 - P.inspectTimer / P.inspectDur);
      actOff = applyWarzoneInspectPose(prog);
      if (P.inspectTimer <= 0) {
        P.inspecting = false;
        resetWeaponRig();
      }
    } else {
      P.boltKick = Math.max(0, P.boltKick - dt * 18);
      if (VM.m4Bolt) VM.m4Bolt.position.z = P.boltKick * 0.055;
      if (VM.pistolSlide) VM.pistolSlide.position.z = P.boltKick * 0.052;
    }

    if (P.firing && !P.semiLocked) fireWeapon();

    // Auto-Health Regen (Armor only regenerates via Armor Plates!)
    if (P.alive && P.hp < 100 && (nowSec - P.lastHurt) > 3.5) {
      P.hp = Math.min(100, P.hp + 24 * dt);
      updateHPUI();
      document.getElementById("dmg-vignette").style.opacity = Math.max(0, (1 - P.hp / 100) * 0.5);
    }

    let isMoving = false;
    let rawStrafe = 0;

    if (P.alive && !P.matchOver) {
      let ix = P.joyX, iy = P.joyY;
      if (P.keys.KeyW || P.keys.ArrowUp) iy -= 1;
      if (P.keys.KeyS || P.keys.ArrowDown) iy += 1;
      if (P.keys.KeyA || P.keys.ArrowLeft) ix -= 1;
      if (P.keys.KeyD || P.keys.ArrowRight) ix += 1;
      const mag = Math.hypot(ix, iy);
      rawStrafe = mag > 0.08 ? (ix / Math.max(1, mag)) : 0;

      if (P.sliding) {
        P.slideTimer -= dt;
        const tSlide = clamp01(P.slideTimer / 0.58);
        const slideSpd = 13.6 * (0.35 + 0.65 * Math.pow(tSlide, 0.72));
        P.pos.x += P.slideDir.x * slideSpd * dt;
        P.pos.z += P.slideDir.z * slideSpd * dt;
        if (P.slideTimer <= 0) {
          P.sliding = false;
          P.slideCd = 0.28;
        }
      } else if (mag > 0.08) {
        isMoving = true;
        const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
        const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
        const rgtX = Math.cos(P.yaw), rgtZ = -Math.sin(P.yaw);
        const canTacSprint = (P.sprinting || P.keys.ShiftLeft) && ny < -0.5 && !P.ads && !P.firing && !P.reloading && !P.inspecting && !P.plating && P.switchState === "none";
        const spd = P.ads ? 4.3 : P.plating ? 5.6 : canTacSprint ? 9.6 : 6.9;

        P.pos.x += (fwdX * (-ny) + rgtX * nx) * spd * dt;
        P.pos.z += (fwdZ * (-ny) + rgtZ * nx) * spd * dt;

        if (P.pos.y <= 0.04) {
          const prevSin = Math.sin(P.bobPhase);
          P.bobPhase += dt * (canTacSprint ? 13.2 : P.ads ? 7.2 : 9.8);
          const curSin = Math.sin(P.bobPhase);
          if ((prevSin > 0 && curSin <= 0) || (prevSin < 0 && curSin >= 0)) {
            SFX.step(canTacSprint);
          }
        }
      }

      const prevVelY = P.velY;
      P.velY -= 22.5 * dt;
      P.pos.y += P.velY * dt;
      if (P.pos.y <= 0) {
        if (P.wasInAir && prevVelY < -3.0) {
          const impact = Math.min(1.4, Math.abs(prevVelY) / 7.5);
          VM.sp.jumpY.impulse(-1.15 * impact);
          VM.sp.jumpRot.impulse(-1.85 * impact);
          VM.sp.camDip.impulse(-0.95 * impact);
          SFX.land();
        }
        P.pos.y = 0; P.velY = 0; P.wasInAir = false;
      } else if (P.pos.y > 0.08) {
        P.wasInAir = true;
      }

      resolveMapCollision(P.pos, 0.55);

      const targetEye = P.sliding ? 0.88 : 1.66;
      P.eyeH += (targetEye - P.eyeH) * (1 - Math.exp(-15 * dt));
    }

    // Update Dropped Armor Plate Pickups
    for (let i = plateDrops.length - 1; i >= 0; i--) {
      const d = plateDrops[i];
      d.life -= dt;
      d.plate.rotation.y += dt * 2.2;
      d.mesh.position.y = 0.36 + Math.sin(nowSec * 3.5 + i) * 0.07;

      const dist = Math.hypot(d.mesh.position.x - P.pos.x, d.mesh.position.z - P.pos.z);
      if (P.alive && dist < 1.85 && P.plates < MAX_PLATES) {
        const gain = Math.min(2, MAX_PLATES - P.plates);
        P.plates += gain;
        SFX.lootPlate();
        updateArmorUI();
        showStreakBanner(`เก็บแผ่นเกราะ +${gain}`, "#38bdf8");
        scene.remove(d.mesh);
        plateDrops.splice(i, 1);
      } else if (d.life <= 0) {
        scene.remove(d.mesh);
        plateDrops.splice(i, 1);
      }
    }

    // Update Live 360° Directional Damage Indicators
    for (let i = dmgIndicators.length - 1; i >= 0; i--) {
      const item = dmgIndicators[i];
      item.life -= dt;
      if (item.life <= 0) {
        item.el.remove();
        dmgIndicators.splice(i, 1);
      } else {
        updateSingleDamageIndicator(item);
      }
    }

    const sp = VM.sp;
    const grounded = P.pos.y <= 0.04;
    const wantSprint = (P.sprinting && isMoving && grounded && !P.ads && !P.reloading && !P.inspecting && !P.plating && !P.sliding && P.switchState === "none") ? 1 : 0;

    P.adsBlend += ((P.ads ? 1 : 0) - P.adsBlend) * (1 - Math.exp(-16 * dt));
    P.sprintBlend += (wantSprint - P.sprintBlend) * (1 - Math.exp(-11 * dt));
    P.slideBlend += ((P.sliding ? 1 : 0) - P.slideBlend) * (1 - Math.exp(-13 * dt));
    P.moveSpeedNorm += ((isMoving && grounded && !P.sliding ? 1 : 0) - P.moveSpeedNorm) * (1 - Math.exp(-10 * dt));
    P.strafeSmooth += (rawStrafe - P.strafeSmooth) * (1 - Math.exp(-10 * dt));

    sp.camRoll.target = (-P.strafeSmooth * 0.018 * (1 - P.adsBlend * 0.8)) + (-0.115 * P.slideBlend);

    const swayX   = sp.swayX.update(dt);
    const swayY   = sp.swayY.update(dt);
    const recZ    = sp.recoilZ.update(dt);
    const recX    = sp.recoilX.update(dt);
    const recRoll = sp.recoilZRoll.update(dt);
    const jumpY   = sp.jumpY.update(dt);
    const jumpRot = sp.jumpRot.update(dt);
    const camDip  = sp.camDip.update(dt);
    const camRoll = sp.camRoll.update(dt);
    const drawY   = sp.drawY.update(dt);

    const shakeX = P.camShake > 0 ? (Math.random() - 0.5) * P.camShake : 0;
    const shakeY = P.camShake > 0 ? (Math.random() - 0.5) * P.camShake : 0;
    camera.position.set(P.pos.x, P.pos.y + P.eyeH + camDip * 0.12, P.pos.z);
    camera.rotation.y = P.yaw + shakeX;
    camera.rotation.x = P.pitch + shakeY + camDip * 0.04;
    camera.rotation.z = camRoll + Math.cos(P.bobPhase) * 0.009 * P.sprintBlend;

    const w = WEAPONS[P.wIdx];
    const baseFov = 74;
    const targetFov = lerp(baseFov, w.adsFov, P.adsBlend)
      + P.sprintBlend * 6.5
      + P.slideBlend * (P.ads ? 3.0 : 9.5);
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-11 * dt));
      camera.updateProjectionMatrix();
    }
    document.getElementById("crosshair").style.opacity = P.adsBlend > 0.62 ? "0" : "1";

    const busyAnim = P.inspecting || P.plating || P.switchState === "rack";
    const adsDamp = (1 - P.adsBlend * 0.86) * (busyAnim ? 0.35 : 1.0);
    const idleBreathY = Math.sin(nowSec * 2.1) * 0.0022 * adsDamp;
    const idleBreathX = Math.cos(nowSec * 1.05) * 0.0012 * adsDamp;

    const walkAmt = P.moveSpeedNorm * (1 - P.sprintBlend) * adsDamp;
    const sprintAmt = P.sprintBlend;
    const bobX = (Math.cos(P.bobPhase) * 0.011 * walkAmt) + (Math.cos(P.bobPhase) * 0.022 * sprintAmt);
    const bobY = (Math.abs(Math.sin(P.bobPhase)) * 0.013 * walkAmt) + (Math.sin(P.bobPhase * 2) * 0.016 * sprintAmt);
    const bobRoll = (Math.cos(P.bobPhase) * 0.024 * walkAmt) + (Math.cos(P.bobPhase) * 0.065 * sprintAmt);

    const airFloatY = P.wasInAir ? clamp01(-P.velY * 0.05) * 0.018 - clamp01(P.velY * 0.05) * 0.018 : 0;

    const spX = -0.055 * sprintAmt, spY = 0.032 * sprintAmt, spZ = 0.020 * sprintAmt;
    const spRX = 0.40 * sprintAmt, spRY = 0.62 * sprintAmt, spRZ = 0.30 * sprintAmt;

    const slScale = P.slideBlend * (1 - P.adsBlend * 0.55);
    const slX = -0.068 * slScale, slY = 0.024 * slScale, slZ = 0.025 * slScale;
    const slRX = 0.04 * slScale, slRY = 0.09 * slScale, slRZ = 0.56 * slScale;

    const stX = -P.strafeSmooth * 0.014 * adsDamp;
    const stRZ = -P.strafeSmooth * 0.055 * adsDamp;
    const hipYaw = 0.052 * (1 - P.adsBlend) * (busyAnim ? 0 : 1);
    const drawRotX = drawY * 1.45;

    const gx = lerp(w.hipPos[0], w.adsPos[0], P.adsBlend)
      + bobX + idleBreathX + stX + swayX * 0.045 * adsDamp + spX + slX + actOff.dx;
    const gy = lerp(w.hipPos[1], w.adsPos[1], P.adsBlend)
      - bobY + idleBreathY + jumpY * 0.042 + airFloatY + swayY * 0.036 * adsDamp + spY + slY + drawY + actOff.dy;
    const gz = lerp(w.hipPos[2], w.adsPos[2], P.adsBlend)
      + recZ * 0.058 + spZ + slZ + actOff.dz;

    gunRoot.position.set(gx, gy, gz);

    gunRoot.rotation.set(
      recX * 0.14 + jumpRot * 0.055 + swayY * 0.095 * adsDamp + spRX + slRX + drawRotX + actOff.rx,
      hipYaw + swayX * 0.14 * adsDamp + spRY + slRY + actOff.ry,
      bobRoll + stRZ + recRoll * 0.12 - swayX * 0.12 * adsDamp + spRZ + slRZ + actOff.rz
    );

    updateBots(dt, nowSec);
    for (let i = fxList.length - 1; i >= 0; i--) {
      const f = fxList[i];
      f.life -= dt;
      if (f.type === "pop") {
        const s = 1 + (1 - f.life / f.maxLife) * 1.4;
        f.mesh.scale.set(s, s, s);
        f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
      } else if (f.type === "line") {
        f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
      } else if (f.type === "phys") {
        f.vel.y -= 13.5 * dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        f.mesh.rotation.x += f.rotVel.x * dt;
        f.mesh.rotation.y += f.rotVel.y * dt;
        f.mesh.rotation.z += f.rotVel.z * dt;
        if (f.mesh.position.y < 0.03) {
          f.mesh.position.y = 0.03;
          if (f.bounced < 2 && Math.abs(f.vel.y) > 0.65) {
            const bVol = f.bounced === 0 ? 1.0 : 0.42;
            if (f.soundType === "mag") SFX.magDrop(bVol);
            else if (f.soundType === "shell") SFX.shellBounce(bVol);
            f.bounced++;
          }
          f.vel.y *= -0.35; f.vel.x *= 0.6; f.vel.z *= 0.6;
          f.rotVel.multiplyScalar(0.5);
        }
      }
      if (f.life <= 0) { scene.remove(f.mesh); fxList.splice(i, 1); }
    }

    radarAcc += dt;
    if (radarAcc >= 0.07) { radarAcc = 0; drawRadar(nowSec); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}

// Multi-CDN Safe Three.js r128 Loader
(function loadThree() {
  const cdns = [
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
    "https://unpkg.com/three@0.128.0/build/three.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"
  ];
  let i = 0;
  function next() {
    if (typeof THREE !== "undefined") { startFPSGame(); return; }
    if (i >= cdns.length) {
      showStreakBanner("โหลดเอนจิน 3D ไม่สำเร็จ กรุณารีเฟรช");
      return;
    }
    const s = document.createElement("script");
    s.src = cdns[i++];
    s.onload = () => typeof THREE !== "undefined" ? startFPSGame() : next();
    s.onerror = next;
    document.head.appendChild(s);
  }
  next();
})();
