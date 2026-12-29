export const MAX_LEVEL = 25;
export const SAVE_KEY = 'legend_forge_v2_save';

export const WEAPON_TYPES = {
  sword:  { name: '검',   trait: '강화 성공률 +3%',  atkMult: 1.00, critBonus: 0.00, speedBonus:  0.00, goldMult: 1.0, succBonus: 3 },
  katana: { name: '도',   trait: '치명타 확률 +15%', atkMult: 0.95, critBonus: 0.15, speedBonus:  0.10, goldMult: 1.0, succBonus: 0 },
  axe:    { name: '도끼', trait: '기본 공격력 +25%', atkMult: 1.25, critBonus: 0.00, speedBonus: -0.10, goldMult: 1.0, succBonus: 0 },
  spear:  { name: '창',   trait: '자동 공속 +35%',   atkMult: 0.92, critBonus: 0.05, speedBonus:  0.35, goldMult: 1.0, succBonus: 0 },
  mace:   { name: '둔기', trait: '골드 획득 +30%',   atkMult: 1.05, critBonus: 0.00, speedBonus: -0.05, goldMult: 1.3, succBonus: 0 }
};

export const TIER_NAMES = [
  '녹슨', '낡은', '무딘', '철제', '단련된',
  '정교한', '강철', '은빛', '청금', '비취',
  '홍련', '뇌전', '서리', '흑요', '성기사',
  '용살자', '심연', '천공', '성운', '신화',
  '창세', '차원의', '초신성', '절대신', '무한', '우주 지배자'
];

export const STAGES = [
  { id: 0, name: '초원',      monster: '슬라임',        emoji: '🟢', hp: 60,    gold: 25 },
  { id: 1, name: '고블린 숲', monster: '고블린 족장',   emoji: '👺', hp: 320,   gold: 130 },
  { id: 2, name: '화산 지대', monster: '용암 골렘',     emoji: '🌋', hp: 1800,  gold: 650 },
  { id: 3, name: '고대 던전', monster: '본 드래곤',     emoji: '🐉', hp: 12000, gold: 3800 },
  { id: 4, name: '신계',      monster: '타락한 수호신', emoji: '👁️', hp: 95000, gold: 28000 }
];

export function getWeaponName(type, level) {
  return `+${level} ${TIER_NAMES[level]} ${WEAPON_TYPES[type].name}`;
}

export function getEnhanceCost(level) {
  return Math.round(50 * Math.pow(1.46, level));
}

export function getProtectCost(level) {
  return Math.round(getEnhanceCost(level) * 1.4);
}

export function getSellPrice(weapon) {
  if (!weapon) return 0;
  return Math.round(35 * Math.pow(1.48, weapon.level) * weapon.qualityMult);
}

export function getProbs(weapon) {
  const lv = weapon.level;
  if (lv >= MAX_LEVEL) return { succ: 0, stay: 100, down: 0, brk: 0 };

  const bonus = WEAPON_TYPES[weapon.type].succBonus;
  const succ = Math.max(4, Math.min(98, Math.round(95 - lv * 3.7 + bonus)));
  const brk = lv < 10 ? 0 : Math.min(45, Math.round((lv - 9) * 2.8));
  let down = lv < 5 ? 0 : Math.min(35, Math.round((lv - 4) * 1.8));
  const stay = Math.max(0, 100 - succ - brk - down);

  if (stay === 0 && succ + brk + down > 100) {
    down = Math.max(0, 100 - succ - brk);
  }
  return { succ, stay, down, brk };
}
