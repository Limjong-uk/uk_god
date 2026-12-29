export const MAX_LEVEL = 25;
export const SAVE_KEY = 'legend_forge_v3_save';

// 5종 무기 밸런스 설정 (공격력, 채굴력, 내구성, 해금 조건, 강화 폭)
export const WEAPON_TYPES = {
  pickaxe: {
    id: 'pickaxe',
    name: '곡괭이',
    emoji: '⛏️',
    desc: '최상급 자원 채굴용 도구',
    atkTier: 1,      // 공격력 1단계 (PVE 최하)
    mineTier: 5,     // 채굴력 5단계 (광석 채굴 특화)
    durTier: 3,      // 내구성 3단계 (평균적)
    baseAtk: 6,
    baseMine: 50,
    baseDur: 150,
    atkMult: 1.0,
    mineMult: 2.2,
    durMult: 1.2,
    unlockStage: 0,  // 처음부터 해금
    costGoldMult: 0.8,
    costOreMult: 0.7,
    trait: '⛏️ 채굴력 압도적 (광석 수급 특화)'
  },
  scythe: {
    id: 'scythe',
    name: '낫',
    emoji: '🌾',
    desc: '빠른 수확과 광석 보조',
    atkTier: 2,
    mineTier: 4,
    durTier: 2,
    baseAtk: 12,
    baseMine: 38,
    baseDur: 110,
    atkMult: 1.4,
    mineMult: 1.7,
    durMult: 1.0,
    unlockStage: 2,  // 2단계 보스 클리어 해금
    costGoldMult: 1.0,
    costOreMult: 1.0,
    trait: '🌾 채굴력 우수 / 빠른 골드 수급'
  },
  axe: {
    id: 'axe',
    name: '도끼',
    emoji: '🪓',
    desc: '전천후 만능 밸런스형 장비',
    atkTier: 3,
    mineTier: 3,
    durTier: 3,
    baseAtk: 22,
    baseMine: 25,
    baseDur: 140,
    atkMult: 2.0,
    mineMult: 1.2,
    durMult: 1.3,
    unlockStage: 4,  // 4단계 보스 클리어 해금
    costGoldMult: 1.1,
    costOreMult: 1.1,
    trait: '🪓 공/채/내 균형 잡힌 올라운더'
  },
  spear: {
    id: 'spear',
    name: '창',
    emoji: '🔱',
    desc: '강력한 관통력과 긴 리치',
    atkTier: 4,
    mineTier: 2,
    durTier: 3,
    baseAtk: 45,
    baseMine: 12,
    baseDur: 130,
    atkMult: 3.2,
    mineMult: 0.6,
    durMult: 1.2,
    unlockStage: 6,  // 6단계 보스 클리어 해금
    costGoldMult: 1.3,
    costOreMult: 1.3,
    trait: '🔱 높은 공격력 & 안정적 사냥 유지'
  },
  sword: {
    id: 'sword',
    name: '검',
    emoji: '⚔️',
    desc: '보스 토벌을 위한 극한의 공격 무기',
    atkTier: 5,
    mineTier: 2,
    durTier: 2,
    baseAtk: 75,
    baseMine: 8,
    baseDur: 100,
    atkMult: 4.8,
    mineMult: 0.4,
    durMult: 0.9,
    unlockStage: 8,  // 8단계 보스 클리어 해금
    costGoldMult: 1.6,
    costOreMult: 1.6,
    trait: '⚔️ 극강의 공격력 (보스전 필수)'
  }
};

// 7개 사냥터
export const HUNT_STAGES = [
  { id: 1, name: '초록 들판', minAtk: 10, rewardGold: 3, durCostPerSec: 0.3, monster: '슬라임' },
  { id: 2, name: '고블린 숲', minAtk: 35, rewardGold: 12, durCostPerSec: 0.4, monster: '고블린 정찰병' },
  { id: 3, name: '버려진 광산', minAtk: 120, rewardGold: 45, durCostPerSec: 0.5, monster: '동굴 거미' },
  { id: 4, name: '화산 바위산', minAtk: 400, rewardGold: 180, durCostPerSec: 0.6, monster: '불타는 임프' },
  { id: 5, name: '얼어붙은 요새', minAtk: 1500, rewardGold: 720, durCostPerSec: 0.7, monster: '서리 골렘' },
  { id: 6, name: '심연의 나락', minAtk: 6000, rewardGold: 3200, durCostPerSec: 0.8, monster: '심연의 감시자' },
  { id: 7, name: '신들의 묘지', minAtk: 25000, rewardGold: 15000, durCostPerSec: 0.9, monster: '황금 가디언' }
];

// 5개 채굴터
export const MINE_STAGES = [
  { id: 1, name: '자갈 노두', minMine: 20, rewardOre: 1, durCostPerSec: 0.3, oreName: '철광석' },
  { id: 2, name: '구리 광산', minMine: 60, rewardOre: 3, durCostPerSec: 0.4, oreName: '적동석' },
  { id: 3, name: '암철 광맥', minMine: 200, rewardOre: 10, durCostPerSec: 0.5, oreName: '흑철광' },
  { id: 4, name: '미스릴 광산', minMine: 800, rewardOre: 42, durCostPerSec: 0.6, oreName: '미스릴 원석' },
  { id: 5, name: '아다만티움 성지', minMine: 3000, rewardOre: 200, durCostPerSec: 0.7, oreName: '아다만티움' }
];

// 10단계 보스 목록
export const BOSS_STAGES = [
  { id: 1, name: '거대 점박이 슬라임', hp: 450, damage: 8, unlockWeapon: null, rewardGold: 1000, rewardOre: 50, desc: '기본 보스' },
  { id: 2, name: '고블린 대장 스카', hp: 1200, damage: 14, unlockWeapon: 'scythe', rewardGold: 3000, rewardOre: 150, desc: '처치 시 [낫] 해금!' },
  { id: 3, name: '동굴 군주 거미', hp: 3500, damage: 22, unlockWeapon: null, rewardGold: 8000, rewardOre: 400, desc: '독침 조심' },
  { id: 4, name: '용암 거수 마그마스', hp: 9000, damage: 35, unlockWeapon: 'axe', rewardGold: 20000, rewardOre: 1000, desc: '처치 시 [도끼] 해금!' },
  { id: 5, name: '서리 서약의 기사', hp: 25000, damage: 55, unlockWeapon: null, rewardGold: 50000, rewardOre: 2500, desc: '얼음 폭풍' },
  { id: 6, name: '심연의 집행자', hp: 75000, damage: 90, unlockWeapon: 'spear', rewardGold: 120000, rewardOre: 6000, desc: '처치 시 [창] 해금!' },
  { id: 7, name: '타락한 드래곤 아자젤', hp: 220000, damage: 150, unlockWeapon: null, rewardGold: 300000, rewardOre: 15000, desc: '화염 브레스' },
  { id: 8, name: '황혼의 군주 발록', hp: 700000, damage: 260, unlockWeapon: 'sword', rewardGold: 800000, rewardOre: 40000, desc: '처치 시 [검] 해금!' },
  { id: 9, name: '신계의 심판자 메타트론', hp: 2400000, damage: 500, unlockWeapon: null, rewardGold: 2000000, rewardOre: 120000, desc: '최종 전전 보스' },
  { id: 10, name: '공허의 창조신 데미우르고스', hp: 9500000, damage: 1200, unlockWeapon: null, rewardGold: 10000000, rewardOre: 500000, desc: '엔딩: 25강 공격력 4단계 이상 무기 필수!' }
];

export const TIER_NAMES = [
  '녹슨', '무딘', '철제', '단련된', '강철',
  '예리한', '청동', '은빛', '강화된', '청강',
  '홍련', '뇌전', '서리', '심연', '성기사',
  '용살자', '천공', '성운', '영혼', '신화',
  '창세', '차원의', '초신성', '절대신', '무한', '우주 지배자'
];

export function getEnhanceCost(level, typeId) {
  const cfg = WEAPON_TYPES[typeId] || WEAPON_TYPES.pickaxe;
  const baseGold = Math.round(50 * Math.pow(1.42, level) * cfg.costGoldMult);
  const baseOre = Math.round(2 * Math.pow(1.36, level) * cfg.costOreMult);
  return { gold: Math.max(10, baseGold), ore: Math.max(1, baseOre) };
}

export function getProtectCost(level, typeId) {
  const cost = getEnhanceCost(level, typeId);
  return { gold: Math.round(cost.gold * 1.5), ore: Math.round(cost.ore * 1.3) };
}

export function getSellPrice(weapon) {
  if (!weapon) return { gold: 0, ore: 0 };
  const cfg = WEAPON_TYPES[weapon.type];
  const gold = Math.round(30 * Math.pow(1.45, weapon.level) * weapon.qualityMult);
  const ore = Math.round(2 * Math.pow(1.35, weapon.level));
  return { gold, ore };
}

export function getProbs(level) {
  if (level >= MAX_LEVEL) return { succ: 0, stay: 100, down: 0, brk: 0 };
  const succ = Math.max(3, Math.min(95, Math.round(95 - level * 3.6)));
  const brk = level < 10 ? 0 : Math.min(42, Math.round((level - 9) * 2.6));
  let down = level < 5 ? 0 : Math.min(32, Math.round((level - 4) * 1.8));
  const stay = Math.max(0, 100 - succ - brk - down);
  return { succ, stay, down, brk };
}
