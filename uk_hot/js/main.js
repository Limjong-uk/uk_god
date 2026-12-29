import {
  MAX_LEVEL, WEAPON_TYPES, TIER_NAMES, STAGES,
  getWeaponName, getEnhanceCost, getProtectCost, getSellPrice, getProbs
} from './config.js';
import { playBeep } from './audio.js';
import { renderWeaponSvg, weaponColor } from './graphics.js';
import {
  state, saveState, loadState, resetState,
  registerCodex, getCodexCount, getCodexBonusMult, getWeaponAtk
} from './state.js';
import { startForge, strikeAnvil } from './forge.js';

let activeCodexType = 'sword';
let autoHuntTimer = null;

function addLog(msg, cls = '') {
  const box = document.getElementById('logBox');
  const div = document.createElement('div');
  div.className = cls;
  div.textContent = msg;
  box.prepend(div);
}

function openForge() {
  startForge({
    isSoundOn: () => state.soundOn,
    onFinish: ({ weapon, startBonus }) => {
      state.weapon = weapon;
      state.gold += startBonus;
      state.protectOn = false;
      registerCodex(weapon.type, 0);
      saveState();
      addLog(`🔥 [${weapon.qualityName}] 품질의 ${getWeaponName(weapon.type, 0)} 탄생! (보너스 +${startBonus}G)`, 'log-ok');
      renderAll();
    }
  });
}

function doEnhance() {
  const w = state.weapon;
  if (!w || w.level >= MAX_LEVEL) return;

  const cost = getEnhanceCost(w.level);
  const pCost = state.protectOn ? getProtectCost(w.level) : 0;
  const total = cost + pCost;

  if (state.gold < total) {
    addLog(`골드가 부족합니다! (필요: ${total.toLocaleString()} G)`, 'log-bad');
    playBeep(state.soundOn, 180, 0.12, 'sawtooth');
    return;
  }

  state.gold -= total;
  const probs = getProbs(w);
  const r = Math.random() * 100;
  const stage = document.getElementById('weaponStage');
  stage.classList.remove('shake', 'flash-ok', 'flash-fail');
  void stage.offsetWidth;

  if (r < probs.succ) {
    w.level++;
    registerCodex(w.type, w.level);
    stage.classList.add('flash-ok');
    playBeep(state.soundOn, 660, 0.15, 'triangle');
    addLog(`✅ 강화 성공! ${getWeaponName(w.type, w.level)} 달성!`, 'log-ok');
  } else if (r < probs.succ + probs.stay) {
    stage.classList.add('shake');
    playBeep(state.soundOn, 320, 0.1, 'sine');
    addLog(`➖ 강화 유지... (+${w.level})`, 'log-warn');
  } else if (r < probs.succ + probs.stay + probs.down) {
    w.level = Math.max(0, w.level - 1);
    stage.classList.add('shake');
    playBeep(state.soundOn, 240, 0.14, 'sawtooth');
    addLog(`⬇️ 강화 하락! +${w.level}로 떨어졌습니다.`, 'log-warn');
  } else {
    if (state.protectOn) {
      state.protectOn = false;
      stage.classList.add('shake');
      playBeep(state.soundOn, 300, 0.16, 'square');
      addLog('🛡️ 파괴 방지권이 발동되어 무기를 지켜냈습니다!', 'log-warn');
    } else {
      const oldName = getWeaponName(w.type, w.level);
      stage.classList.add('flash-fail', 'shake');
      playBeep(state.soundOn, 120, 0.35, 'sawtooth');
      addLog(`💥 ${oldName} 파괴됨! 다시 담금질합니다.`, 'log-bad');
      state.weapon = null;
      saveState();
      setTimeout(openForge, 700);
      renderAll();
      return;
    }
  }

  saveState();
  renderAll();
}

function sellWeapon() {
  if (!state.weapon) return;
  const val = getSellPrice(state.weapon);
  const name = getWeaponName(state.weapon.type, state.weapon.level);
  state.gold += val;
  state.weapon = null;
  saveState();
  addLog(`💰 ${name}을(를) ${val.toLocaleString()} G에 판매했습니다.`, 'log-ok');
  openForge();
}

function hitMonster() {
  if (!state.weapon) return;
  const st = STAGES[state.stageIdx];
  let dmg = getWeaponAtk(state.weapon);
  if (Math.random() < 0.1 + WEAPON_TYPES[state.weapon.type].critBonus) {
    dmg = Math.round(dmg * 1.8);
  }
  state.monsterHp -= dmg;
  if (state.monsterHp <= 0) {
    const reward = Math.round(st.gold * WEAPON_TYPES[state.weapon.type].goldMult * getCodexBonusMult());
    state.gold += reward;
    state.monsterHp = st.hp;
    playBeep(state.soundOn, 580, 0.06, 'sine', 0.04);
  }
  saveState();
  renderHunt();
  document.getElementById('goldText').textContent = state.gold.toLocaleString();
}

function renderHunt() {
  const wrap = document.getElementById('stageSelect');
  wrap.innerHTML = '';
  STAGES.forEach((st, idx) => {
    const b = document.createElement('button');
    b.className = `btn btn-sm ${idx === state.stageIdx ? 'btn-primary' : ''}`;
    b.textContent = `${st.emoji} ${st.name}`;
    b.onclick = () => {
      state.stageIdx = idx;
      state.monsterHp = st.hp;
      saveState();
      renderHunt();
    };
    wrap.appendChild(b);
  });

  const st = STAGES[state.stageIdx];
  document.getElementById('monsterTitle').textContent = `${st.name} - ${st.monster}`;
  document.getElementById('monsterEmoji').textContent = st.emoji;
  const pct = Math.max(0, Math.min(100, (state.monsterHp / st.hp) * 100));
  document.getElementById('monsterHpFill').style.width = `${pct}%`;
  document.getElementById('monsterHpText').textContent = `${Math.max(0, state.monsterHp).toLocaleString()} / ${st.hp.toLocaleString()} HP`;
}

function renderCodex() {
  const tabs = document.getElementById('codexTabs');
  tabs.innerHTML = '';
  Object.entries(WEAPON_TYPES).forEach(([k, v]) => {
    const b = document.createElement('button');
    b.className = `btn btn-sm ${k === activeCodexType ? 'btn-primary' : ''}`;
    b.textContent = v.name;
    b.onclick = () => { activeCodexType = k; renderCodex(); };
    tabs.appendChild(b);
  });

  document.getElementById('codexSummary').textContent =
    `수집된 무기: ${getCodexCount()} / ${5 * (MAX_LEVEL + 1)} (항목당 공격력·골드 영구 +2%)`;

  const grid = document.getElementById('codexGrid');
  grid.innerHTML = '';
  for (let i = 0; i <= MAX_LEVEL; i++) {
    const owned = !!state.codex[`${activeCodexType}_${i}`];
    const div = document.createElement('div');
    div.className = `codex-item ${owned ? 'owned' : 'locked'}`;
    div.innerHTML = `<div style="font-weight:700; color:${owned ? weaponColor(i) : '#64748b'};">+${i}</div><div>${owned ? TIER_NAMES[i] + ' ' + WEAPON_TYPES[activeCodexType].name : '???'}</div>`;
    grid.appendChild(div);
  }
}

function renderAll() {
  document.getElementById('goldText').textContent = state.gold.toLocaleString();
  document.getElementById('codexBonusText').textContent = `+${getCodexCount() * 2}%`;

  if (!state.weapon) {
    openForge();
    return;
  }

  const w = state.weapon;
  const info = WEAPON_TYPES[w.type];
  document.getElementById('weaponSvgBox').innerHTML = renderWeaponSvg(w.type, w.level);
  document.getElementById('weaponName').textContent = getWeaponName(w.type, w.level);
  document.getElementById('weaponName').style.color = weaponColor(w.level);
  document.getElementById('weaponMeta').textContent = `품질: ${w.qualityName} (x${w.qualityMult.toFixed(2)}) · ${info.trait}`;
  document.getElementById('statLevel').textContent = `+${w.level} / +${MAX_LEVEL}`;
  document.getElementById('statAtk').textContent = getWeaponAtk(w).toLocaleString();
  document.getElementById('statCost').textContent = `${getEnhanceCost(w.level).toLocaleString()} G`;
  document.getElementById('statSell').textContent = `${getSellPrice(w).toLocaleString()} G`;

  const probs = getProbs(w);
  document.getElementById('probBar').innerHTML = `
    <span class="badge" style="color:#4ade80;">성공 ${probs.succ}%</span>
    <span class="badge" style="color:#cbd5e1;">유지 ${probs.stay}%</span>
    <span class="badge" style="color:#fbbf24;">하락 ${probs.down}%</span>
    <span class="badge" style="color:#f87171;">파괴 ${probs.brk}%</span>
  `;

  const pCost = getProtectCost(w.level);
  document.getElementById('protectBtn').textContent = state.protectOn
    ? `🛡️ 파괴 방지권 ON (+${pCost.toLocaleString()} G)`
    : `🛡️ 파괴 방지권 OFF (+${pCost.toLocaleString()} G)`;

  const enhanceBtn = document.getElementById('enhanceBtn');
  enhanceBtn.disabled = w.level >= MAX_LEVEL;
  enhanceBtn.textContent = w.level >= MAX_LEVEL ? '👑 최고 등급 달성!' : '🔨 강화하기';

  renderHunt();
  renderCodex();
}

// Event Bindings
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    ['enhance', 'hunt', 'codex'].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab);
    });
  };
});

document.getElementById('strikeBtn').onclick = strikeAnvil;
window.addEventListener('keydown', e => {
  if (e.code === 'Space' && !document.getElementById('forgeView').classList.contains('hidden')) {
    e.preventDefault();
    strikeAnvil();
  }
});

document.getElementById('enhanceBtn').onclick = doEnhance;
document.getElementById('protectBtn').onclick = () => {
  state.protectOn = !state.protectOn;
  saveState();
  renderAll();
};
document.getElementById('sellBtn').onclick = sellWeapon;
document.getElementById('monsterEmoji').onclick = hitMonster;
document.getElementById('soundToggleBtn').onclick = () => {
  state.soundOn = !state.soundOn;
  document.getElementById('soundToggleBtn').textContent = state.soundOn ? '🔊 사운드 ON' : '🔇 사운드 OFF';
  saveState();
};
document.getElementById('resetBtn').onclick = () => {
  if (!confirm('모든 저장 데이터를 초기화할까요?')) return;
  resetState();
  location.reload();
};

// Boot
loadState();
if (autoHuntTimer) clearInterval(autoHuntTimer);
autoHuntTimer = setInterval(() => {
  if (state.weapon && !document.getElementById('tab-hunt').classList.contains('hidden')) {
    hitMonster();
  }
}, 900);
renderAll();
