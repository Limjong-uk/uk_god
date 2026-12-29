import { SAVE_KEY, HOF_KEY, WEAPON_TYPES } from './config.js';

export const state = {
  gold: 1000,
  ore: 60,
  weapon: null,
  selectedWeaponType: null,
  unlockedWeapons: ['pickaxe'],
  bossStage: 0,
  hasCrafted25Tier4: false,
  protectOn: false,
  storage: [],
  soundOn: true
};

export function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}

export function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      for (const k of ['legend_forge_v31_save', 'legend_forge_v3_save']) {
        const legacy = localStorage.getItem(k);
        if (legacy) { raw = legacy; localStorage.setItem(SAVE_KEY, legacy); break; }
      }
    }
    if (raw) {
      Object.assign(state, JSON.parse(raw));
      if (!Array.isArray(state.unlockedWeapons) || !state.unlockedWeapons.length) state.unlockedWeapons = ['pickaxe'];
      if (!Array.isArray(state.storage)) state.storage = [];
    }
  } catch (e) {}
}

export function resetState() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

export function loadHof() {
  try { return JSON.parse(localStorage.getItem(HOF_KEY) || '[]'); } catch (e) { return []; }
}

export function saveHofEntry(entry) {
  const list = loadHof();
  list.push(entry);
  list.sort((a, b) => b.level - a.level || b.atk - a.atk);
  localStorage.setItem(HOF_KEY, JSON.stringify(list.slice(0, 50)));
}

export function getWeaponAtk(w) { const c = w && WEAPON_TYPES[w.type]; return c ? Math.round(c.baseAtk * Math.pow(1.38, w.level) * c.atkMult) : 0; }
export function getWeaponMining(w) { const c = w && WEAPON_TYPES[w.type]; return c ? Math.round(c.baseMine * Math.pow(1.24, w.level) * c.mineMult) : 0; }
export function getWeaponMaxDur(w) { const c = w && WEAPON_TYPES[w.type]; return c ? Math.round(c.baseDur * Math.pow(1.08, w.level) * c.durMult) : 0; }
export function isInfiniteDur(w) { return !!(w && w.level >= 25); }


export async function migrateLocalHofToGlobal() {
  if (!HOF_API_URL || HOF_API_URL.includes('YOUR_PROJECT_ID')) {
    return { uploaded: 0, msg: 'DB 주소가 설정되지 않았습니다.' };
  }
  const localList = loadHof();
  if (!localList.length) {
    return { uploaded: 0, msg: '업로드할 기존 로컬 기록이 없습니다.' };
  }
  const globalList = await loadGlobalHof();
  const keyOf = (it) => `${it.name}|${it.type}|${it.level}|${it.atk}|${it.date}`;
  const exists = new Set(globalList.map(keyOf));

  let uploaded = 0;
  for (const entry of localList) {
    if (!exists.has(keyOf(entry))) {
      await fetch(HOF_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      uploaded++;
    }
  }
  return { uploaded, msg: uploaded > 0 ? `기존 기록 ${uploaded}개를 전체 명예의 전당에 올렸습니다!` : '이미 모든 기존 기록이 올라가 있습니다.' };
}
