import test from "node:test";
import assert from "node:assert/strict";
import {
  SHOP_ITEMS,
  normalizeInventory,
  buyTickets,
  attemptEnhance,
} from "../js/forge.js";
import { getEnhanceCost, getProbs, SAVE_KEY } from "../js/config.js?v=12030";
import { renderWeaponSvg, weaponGrade } from "../js/graphics.js";
const fresh = (overrides) => ({
  gold: 1e8,
  ore: 1e8,
  tickets: { destroy: 3, downgrade: 4 },
  protectOn: false,
  downgradeProtectOn: false,
  weapon: { type: "sword", level: 20, maxDur: 100, curDur: 80 },
  ...overrides,
});

test("bulk purchase charges the full price and accumulates both ticket types", () => {
  const s = fresh(),
    gold = s.gold;
  assert.equal(buyTickets(s, "destroy", 10).ok, true);
  assert.equal(buyTickets(s, "downgrade", 5).ok, true);
  assert.deepEqual(s.tickets, { destroy: 13, downgrade: 9 });
  assert.equal(
    s.gold,
    gold - SHOP_ITEMS.destroy.price * 10 - SHOP_ITEMS.downgrade.price * 5,
  );
});
test("invalid purchases and insufficient funds leave all resources intact", () => {
  for (const [type, quantity] of [
    ["destroy", 0],
    ["destroy", -1],
    ["destroy", 1.5],
    ["destroy", 1000],
    ["destroy", NaN],
    ["invalid", 1],
    ["destroy", 1],
  ]) {
    const s = fresh({ gold: 0 }),
      before = structuredClone(s);
    assert.equal(buyTickets(s, type, quantity).ok, false);
    assert.deepEqual(s, before);
  }
});
test("success and stay consume neither ticket, with both protections enabled", () => {
  for (const roll of [0, 50]) {
    const s = fresh({ protectOn: true, downgradeProtectOn: true }),
      before = structuredClone(s),
      cost = getEnhanceCost(20, "sword");
    const result = attemptEnhance(s, roll);
    assert.equal(result.ok, true);
    assert.deepEqual(s.tickets, before.tickets);
    assert.equal(s.gold, before.gold - cost.gold);
    assert.equal(s.ore, before.ore - cost.ore);
  }
});
test("destruction protection spends three destruction tickets and preserves level and durability", () => {
  const s = fresh({ protectOn: true, downgradeProtectOn: true }),
    w = structuredClone(s.weapon);
  assert.deepEqual(attemptEnhance(s, 99.9), {
    ok: true,
    outcome: "protected",
    ticket: "destroy",
  });
  assert.deepEqual(s.weapon, w);
  assert.deepEqual(s.tickets, { destroy: 0, downgrade: 4 });
});
test("downgrade protection spends only a downgrade ticket", () => {
  const s = fresh({ protectOn: true, downgradeProtectOn: true }),
    p = getProbs(20),
    w = structuredClone(s.weapon);
  assert.equal(attemptEnhance(s, p.succ + p.stay + 0.1).ticket, "downgrade");
  assert.deepEqual(s.weapon, w);
  assert.deepEqual(s.tickets, { destroy: 3, downgrade: 1 });
});
test("OFF does not consume stock and permits the corresponding failure", () => {
  const s = fresh();
  assert.equal(attemptEnhance(s, 99.9).outcome, "destroy");
  assert.equal(s.weapon, null);
  assert.equal(s.tickets.destroy, 3);
  const d = fresh(),
    p = getProbs(20);
  assert.equal(attemptEnhance(d, p.succ + p.stay + 0.1).outcome, "downgrade");
  assert.equal(d.weapon.level, 19);
  assert.equal(d.tickets.downgrade, 4);
});
test("the two toggles act independently", () => {
  const s = fresh({ protectOn: true }),
    p = getProbs(20);
  assert.equal(attemptEnhance(s, p.succ + p.stay + 0.1).outcome, "downgrade");
  const d = fresh({ downgradeProtectOn: true });
  assert.equal(attemptEnhance(d, 99.9).outcome, "destroy");
});
test("enabled but empty protection blocks before charging, even on a possible success", () => {
  for (const key of ["destroy", "downgrade"]) {
    const s = fresh({ protectOn: true, downgradeProtectOn: true });
    s.tickets[key] = 0;
    const before = structuredClone(s);
    assert.equal(attemptEnhance(s, 0).ok, false);
    assert.deepEqual(s, before);
  }
});
test("the final ticket stays ON after use and after normalization, blocking the next attempt", () => {
  const s = fresh({ protectOn: true, tickets: { destroy: 3, downgrade: 0 } });
  attemptEnhance(s, 99.9);
  normalizeInventory(s);
  assert.equal(s.protectOn, true);
  assert.equal(s.tickets.destroy, 0);
  assert.equal(attemptEnhance(s, 0).ok, false);
});
test("safe enhancement levels require no tickets even when switches are ON", () => {
  const s = fresh({
    protectOn: true,
    downgradeProtectOn: true,
    tickets: { destroy: 0, downgrade: 0 },
  });
  s.weapon.level = 0;
  assert.equal(attemptEnhance(s, 0).outcome, "success");
  assert.equal(s.weapon.level, 1);
});
test("insufficient resources, max level and invalid rolls cannot change state", () => {
  for (const override of [
    { gold: 0 },
    { ore: 0 },
    { weapon: null },
    { weapon: { type: "sword", level: 30 } },
  ]) {
    const s = fresh(override),
      before = structuredClone(s);
    assert.equal(attemptEnhance(s, 0).ok, false);
    assert.deepEqual(s, before);
  }
  for (const roll of [-1, 100, NaN, Infinity]) {
    const s = fresh(),
      before = structuredClone(s);
    assert.equal(attemptEnhance(s, roll).ok, false);
    assert.deepEqual(s, before);
  }
});
test("old saves get zero inventory; invalid counts never become spendable tickets", () => {
  const s = { protectOn: false };
  normalizeInventory(s);
  assert.deepEqual(s.tickets, { destroy: 0, downgrade: 0 });
  for (const value of [-1, 1.5, Infinity, "5", null]) {
    const s = { tickets: { destroy: value, downgrade: value } };
    normalizeInventory(s);
    assert.deepEqual(s.tickets, { destroy: 0, downgrade: 0 });
  }
});
test("all 155 weapon variants use unique paint-server IDs", () => {
  const ids = new Set();
  for (const type of ["sword", "spear", "axe", "pickaxe", "scythe"])
    for (let level = 0; level <= 30; level++) {
      const svg = renderWeaponSvg(type, level);
      for (const [, id] of svg.matchAll(/id="([^"]+)"/g)) {
        assert.equal(ids.has(id), false);
        ids.add(id);
      }
      for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g))
        assert.equal(ids.has(id), true);
    }
  assert.equal(weaponGrade(25), 5);
});
test("save/load preserves inventory, toggles, weapon progression and permanent boss unlock", async () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  const { state, saveState, loadState, isInfiniteDur } =
    await import("../js/state.js");
  Object.assign(state, {
    tickets: { destroy: 9, downgrade: 12 },
    protectOn: true,
    downgradeProtectOn: true,
    weapon: { id: "saved", type: "sword", level: 30 },
    bossStage: 9,
    hasCrafted25Tier4: true,
  });
  saveState();
  state.tickets = { destroy: 0, downgrade: 0 };
  state.weapon = null;
  loadState();
  assert.equal(state.tickets.destroy, 9);
  assert.equal(state.tickets.downgrade, 12);
  assert.equal(state.protectOn, true);
  assert.equal(state.hasCrafted25Tier4, true);
  assert.equal(isInfiniteDur(state.weapon), true);
  map.clear();
  map.set(
    "legend_forge_v31_save",
    JSON.stringify({
      gold: 4321,
      protectOn: true,
      weapon: { type: "pickaxe", level: 12 },
      storage: [],
      unlockedWeapons: ["pickaxe"],
    }),
  );
  loadState();
  normalizeInventory(state);
  assert.equal(state.gold, 4321);
  assert.equal(state.weapon.level, 12);
  assert.equal(state.protectOn, false);
  assert.ok(map.has(SAVE_KEY));
});

import {
  migrateThirty,
  collectionBonus,
  isInfiniteDur,
} from "../js/state.js?v=12031";
import { getSellPrice, WEAPON_TYPES } from "../js/config.js?v=12030";
test("one legacy grant, including retired winners and stored gear", () => {
  for (const source of [
    { bossStage: 10 },
    { storage: [{ level: 25 }] },
    { hasCrafted25Tier4: true },
  ]) {
    const s = fresh({ storage: [], ...source });
    assert.ok(migrateThirty(s));
    assert.equal(s.gold, 51000);
    assert.equal(migrateThirty(s), false);
    assert.deepEqual(s.tickets, { destroy: 20, downgrade: 20 });
    assert.deepEqual(s.storage, []);
    assert.equal(s.weapon, null);
    assert.equal(s.bossStage, 0);
  }
  const s = fresh({ storage: [] });
  assert.equal(migrateThirty(s), false);
  s.weapon.level = 25;
  assert.equal(migrateThirty(s), false);
  assert.equal(isInfiniteDur(s.weapon), false);
  assert.equal(getSellPrice({ level: 0 }).gold, 0);
});
test("60 protected failures force +30 without stock", () => {
  const s = fresh({
    protectOn: true,
    tickets: { destroy: 1200, downgrade: 0 },
  });
  s.weapon.level = 29;
  for (let i = 0; i < 60; i++)
    assert.equal(attemptEnhance(s, 99).outcome, "protected");
  assert.equal(s.tickets.destroy, 0);
  assert.equal(attemptEnhance(s, 99).outcome, "success");
  assert.ok(isInfiniteDur(s.weapon));
  const storage = Object.keys(WEAPON_TYPES).map((type) => ({
    type,
    level: 30,
  }));
  assert.equal(collectionBonus({ storage }), 50);
  storage[1].level = 20;
  assert.equal(collectionBonus({ storage }), 10);
});
test("only proven recipients reset, backup first and never repeat", () => {
  const s = fresh({
    storage: [{ level: 25, legacyInfinite: true }],
    thirtyMigrated: true,
    pity: { axe: { 23: 5 } },
  });
  const before = JSON.stringify(s);
  assert.equal(
    migrateThirty(s, [], () => {
      throw Error("full");
    }),
    null,
  );
  assert.equal(JSON.stringify(s), before);
  let backup;
  assert.equal(
    migrateThirty(s, [], (raw) => (backup = raw)),
    true,
  );
  assert.equal(backup, before);
  assert.equal(s.pity, undefined);
  s.gold = 300;
  assert.equal(migrateThirty(s), false);
  assert.equal(s.gold, 300);
  const newer = fresh({ storage: [], thirtyMigrated: true, bossStage: 10 });
  assert.equal(migrateThirty(newer), false);
  assert.equal(newer.bossStage, 10);
});
