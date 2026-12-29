import { SAVE_KEY, WEAPON_TYPES } from './config.js';

export const state = {
  gold: 1000,
  ore: 50,
  weapon: null,             // { id, type, level, qualityName, qualityMult, curDur, maxDur }
  unlockedWeapons: ['pickaxe'], // 해금된 무기군 목록
  bossStage: 0,            // 클리어한 보스 단계 (0~10)
  protectOn: false,
  storage: [],             // 보관된 무기 목록 [{ id, type, level, qualityName, qualityMult, curDur, maxDur, dispatch: null }]
  soundOn: true,
  dispatchTimer: Date.now()
};

export function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
      if (!state.unlockedWeapons) state.unlockedWeapons = ['pickaxe'];
      if (!state.storage) state.storage = [];
      if (state.ore === undefined) state.ore = 50;
      if (state.bossStage === undefined) state.bossStage = 0;
    }
  } catch (e) {}
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
}

export function getWeaponAtk(w) {
  if (!w) return 0;
  const cfg = WEAPON_TYPES[w.type];
  if (!cfg) return 0;
  return Math.round(cfg.baseAtk * Math.pow(1.38, w.level) * cfg.atkMult * w.qualityMult);
}

export function getWeaponMining(w) {
  if (!w) return 0;
  const cfg = WEAPON_TYPES[w.type];
  if (!cfg) return 0;
  return Math.round(cfg.baseMine * Math.pow(1.24, w.level) * cfg.mineMult * w.qualityMult);
}

export function getWeaponMaxDur(w) {
  if (!w) return 0;
  const cfg = WEAPON_TYPES[w.type];
  if (!cfg) return 0;
  return Math.round(cfg.baseDur * Math.pow(1.08, w.level) * cfg.durMult);
}
