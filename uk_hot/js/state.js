import {
  SAVE_KEY,
  HOF_KEY,
  WEAPON_TYPES,
  HOF_API_URL,
} from "./config.js?v=12030";

function initialState() {
  return {
    gold: 1000,
    ore: 60,
    weapon: null,
    selectedWeaponType: null,
    unlockedWeapons: ["pickaxe"],
    bossStage: 0,
    hasCrafted25Tier4: false,
    protectOn: false,
    downgradeProtectOn: false,
    tickets: { destroy: 0, downgrade: 0 },
    storage: [],
    soundOn: true,
  };
}
export const state = initialState();

export function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {}
}

export function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      for (const k of ["legend_forge_v31_save", "legend_forge_v3_save"]) {
        const legacy = localStorage.getItem(k);
        if (legacy) {
          raw = legacy;
          localStorage.setItem(SAVE_KEY, legacy);
          break;
        }
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
      // The legacy toggle paid a resource surcharge; it did not represent an owned ticket.
      if (!parsed.tickets) {
        state.tickets = { destroy: 0, downgrade: 0 };
        state.protectOn = false;
        state.downgradeProtectOn = false;
      }
      if (
        !Array.isArray(state.unlockedWeapons) ||
        !state.unlockedWeapons.length
      )
        state.unlockedWeapons = ["pickaxe"];
      if (!Array.isArray(state.storage)) state.storage = [];
    }
  } catch (e) {}
}

export function resetState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ thirtyMigrated: true }));
  } catch (e) {}
}

export function loadHof() {
  try {
    return JSON.parse(localStorage.getItem(HOF_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

export function saveHofEntry(entry) {
  const list = loadHof();
  list.push(entry);
  list.sort((a, b) => b.level - a.level || b.atk - a.atk);
  localStorage.setItem(HOF_KEY, JSON.stringify(list.slice(0, 50)));
}

export function getWeaponAtk(w) {
  const c = w && WEAPON_TYPES[w.type];
  return c ? Math.round(c.baseAtk * Math.pow(1.38, w.level) * c.atkMult) : 0;
}
export function getWeaponMining(w) {
  const c = w && WEAPON_TYPES[w.type];
  return c ? Math.round(c.baseMine * Math.pow(1.24, w.level) * c.mineMult) : 0;
}
export function getWeaponMaxDur(w) {
  const c = w && WEAPON_TYPES[w.type];
  return c ? Math.round(c.baseDur * Math.pow(1.08, w.level) * c.durMult) : 0;
}
export function isInfiniteDur(w) {
  return !!(w && (w.level >= 30 || (w.level === 25 && w.legacyInfinite)));
}

export async function loadGlobalHof() {
  const response = await fetch(HOF_API_URL);
  if (!response.ok) throw new Error("명예의 전당 조회 실패");
  return Object.values((await response.json()) || {});
}

export async function migrateLocalHofToGlobal() {
  if (!HOF_API_URL || HOF_API_URL.includes("YOUR_PROJECT_ID")) {
    return { uploaded: 0, msg: "DB 주소가 설정되지 않았습니다." };
  }
  const localList = loadHof();
  if (!localList.length) {
    return { uploaded: 0, msg: "업로드할 기존 로컬 기록이 없습니다." };
  }
  const globalList = await loadGlobalHof();
  const keyOf = (it) =>
    `${it.name}|${it.type}|${it.level}|${it.atk}|${it.date}`;
  const exists = new Set(globalList.map(keyOf));

  let uploaded = 0;
  for (const entry of localList) {
    if (!exists.has(keyOf(entry))) {
      const response = await fetch(HOF_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      if (!response.ok) throw new Error("명예의 전당 동기화 실패");
      exists.add(keyOf(entry));
      uploaded++;
    }
  }
  return {
    uploaded,
    msg:
      uploaded > 0
        ? `기존 기록 ${uploaded}개를 전체 명예의 전당에 올렸습니다!`
        : "이미 모든 기존 기록이 올라가 있습니다.",
  };
}

export function migrateThirty(s, records = [], backup = () => {}) {
  if (s.rewardReset12031) return false;
  const gear = [s.weapon, ...s.storage].filter(Boolean);
  // The old migration flag was set even for new players. Only legacy gear proves receipt.
  const eligible = s.thirtyMigrated
    ? gear.some((w) => w.legacyInfinite === true)
    : s.bossStage >= 10 ||
      s.hasCrafted25Tier4 ||
      gear.some((w) => w.level >= 25) ||
      (Array.isArray(records) && records.some((r) => r?.level >= 25));
  if (eligible) {
    try {
      backup(JSON.stringify(s));
    } catch {
      return null;
    }
    const next = initialState();
    next.soundOn = s.soundOn ?? true;
    next.gold += 50000;
    next.tickets = { destroy: 20, downgrade: 20 };
    for (const key of Object.keys(s)) delete s[key];
    Object.assign(s, next);
  }
  s.rewardReset12031 = true;
  s.thirtyMigrated = true;
  return !!eligible;
}
export function collectionBonus(s) {
  const gear = [s.weapon, ...s.storage].filter(Boolean);
  const min = Math.min(
    ...Object.keys(WEAPON_TYPES).map((type) =>
      Math.max(0, ...gear.filter((w) => w.type === type).map((w) => w.level)),
    ),
  );
  return min >= 30
    ? 50
    : min >= 28
      ? 30
      : min >= 25
        ? 20
        : min >= 20
          ? 10
          : min >= 15
            ? 5
            : 0;
}
