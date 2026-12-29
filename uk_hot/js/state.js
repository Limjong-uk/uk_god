import { SAVE_KEY, WEAPON_TYPES } from './config.js';

export const state = {
  gold: 1000,
  weapon: null,
  protectOn: false,
  codex: {},
  stageIdx: 0,
  monsterHp: 60,
  soundOn: true
};

export function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) Object.assign(state, JSON.parse(raw));
  } catch (e) {}
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
}

export function registerCodex(type, level) {
  state.codex[`${type}_${level}`] = true;
}

export function getCodexCount() {
  return Object.keys(state.codex).length;
}

export function getCodexBonusMult() {
  return 1 + getCodexCount() * 0.02;
}

export function getWeaponAtk(weapon) {
  if (!weapon) return 0;
  const base = 10 * Math.pow(1.42, weapon.level);
  return Math.round(
    base * WEAPON_TYPES[weapon.type].atkMult * weapon.qualityMult * getCodexBonusMult()
  );
}
