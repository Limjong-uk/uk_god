import { ticketCost, ceiling } from "./config.js?v=12030";
import { migrateThirty, collectionBonus } from "./state.js?v=12031";
import {
  MAX_LEVEL,
  WEAPON_TYPES,
  TIER_NAMES,
  HUNT_STAGES,
  MINE_STAGES,
  BOSS_STAGES,
  getEnhanceCost,
  getSellPrice,
  getProbs,
} from "./config.js?v=12030";
import { playBeep } from "./audio.js?v=12030";
import {
  renderWeaponSvg,
  weaponColor,
  weaponGrade,
  WEAPON_GRADES,
} from "./graphics.js?v=12030";
import {
  state,
  saveState,
  loadState,
  resetState,
  migrateLocalHofToGlobal,
  loadHof,
  saveHofEntry,
  getWeaponAtk,
  getWeaponMining,
  getWeaponMaxDur,
  isInfiniteDur,
} from "./state.js?v=12031";
import {
  initBoss3D,
  updateBoss3D,
  disposeBoss3D,
  hitBoss3D,
} from "./boss3d.js?v=12030";

import {
  SHOP_ITEMS,
  normalizeInventory,
  buyTickets,
  attemptEnhance,
} from "./forge.js?v=12030";

let dispatchInterval = null;
let activeTab = "enhance";
let previewBossId = null;
let bossBattleActive = false;
let battleFrame = 0;
let currentBossId = 1;
let bossHp = 100,
  deadline = 0,
  stunnedUntil = 0;
const raidDuration = 30000;
let playerX = 400,
  playerY = 260,
  playerSpeed = 4.2;
let bossX = 400,
  bossY = 100,
  bossVx = 2.6;
let keys = {};
let bossPatternTimer = 0;
let warningAreas = [];
let lastPlayerAttackTime = 0;
let toastTimer = null;

const bossLoadout = {
  pickaxe: null,
  scythe: null,
  axe: null,
  spear: null,
  sword: null,
};

function showStageToast(msg) {
  const el = document.getElementById("stageToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "toastPop 1.8s ease forwards";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 1800);
}

function addLog(msg, cls = "") {
  const box = document.getElementById("logBox");
  if (!box) return;
  const div = document.createElement("div");
  div.className = cls;
  div.textContent = msg;
  box.prepend(div);
  if (box.children.length > 50) box.removeChild(box.lastChild);
}

function spawnSelectedWeapon() {
  if (!state.selectedWeaponType) return false;
  const w = WEAPON_TYPES[state.selectedWeaponType];
  if (!w) return false;
  const maxD = Math.round(w.baseDur * w.durMult);
  state.weapon = {
    id: "W_" + Date.now(),
    type: w.id,
    level: 0,
    curDur: maxD,
    maxDur: maxD,
  };
  return true;
}

function renderWeaponSelection() {
  const grid = document.getElementById("weaponSelectGrid");
  if (!grid) return;
  grid.innerHTML = "";
  Object.values(WEAPON_TYPES).forEach((w) => {
    const unlocked = state.unlockedWeapons.includes(w.id);
    const card = document.createElement("div");
    card.className = `weapon-sel-card ${unlocked ? "" : "locked"}`;
    if (!unlocked) {
      card.innerHTML = `<div class="lock-tag">잠김</div><div class="sel-icon">🔒</div><h4>${w.name}</h4><p style="font-size:0.7rem;color:var(--danger);">보스 ${w.unlockStage}단계 격파</p>`;
    } else {
      card.innerHTML = `<div class="sel-icon">${renderWeaponSvg(w.id, 15)}</div><h4>${w.name}</h4><div class="sel-stats">공격 ${"★".repeat(w.atkTier)}${"☆".repeat(5 - w.atkTier)}<br/>채굴 ${"★".repeat(w.mineTier)}${"☆".repeat(5 - w.mineTier)}<br/>내구 ${"★".repeat(w.durTier)}${"☆".repeat(5 - w.durTier)}</div>`;
      card.onclick = () => {
        state.selectedWeaponType = w.id;
        if (!state.weapon) spawnSelectedWeapon();
        const selView = document.getElementById("weaponSelectView");
        if (selView) selView.classList.add("hidden");
        saveState();
        addLog(`⚔️ 기본 무기 [${w.name}] 설정 완료`, "log-ok");
        renderAll();
      };
    }
    grid.appendChild(card);
  });
}

function doEnhance() {
  if (bossBattleActive) return;
  const w = state.weapon;
  const result = attemptEnhance(state);
  if (!result.ok) {
    showStageToast(result.message);
    addLog(result.message, "log-bad");
    return;
  }
  const st = document.getElementById("weaponStage");
  st.classList.remove("shake", "flash-ok", "flash-fail");
  void st.offsetWidth;
  let message;
  if (result.outcome === "success") {
    w.maxDur = getWeaponMaxDur(w);
    w.curDur = w.maxDur;
    st.classList.add("flash-ok");
    playBeep(state.soundOn, 680, 0.15, "triangle");
    message = `강화 성공 · +${w.level} ${WEAPON_TYPES[w.type].name}`;
  } else if (result.outcome === "destroy") {
    message = `+${w.level} ${WEAPON_TYPES[w.type].name} 파괴 · 기본 무기 재제작`;
    st.classList.add("flash-fail", "shake");
    spawnSelectedWeapon();
    playBeep(state.soundOn, 110, 0.3, "sawtooth");
  } else {
    st.classList.add("shake");
    if (result.outcome === "downgrade") {
      w.maxDur = getWeaponMaxDur(w);
      w.curDur = Math.min(w.curDur, w.maxDur);
      message = `강화 단계 하락 · +${w.level}`;
    } else if (result.outcome === "protected") {
      message = `${SHOP_ITEMS[result.ticket].name} ${ticketCost(w.level + 1)}장 사용 · +${w.level} 유지`;
    } else message = `강화 단계 유지 · +${w.level}`;
    playBeep(state.soundOn, 300, 0.12, "sine");
  }
  addLog(
    message,
    result.outcome === "success"
      ? "log-ok"
      : result.outcome === "destroy"
        ? "log-bad"
        : "log-warn",
  );
  document.getElementById("forgeStatus").textContent = message;
  saveState();
  renderAll();
}

const ticketIcon = (type) =>
  type === "destroy"
    ? '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5L39 11V24Q38 35 24 43Q10 35 9 24V11Z"/><path d="M17 24l5 5 10-12"/></svg>'
    : '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 37V13L24 6l15 7v24l-15 6Z"/><path d="M16 26l8-8 8 8M16 33l8-8 8 8"/></svg>';

function renderTickets() {
  const box = document.getElementById("ticketInventory");
  box.innerHTML = Object.entries(SHOP_ITEMS)
    .map(
      ([type, item]) =>
        `<div class="inventory-ticket ${type}"><div class="ticket-icon">${ticketIcon(type)}</div><div><strong>${item.name}</strong><p>강화 실패 시 해당 결과를 방지</p></div><b>${state.tickets[type].toLocaleString()}<small> 장</small></b></div>`,
    )
    .join("");
  for (const [type, id, flag] of [
    ["destroy", "protectBtn", "protectOn"],
    ["downgrade", "downgradeProtectBtn", "downgradeProtectOn"],
  ]) {
    const button = document.getElementById(id);
    button.innerHTML = `<span>${ticketIcon(type)}<span>${SHOP_ITEMS[type].name}<small>보유 ${state.tickets[type].toLocaleString()}장</small></span></span><b class="switch-state">${state[flag] ? "ON" : "OFF"}</b>`;
    button.setAttribute("aria-checked", String(state[flag]));
    button.classList.toggle("is-on", state[flag]);
    button.disabled =
      !state.weapon || state.weapon.level >= MAX_LEVEL || bossBattleActive;
  }
  document.querySelectorAll("[data-shop-item]").forEach((card) => {
    const type = card.dataset.shopItem;
    card.querySelector(".shop-owned").textContent =
      `보유 ${state.tickets[type].toLocaleString()}장`;
    updateShopPrice(card);
  });
}
function updateShopPrice(card) {
  const input = card.querySelector("input"),
    quantity = Number(input.value),
    type = card.dataset.shopItem;
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= 999;
  card.querySelector(".shop-total").textContent = valid
    ? `${(SHOP_ITEMS[type].price * quantity).toLocaleString()} G`
    : "수량 확인";
  card.querySelector("button").disabled =
    !valid || state.gold < SHOP_ITEMS[type].price * quantity;
}
function initShop() {
  document.getElementById("shopGrid").innerHTML = Object.entries(SHOP_ITEMS)
    .map(
      ([type, item]) =>
        `<article class="shop-card ${type}" data-shop-item="${type}"><div class="shop-card-top"><span class="eyebrow">FORGE SUPPLIES / 0${type === "destroy" ? 1 : 2}</span><span class="shop-owned"></span></div><div class="shop-art">${ticketIcon(type)}</div><h3>${item.name}</h3><p>${item.description}</p><div class="shop-unit">1장 <strong>${item.price.toLocaleString()} G</strong></div><div class="shop-purchase"><label>수량 <input type="number" min="1" max="999" step="1" value="1" aria-label="${item.name} 구매 수량"/></label><button class="btn btn-primary">구매 <span class="shop-total"></span></button></div></article>`,
    )
    .join("");
  document.querySelectorAll("[data-shop-item]").forEach((card) => {
    card
      .querySelector("input")
      .addEventListener("input", () => updateShopPrice(card));
    card.querySelector("button").onclick = () => {
      const result = buyTickets(
        state,
        card.dataset.shopItem,
        Number(card.querySelector("input").value),
      );
      const status = document.getElementById("shopStatus");
      status.textContent = result.message;
      status.className = result.ok ? "log-ok" : "log-bad";
      if (result.ok) {
        saveState();
        addLog(result.message, "log-ok");
        renderAll();
      }
    };
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

function renderHof() {
  const body = document.getElementById("hofTableBody");
  if (!body) return;
  const list = loadHof();
  if (!list.length) {
    body.innerHTML =
      '<tr><td colspan="6" style="color:var(--muted);padding:24px;">아직 등록된 +15강 이상 기록이 없습니다.</td></tr>';
    return;
  }
  body.innerHTML = list
    .map(
      (it, idx) => `
    <tr>
      <td style="font-weight:800;color:${idx < 3 ? "var(--gold)" : "var(--muted)"};">#${idx + 1}</td>
      <td style="font-weight:700;">${escapeHtml(it.name)}</td>
      <td>${WEAPON_TYPES[it.type]?.name || it.type}</td>
      <td style="font-weight:800;color:${weaponColor(it.level)};">+${it.level}</td>
      <td>${it.atk.toLocaleString()}</td>
      <td style="color:var(--muted);font-size:0.78rem;">${it.date}</td>
    </tr>
  `,
    )
    .join("");
}

function formatDur(w) {
  return isInfiniteDur(w) ? "∞" : `${Math.round(w.curDur)}/${w.maxDur}`;
}

function renderDispatchTabs() {
  const hg = document.getElementById("huntDispatchGrid");
  const mg = document.getElementById("mineDispatchGrid");
  if (!hg || !mg) return;

  hg.innerHTML = "";
  HUNT_STAGES.forEach((st) => {
    const pw = state.storage.find((w) => w.dispatch === `hunt_${st.id}`);
    const av = state.storage.filter(
      (w) => !w.dispatch && getWeaponAtk(w) >= st.minAtk,
    );
    const sHtml = pw
      ? `<div class="dispatch-status active">🟢 배치중: +${pw.level} ${WEAPON_TYPES[pw.type].name} (${formatDur(pw)}) <button class="btn btn-sm btn-danger" onclick="window.recallWeapon('${pw.id}')">회수</button></div>`
      : av.length
        ? `<div class="dispatch-status"><select id="huntSelect_${st.id}" style="padding:6px;background:var(--panel);color:#fff;border:1px solid var(--border);">${av.map((w) => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (${getWeaponAtk(w)})</option>`).join("")}</select> <button class="btn btn-sm btn-primary" onclick="window.dispatchWeapon('${st.id}','hunt')">배치</button></div>`
        : `<div class="dispatch-status" style="color:var(--danger);">공격력 ${st.minAtk}+ 필요</div>`;
    hg.innerHTML += `<div class="dispatch-card"><div class="dispatch-info"><h4>STAGE ${st.id}: ${st.name} (${st.monster})</h4><div class="reward-tag">초당 +${st.rewardGold}G (요구 공격력 ${st.minAtk})</div></div>${sHtml}</div>`;
  });

  mg.innerHTML = "";
  MINE_STAGES.forEach((st) => {
    const pw = state.storage.find((w) => w.dispatch === `mine_${st.id}`);
    const av = state.storage.filter(
      (w) => !w.dispatch && getWeaponMining(w) >= st.minMine,
    );
    const sHtml = pw
      ? `<div class="dispatch-status active">🟢 채굴중: +${pw.level} ${WEAPON_TYPES[pw.type].name} (${formatDur(pw)}) <button class="btn btn-sm btn-danger" onclick="window.recallWeapon('${pw.id}')">회수</button></div>`
      : av.length
        ? `<div class="dispatch-status"><select id="mineSelect_${st.id}" style="padding:6px;background:var(--panel);color:#fff;border:1px solid var(--border);">${av.map((w) => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (${getWeaponMining(w)})</option>`).join("")}</select> <button class="btn btn-sm btn-primary" onclick="window.dispatchWeapon('${st.id}','mine')">배치</button></div>`
        : `<div class="dispatch-status" style="color:var(--danger);">채굴력 ${st.minMine}+ 필요</div>`;
    mg.innerHTML += `<div class="dispatch-card"><div class="dispatch-info"><h4>MINE ${st.id}: ${st.name} (${st.oreName})</h4><div class="reward-tag">초당 +${st.rewardOre} 광석 (요구 채굴력 ${st.minMine})</div></div>${sHtml}</div>`;
  });
}

window.dispatchWeapon = (id, t) => {
  const s = document.getElementById(`${t}Select_${id}`);
  const w = s && state.storage.find((x) => x.id === s.value);
  if (w) {
    w.dispatch = `${t}_${id}`;
    saveState();
    renderAll();
  }
};
window.recallWeapon = (id) => {
  const w = state.storage.find((x) => x.id === id);
  if (w) {
    w.dispatch = null;
    saveState();
    renderAll();
  }
};
window.retrieveToMain = (id) => {
  if (bossBattleActive) return;
  const i = state.storage.findIndex((x) => x.id === id && !x.dispatch);
  if (i !== -1) {
    const previous = state.weapon;
    state.weapon = state.storage.splice(i, 1)[0];
    state.selectedWeaponType = state.weapon.type;
    if (previous) state.storage.push({ ...previous, dispatch: null });
    saveState();
    renderAll();
  }
};
window.scrapWeapon = (id) => {
  if (!confirm("해체할까요?")) return;
  const i = state.storage.findIndex((x) => x.id === id);
  if (i !== -1) {
    const sell = getSellPrice(state.storage.splice(i, 1)[0]);
    state.gold += Math.round(sell.gold * 0.4);
    state.ore += Math.round(sell.ore * 0.4);
    saveState();
    renderAll();
  }
};

function startDispatchTimer() {
  if (dispatchInterval) clearInterval(dispatchInterval);
  dispatchInterval = setInterval(() => {
    let eg = 0,
      eo = 0;
    let changed = false,
      removed = false;
    [...state.storage].forEach((w) => {
      if (!w.dispatch) return;
      changed = true;
      const [t, id] = w.dispatch.split("_");
      const st = (t === "hunt" ? HUNT_STAGES : MINE_STAGES).find(
        (s) => s.id === +id,
      );
      if (st) {
        if (!isInfiniteDur(w))
          w.curDur = Math.max(0, w.curDur - st.durCostPerSec);
        if (isInfiniteDur(w) || w.curDur > 0) {
          if (t === "hunt") eg += st.rewardGold;
          else eo += st.rewardOre;
        }
      }
      if (!isInfiniteDur(w) && w.curDur <= 0) {
        addLog(
          `💥 +${w.level} ${WEAPON_TYPES[w.type].name} 내구도 소진으로 자동 삭제되었습니다!`,
          "log-bad",
        );
        const idx = state.storage.findIndex((x) => x.id === w.id);
        if (idx !== -1) {
          state.storage.splice(idx, 1);
          removed = true;
        }
      }
    });
    if (eg || eo) {
      state.gold += eg;
      state.ore += eo;
      const gEl = document.getElementById("goldText");
      const oEl = document.getElementById("oreText");
      if (gEl) gEl.textContent = state.gold.toLocaleString();
      if (oEl) oEl.textContent = state.ore.toLocaleString();
      document.querySelectorAll("[data-shop-item]").forEach(updateShopPrice);
    }
    if (changed) saveState();
    if (removed && activeTab === "storage") renderStorage();
  }, 1000);
}

function getBossLoadoutWeapons() {
  const all = [];
  if (state.weapon) all.push(state.weapon);
  state.storage.forEach((w) => all.push(w));
  return Object.values(bossLoadout)
    .map((id) => all.find((w) => w.id === id))
    .filter(Boolean);
}

function getBossAttackPower() {
  if (!state.weapon) return 0;
  const support = getBossLoadoutWeapons().filter(
    (w) => w.type !== state.weapon.type && !w.dispatch,
  );
  return Math.round(
    (1 + collectionBonus(state) / 100) *
      (getWeaponAtk(state.weapon) +
        support.reduce(
          (sum, w) =>
            sum + Math.min(getWeaponAtk(w), getWeaponAtk(state.weapon)) * 0.1,
          0,
        )),
  );
}

function renderBossLoadout() {
  const grid = document.getElementById("bossLoadoutGrid");
  const totalEl = document.getElementById("bossTotalAtkText");
  if (!grid || !totalEl) return;

  const all = [];
  if (state.weapon) all.push({ ...state.weapon, _src: "장착" });
  state.storage
    .filter((w) => !w.dispatch)
    .forEach((w) => all.push({ ...w, _src: "보관" }));

  grid.innerHTML = "";
  Object.values(WEAPON_TYPES).forEach((wt) => {
    const cands = all.filter((w) => w.type === wt.id);
    const main = state.weapon?.type === wt.id;
    if (main) bossLoadout[wt.id] = state.weapon.id;
    else if (
      bossLoadout[wt.id] !== "" &&
      !cands.some((w) => w.id === bossLoadout[wt.id]) &&
      cands.length
    ) {
      bossLoadout[wt.id] = cands.sort(
        (a, b) => getWeaponAtk(b) - getWeaponAtk(a),
      )[0].id;
    }
    const sel = document.createElement("select");
    sel.style.cssText =
      "padding:5px 8px;background:#1a1712;color:#fff;border:1px solid var(--border);font-size:0.76rem;";
    sel.innerHTML =
      `<option value="">${wt.emoji} ${wt.name} (미출전)</option>` +
      cands
        .map(
          (w) =>
            `<option value="${w.id}" ${bossLoadout[wt.id] === w.id ? "selected" : ""}>[${w._src}] +${w.level} ${wt.name} (${getWeaponAtk(w)})</option>`,
        )
        .join("");
    sel.disabled = main || bossBattleActive;
    sel.onchange = () => {
      bossLoadout[wt.id] = sel.value;
      totalEl.textContent = `5종 수집 +${collectionBonus(state)}% · 예상 평타 데미지: ${getBossAttackPower().toLocaleString()}`;
    };
    grid.appendChild(sel);
  });
  totalEl.textContent = `5종 수집 +${collectionBonus(state)}% · 예상 평타 데미지: ${getBossAttackPower().toLocaleString()}`;
}

function syncBoss10UnlockHistory() {
  if (state.hasCrafted25Tier4) return true;
  const all = [];
  if (state.weapon) all.push(state.weapon);
  if (Array.isArray(state.storage)) all.push(...state.storage);
  const found = all.some(
    (w) => w && w.level >= 25 && (w.type === "spear" || w.type === "sword"),
  );
  if (found) {
    state.hasCrafted25Tier4 = true;
    saveState();
  }
  return !!state.hasCrafted25Tier4;
}

function renderBossStages() {
  const wrap = document.getElementById("bossStageSelector");
  if (!wrap) return;
  wrap.innerHTML = "";
  BOSS_STAGES.forEach((b) => {
    const btn = document.createElement("button");
    const cl = state.bossStage >= b.id;
    const lk = b.id > state.bossStage + 1;
    btn.className = `boss-stage-btn ${cl ? "cleared" : ""} ${lk ? "locked" : ""} ${currentBossId === b.id ? "active" : ""}`;
    btn.innerHTML = `${cl ? "✅" : "⚔️"} ST${b.id} · +${b.minLevel}↑<br/><span style="font-size:0.68rem;">${b.name}</span>`;
    btn.disabled = lk || bossBattleActive;
    if (!lk)
      btn.onclick = () => {
        currentBossId = b.id;
        syncBoss10UnlockHistory();
        renderBossStages();
        updateBossBattleView();
        showBossPreview();
      };
    wrap.appendChild(btn);
  });
}

function updateBossBattleView() {
  if (bossBattleActive) return;
  const area = document.getElementById("bossBattleArea");
  const notice = document.getElementById("bossLockedNotice");
  if (!area || !notice) return;
  if (!state.weapon) {
    area.classList.add("hidden");
    notice.classList.remove("hidden");
    return;
  }
  const b = BOSS_STAGES.find((x) => x.id === currentBossId);
  if (currentBossId === 10) {
    if (!syncBoss10UnlockHistory()) {
      area.classList.add("hidden");
      notice.classList.remove("hidden");
      notice.innerHTML = `<b style="color:var(--danger);">최종 보스는 +25강 창 또는 검 제작/보유 이력 필수!</b>`;
      return;
    }
  }
  area.classList.remove("hidden");
  notice.classList.add("hidden");
  document.getElementById("bossBattleName").textContent =
    `STAGE ${b.id}: ${b.name} (${b.desc})`;
  document.getElementById("bossHpText").textContent =
    `${b.hp.toLocaleString()} / ${b.hp.toLocaleString()}`;
  document.getElementById("bossHpFill").style.width = "100%";
  document.getElementById("playerDurText").textContent = "30.0초";
  document.getElementById("playerDurFill").style.width = "100%";
  document.getElementById("startBossBtn").disabled =
    state.weapon.level < b.minLevel;
  document.getElementById("raidStatus").textContent =
    "장착 무기 +" + b.minLevel + " 이상 필요 · 현재 +" + state.weapon.level;
}

function showBossPreview() {
  if (
    activeTab !== "boss" ||
    bossBattleActive ||
    previewBossId === currentBossId ||
    document.getElementById("bossBattleArea").classList.contains("hidden")
  )
    return;
  const has3D = initBoss3D("boss3dWrap", currentBossId);
  previewBossId = has3D ? currentBossId : null;
  document.getElementById("bossCanvas").classList.toggle("hidden", has3D);
  document.getElementById("boss3dWrap").classList.toggle("hidden", !has3D);
}

function initBossBattle() {
  if (
    bossBattleActive ||
    currentBossId > state.bossStage + 1 ||
    (currentBossId === 10 && !syncBoss10UnlockHistory())
  )
    return;
  const b = BOSS_STAGES.find((x) => x.id === currentBossId);
  if (!b || !state.weapon || state.weapon.level < b.minLevel) return;
  bossBattleActive = true;
  bossHp = b.hp;
  playerX = 400;
  playerY = 260;
  bossX = 400;
  bossY = 100;
  bossVx = 2.6;
  warningAreas = [];
  bossPatternTimer = 0;
  document.getElementById("startBossBtn").disabled = true;
  renderBossStages();
  document.getElementById("weaponSelectBtn").disabled = true;
  document
    .querySelectorAll("#bossLoadoutGrid select")
    .forEach((el) => (el.disabled = true));

  const has3D = initBoss3D("boss3dWrap", currentBossId);
  previewBossId = has3D ? currentBossId : null;
  document.getElementById("bossCanvas").classList.toggle("hidden", has3D);
  document.getElementById("boss3dWrap").classList.toggle("hidden", !has3D);
  const canvas = document.getElementById("bossCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  stunnedUntil = lastPlayerAttackTime = 0;
  deadline = performance.now() + raidDuration;
  let lastTick = performance.now(),
    accumulator = 0;
  const loop = (now) => {
    if (!bossBattleActive) return;
    accumulator += Math.min(now - lastTick, 100);
    lastTick = now;
    while (now < deadline && bossHp > 0 && accumulator >= 1000 / 60) {
      accumulator -= 1000 / 60;
      if (keys["Space"]) handleBossAttack();
      if (keys["KeyW"] || keys["ArrowUp"])
        playerY = Math.max(24, playerY - playerSpeed);
      if (keys["KeyS"] || keys["ArrowDown"])
        playerY = Math.min(316, playerY + playerSpeed);
      if (keys["KeyA"] || keys["ArrowLeft"])
        playerX = Math.max(20, playerX - playerSpeed);
      if (keys["KeyD"] || keys["ArrowRight"])
        playerX = Math.min(780, playerX + playerSpeed);
      bossX += bossVx;
      if (bossX < 60 || bossX > 740) bossVx *= -1;

      const rage = b.id === 10 && bossHp < b.hp / 2;
      const period = rage ? 48 : 88 - b.id * 3;
      bossPatternTimer++;
      if (bossPatternTimer % period === 0) {
        const wave = Math.floor(bossPatternTimer / period);
        const mode = b.id === 10 ? 1 + (wave % 5) : Math.ceil(b.id / 2);
        const circle = (x, y, r, timer = 42) =>
          warningAreas.push({ type: "circle", x, y, r, timer });
        const stripe = (x, y, w, h) =>
          warningAreas.push({ type: "rect", x, y, w, h, timer: 42 });
        if (mode === 1)
          wave % 2
            ? circle(playerX, playerY, 65)
            : stripe(0, playerY - 22, 800, 44);
        if (mode === 2)
          for (let i = 0; i < 3; i++)
            circle(playerX + (i - 1) * 93, playerY, 55, 42 + i * 7);
        if (mode === 3) {
          stripe(0, playerY - 24, 800, 48);
          stripe(playerX - 24, 0, 48, 360);
          circle(playerX, playerY, 78);
        }
        if (mode === 4) {
          const angle = Math.atan2(playerY - bossY, playerX - bossX);
          for (let i = 1; i <= 11; i++)
            circle(
              bossX + i * 47 * Math.cos(angle),
              bossY + i * 47 * Math.sin(angle),
              36,
              34 + i * 2,
            );
          bossVx = Math.sign(playerX - bossX || 1) * 5;
        } else bossVx = Math.sign(bossVx) * 2.6;
        if (mode === 5) {
          bossX = bossX < 400 ? 590 : 210;
          circle(800 - bossX, bossY, 88);
          circle(playerX, playerY, 82);
        }
        if (rage) stripe(0, playerY - 24, 800, 48);
      }
      for (const zone of warningAreas)
        if (zone.type === "circle" && zone.timer > 31) {
          if (b.id === 3 || b.id === 4) {
            zone.x += (playerX - zone.x) * 0.045;
            zone.y += (playerY - zone.y) * 0.045;
          }
          if (b.id >= 7 && zone.r === 36) {
            const dx = zone.x - bossX,
              dy = zone.y - bossY;
            zone.x -= dy * 0.012;
            zone.y += dx * 0.012;
          }
        }
      for (let i = warningAreas.length - 1; i >= 0; i--) {
        const wa = warningAreas[i];
        if (--wa.timer <= 0) {
          const hit =
            wa.type === "circle"
              ? Math.hypot(playerX - wa.x, playerY - wa.y) < wa.r
              : playerX >= wa.x &&
                playerX <= wa.x + wa.w &&
                playerY >= wa.y &&
                playerY <= wa.y + wa.h;
          if (hit) {
            stunnedUntil =
              now +
              (b.id <= 3 ? 1500 : b.id <= 6 ? 2000 : b.id <= 9 ? 2500 : 3000);
            playBeep(state.soundOn, 150, 0.2, "sawtooth", 0.14);
          }
          warningAreas.splice(i, 1);
        }
      }
    }
    if (has3D) {
      updateBoss3D(playerX, playerY, bossX, bossPatternTimer, warningAreas);
    } else if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      warningAreas.forEach((wa) => {
        ctx.fillStyle = "rgba(212,77,77,0.32)";
        ctx.strokeStyle = "#ff6b6b";
        if (wa.type === "circle") {
          ctx.beginPath();
          ctx.arc(wa.x, wa.y, wa.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(wa.x, wa.y, wa.w, wa.h);
          ctx.strokeRect(wa.x, wa.y, wa.w, wa.h);
        }
      });
      ctx.fillStyle = "#a82222";
      ctx.beginPath();
      ctx.arc(bossX, bossY, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6bc4e8";
      ctx.beginPath();
      ctx.arc(playerX, playerY, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    document.getElementById("bossHpFill").style.width =
      `${Math.max(0, (bossHp / b.hp) * 100)}%`;
    document.getElementById("bossHpText").textContent =
      `${Math.max(0, Math.round(bossHp)).toLocaleString()} / ${b.hp.toLocaleString()}`;
    const left = Math.max(0, deadline - now);
    document.getElementById("playerDurFill").style.width =
      (left / raidDuration) * 100 + "%";
    document.getElementById("playerDurText").textContent =
      (left / 1000).toFixed(1) + "초";
    document.getElementById("raidStatus").textContent =
      now < stunnedUntil
        ? "피격 · 공격 불가 " + ((stunnedUntil - now) / 1000).toFixed(1) + "초"
        : (b.id === 10 && bossHp < b.hp / 2 ? "광폭화 · " : "") +
          "남은 시간 " +
          (left / 1000).toFixed(1) +
          "초";
    if (!left || bossHp <= 0) {
      bossBattleActive = false;
      document.getElementById("startBossBtn").disabled = false;
      if (bossHp <= 0) {
        const first = currentBossId > state.bossStage;
        const gold = b.rewardGold * (first ? 1 : 0.2),
          ore = b.rewardOre * (first ? 1 : 0.2);
        state.gold += gold;
        state.ore += ore;
        if (currentBossId > state.bossStage) {
          state.bossStage = currentBossId;
          if (b.unlockWeapon && !state.unlockedWeapons.includes(b.unlockWeapon))
            state.unlockedWeapons.push(b.unlockWeapon);
        }
        addLog(`🎉 STAGE ${currentBossId} 격파!`, "log-ok");
        const cm = document.getElementById("bossClearModal");
        if (cm) {
          const ct = document.getElementById("bossClearTitle");
          const cd = document.getElementById("bossClearDesc");
          if (ct) ct.textContent = `STAGE ${currentBossId} CLEAR!`;
          if (cd)
            cd.innerHTML =
              `<b>${b.name}</b> 처치 완료!<br/>${first ? "최초 보상" : "재도전 보상 20%"}: +${gold.toLocaleString()}G / +${ore.toLocaleString()} 광석` +
              (first && b.unlockWeapon
                ? `<br/><span style="color:#67d68c;">🎉 신규 무기 [${WEAPON_TYPES[b.unlockWeapon].name}] 해금!</span>`
                : "");
          cm.classList.remove("hidden");
        }
        if (currentBossId === 10) alert("👑 최종 10단계 보스 격파! 엔딩 달성!");
      } else {
        addLog("시간 초과 · 토벌 실패", "log-bad");
      }
      keys = {};
      document.getElementById("weaponSelectBtn").disabled = false;
      saveState();
      renderAll();
      if (bossHp > 0)
        document.getElementById("raidStatus").textContent =
          "시간 초과 · 남은 HP " + bossHp.toLocaleString() + " · 장비 유지";
      return;
    }
    battleFrame = requestAnimationFrame(loop);
  };
  battleFrame = requestAnimationFrame(loop);
}

function handleBossAttack() {
  if (
    !bossBattleActive ||
    !state.weapon ||
    performance.now() >= deadline ||
    performance.now() < stunnedUntil ||
    bossHp <= 0 ||
    Date.now() - lastPlayerAttackTime < 150
  )
    return;
  lastPlayerAttackTime = Date.now();
  const dist = Math.hypot(playerX - bossX, playerY - bossY);
  if (dist <= 280) {
    bossHp -= getBossAttackPower();
    hitBoss3D();

    playBeep(state.soundOn, 580, 0.08, "triangle", 0.09);
  } else {
    playBeep(state.soundOn, 240, 0.05, "sine", 0.04);
  }
}

function renderStorage() {
  const bonus = collectionBonus(state);
  document.querySelector("#tab-storage .section-label").textContent =
    "보관 무기 · 5종 수집 보너스 +" +
    bonus +
    "%" +
    (bonus === 50 ? " · 칭호 [불멸의 대장장이]" : "") +
    " · 5종 모두 +15/20/25/28/30 달성 시 토벌 공격력 +5/10/20/30/50%";

  const g = document.getElementById("storageGrid");
  if (!g) return;
  g.innerHTML = "";
  if (!state.storage.length) {
    g.innerHTML =
      '<div style="color:var(--muted);padding:20px;">보관함이 비어있습니다.</div>';
    return;
  }
  state.storage.forEach((w) => {
    g.innerHTML += `<div class="storage-card"><div class="storage-art">${renderWeaponSvg(w.type, w.level)}</div><div class="weapon-title" style="color:${weaponColor(w.level)};">+${w.level} ${WEAPON_TYPES[w.type].name}</div><div class="weapon-detail">공격 ${getWeaponAtk(w)} | 채굴 ${getWeaponMining(w)} | 내구 ${formatDur(w)}<br/><span style="color:var(--gold);">${w.dispatch || "대기 중"}</span></div><button class="btn btn-sm btn-primary" onclick="window.retrieveToMain('${w.id}')" ${w.dispatch ? "disabled" : ""}>교체 장착</button> <button class="btn btn-sm btn-danger" onclick="window.scrapWeapon('${w.id}')" ${w.dispatch ? "disabled" : ""}>해체</button></div>`;
  });
}

function renderAll() {
  const gEl = document.getElementById("goldText");
  const oEl = document.getElementById("oreText");
  if (gEl) gEl.textContent = state.gold.toLocaleString();
  if (oEl) oEl.textContent = state.ore.toLocaleString();

  const hofBtn = document.getElementById("addHofBtn");
  const rcBtn = document.getElementById("recraftBtn");
  const selView = document.getElementById("weaponSelectView");

  if (!state.weapon && !state.selectedWeaponType) {
    renderWeaponSelection();
    if (selView) selView.classList.remove("hidden");
  } else if (!state.weapon && state.selectedWeaponType) {
    spawnSelectedWeapon();
    saveState();
  }

  const w = state.weapon;
  if (!w) {
    document.getElementById("weaponSvgBox").innerHTML =
      `<div style="font-size:3rem;color:var(--muted);">⚒️</div>`;
    document.getElementById("weaponName").textContent = "무기를 선택해 주세요";
    document.getElementById("weaponName").style.color = "var(--muted)";
    document.getElementById("weaponMeta").textContent =
      "상단 [무기 제작/변경] 버튼을 눌러 시작하세요.";
    [
      "statLevel",
      "statAtk",
      "statMining",
      "statDurability",
      "statCost",
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = "-";
    });
    document.getElementById("probBar").innerHTML = "";
    ["enhanceBtn", "protectBtn", "sellBtn", "storeBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });
    if (hofBtn) hofBtn.classList.add("hidden");
    if (rcBtn) rcBtn.classList.add("hidden");
  } else {
    const c = WEAPON_TYPES[w.type] || WEAPON_TYPES.pickaxe;
    const cost = getEnhanceCost(w.level, w.type);
    const target = w.level + 1,
      cap = ceiling(target),
      fail = state.pity?.[w.type]?.[target] || 0;
    const forced = fail >= cap;
    const p = forced
      ? { succ: 100, stay: 0, down: 0, brk: 0 }
      : getProbs(w.level);
    document.getElementById("pity").textContent =
      w.level === MAX_LEVEL
        ? "초월 달성 · 무한 내구도"
        : forced
          ? "다음 강화 확정 성공 · 방지권 불필요"
          : (p.down
              ? "해당 실패 시 방지권 " + ticketCost(target) + "장 소모"
              : "하락·파괴 위험 없음") +
            (isFinite(cap) ? " · 확정 강화 누적 " + fail + "/" + cap : "");
    const sell = getSellPrice(w);
    document.getElementById("weaponSvgBox").innerHTML = renderWeaponSvg(
      w.type,
      w.level,
    );
    document.getElementById("weaponName").textContent =
      `+${w.level} ${TIER_NAMES[w.level] || "전설"} ${c.name}`;
    document.getElementById("weaponName").style.color = weaponColor(w.level);
    document.getElementById("weaponMeta").textContent =
      `${c.trait} · 판매가 ${sell.gold.toLocaleString()}G / ${sell.ore.toLocaleString()} 광석`;
    document.getElementById("statLevel").textContent =
      `+${w.level} / +${MAX_LEVEL}`;
    document.getElementById("statAtk").textContent =
      getWeaponAtk(w).toLocaleString();
    document.getElementById("statMining").textContent =
      getWeaponMining(w).toLocaleString();
    document.getElementById("statDurability").textContent = formatDur(w);
    document.getElementById("statCost").textContent =
      w.level === MAX_LEVEL
        ? "—"
        : `${cost.gold.toLocaleString()} G + ${cost.ore} 광석`;
    document.getElementById("probBar").innerHTML =
      `<span class="badge" style="color:#67d68c;">성공 ${p.succ}%</span><span class="badge">유지 ${p.stay}%</span><span class="badge" style="color:#e8c26b;">하락 ${p.down}%</span><span class="badge" style="color:#e86b6b;">파괴 ${p.brk}%</span>`;
    document.getElementById("weaponGrade").textContent =
      w.level === 30
        ? "초월"
        : w.level > 25
          ? "신화"
          : WEAPON_GRADES[weaponGrade(w.level)];
    document
      .getElementById("weaponStage")
      .style.setProperty("--weapon-accent", weaponColor(w.level));
    document.getElementById("enhanceBtn").disabled = w.level >= MAX_LEVEL;
    document.getElementById("protectBtn").disabled = w.level >= MAX_LEVEL;
    document.getElementById("sellBtn").disabled = false;
    document.getElementById("storeBtn").disabled = false;
    if (hofBtn) hofBtn.classList.toggle("hidden", w.level < 15);
    if (rcBtn) rcBtn.classList.add("hidden");
  }

  renderTickets();
  renderDispatchTabs();
  syncBoss10UnlockHistory();
  renderBossStages();
  renderBossLoadout();
  updateBossBattleView();
  renderStorage();
  renderHof();
  showBossPreview();
}

// 안전한 이벤트 바인딩
const bind = (id, fn) => {
  const el = document.getElementById(id);
  if (el) el.onclick = fn;
};

bind("addHofBtn", () => {
  if (!state.weapon || state.weapon.level < 15) return;
  const nick = prompt("명예의 전당에 등록할 닉네임을 입력하세요:", "uk_god");
  if (!nick || !nick.trim()) return;
  saveHofEntry({
    name: nick.trim().slice(0, 16),
    type: state.weapon.type,
    level: state.weapon.level,
    atk: getWeaponAtk(state.weapon),
    date: new Date().toISOString().slice(0, 10),
  });
  addLog(
    `🏆 명예의 전당 등록 완료! (+${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name})`,
    "log-ok",
  );
  renderHof();
});

bind("copyHofBtn", () => {
  const list = loadHof();
  if (!list.length) return alert("공유할 기록이 없습니다.");
  const text =
    "[전설의 대장간 v1.2.0 명예의 전당]\n" +
    list
      .map(
        (it, i) =>
          `${i + 1}. ${it.name} — +${it.level} ${WEAPON_TYPES[it.type]?.name || it.type} (ATK ${it.atk.toLocaleString()})`,
      )
      .join("\n");
  navigator.clipboard
    ?.writeText(text)
    .then(() => alert("명예의 전당 기록을 클립보드에 복사했습니다!"));
});

bind("startBossBtn", initBossBattle);
function stopBattle() {
  bossBattleActive = false;
  cancelAnimationFrame(battleFrame);
  keys = {};
  disposeBoss3D();
  previewBossId = null;
  document.getElementById("startBossBtn").disabled = false;
  document.getElementById("weaponSelectBtn").disabled = false;
  saveState();
}
bind("exitBossBtn", () => {
  stopBattle();
  renderAll();
});
bind("weaponSelectBtn", () => {
  document.getElementById("weaponSelectView").classList.toggle("hidden");
  renderWeaponSelection();
});
bind("closeSelectBtn", () =>
  document.getElementById("weaponSelectView").classList.add("hidden"),
);
bind("enhanceBtn", doEnhance);
for (const [id, flag] of [
  ["protectBtn", "protectOn"],
  ["downgradeProtectBtn", "downgradeProtectOn"],
]) {
  bind(id, () => {
    state[flag] = !state[flag];
    saveState();
    renderTickets();
  });
}
bind("sellBtn", () => {
  if (!state.weapon) return;
  const s = getSellPrice(state.weapon);
  const wName = `+${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name}`;
  state.gold += s.gold;
  state.ore += s.ore;
  addLog(
    `💰 ${wName} 판매 (+${s.gold.toLocaleString()}G / +${s.ore.toLocaleString()} 광석)`,
    "log-ok",
  );
  state.weapon = null;
  spawnSelectedWeapon();
  saveState();
  renderAll();
});
bind("storeBtn", () => {
  if (!state.weapon) return;
  state.storage.push({ ...state.weapon, dispatch: null });
  addLog(
    `📦 +${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name} 보관 완료`,
    "log-ok",
  );
  state.weapon = null;
  spawnSelectedWeapon();
  saveState();
  renderAll();
});
bind("soundToggleBtn", () => {
  state.soundOn = !state.soundOn;
  document.getElementById("soundToggleBtn").textContent = state.soundOn
    ? "SFX ON"
    : "SFX OFF";
  saveState();
});
bind("resetBtn", () => {
  if (confirm("모든 데이터를 초기화할까요?")) {
    resetState();
    location.reload();
  }
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((x) => x.classList.remove("active"));
    btn.classList.add("active");
    if (activeTab === "boss" && btn.dataset.tab !== "boss") stopBattle();
    activeTab = btn.dataset.tab;
    ["enhance", "hunt", "mine", "boss", "storage", "shop", "hof"].forEach(
      (t) => {
        const el = document.getElementById(`tab-${t}`);
        if (el) el.classList.toggle("hidden", t !== btn.dataset.tab);
      },
    );
    renderAll();
  };
});

window.addEventListener("keydown", (e) => {
  if (bossBattleActive && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys[e.code] = true;
  }
});
window.addEventListener("blur", () => {
  keys = {};
});
window.addEventListener("keyup", (e) => {
  if (bossBattleActive) keys[e.code] = false;
});

const bCanvas = document.getElementById("bossCanvas");
if (bCanvas) bCanvas.addEventListener("pointerdown", handleBossAttack);
const b3dWrap = document.getElementById("boss3dWrap");
if (b3dWrap) b3dWrap.addEventListener("pointerdown", handleBossAttack);

document.querySelectorAll("[data-move]").forEach((button) => {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    keys[button.dataset.move] = true;
  };
  const release = () => {
    keys[button.dataset.move] = false;
  };
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      release;
});
bind("mobileAttackBtn", handleBossAttack);
document
  .getElementById("weaponStage")
  .addEventListener("animationend", (event) => {
    if (event.target === event.currentTarget)
      event.currentTarget.classList.remove("shake", "flash-ok", "flash-fail");
  });
loadState();
normalizeInventory(state);
const rewarded = migrateThirty(state, loadHof(), (raw) => {
  const key = "legend_forge_before_reward_12031";
  if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
});
if (rewarded === null)
  alert(
    "백업 공간 부족으로 초기화와 보상 지급을 보류했습니다. 공간을 확보한 뒤 다시 접속하세요.",
  );
saveState();
const news = document.getElementById("news");
const patch = new URL(import.meta.url).searchParams.get("v");
document.getElementById("startGameBtn").addEventListener("click", () => {
  if (state.seenPatch !== patch) {
    if (rewarded)
      document.getElementById("closeNews").textContent =
        "초기화 및 지급 완료 · 새로 시작";
    news.showModal();
  }
});
news.onclose = () => {
  state.seenPatch = patch;
  saveState();
};
document.getElementById("closeNews").onclick = () => news.close();
document.getElementById("soundToggleBtn").textContent = state.soundOn
  ? "SFX ON"
  : "SFX OFF";
initShop();
startDispatchTimer();
renderAll();

const cbmBtn = document.getElementById("closeBossClearBtn");
if (cbmBtn)
  cbmBtn.onclick = () =>
    document.getElementById("bossClearModal").classList.add("hidden");

// 접속 시 기존 localStorage 명예의 전당 기록 자동 동기화 (중복 방지)
migrateLocalHofToGlobal()
  .then((res) => {
    if (res && res.uploaded > 0) {
      addLog(`☁️ ${res.msg}`, "log-ok");
      renderHof();
    }
  })
  .catch(() => {});
