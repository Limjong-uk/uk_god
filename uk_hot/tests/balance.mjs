// Seeded estimate: unprotected +10 sales, protected progression, no dispatch.
import {
  getEnhanceCost,
  getProbs,
  getSellPrice,
  ceiling,
  ticketCost,
  BOSS_STAGES,
} from "../js/config.js?v=12030";
import { SHOP_ITEMS } from "../js/forge.js?v=12030";
let seed = 12030;
function roll() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 4294967296) * 100;
}
function build(type, goal, protectedRun) {
  let gold = 0,
    ore = 0,
    clicks = 0;
  for (let level = 0; level < goal;) {
    const cost = getEnhanceCost(level, type),
      p = getProbs(level);
    for (let fails = 0; ; fails++) {
      clicks++;
      gold += cost.gold;
      ore += cost.ore;
      const r = roll();
      if (fails >= ceiling(level + 1) || r < p.succ) {
        level++;
        break;
      }
      if (r < p.succ + p.stay) continue;
      const down = r < p.succ + p.stay + p.down;
      if (!protectedRun) {
        level = down ? level - 1 : 0;
        break;
      }
      gold +=
        ticketCost(level + 1) *
        SHOP_ITEMS[down ? "downgrade" : "destroy"].price;
    }
  }
  return { gold, ore, clicks };
}
const sale = getSellPrice({ level: 10, type: "pickaxe" });
let g = 0,
  o = 0,
  t = 0;
for (let i = 0; i < 10000; i++) {
  const a = build("pickaxe", 10, false);
  g += sale.gold - a.gold;
  o += sale.ore - a.ore;
  t += a.clicks * 0.4 + 1;
}
const runs = Array.from({ length: 10000 }, () => {
  let gold = -1000,
    ore = -60,
    seconds = 420; // boss fights and menus
  for (const b of BOSS_STAGES.slice(0, 9)) {
    gold -= b.rewardGold;
    ore -= b.rewardOre;
  }
  for (const [type, n] of Object.entries({
    pickaxe: 15,
    scythe: 19,
    axe: 23,
    spear: 27,
    sword: 30,
  })) {
    const a = build(type, n, true);
    gold += a.gold;
    ore += a.ore;
    seconds += a.clicks * 0.4;
  }
  return (seconds + Math.max((gold * t) / g, (ore * t) / o)) / 60;
}).sort((a, b) => a - b);
console.log({
  goldPerSec: g / t,
  orePerSec: o / t,
  minutesP10MedianP90: [runs[1000], runs[5000], runs[9000]],
});
