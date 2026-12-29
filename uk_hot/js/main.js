import { MAX_LEVEL, WEAPON_TYPES, TIER_NAMES, HUNT_STAGES, MINE_STAGES, BOSS_STAGES, getEnhanceCost, getProtectCost, getSellPrice, getProbs } from './config.js';
import { playBeep } from './audio.js';
import { renderWeaponSvg, weaponColor } from './graphics.js';
import { state, saveState, loadState, resetState, loadHof, saveHofEntry, getWeaponAtk, getWeaponMining, getWeaponMaxDur } from './state.js';

let dispatchInterval = null, bossBattleActive = false, currentBossId = 1, bossHp = 100;
let playerX = 400, playerY = 260, playerSpeed = 4.2, bossX = 400, bossY = 100, bossVx = 2.6;
let keys = {}, bossPatternTimer = 0, warningAreas = [], lastPlayerAttackTime = 0, toastTimer = null;

function showStageToast(msg) {
  const el = document.getElementById('stageToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = 'toastPop 1.8s ease forwards';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 1800);
}

function addLog(msg, cls = '') {
  const box = document.getElementById('logBox');
  if (!box) return;
  const div = document.createElement('div');
  div.className = cls; div.textContent = msg; box.prepend(div);
  if (box.children.length > 50) box.removeChild(box.lastChild);
}

function renderWeaponSelection() {
  const grid = document.getElementById('weaponSelectGrid');
  if (!grid) return; grid.innerHTML = '';
  Object.values(WEAPON_TYPES).forEach(w => {
    const unlocked = state.unlockedWeapons.includes(w.id);
    const card = document.createElement('div');
    card.className = `weapon-sel-card ${unlocked ? '' : 'locked'}`;
    if (!unlocked) {
      card.innerHTML = `<div class="lock-tag">잠김</div><div class="sel-icon">🔒</div><h4>${w.name}</h4><p style="font-size:0.7rem;color:var(--danger);">보스 ${w.unlockStage}단계 격파</p>`;
    } else {
      card.innerHTML = `<div class="sel-icon">${w.emoji}</div><h4>${w.name}</h4><div class="sel-stats">공격 ${'★'.repeat(w.atkTier)}${'☆'.repeat(5-w.atkTier)}<br/>채굴 ${'★'.repeat(w.mineTier)}${'☆'.repeat(5-w.mineTier)}<br/>내구 ${'★'.repeat(w.durTier)}${'☆'.repeat(5-w.durTier)}</div>`;
      card.onclick = () => {
        if (state.weapon) return showStageToast('기존 무기를 판매/보관/파괴 후 제작하세요');
        const maxD = Math.round(w.baseDur * w.durMult);
        state.selectedWeaponType = w.id;
        state.weapon = { id: 'W_' + Date.now(), type: w.id, level: 0, curDur: maxD, maxDur: maxD };
        state.protectOn = false;
        document.getElementById('weaponSelectView').classList.add('hidden');
        saveState(); addLog(`⚔️ ${w.name} 제작 완료!`, 'log-ok'); renderAll();
      };
    }
    grid.appendChild(card);
  });
}

function doEnhance() {
  const w = state.weapon;
  if (!w || w.level >= MAX_LEVEL) return;
  const cost = getEnhanceCost(w.level, w.type);
  const pCost = state.protectOn ? getProtectCost(w.level, w.type) : { gold: 0, ore: 0 };
  const tg = cost.gold + pCost.gold, to = cost.ore + pCost.ore;

  if (state.gold < tg || state.ore < to) {
    const lack = [];
    if (state.gold < tg) lack.push(`골드 ${ (tg - state.gold).toLocaleString() }G`);
    if (state.ore < to) lack.push(`광석 ${ (to - state.ore).toLocaleString() }개`);
    showStageToast(`⚠️ 부족: ${lack.join(' / ')}`);
    addLog(`자원 부족! (${tg.toLocaleString()}G + ${to}💎 필요)`, 'log-bad');
    return playBeep(state.soundOn, 170, 0.14, 'sawtooth');
  }

  state.gold -= tg; state.ore -= to;
  const p = getProbs(w.level), r = Math.random() * 100, st = document.getElementById('weaponStage');
  st.classList.remove('shake', 'flash-ok', 'flash-fail'); void st.offsetWidth;

  if (r < p.succ) {
    w.level++; w.maxDur = getWeaponMaxDur(w); w.curDur = w.maxDur;
    st.classList.add('flash-ok'); playBeep(state.soundOn, 680, 0.15, 'triangle');
    addLog(`✅ 강화 성공! +${w.level} ${WEAPON_TYPES[w.type].name}`, 'log-ok');
  } else if (r < p.succ + p.stay) {
    st.classList.add('shake'); playBeep(state.soundOn, 320, 0.1, 'sine');
    addLog(`➖ 강화 유지 (+${w.level})`, 'log-warn');
  } else if (r < p.succ + p.stay + p.down) {
    w.level = Math.max(0, w.level - 1); w.maxDur = getWeaponMaxDur(w); w.curDur = Math.min(w.curDur, w.maxDur);
    st.classList.add('shake'); playBeep(state.soundOn, 240, 0.14, 'sawtooth');
    addLog(`⬇️ 강화 하락 (+${w.level})`, 'log-warn');
  } else if (state.protectOn) {
    state.protectOn = false; st.classList.add('shake'); playBeep(state.soundOn, 300, 0.16, 'square');
    addLog('🛡️ 파괴 방지권 발동!', 'log-warn');
  } else {
    addLog(`💥 +${w.level} ${WEAPON_TYPES[w.type].name} 파괴됨`, 'log-bad');
    state.weapon = null; st.classList.add('flash-fail', 'shake'); playBeep(state.soundOn, 110, 0.4, 'sawtooth');
  }
  saveState(); renderAll();
}

function renderHof() {
  const body = document.getElementById('hofTableBody');
  if (!body) return;
  const list = loadHof();
  if (!list.length) {
    body.innerHTML = '<tr><td colspan="6" style="color:var(--muted);padding:28px;">아직 등록된 +15강 이상 기록이 없습니다. 첫 번째 주인공이 되어보세요!</td></tr>';
    return;
  }
  body.innerHTML = list.map((it, idx) => `
    <tr>
      <td style="font-weight:800;color:${idx < 3 ? 'var(--gold)' : 'var(--muted)'};">#${idx + 1}</td>
      <td style="font-weight:700;">${it.name}</td>
      <td>${WEAPON_TYPES[it.type]?.name || it.type}</td>
      <td style="font-weight:800;color:${weaponColor(it.level)};">+${it.level}</td>
      <td>${it.atk.toLocaleString()}</td>
      <td style="color:var(--muted);font-size:0.78rem;">${it.date}</td>
    </tr>
  `).join('');
}

function renderDispatchTabs() {
  const hg = document.getElementById('huntDispatchGrid'), mg = document.getElementById('mineDispatchGrid');
  if (!hg || !mg) return;
  hg.innerHTML = '';
  HUNT_STAGES.forEach(st => {
    const pw = state.storage.find(w => w.dispatch === `hunt_${st.id}`), av = state.storage.filter(w => !w.dispatch && getWeaponAtk(w) >= st.minAtk);
    const sHtml = pw ? `<div class="dispatch-status active">🟢 배치중: +${pw.level} ${WEAPON_TYPES[pw.type].name} (${Math.round(pw.curDur)}/${pw.maxDur}) <button class="btn btn-sm btn-danger" onclick="window.recallWeapon('${pw.id}')">회수</button></div>`
      : av.length ? `<div class="dispatch-status"><select id="huntSelect_${st.id}" style="padding:6px;background:var(--panel);color:#fff;border:1px solid var(--border);">${av.map(w => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (${getWeaponAtk(w)})</option>`).join('')}</select> <button class="btn btn-sm btn-primary" onclick="window.dispatchWeapon('${st.id}','hunt')">배치</button></div>`
      : `<div class="dispatch-status" style="color:var(--danger);">공격력 ${st.minAtk}+ 필요</div>`;
    hg.innerHTML += `<div class="dispatch-card"><div class="dispatch-info"><h4>STAGE ${st.id}: ${st.name} (${st.monster})</h4><div class="reward-tag">초당 +${st.rewardGold}G (요구 공격력 ${st.minAtk})</div></div>${sHtml}</div>`;
  });
  mg.innerHTML = '';
  MINE_STAGES.forEach(st => {
    const pw = state.storage.find(w => w.dispatch === `mine_${st.id}`), av = state.storage.filter(w => !w.dispatch && getWeaponMining(w) >= st.minMine);
    const sHtml = pw ? `<div class="dispatch-status active">🟢 채굴중: +${pw.level} ${WEAPON_TYPES[pw.type].name} (${Math.round(pw.curDur)}/${pw.maxDur}) <button class="btn btn-sm btn-danger" onclick="window.recallWeapon('${pw.id}')">회수</button></div>`
      : av.length ? `<div class="dispatch-status"><select id="mineSelect_${st.id}" style="padding:6px;background:var(--panel);color:#fff;border:1px solid var(--border);">${av.map(w => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (${getWeaponMining(w)})</option>`).join('')}</select> <button class="btn btn-sm btn-primary" onclick="window.dispatchWeapon('${st.id}','mine')">배치</button></div>`
      : `<div class="dispatch-status" style="color:var(--danger);">채굴력 ${st.minMine}+ 필요</div>`;
    mg.innerHTML += `<div class="dispatch-card"><div class="dispatch-info"><h4>MINE ${st.id}: ${st.name} (${st.oreName})</h4><div class="reward-tag">초당 +${st.rewardOre} 광석 (요구 채굴력 ${st.minMine})</div></div>${sHtml}</div>`;
  });
}

window.dispatchWeapon = (id, t) => { const s = document.getElementById(`${t}Select_${id}`); const w = s && state.storage.find(x => x.id === s.value); if (w) { w.dispatch = `${t}_${id}`; saveState(); renderAll(); } };
window.recallWeapon = (id) => { const w = state.storage.find(x => x.id === id); if (w) { w.dispatch = null; saveState(); renderAll(); } };
window.retrieveToMain = (id) => { if (state.weapon) return; const i = state.storage.findIndex(x => x.id === id); if (i !== -1) { state.weapon = state.storage.splice(i, 1)[0]; saveState(); renderAll(); } };
window.scrapWeapon = (id) => { if (!confirm('해체할까요?')) return; const i = state.storage.findIndex(x => x.id === id); if (i !== -1) { const sell = getSellPrice(state.storage.splice(i, 1)[0]); state.gold += Math.round(sell.gold * 0.4); state.ore += Math.round(sell.ore * 0.4); saveState(); renderAll(); } };

function startDispatchTimer() {
  if (dispatchInterval) clearInterval(dispatchInterval);
  dispatchInterval = setInterval(() => {
    let eg = 0, eo = 0;
    state.storage.forEach(w => {
      if (!w.dispatch) return;
      const [t, id] = w.dispatch.split('_');
      const st = (t === 'hunt' ? HUNT_STAGES : MINE_STAGES).find(s => s.id === +id);
      if (st) { w.curDur = Math.max(0, w.curDur - st.durCostPerSec); if (w.curDur > 0) { if (t === 'hunt') eg += st.rewardGold; else eo += st.rewardOre; } }
      if (w.curDur <= 0) { addLog(`⚠️ +${w.level} ${WEAPON_TYPES[w.type].name} 내구도 소진`, 'log-warn'); w.dispatch = null; }
    });
    if (eg || eo) { state.gold += eg; state.ore += eo; document.getElementById('goldText').textContent = state.gold.toLocaleString(); document.getElementById('oreText').textContent = state.ore.toLocaleString(); saveState(); }
  }, 1000);
}

function renderBossStages() {
  const wrap = document.getElementById('bossStageSelector');
  if (!wrap) return; wrap.innerHTML = '';
  BOSS_STAGES.forEach(b => {
    const btn = document.createElement('button'), cl = state.bossStage >= b.id, lk = b.id > state.bossStage + 1;
    btn.className = `boss-stage-btn ${cl ? 'cleared' : ''} ${lk ? 'locked' : ''} ${currentBossId === b.id ? 'active' : ''}`;
    btn.innerHTML = `${cl ? '✅' : '⚔️'} ST${b.id}<br/><span style="font-size:0.68rem;">${b.name}</span>`;
    if (!lk) btn.onclick = () => { currentBossId = b.id; renderBossStages(); updateBossBattleView(); };
    wrap.appendChild(btn);
  });
}

function updateBossBattleView() {
  const area = document.getElementById('bossBattleArea'), notice = document.getElementById('bossLockedNotice');
  if (!area || !notice) return;
  if (!state.weapon) { area.classList.add('hidden'); notice.classList.remove('hidden'); return; }
  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (currentBossId === 10 && (state.weapon.level < 25 || WEAPON_TYPES[state.weapon.type].atkTier < 4)) {
    area.classList.add('hidden'); notice.classList.remove('hidden');
    notice.innerHTML = `<b style="color:var(--danger);">최종 보스는 +25강 & 공격력 4단계 이상 무기(창, 검) 필수!</b>`; return;
  }
  area.classList.remove('hidden'); notice.classList.add('hidden');
  document.getElementById('bossBattleName').textContent = `STAGE ${b.id}: ${b.name} (${b.desc})`;
  document.getElementById('bossHpText').textContent = `${b.hp.toLocaleString()} / ${b.hp.toLocaleString()}`;
  document.getElementById('playerDurText').textContent = `${Math.round(state.weapon.curDur)} / ${state.weapon.maxDur}`;
}

function initBossBattle() {
  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b || !state.weapon) return;
  bossBattleActive = true; bossHp = b.hp; playerX = 400; playerY = 260; bossX = 400; bossY = 100; bossVx = 2.6;
  warningAreas = []; bossPatternTimer = 0; document.getElementById('startBossBtn').disabled = true;
  const canvas = document.getElementById('bossCanvas'), ctx = canvas.getContext('2d');
  const loop = () => {
    if (!bossBattleActive) return;
    if (keys['KeyW'] || keys['ArrowUp']) playerY = Math.max(24, playerY - playerSpeed);
    if (keys['KeyS'] || keys['ArrowDown']) playerY = Math.min(336, playerY + playerSpeed);
    if (keys['KeyA'] || keys['ArrowLeft']) playerX = Math.max(20, playerX - playerSpeed);
    if (keys['KeyD'] || keys['ArrowRight']) playerX = Math.min(780, playerX + playerSpeed);
    bossX += bossVx; if (bossX < 60 || bossX > 740) bossVx *= -1;
    if (++bossPatternTimer % 85 === 0) {
      warningAreas.push(Math.random() < 0.5 ? { type: 'circle', x: playerX, y: playerY, r: 68, timer: 42 } : { type: 'rect', x: 0, y: bossY - 20, w: 800, h: 42, timer: 42 });
    }
    for (let i = warningAreas.length - 1; i >= 0; i--) {
      const wa = warningAreas[i];
      if (--wa.timer <= 0) {
        const hit = wa.type === 'circle' ? Math.hypot(playerX - wa.x, playerY - wa.y) < wa.r : (playerX >= wa.x && playerX <= wa.x + wa.w && playerY >= wa.y && playerY <= wa.y + wa.h);
        if (hit) { state.weapon.curDur = Math.max(0, state.weapon.curDur - b.damage); playBeep(state.soundOn, 150, 0.2, 'sawtooth', 0.14); }
        warningAreas.splice(i, 1);
      }
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    warningAreas.forEach(wa => { ctx.fillStyle = 'rgba(217,75,75,0.32)'; ctx.strokeStyle = '#ff6b6b'; if (wa.type === 'circle') { ctx.beginPath(); ctx.arc(wa.x, wa.y, wa.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } else { ctx.fillRect(wa.x, wa.y, wa.w, wa.h); ctx.strokeRect(wa.x, wa.y, wa.w, wa.h); } });
    ctx.fillStyle = '#a82222'; ctx.beginPath(); ctx.arc(bossX, bossY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#58b4e3'; ctx.beginPath(); ctx.arc(playerX, playerY, 13, 0, Math.PI * 2); ctx.fill();
    document.getElementById('bossHpFill').style.width = `${Math.max(0, (bossHp / b.hp) * 100)}%`;
    document.getElementById('bossHpText').textContent = `${Math.max(0, Math.round(bossHp)).toLocaleString()} / ${b.hp.toLocaleString()}`;
    document.getElementById('playerDurFill').style.width = `${(state.weapon.curDur / state.weapon.maxDur) * 100}%`;
    document.getElementById('playerDurText').textContent = `${Math.max(0, Math.round(state.weapon.curDur))} / ${state.weapon.maxDur}`;
    if (state.weapon.curDur <= 0 || bossHp <= 0) {
      bossBattleActive = false; document.getElementById('startBossBtn').disabled = false;
      if (bossHp <= 0) {
        state.gold += b.rewardGold; state.ore += b.rewardOre;
        if (currentBossId > state.bossStage) { state.bossStage = currentBossId; if (b.unlockWeapon && !state.unlockedWeapons.includes(b.unlockWeapon)) state.unlockedWeapons.push(b.unlockWeapon); }
        addLog(`🎉 STAGE ${currentBossId} 격파!`, 'log-ok');
        if (currentBossId === 10) alert('👑 최종 10단계 보스 격파! 엔딩 달성!');
      } else addLog('❌ 토벌 실패 (내구도 소진)', 'log-bad');
      saveState(); renderAll(); return;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function renderStorage() {
  const g = document.getElementById('storageGrid'); if (!g) return; g.innerHTML = '';
  if (!state.storage.length) { g.innerHTML = '<div style="color:var(--muted);padding:20px;">보관함이 비어있습니다.</div>'; return; }
  state.storage.forEach(w => {
    g.innerHTML += `<div class="storage-card"><div class="weapon-title" style="color:${weaponColor(w.level)};">+${w.level} ${WEAPON_TYPES[w.type].name}</div><div class="weapon-detail">공격 ${getWeaponAtk(w)} | 채굴 ${getWeaponMining(w)} | 내구 ${Math.round(w.curDur)}/${w.maxDur}<br/><span style="color:var(--gold);">${w.dispatch || '대기 중'}</span></div><button class="btn btn-sm btn-primary" onclick="window.retrieveToMain('${w.id}')" ${state.weapon || w.dispatch ? 'disabled' : ''}>장착</button> <button class="btn btn-sm btn-danger" onclick="window.scrapWeapon('${w.id}')" ${w.dispatch ? 'disabled' : ''}>해체</button></div>`;
  });
}

function renderAll() {
  document.getElementById('goldText').textContent = state.gold.toLocaleString();
  document.getElementById('oreText').textContent = state.ore.toLocaleString();
  const bsEl = document.getElementById('bossStageText'); if (bsEl) bsEl.textContent = `${state.bossStage}/10`;
  const w = state.weapon, hofBtn = document.getElementById('addHofBtn');
  if (!w) {
    document.getElementById('weaponSvgBox').innerHTML = `<div style="font-size:3rem;color:var(--muted);">⚒️</div>`;
    document.getElementById('weaponName').textContent = '제작된 무기 없음';
    document.getElementById('weaponName').style.color = 'var(--muted)';
    document.getElementById('weaponMeta').textContent = '상단 [무기 제작/변경] 버튼을 눌러 시작하세요.';
    ['statLevel','statAtk','statMining','statDurability','statCost'].forEach(id => document.getElementById(id).textContent = '-');
    document.getElementById('probBar').innerHTML = '';
    ['enhanceBtn','protectBtn','sellBtn','storeBtn'].forEach(id => document.getElementById(id).disabled = true);
    hofBtn.classList.add('hidden');
    const rcBtn = document.getElementById('recraftBtn');
    if (rcBtn) {
      const stType = WEAPON_TYPES[state.selectedWeaponType] || WEAPON_TYPES.pickaxe;
      rcBtn.textContent = `[${stType.name}] 다시 제작`;
      rcBtn.classList.remove('hidden');
    }
  } else {
    const c = WEAPON_TYPES[w.type], cost = getEnhanceCost(w.level, w.type), p = getProbs(w.level), pc = getProtectCost(w.level, w.type);
    document.getElementById('weaponSvgBox').innerHTML = renderWeaponSvg(w.type, w.level);
    document.getElementById('weaponName').textContent = `+${w.level} ${TIER_NAMES[w.level] || '전설'} ${c.name}`;
    document.getElementById('weaponName').style.color = weaponColor(w.level);
    document.getElementById('weaponMeta').textContent = c.trait;
    document.getElementById('statLevel').textContent = `+${w.level} / +${MAX_LEVEL}`;
    document.getElementById('statAtk').textContent = getWeaponAtk(w).toLocaleString();
    document.getElementById('statMining').textContent = getWeaponMining(w).toLocaleString();
    document.getElementById('statDurability').textContent = `${Math.round(w.curDur)} / ${w.maxDur}`;
    document.getElementById('statCost').textContent = `${cost.gold.toLocaleString()} G + ${cost.ore} ORE`;
    document.getElementById('probBar').innerHTML = `<span class="badge" style="color:#52d68a;">성공 ${p.succ}%</span><span class="badge">유지 ${p.stay}%</span><span class="badge" style="color:#e5b95c;">하락 ${p.down}%</span><span class="badge" style="color:#f06c6c;">파괴 ${p.brk}%</span>`;
    document.getElementById('protectBtn').textContent = state.protectOn ? `파괴 방지권 ON (+${pc.gold.toLocaleString()}G +${pc.ore} ORE)` : `파괴 방지권 OFF (+${pc.gold.toLocaleString()}G +${pc.ore} ORE)`;
    ['enhanceBtn','protectBtn'].forEach(id => document.getElementById(id).disabled = w.level >= MAX_LEVEL);
    ['sellBtn','storeBtn'].forEach(id => document.getElementById(id).disabled = false);
    hofBtn.classList.toggle('hidden', w.level < 15);
    const rcBtn = document.getElementById('recraftBtn');
    if (rcBtn) rcBtn.classList.add('hidden');
  }
  renderDispatchTabs(); renderBossStages(); updateBossBattleView(); renderStorage(); renderHof();
}

// Event bindings
const sBtn = document.getElementById('startGameBtn');
if (sBtn) sBtn.onclick = () => {
  playBeep(state.soundOn, 520, 0.12, 'triangle');
  if (window.enterGame) window.enterGame();
};
document.getElementById('addHofBtn').onclick = () => {
  if (!state.weapon || state.weapon.level < 15) return;
  const nick = prompt('명예의 전당에 등록할 닉네임을 입력하세요:', 'uk_god');
  if (!nick || !nick.trim()) return;
  saveHofEntry({
    name: nick.trim().slice(0, 16),
    type: state.weapon.type,
    level: state.weapon.level,
    atk: getWeaponAtk(state.weapon),
    date: new Date().toISOString().slice(0, 10)
  });
  addLog(`🏆 명예의 전당 등록 완료! (+${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name})`, 'log-ok');
  renderHof();
};
document.getElementById('copyHofBtn').onclick = () => {
  const list = loadHof();
  if (!list.length) return alert('공유할 기록이 없습니다.');
  const text = '[전설의 대장간 v3.1.0 명예의 전당]\n' + list.map((it, i) => `${i + 1}. ${it.name} — +${it.level} ${WEAPON_TYPES[it.type]?.name || it.type} (ATK ${it.atk.toLocaleString()})`).join('\n');
  navigator.clipboard?.writeText(text).then(() => alert('명예의 전당 기록을 클립보드에 복사했습니다!'));
};
window.addEventListener('keydown', e => { if (bossBattleActive) keys[e.code] = true; });
window.addEventListener('keyup', e => { if (bossBattleActive) keys[e.code] = false; });
document.getElementById('bossCanvas').addEventListener('mousedown', () => {
  if (!bossBattleActive || !state.weapon || Date.now() - lastPlayerAttackTime < 180) return;
  lastPlayerAttackTime = Date.now();
  if (Math.hypot(playerX - bossX, playerY - bossY) <= 180) {
    bossHp -= getWeaponAtk(state.weapon); state.weapon.curDur = Math.max(0, state.weapon.curDur - 0.5);
    playBeep(state.soundOn, 580, 0.08, 'triangle', 0.09);
  }
});
document.getElementById('startBossBtn').onclick = initBossBattle;
document.getElementById('exitBossBtn').onclick = () => { bossBattleActive = false; document.getElementById('startBossBtn').disabled = false; renderAll(); };
document.getElementById('weaponSelectBtn').onclick = () => { document.getElementById('weaponSelectView').classList.toggle('hidden'); renderWeaponSelection(); };
document.getElementById('closeSelectBtn').onclick = () => document.getElementById('weaponSelectView').classList.add('hidden');
document.getElementById('enhanceBtn').onclick = doEnhance;
document.getElementById('protectBtn').onclick = () => { state.protectOn = !state.protectOn; saveState(); renderAll(); };
document.getElementById('sellBtn').onclick = () => { if (!state.weapon) return; const s = getSellPrice(state.weapon); state.gold += s.gold; state.ore += s.ore; state.weapon = null; saveState(); renderAll(); };
document.getElementById('storeBtn').onclick = () => { if (!state.weapon) return; state.storage.push({ ...state.weapon, dispatch: null }); state.weapon = null; saveState(); renderAll(); };
document.getElementById('soundToggleBtn').onclick = () => { state.soundOn = !state.soundOn; document.getElementById('soundToggleBtn').textContent = state.soundOn ? 'SFX ON' : 'SFX OFF'; saveState(); };
document.getElementById('resetBtn').onclick = () => { if (confirm('초기화할까요?')) { resetState(); location.reload(); } };
document.querySelectorAll('.tab-btn').forEach(btn => btn.onclick = () => {
  document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
  btn.classList.add('active');
  ['enhance','hunt','mine','boss','storage','hof'].forEach(t => document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab));
});


const rcBtnEvt = document.getElementById('recraftBtn');
if (rcBtnEvt) rcBtnEvt.onclick = () => {
  if (state.weapon) return;
  const t = WEAPON_TYPES[state.selectedWeaponType] || WEAPON_TYPES.pickaxe;
  const maxD = Math.round(t.baseDur * t.durMult);
  state.weapon = { id: 'W_' + Date.now(), type: t.id, level: 0, curDur: maxD, maxDur: maxD };
  state.protectOn = false;
  saveState();
  addLog(`⚔️ [${t.name}] 재제작 완료!`, 'log-ok');
  renderAll();
};

loadState(); startDispatchTimer(); renderAll();
