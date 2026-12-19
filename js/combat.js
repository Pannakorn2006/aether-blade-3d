// ==================== COMBAT, SKILLS, VFX, AI & LOOT ====================
function findNearestEnemy(maxDist = 14) {
  let best = null, bd = maxDist;
  for (const e of G.enemies) {
    if (!e.alive) continue;
    const d = G.player.position.distanceTo(e.mesh.position);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function autoAimTarget(maxDist = 14) {
  const t = findNearestEnemy(maxDist);
  if (t) {
    const dx = t.mesh.position.x - G.player.position.x;
    const dz = t.mesh.position.z - G.player.position.z;
    G.player.rotation.y = Math.atan2(dx, dz);
    G.ringTarget = t; G.ringTimer = 1.2;
    G.targetRing.visible = true;
    G.targetRing.position.set(t.mesh.position.x, 0.08, t.mesh.position.z);
  }
  return t;
}

function spawnSlashArc(step) {
  const colors = [0x7dd3fc, 0x38bdf8, 0xfacc15];
  const geo = new THREE.RingGeometry(1.1, 2.25, 16, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const mat = new THREE.MeshBasicMaterial({
    color: colors[step - 1] || 0x38bdf8,
    transparent: true, opacity: 0.85, side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(G.player.position);
  m.position.y += 1.25;
  m.rotation.order = "YXZ";
  m.rotation.y = G.player.rotation.y;
  m.rotation.x = step === 3 ? 0 : Math.PI / 2;
  m.rotation.z = step === 1 ? 0.25 : step === 2 ? -0.35 : 0;
  G.worldGroup.add(m);
  G.vfxList.push({ mesh: m, life: 0.22, maxLife: 0.22, type: "fade_grow", vx: 0, vz: 0 });
}

function spawnBurst(pos, color, radius = 3.2) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 12, 12),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
  );
  m.position.copy(pos); m.position.y += 0.9;
  G.worldGroup.add(m);
  G.vfxList.push({ mesh: m, life: 0.35, maxLife: 0.35, type: "burst", targetScale: radius * 1.4 });
}

function doAttack() {
  if (G.atkAnim > 0.06) return;
  autoAimTarget(11);
  G.comboStep = G.comboTimer > 0 ? (G.comboStep % 3) + 1 : 1;
  G.comboTimer = 1.05;
  G.atkType = G.comboStep;
  G.atkAnim = G.comboStep === 3 ? 0.34 : 0.24;

  SFX.play("slash", G.comboStep);
  spawnSlashArc(G.comboStep);

  const isElem = state.slot === "elem" && state.element;
  const baseDmg = isElem ? getElemAtk() * 0.85 : getSwordAtk();
  const mult = G.comboStep === 3 ? 1.45 : G.comboStep === 2 ? 1.15 : 1.0;
  const range = G.comboStep === 3 ? 4.4 : 3.6;

  const fwd = new THREE.Vector3(Math.sin(G.player.rotation.y), 0, Math.cos(G.player.rotation.y));
  for (const e of G.enemies) {
    if (!e.alive) continue;
    const toE = e.mesh.position.clone().sub(G.player.position);
    const dist = toE.length();
    if (dist <= range + e.scale * 0.6) {
      toE.normalize();
      if (fwd.dot(toE) > 0.1 || dist < 2.2) {
        dealDamage(e, Math.round(baseDmg * mult), isElem ? state.element : "sword");
      }
    }
  }
}

function doDash() {
  if (G.cds.dash > 0 || state.st < 15) return;
  state.st -= 15;
  G.cds.dash = 1.6;
  G.dashTimer = 0.2;
  SFX.play("dash");
  spawnBurst(G.player.position, 0x34d399, 1.6);
  updateHUD();
}

function getActiveSkillList() {
  if (state.slot === "elem" && state.element) return ELEMENTS[state.element].skills;
  return SWORD_SKILLS;
}

function useSkill(idx) {
  const key = "s" + idx;
  if (G.cds[key] > 0) return;
  const isElem = state.slot === "elem" && state.element;
  const mKey = isElem ? state.element : "sword";
  const sk = getActiveSkillList()[idx - 1];
  if (!sk) return;

  if (state.mastery[mKey].lv < sk.m) {
    showToast(`ต้องมี Mastery ระดับ ${sk.m} เพื่อปลดล็อกสกิลนี้`);
    return;
  }
  if (state.st < sk.st) { showToast("Stamina ไม่เพียงพอ!"); return; }

  state.st -= sk.st;
  G.cds[key] = sk.cd;
  SFX.play("skill");
  const target = autoAimTarget(16);
  const color = isElem ? ELEMENTS[state.element].color : 0x38bdf8;
  const dmg = Math.round((isElem ? getElemAtk() : getSwordAtk()) * sk.dmg);

  if (sk.type === "buff") {
    G.swordBuffTimer = 10;
    spawnBurst(G.player.position, 0xfacc15, 2.5);
    showToast("⚡ ชาร์จพลังดาบ! โจมตีแรงขึ้น +25% เป็นเวลา 10 วินาที");
  } else if (sk.type === "proj" || sk.type === "multi") {
    const count = sk.type === "multi" ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.22;
      const ang = G.player.rotation.y + spread;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color }));
      orb.position.set(G.player.position.x, 1.3, G.player.position.z);
      G.worldGroup.add(orb);
      G.vfxList.push({
        mesh: orb, life: 1.1, maxLife: 1.1, type: "proj",
        vx: Math.sin(ang) * 22, vz: Math.cos(ang) * 22,
        dmg: sk.type === "multi" ? Math.round(dmg * 0.6) : dmg, mKey, color
      });
    }
  } else if (sk.type === "aoe") {
    spawnBurst(G.player.position, color, 5.5);
    G.enemies.forEach(e => {
      if (e.alive && G.player.position.distanceTo(e.mesh.position) <= 6.5) dealDamage(e, dmg, mKey);
    });
  } else if (sk.type === "strike") {
    const pos = target
      ? target.mesh.position.clone()
      : G.player.position.clone().add(new THREE.Vector3(Math.sin(G.player.rotation.y) * 7, 0, Math.cos(G.player.rotation.y) * 7));
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.55, 12, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );
    bolt.position.set(pos.x, 6, pos.z);
    G.worldGroup.add(bolt);
    G.vfxList.push({ mesh: bolt, life: 0.35, maxLife: 0.35, type: "fade_grow", vx: 0, vz: 0 });
    G.enemies.forEach(e => {
      if (e.alive && e.mesh.position.distanceTo(pos) <= 4.5) {
        e.stun = 1.2;
        dealDamage(e, dmg, mKey);
      }
    });
  } else if (sk.type === "dash_aoe") {
    G.dashTimer = 0.28;
    spawnBurst(G.player.position, color, 4.5);
    G.enemies.forEach(e => {
      if (e.alive && G.player.position.distanceTo(e.mesh.position) <= 6.0) dealDamage(e, dmg, mKey);
    });
  }
  updateHUD();
}

function dealDamage(e, dmg, mKey) {
  SFX.play("hit");
  const crit = Math.random() < 0.15;
  const finalDmg = crit ? Math.round(dmg * 1.5) : dmg;
  e.hp -= finalDmg;
  spawnDmgText(e.mesh.position, finalDmg + (crit ? "!" : ""), crit ? "#facc15" : "#ffffff");

  if (e.type === "dummy") { e.hp = e.maxHp; return; }
  if (e.hp <= 0) killEnemy(e, mKey);
}

function killEnemy(e, mKey) {
  e.alive = false;
  e.mesh.visible = false;
  e.el.style.display = "none";
  if (e.slamMesh) { G.worldGroup.remove(e.slamMesh); e.slamMesh = null; }
  e.respawn = e.isBoss ? 40 : 8;

  const expGain = e.isBoss ? e.lv * 18 : e.lv * 14 + 18;
  const goldGain = e.isBoss ? e.lv * 22 : e.lv * 9 + 16;
  addExp(expGain);
  state.gold += goldGain;
  addMastery(mKey, e.isBoss ? 80 : 22);

  if (state.quest) {
    const q = QUESTS[state.quest.id];
    if (q && q.target === e.type) {
      state.quest.prog++;
      if (state.quest.prog >= q.need) {
        addExp(q.exp);
        state.gold += q.gold;
        showToast(`🎉 สำเร็จภารกิจ "${q.title}" (+${q.gold} Gold)`);
        state.quest = null;
      }
    }
  }

  if (e.type === "goblin_king" && Math.random() < 0.75) {
    spawnLootBeam(e.mesh.position, Math.random() < 0.5 ? "w_ogre" : "h_crown", 0xfacc15);
  } else if (e.type === "cursed_knight" && Math.random() < 0.85) {
    const pool = ["w_cursed", "h_knight", "c_shadow"];
    spawnLootBeam(e.mesh.position, pool[Math.floor(Math.random() * pool.length)], 0xe879f9);
  }

  saveGame();
  updateHUD();
}

function spawnLootBeam(pos, itemId, color) {
  SFX.play("loot");
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.55, 10, 10),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  beam.position.set(pos.x, 5, pos.z);
  G.worldGroup.add(beam);
  G.lootDrops.push({ mesh: beam, x: pos.x, z: pos.z, itemId });
  showToast("✨ บอสดรอปไอเทมแรร์! เดินไปเก็บลำแสงได้เลย");
}

function addExp(amt) {
  state.exp += amt;
  while (state.exp >= getExpNeed()) {
    state.exp -= getExpNeed();
    state.lv++;
    state.statPts += 3;
    state.hp = getMaxHP();
    state.st = getMaxST();
    SFX.play("levelup");
    spawnBurst(G.player.position, 0xfacc15, 4);
    showToast(`🌟 เลเวลอัป! Lv.${state.lv} (+3 แต้มสเตตัส)`);
  }
}

function addMastery(key, amt) {
  if (!state.mastery[key]) return;
  const m = state.mastery[key];
  m.exp += amt;
  while (m.exp >= m.lv * 40) {
    m.exp -= m.lv * 40;
    m.lv++;
    showToast(`🔥 ${key.toUpperCase()} Mastery อัปเป็น Lv.${m.lv}!`);
  }
}

function takePlayerDamage(dmg) {
  state.hp -= dmg;
  spawnDmgText(G.player.position, "-" + dmg, "#f87171");
  SFX.play("hit");
  if (state.hp <= 0) {
    state.hp = getMaxHP();
    state.st = getMaxST();
    G.player.position.set(state.island === 1 ? 0 : -2, 0, 2);
    showToast("💀 คุณหมดสติ! กลับมายังจุดปลอดภัยแล้ว");
  }
  updateHUD();
}

function updateCombatAndAI(dt) {
  // Cooldowns & Regen
  ["s1", "s2", "s3", "dash"].forEach(k => {
    if (G.cds[k] > 0) {
      G.cds[k] = Math.max(0, G.cds[k] - dt);
      const m = document.getElementById("cd-" + k);
      if (m) { m.style.display = G.cds[k] > 0 ? "flex" : "none"; m.textContent = G.cds[k].toFixed(1); }
    }
  });
  if (G.comboTimer > 0) G.comboTimer -= dt;
  if (G.swordBuffTimer > 0) G.swordBuffTimer -= dt;
  state.st = Math.min(getMaxST(), state.st + 11 * dt);
  if (G.player.position.x < 16 && state.island === 1) {
    state.hp = Math.min(getMaxHP(), state.hp + 14 * dt);
  }

  // Target Ring
  if (G.ringTimer > 0 && G.ringTarget && G.ringTarget.alive) {
    G.ringTimer -= dt;
    G.targetRing.position.set(G.ringTarget.mesh.position.x, 0.08, G.ringTarget.mesh.position.z);
    G.targetRing.rotation.z += dt * 3;
  } else G.targetRing.visible = false;

  // Portals & NPC Interaction
  let found = null;
  G.portals.forEach(p => {
    p.ring.rotation.z += dt * 1.8;
    if (Math.hypot(G.player.position.x - p.x, G.player.position.z - p.z) < 4.0) {
      found = { type: "portal", label: p.label, destIsland: p.destIsland };
    }
  });
  if (!found) {
    for (const n of G.npcs) {
      if (Math.hypot(G.player.position.x - n.x, G.player.position.z - n.z) < 4.2) {
        found = { type: "npc", id: n.id, label: "💬 คุยกับ " + n.name };
        break;
      }
    }
  }
  G.activeInteract = found;
  const ib = document.getElementById("interact-btn");
  if (found) { ib.style.display = "block"; ib.textContent = found.label; }
  else ib.style.display = "none";

  // Loot Pickup
  for (let i = G.lootDrops.length - 1; i >= 0; i--) {
    const l = G.lootDrops[i];
    l.mesh.rotation.y += dt * 2;
    if (Math.hypot(G.player.position.x - l.x, G.player.position.z - l.z) < 2.6) {
      if (!state.owned.includes(l.itemId)) state.owned.push(l.itemId);
      showToast(`🎁 เก็บไอเทม "${ITEMS[l.itemId].name}" เข้ากระเป๋าแล้ว!`);
      SFX.play("loot");
      G.worldGroup.remove(l.mesh);
      G.lootDrops.splice(i, 1);
      saveGame();
    }
  }

  // Enemies AI & Boss Bar
  let activeBoss = null;
  G.enemies.forEach(e => {
    if (!e.alive) {
      e.respawn -= dt;
      if (e.respawn <= 0) {
        e.alive = true; e.hp = e.maxHp;
        e.mesh.position.set(e.homeX, 0, e.homeZ);
        e.mesh.visible = true;
      }
      return;
    }
    if (e.type === "dummy") return;
    if (e.stun > 0) { e.stun -= dt; return; }

    const dist = G.player.position.distanceTo(e.mesh.position);
    if (e.isBoss && dist < 24) activeBoss = e;

    if (e.slamWindup > 0) {
      e.slamWindup -= dt;
      if (e.slamWindup <= 0) {
        if (e.slamMesh) { G.worldGroup.remove(e.slamMesh); e.slamMesh = null; }
        spawnBurst(e.mesh.position, 0xef4444, 5.2);
        if (dist < 5.2 && G.dashTimer <= 0) takePlayerDamage(Math.round(e.atk * 1.6));
        e.atkCd = 2.6;
      }
      return;
    }

    if (dist < (e.isBoss ? 18 : 13)) {
      const dx = G.player.position.x - e.mesh.position.x;
      const dz = G.player.position.z - e.mesh.position.z;
      e.mesh.rotation.y = Math.atan2(dx, dz);
      if (dist > 2.3 * e.scale) {
        const spd = e.isBoss ? 5.2 : 4.6;
        e.mesh.position.x += (dx / dist) * spd * dt;
        e.mesh.position.z += (dz / dist) * spd * dt;
      } else {
        e.atkCd -= dt;
        if (e.atkCd <= 0) {
          if (e.isBoss && Math.random() < 0.5) {
            e.slamWindup = 1.15;
            const ring = new THREE.Mesh(
              new THREE.CircleGeometry(5.0, 24),
              new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.42 })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(e.mesh.position.x, 0.08, e.mesh.position.z);
            G.worldGroup.add(ring);
            e.slamMesh = ring;
          } else {
            if (G.dashTimer <= 0) takePlayerDamage(e.atk);
            e.atkCd = 1.5;
          }
        }
      }
    }
  });

  const bb = document.getElementById("boss-bar");
  if (activeBoss) {
    bb.style.display = "block";
    document.getElementById("boss-title").textContent = `${activeBoss.name} Lv.${activeBoss.lv}`;
    document.getElementById("boss-hp-txt").textContent = `${Math.ceil(activeBoss.hp)}/${activeBoss.maxHp}`;
    document.getElementById("boss-fill").style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + "%";
  } else bb.style.display = "none";

  // VFX & Projectiles
  for (let i = G.vfxList.length - 1; i >= 0; i--) {
    const v = G.vfxList[i];
    v.life -= dt;
    if (v.type === "proj") {
      v.mesh.position.x += v.vx * dt;
      v.mesh.position.z += v.vz * dt;
      for (const e of G.enemies) {
        if (e.alive && e.mesh.position.distanceTo(v.mesh.position) < 1.8 * e.scale) {
          dealDamage(e, v.dmg, v.mKey);
          spawnBurst(v.mesh.position, v.color, 2.2);
          v.life = 0; break;
        }
      }
    } else if (v.type === "burst") {
      const s = 1 + (1 - v.life / v.maxLife) * v.targetScale;
      v.mesh.scale.set(s, s, s);
      v.mesh.material.opacity = (v.life / v.maxLife) * 0.7;
    } else {
      v.mesh.material.opacity = v.life / v.maxLife;
    }
    if (v.life <= 0) { G.worldGroup.remove(v.mesh); G.vfxList.splice(i, 1); }
  }
}
