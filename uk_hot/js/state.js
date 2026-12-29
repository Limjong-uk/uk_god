import { SAVE_KEY, HOF_KEY, WEAPON_TYPES } from './config.js';

export const state = {
  gold: 1000, ore: 50, weapon: null,
  unlockedWeapons: ['pickaxe'], selectedWeaponType: 'pickaxe', bossStage: 0,
  protectOn: false, storage: [], soundOn: true
};

export function saveState() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      Object.assign(state, JSON.parse(raw));
      if (!state.unlockedWeapons) state.unlockedWeapons = ['pickaxe'];
      if (!state.storage) state.storage = [];
      if (!state.selectedWeaponType) state.selectedWeaponType = 'pickaxe';
    }
  } catch (e) {}
}
export function resetState() { localStorage.removeItem(SAVE_KEY); }

export function loadHof() {
  try {
    return JSON.parse(localStorage.getItem(HOF_KEY) || '[]');
  } catch (e) { return []; }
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
