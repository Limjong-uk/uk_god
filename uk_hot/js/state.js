import { SAVE_KEY, HOF_KEY, WEAPON_TYPES } from './config.js';

export const state = {
  gold: 1000,
  ore: 60,
  weapon: null,
  selectedWeaponType: null,
  unlockedWeapons: ['pickaxe'],
  bossStage: 0,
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
