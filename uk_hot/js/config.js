export const MAX_LEVEL = 30;
export const SAVE_KEY = 'legend_forge_v32_save';
export const HOF_KEY = 'legend_forge_v32_hof';

export const WEAPON_TYPES = {
  pickaxe: { id: 'pickaxe', name: '곡괭이', emoji: '⛏️', atkTier: 1, mineTier: 5, durTier: 3, baseAtk: 6, baseMine: 50, baseDur: 95,  atkMult: 1.0, mineMult: 2.2, durMult: 1.0, unlockStage: 0, costGoldMult: 0.75, costOreMult: 0.7, trait: '채굴력 특화 (광석 수급 최강)' },
  scythe:  { id: 'scythe',  name: '낫',     emoji: '🌾', atkTier: 2, mineTier: 4, durTier: 2, baseAtk: 12, baseMine: 38, baseDur: 70,  atkMult: 1.4, mineMult: 1.7, durMult: 0.85, unlockStage: 2, costGoldMult: 0.95, costOreMult: 0.95, trait: '우수한 채굴력 / 빠른 파밍' },
  axe:     { id: 'axe',     name: '도끼',   emoji: '🪓', atkTier: 3, mineTier: 3, durTier: 3, baseAtk: 22, baseMine: 25, baseDur: 85,  atkMult: 2.0, mineMult: 1.2, durMult: 1.05, unlockStage: 4, costGoldMult: 1.1, costOreMult: 1.1, trait: '공격/채굴/내구 올라운더' },
  spear:   { id: 'spear',   name: '창',     emoji: '🔱', atkTier: 4, mineTier: 2, durTier: 3, baseAtk: 45, baseMine: 12, baseDur: 80,  atkMult: 3.2, mineMult: 0.6, durMult: 0.95, unlockStage: 6, costGoldMult: 1.3, costOreMult: 1.3, trait: '높은 관통 공격력 / 긴 유지력' },
  sword:   { id: 'sword',   name: '검',     emoji: '⚔️', atkTier: 5, mineTier: 2, durTier: 2, baseAtk: 75, baseMine: 8,  baseDur: 60,  atkMult: 4.8, mineMult: 0.4, durMult: 0.75, unlockStage: 8, costGoldMult: 1.5, costOreMult: 1.5, trait: '극강의 공격력 (보스전 특화)' }
};

export const HUNT_STAGES = [
  { id: 1, name: '초록 들판', minAtk: 15, rewardGold: 3, durCostPerSec: 0.4, monster: '슬라임' },
  { id: 2, name: '고블린 숲', minAtk: 80, rewardGold: 10, durCostPerSec: 0.55, monster: '고블린 정찰병' },
  { id: 3, name: '버려진 광산', minAtk: 400, rewardGold: 30, durCostPerSec: 0.7, monster: '동굴 거미' },
  { id: 4, name: '화산 바위산', minAtk: 2200, rewardGold: 100, durCostPerSec: 0.85, monster: '불타는 임프' },
  { id: 5, name: '얼어붙은 요새', minAtk: 12000, rewardGold: 350, durCostPerSec: 1.0, monster: '서리 골렘' },
  { id: 6, name: '심연의 나락', minAtk: 48000, rewardGold: 1000, durCostPerSec: 1.2, monster: '심연의 감시자' },
  { id: 7, name: '신들의 묘지', minAtk: 130000, rewardGold: 3000, durCostPerSec: 1.5, monster: '황금 가디언 (도끼 +25강+)' }
];

export const MINE_STAGES = [
  { id: 1, name: '자갈 노두', minMine: 30, rewardOre: 0.5, durCostPerSec: 0.4, oreName: '철광석' },
  { id: 2, name: '구리 광산', minMine: 180, rewardOre: 2, durCostPerSec: 0.55, oreName: '적동석' },
  { id: 3, name: '암철 광맥', minMine: 750, rewardOre: 5, durCostPerSec: 0.75, oreName: '흑철광' },
  { id: 4, name: '미스릴 광산', minMine: 2600, rewardOre: 15, durCostPerSec: 1.0, oreName: '미스릴 원석' },
  { id: 5, name: '아다만티움 성지', minMine: 8000, rewardOre: 40, durCostPerSec: 1.35, oreName: '아다만티움 (곡괭이 +20강+ 전용)' }
];

export const BOSS_STAGES = [
  { id: 1, name: '거대 점박이 슬라임', hp: 40000, minLevel: 10, unlockWeapon: null, rewardGold: 1500, rewardOre: 80, desc: '점액 폭발' },
  { id: 2, name: '고블린 대장 스카', hp: 100000, minLevel: 13, unlockWeapon: 'scythe', rewardGold: 4000, rewardOre: 200, desc: '격파 시 [낫] 해금' },
  { id: 3, name: '동굴 군주 거미', hp: 510000, minLevel: 15, unlockWeapon: null, rewardGold: 11000, rewardOre: 500, desc: '독침 패턴' },
  { id: 4, name: '용암 거수 마그마스', hp: 980000, minLevel: 17, unlockWeapon: 'axe', rewardGold: 28000, rewardOre: 1200, desc: '격파 시 [도끼] 해금' },
  { id: 5, name: '서리 서약의 기사', hp: 5000000, minLevel: 19, unlockWeapon: null, rewardGold: 65000, rewardOre: 3000, desc: '얼음 폭풍' },
  { id: 6, name: '심연의 집행자', hp: 9700000, minLevel: 21, unlockWeapon: 'spear', rewardGold: 150000, rewardOre: 7000, desc: '격파 시 [창] 해금' },
  { id: 7, name: '타락한 드래곤 아자젤', hp: 61000000, minLevel: 23, unlockWeapon: null, rewardGold: 380000, rewardOre: 18000, desc: '화염 브레스' },
  { id: 8, name: '황혼의 군주 발록', hp: 118000000, minLevel: 25, unlockWeapon: 'sword', rewardGold: 950000, rewardOre: 45000, desc: '격파 시 [검] 해금' },
  { id: 9, name: '신계의 심판자 메타트론', hp: 570000000, minLevel: 27, unlockWeapon: null, rewardGold: 2600000, rewardOre: 140000, desc: '최종 전초전' },
  { id: 10, name: '공허의 창조신 데미우르고스', hp: 870000000, minLevel: 29, unlockWeapon: null, rewardGold: 12000000, rewardOre: 600000, desc: '+25 창·검 제작 이력 필요' }
];

export const TIER_NAMES = ['녹슨','구리','청동','철제','단련된 철','강철','단조 강철','고탄소강','다마스쿠스강','명인의 강철','홍련','뇌전','서리','심연','성기사','용살자','천공','성운','영혼','신화','창세','차원의','초신성','절대신','무한','우주 지배자','시공의 파괴자','혼돈의 군주','영겁의 심판자','태초의 창조자','불멸의 절대자'];

export function getEnhanceCost(level, typeId) {
  if (level === 0) return {gold:0, ore:0};
  const cfg = WEAPON_TYPES[typeId] || WEAPON_TYPES.pickaxe;
  return {
    gold: Math.max(10, Math.round(40 * Math.pow(1.36, level) * cfg.costGoldMult)),
    ore: Math.max(1, Math.round(2 * Math.pow(1.30, level) * cfg.costOreMult))
  };
}


const chances=[[90,10,0],[85,15,0],[80,20,0],[75,25,0],[70,25,5],[65,25,10],[60,25,12],[55,25,15],[50,25,18],[45,25,20],[40,28,20],[35,30,20],[30,30,23],[27,30,23],[24,30,24],[21,30,25],[18,30,26],[15,30,27],[12,30,28],[10,30,30],[8,30,30],[6,30,30],[5,30,30],[4,30,30],[3,30,30]];
export function getProbs(level){
 const [succ,stay,down]=level<5?[100,0,0]:chances[level-5]||[0,100,0];
 return {succ,stay,down,brk:100-succ-stay-down};
}
export function ticketCost(n){return n<=15?1:n<=20?2:n<=23?3:n<=25?5:n<=27?8:n===28?12:n===29?16:20}
export function ceiling(n){return n<=20?Infinity:n<=25?20:n<30?35:60}
export function getSellPrice(w){
 let gold=0,ore=0;
 for(let i=0;i<(w?.level||0);i++){
 const c=getEnhanceCost(i,w.type), p=getProbs(i).succ/100;
 const attempts=i<20?1/p:(1-(1-p)**(ceiling(i+1)+1))/p;
 gold+=c.gold*attempts;ore+=c.ore*attempts;
 }
 const l=w?.level||0;
 const bonus=l<=5?l*30:l<=10?150+(l-5)**3*600:75150+(l-10)**2*12000;
 return {gold:Math.round(gold+bonus),ore:Math.round(ore+bonus/100)};
}
export const HOF_API_URL = 'https://legend-forge-ea7ff-default-rtdb.firebaseio.com/hof.json';
