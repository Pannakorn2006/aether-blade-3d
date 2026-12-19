// ==================== REAL 3D WEAPON (.GLB) LOADER + UNLIMITED LIVE TUNER v2 ====================
(function () {
  const STORAGE_KEY = "strike_ops_glb_cfg_v1";

  const DEFAULT_CFG = {
    m4:     { scale: 1.0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, hideArms: false },
    pistol: { scale: 1.0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, hideArms: false }
  };

  const GLB_SPEC = {
    m4:     { url: "models/m4.glb",     targetLen: 0.72, label: "M4A1" },
    pistol: { url: "models/pistol.glb", targetLen: 0.24, label: "M1911" }
  };

  let cfg = loadSavedCfg();
  const state = {
    m4:     { loaded: false, status: "กำลังค้นหา models/m4.glb...", holder: null, arms: [] },
    pistol: { loaded: false, status: "กำลังค้นหา models/pistol.glb...", holder: null, arms: [] }
  };

  function loadSavedCfg() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_CFG));
      const parsed = JSON.parse(raw);
      return {
        m4:     Object.assign({}, DEFAULT_CFG.m4, parsed.m4 || {}),
        pistol: Object.assign({}, DEFAULT_CFG.pistol, parsed.pistol || {})
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_CFG));
    }
  }

  function saveCfg() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function loadGLTFLoader(done) {
    if (THREE.GLTFLoader) { done(); return; }
    const cdns = [
      "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js",
      "https://unpkg.com/three@0.128.0/examples/js/loaders/GLTFLoader.js"
    ];
    let i = 0;
    function next() {
      if (THREE.GLTFLoader) { done(); return; }
      if (i >= cdns.length) {
        state.m4.status = state.pistol.status = "โหลด GLTFLoader ไม่สำเร็จ";
        refreshTunerUI();
        return;
      }
      const s = document.createElement("script");
      s.src = cdns[i++];
      s.onload = () => (THREE.GLTFLoader ? done() : next());
      s.onerror = next;
      document.head.appendChild(s);
    }
    next();
  }

  function setupPBRReflections() {
    try {
      if (!THREE.PMREMGenerator || !renderer || !scene) return;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x9fc2dc);

      const skyPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      skyPanel.position.set(0, 8, 0); skyPanel.rotation.x = Math.PI / 2;

      const sidePanel = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 10),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
      );
      sidePanel.position.set(9, 3, 4); sidePanel.rotation.y = -Math.PI / 2;

      const warmPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff1d0, side: THREE.DoubleSide })
      );
      warmPanel.position.set(-8, 4, -5); warmPanel.rotation.y = Math.PI / 3;

      const floorPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
      );
      floorPanel.position.set(0, -6, 0); floorPanel.rotation.x = Math.PI / 2;

      envScene.add(skyPanel, sidePanel, warmPanel, floorPanel);
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
    } catch (e) {}
  }

  function findArms(id, parentGroup) {
    if (id === "m4") return [VM.m4LeftArm, VM.m4RightArm].filter(Boolean);
    const rightArm = parentGroup.children.find(
      c => c.isGroup && c !== VM.pistolSlide && c !== VM.pistolMag && c !== VM.pLeftArm
    );
    return [VM.pLeftArm, rightArm].filter(Boolean);
  }

  function hideBlockyParts(parentGroup, arms, holder) {
    parentGroup.children.forEach(child => {
      if (child === holder || arms.includes(child)) return;
      child.traverse(n => { if (n.isMesh) n.visible = false; });
    });
  }

  function applyTransform(id) {
    const st = state[id];
    const c = cfg[id];
    if (st.holder) {
      st.holder.position.set(c.x, c.y, c.z);
      st.holder.rotation.set(
        THREE.MathUtils.degToRad(c.rx),
        THREE.MathUtils.degToRad(c.ry),
        THREE.MathUtils.degToRad(c.rz)
      );
      st.holder.scale.setScalar(c.scale);
    }
    st.arms.forEach(arm => {
      arm.traverse(n => { if (n.isMesh) n.visible = !c.hideArms; });
    });
  }

  function loadWeaponGLB(id, parentGroup) {
    const spec = GLB_SPEC[id];
    const st = state[id];
    st.arms = findArms(id, parentGroup);

    const loader = new THREE.GLTFLoader();
    loader.load(
      spec.url + "?v=" + Date.now(),
      gltf => {
        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const box = new THREE.Box3();
        model.traverse(n => {
          if (n.isMesh && n.geometry) {
            n.geometry.computeBoundingBox();
            if (n.geometry.boundingBox) {
              const mb = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld);
              box.union(mb);
            }
          }
        });
        if (box.isEmpty()) box.setFromObject(model);

        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const normScale = spec.targetLen / maxDim;

        const normWrap = new THREE.Group();
        model.position.set(-center.x, -center.y, -center.z);
        model.traverse(n => {
          if (n.isMesh) {
            n.frustumCulled = false;
            n.castShadow = false;
            if (n.material) {
              if ("envMapIntensity" in n.material) n.material.envMapIntensity = 1.45;
              n.material.needsUpdate = true;
            }
          }
        });
        normWrap.add(model);
        normWrap.scale.setScalar(normScale);

        const holder = new THREE.Group();
        holder.name = "glb_" + id;
        holder.add(normWrap);

        hideBlockyParts(parentGroup, st.arms, holder);
        parentGroup.add(holder);

        st.holder = holder;
        st.loaded = true;
        st.status = "โหลดโมเดลจริงแล้ว ✅";
        applyTransform(id);
        refreshTunerUI();
      },
      undefined,
      () => {
        st.loaded = false;
        st.status = `ยังไม่พบ ${spec.url} (ใช้ปืนเดิม)`;
        refreshTunerUI();
      }
    );
  }

  let panelEl = null;

  function activeId() {
    return (typeof P !== "undefined" && P.wIdx === 1) ? "pistol" : "m4";
  }

  function injectTunerUI() {
    const utilRow = document.querySelector("#top-right .util-row");
    if (utilRow && !document.getElementById("btn-glb-tuner")) {
      const btn = document.createElement("button");
      btn.id = "btn-glb-tuner";
      btn.className = "mini-btn";
      btn.textContent = "🔧";
      btn.onclick = () => togglePanel();
      utilRow.insertBefore(btn, utilRow.firstChild);
    }

    const style = document.createElement("style");
    style.textContent = `
      #glb-panel {
        display: none; position: fixed; top: 44px; right: 10px; z-index: 65;
        width: 256px; max-height: calc(100vh - 58px); overflow-y: auto;
        background: rgba(10, 15, 25, 0.92); border: 1.5px solid rgba(56, 189, 248, 0.55);
        border-radius: 10px; padding: 10px; color: #f8fafc; font-size: 11px;
        backdrop-filter: blur(8px); pointer-events: auto; touch-action: pan-y;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);
      }
      #glb-panel .gp-head { display: flex; justify-content: space-between; align-items: center; font-weight: 900; margin-bottom: 6px; color: #38bdf8; }
      #glb-panel .gp-stat { font-size: 10px; padding: 4px 6px; border-radius: 5px; background: rgba(255,255,255,0.08); margin-bottom: 7px; color: #cbd5e1; }
      #glb-panel .gp-quick { display: flex; gap: 4px; margin-bottom: 6px; }
      #glb-panel .gp-btn {
        flex: 1; padding: 5px 4px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.22);
        background: rgba(255,255,255,0.10); color: #fff; font-size: 10px; font-weight: 800; cursor: pointer;
      }
      #glb-panel .gp-btn.hi { border-color: rgba(56,189,248,0.65); background: rgba(56,189,248,0.18); color: #7dd3fc; }
      #glb-panel .gp-btn:active { background: rgba(56, 189, 248, 0.45); }
      #glb-panel .gp-row { margin-bottom: 6px; }
      #glb-panel .gp-lbl { display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; margin-bottom: 2px; }
      #glb-panel input[type=range] { width: 100%; margin: 0; touch-action: pan-x; accent-color: #38bdf8; }
      #glb-panel .gp-chk { display: flex; align-items: center; gap: 6px; margin: 8px 0; font-weight: 800; cursor: pointer; }
      #glb-panel .gp-foot { display: flex; gap: 5px; margin-top: 6px; }
    `;
    document.head.appendChild(style);

    panelEl = document.createElement("div");
    panelEl.id = "glb-panel";
    panelEl.innerHTML = `
      <div class="gp-head">
        <span id="gp-title">🔧 จูนปืน: M4A1</span>
        <button class="gp-btn" style="flex:0;padding:2px 8px" id="gp-close">✕</button>
      </div>
      <div class="gp-stat" id="gp-stat">กำลังเช็กไฟล์...</div>
      <div class="gp-quick">
        <button class="gp-btn hi" id="gp-sc-half">ขนาด ÷2</button>
        <button class="gp-btn hi" id="gp-sc-x2">ขนาด ×2</button>
        <button class="gp-btn hi" id="gp-sc-x5">ขนาด ×5</button>
      </div>
      <div class="gp-quick">
        <button class="gp-btn" data-rot="ry">หมุน Y +90°</button>
        <button class="gp-btn" data-rot="rx">หมุน X +90°</button>
        <button class="gp-btn" data-rot="rz">หมุน Z +90°</button>
      </div>
      <div id="gp-sliders"></div>
      <label class="gp-chk"><input type="checkbox" id="gp-hide-arms"> ซ่อนแขนบล็อกเดิม</label>
      <div class="gp-foot">
        <button class="gp-btn" id="gp-reset">รีเซ็ต</button>
        <button class="gp-btn" id="gp-copy" style="border-color:#facc15;color:#facc15">คัดลอกค่า</button>
      </div>
    `;
    document.body.appendChild(panelEl);

    ["pointerdown", "touchstart", "mousedown"].forEach(ev => {
      panelEl.addEventListener(ev, e => e.stopPropagation());
    });

    const defs = [
      { key: "scale", name: "ขนาด (Scale)", min: 0.1, max: 20.0, step: 0.1 },
      { key: "x",     name: "ซ้าย - ขวา (X)", min: -0.8, max: 0.8, step: 0.01 },
      { key: "y",     name: "ลง - ขึ้น (Y)",  min: -0.8, max: 0.8, step: 0.01 },
      { key: "z",     name: "หน้า - หลัง (Z)", min: -0.8, max: 0.8, step: 0.01 },
      { key: "ry",    name: "หัน Y (องศา)",  min: -180, max: 180, step: 5 },
      { key: "rx",    name: "ก้ม-เงย X (องศา)", min: -180, max: 180, step: 5 },
      { key: "rz",    name: "เอียง Z (องศา)", min: -180, max: 180, step: 5 }
    ];

    const slWrap = document.getElementById("gp-sliders");
    defs.forEach(d => {
      const row = document.createElement("div");
      row.className = "gp-row";
      row.innerHTML = `
        <div class="gp-lbl"><span>${d.name}</span><span id="gp-v-${d.key}">0</span></div>
        <input type="range" id="gp-i-${d.key}" min="${d.min}" max="${d.max}" step="${d.step}">
      `;
      slWrap.appendChild(row);
      row.querySelector("input").addEventListener("input", e => {
        const id = activeId();
        cfg[id][d.key] = parseFloat(e.target.value);
        document.getElementById("gp-v-" + d.key).textContent = cfg[id][d.key];
        applyTransform(id);
        saveCfg();
      });
    });

    function multScale(factor) {
      const id = activeId();
      const next = Math.max(0.05, Math.min(500, +(cfg[id].scale * factor).toFixed(2)));
      cfg[id].scale = next;
      applyTransform(id);
      saveCfg();
      refreshTunerUI();
    }
    document.getElementById("gp-sc-half").onclick = () => multScale(0.5);
    document.getElementById("gp-sc-x2").onclick   = () => multScale(2);
    document.getElementById("gp-sc-x5").onclick   = () => multScale(5);

    panelEl.querySelectorAll("[data-rot]").forEach(b => {
      b.onclick = () => {
        const id = activeId();
        const k = b.dataset.rot;
        let v = cfg[id][k] + 90;
        if (v > 180) v -= 360;
        cfg[id][k] = v;
        applyTransform(id);
        saveCfg();
        refreshTunerUI();
      };
    });

    document.getElementById("gp-hide-arms").onchange = e => {
      const id = activeId();
      cfg[id].hideArms = e.target.checked;
      applyTransform(id);
      saveCfg();
    };

    document.getElementById("gp-reset").onclick = () => {
      const id = activeId();
      cfg[id] = Object.assign({}, DEFAULT_CFG[id]);
      applyTransform(id);
      saveCfg();
      refreshTunerUI();
    };

    document.getElementById("gp-copy").onclick = () => {
      const txt = JSON.stringify(cfg);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => alert("คัดลอกค่าจูนปืนแล้ว:\n" + txt)).catch(() => prompt("คัดลอกค่านี้เก็บไว้ได้เลย:", txt));
      } else {
        prompt("คัดลอกค่านี้เก็บไว้ได้เลย:", txt);
      }
    };

    document.getElementById("gp-close").onclick = () => togglePanel(false);

    const w0 = document.getElementById("wcard-0");
    const w1 = document.getElementById("wcard-1");
    if (w0) w0.addEventListener("click", () => setTimeout(refreshTunerUI, 220));
    if (w1) w1.addEventListener("click", () => setTimeout(refreshTunerUI, 220));
  }

  function togglePanel(force) {
    if (!panelEl) return;
    const show = typeof force === "boolean" ? force : panelEl.style.display !== "block";
    panelEl.style.display = show ? "block" : "none";
    if (show) refreshTunerUI();
  }

  function refreshTunerUI() {
    if (!panelEl) return;
    const id = activeId();
    const c = cfg[id];
    document.getElementById("gp-title").textContent = "🔧 จูนปืน: " + GLB_SPEC[id].label;
    document.getElementById("gp-stat").textContent = state[id].status;

    const scInp = document.getElementById("gp-i-scale");
    if (scInp) {
      const dynMax = Math.max(20, Math.ceil(c.scale * 2));
      scInp.max = dynMax;
      scInp.step = dynMax > 50 ? 1 : 0.1;
    }

    ["scale", "x", "y", "z", "rx", "ry", "rz"].forEach(k => {
      const inp = document.getElementById("gp-i-" + k);
      const val = document.getElementById("gp-v-" + k);
      if (inp) inp.value = c[k];
      if (val) val.textContent = c[k];
    });
    const chk = document.getElementById("gp-hide-arms");
    if (chk) chk.checked = !!c.hideArms;
  }

  let tries = 0;
  const waitReady = setInterval(() => {
    tries++;
    if (tries > 80) { clearInterval(waitReady); return; }
    try {
      if (typeof THREE !== "undefined" && typeof renderer !== "undefined" && renderer && typeof m4Model !== "undefined" && m4Model && pistolModel) {
        clearInterval(waitReady);
        setupPBRReflections();
        injectTunerUI();
        loadGLTFLoader(() => {
          loadWeaponGLB("m4", m4Model);
          loadWeaponGLB("pistol", pistolModel);
        });
      }
    } catch (e) {}
  }, 180);
})();
