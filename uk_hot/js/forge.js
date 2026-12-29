import {
  MAX_LEVEL,
  ticketCost,
  ceiling,
  getEnhanceCost,
  getProbs,
} from "./config.js?v=12030";

export const SHOP_ITEMS = {
  destroy: {
    name: "파괴 방지권",
    price: 18000,
    icon: "shield",
    description: "강화 실패로 무기가 파괴될 때, 무기와 강화 단계를 지켜줍니다.",
  },
  downgrade: {
    name: "하락 방지권",
    price: 12000,
    icon: "chevrons",
    description: "강화 실패로 단계가 하락할 때, 현재 강화 단계를 지켜줍니다.",
  },
};

export function normalizeInventory(state) {
  const count = (value) =>
    Number.isSafeInteger(value) && value >= 0 ? value : 0;
  state.tickets = {
    destroy: count(state.tickets?.destroy),
    downgrade: count(state.tickets?.downgrade),
  };
  state.protectOn = state.protectOn === true;
  state.downgradeProtectOn = state.downgradeProtectOn === true;
}

export function buyTickets(state, type, quantity) {
  const item = SHOP_ITEMS[type];
  if (
    !item ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > 999
  )
    return {
      ok: false,
      message: "구매 수량은 1~999 사이의 정수로 입력해 주세요.",
    };
  const total = item.price * quantity;
  if (!Number.isSafeInteger(state.tickets[type] + quantity))
    return { ok: false, message: "보유 가능한 수량을 초과했습니다." };
  if (state.gold < total)
    return {
      ok: false,
      message: `골드가 ${(total - state.gold).toLocaleString()}G 부족합니다.`,
    };
  state.gold -= total;
  state.tickets[type] += quantity;
  return {
    ok: true,
    message: `${item.name} ${quantity}장 구매 · ${total.toLocaleString()}G`,
  };
}

// Validate the entire attempt before charging. Tickets are consumed only on a matching failure.
export function attemptEnhance(state, roll = Math.random() * 100) {
  const w = state.weapon;
  if (!w || w.level >= MAX_LEVEL)
    return { ok: false, message: "강화 가능한 무기가 없습니다." };
  if (!Number.isFinite(roll) || roll < 0 || roll >= 100)
    return { ok: false, message: "강화 판정 오류" };
  const target = w.level + 1,
    need = ticketCost(target);
  const forced = (state.pity?.[w.type]?.[target] || 0) >= ceiling(target);
  const p = forced
    ? { succ: 100, stay: 0, down: 0, brk: 0 }
    : getProbs(w.level);
  for (const [type, on, risk] of [
    ["destroy", state.protectOn, p.brk],
    ["downgrade", state.downgradeProtectOn, p.down],
  ]) {
    if (on && risk > 0 && state.tickets[type] < need)
      return {
        ok: false,
        message: `${SHOP_ITEMS[type].name} ${need}장이 필요합니다. 상점에서 구매하거나 사용을 OFF로 바꿔 주세요.`,
      };
  }
  const cost = getEnhanceCost(w.level, w.type);
  if (state.gold < cost.gold || state.ore < cost.ore)
    return {
      ok: false,
      message: `강화 자원 부족 · ${cost.gold.toLocaleString()}G / ${cost.ore.toLocaleString()} 광석 필요`,
    };
  state.gold -= cost.gold;
  state.ore -= cost.ore;
  let outcome =
    roll < p.succ
      ? "success"
      : roll < p.succ + p.stay
        ? "stay"
        : roll < p.succ + p.stay + p.down
          ? "downgrade"
          : "destroy";
  state.pity ??= {};
  const failures = (state.pity[w.type] ??= {});
  if (outcome === "success") delete failures[target];
  else if (target >= 21) failures[target] = (failures[target] || 0) + 1;
  const enabled =
    outcome === "destroy" ? state.protectOn : state.downgradeProtectOn;
  if ((outcome === "destroy" || outcome === "downgrade") && enabled) {
    state.tickets[outcome] -= need;
    return { ok: true, outcome: "protected", ticket: outcome };
  }
  if (outcome === "success") w.level++;
  if (outcome === "downgrade") w.level = Math.max(0, w.level - 1);
  if (outcome === "destroy") state.weapon = null;
  return { ok: true, outcome };
}
