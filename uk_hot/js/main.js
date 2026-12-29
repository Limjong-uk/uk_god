import {
  MAX_LEVEL, WEAPON_TYPES, TIER_NAMES, HUNT_STAGES, MINE_STAGES, BOSS_STAGES,
  getEnhanceCost, getProtectCost, getSellPrice, getProbs
} from './config.js';
import { playBeep } from './audio.js';
import { renderWeaponSvg, weaponColor } from './graphics.js';
import {
  state, saveState, loadState, resetState,
  getWeaponAtk, getWeaponMining, getWeaponMaxDur
} from './state.js';
import { startForge, strikeAnvil } from './forge.js';

let selectedTypeToCraft = 'pickaxe';
let dispatchInterval = null;

// 보스전 상태 변수
let bossBattleActive = false;
let currentBossId = 1;
let bossHp = 100;
let playerX = 400, playerY = 300, playerSpeed = 4;
let bossX = 400, bossY = 120, bossVx = 2, bossVy = 0;
let keys = {};
let bossPatternTimer = 0;
let warningAreas = [];
let particles = [];
let lastPlayerAttackTime = 0;

function addLog(msg, cls = '') {
  const box = document.getElementById('logBox');
  if (!box) return;
  const div = document.createElement('div');
  div.className = cls;
  div.textContent = msg;
  box.prepend(div);
  if (box.children.length > 50) box.removeChild(box.lastChild);
}

// 1. 무기 선택 및 변경 UI
function renderWeaponSelection() {
  const grid = document.getElementById('weaponSelectGrid');
  if (!grid) return;
  grid.innerHTML = '';

  Object.values(WEAPON_TYPES).forEach(w => {
    const isUnlocked = state.unlockedWeapons.includes(w.id);
    const card = document.createElement('div');
    card.className = `weapon-sel-card ${isUnlocked ? '' : 'locked'}`;
    
    if (!isUnlocked) {
      card.innerHTML = `
        <div class="lock-tag">잠김 (보스 격파)</div>
        <div class="sel-icon">🔒</div>
        <h4>${w.name}</h4>
        <p style="font-size:0.7rem; color:var(--danger);">보스 ${w.unlockStage}단계 격파 시 해금</p>
      `;
    } else {
      card.innerHTML = `
        <div class="sel-icon">${w.emoji}</div>
        <h4>${w.name}</h4>
        <div class="sel-stats">
          공격력: ${'★'.repeat(w.atkTier)}${'☆'.repeat(5-w.atkTier)}<br/>
          채굴력: ${'★'.repeat(w.mineTier)}${'☆'.repeat(5-w.mineTier)}<br/>
          내구성: ${'★'.repeat(w.durTier)}${'☆'.repeat(5-w.durTier)}
        </div>
        <div style="font-size:0.75rem; color:var(--gold); margin-top:6px;">${w.trait}</div>
      `;
      card.onclick = () => {
        if (state.weapon) {
          alert('현재 들고 있는 무기를 판매, 보관 또는 파손한 후에 변경 가능합니다.');
          return;
        }
        selectedTypeToCraft = w.id;
        document.getElementById('weaponSelectView').classList.add('hidden');
        startForge({
          isSoundOn: () => state.soundOn,
          onFinish: ({ qualityName, qualityMult, startBonus }) => {
            const maxD = Math.round(w.baseDur * w.durMult);
            state.weapon = {
              id: 'W_' + Date.now(),
              type: selectedTypeToCraft,
              level: 0,
              qualityName,
              qualityMult,
              curDur: maxD,
              maxDur: maxD
            };
            state.gold += startBonus;
            state.protectOn = false;
            saveState();
            addLog(`🔥 [${qualityName}] ${w.name} 담금질 성공!`, 'log-ok');
            renderAll();
          }
        });
      };
    }
    grid.appendChild(card);
  });
}

// 2. 강화 실행
function doEnhance() {
  const w = state.weapon;
  if (!w || w.level >= MAX_LEVEL) return;

  const cost = getEnhanceCost(w.level, w.type);
  const pCost = state.protectOn ? getProtectCost(w.level, w.type) : { gold: 0, ore: 0 };
  const totalGold = cost.gold + pCost.gold;
  const totalOre = cost.ore + pCost.ore;

  if (state.gold < totalGold || state.ore < totalOre) {
    addLog(`자원이 부족합니다! (필요: ${totalGold.toLocaleString()}G + ${totalOre}💎)`, 'log-bad');
    playBeep(state.soundOn, 180, 0.12, 'sawtooth');
    return;
  }

  state.gold -= totalGold;
  state.ore -= totalOre;

  const probs = getProbs(w.level);
  const r = Math.random() * 100;
  const stage = document.getElementById('weaponStage');
  stage.classList.remove('shake', 'flash-ok', 'flash-fail');
  void stage.offsetWidth;

  if (r < probs.succ) {
    w.level++;
    w.maxDur = getWeaponMaxDur(w);
    w.curDur = w.maxDur; // 강화 시 내구도 회복
    stage.classList.add('flash-ok');
    playBeep(state.soundOn, 680, 0.16, 'triangle');
    addLog(`✅ 강화 성공! +${w.level} ${WEAPON_TYPES[w.type].name} 달성!`, 'log-ok');
  } else if (r < probs.succ + probs.stay) {
    stage.classList.add('shake');
    playBeep(state.soundOn, 320, 0.1, 'sine');
    addLog(`➖ 강화 유지... (+${w.level})`, 'log-warn');
  } else if (r < probs.succ + probs.stay + probs.down) {
    w.level = Math.max(0, w.level - 1);
    w.maxDur = getWeaponMaxDur(w);
    w.curDur = Math.min(w.curDur, w.maxDur);
    stage.classList.add('shake');
    playBeep(state.soundOn, 240, 0.14, 'sawtooth');
    addLog(`⬇️ 강화 하락! +${w.level}로 떨어졌습니다.`, 'log-warn');
  } else {
    if (state.protectOn) {
      state.protectOn = false;
      stage.classList.add('shake');
      playBeep(state.soundOn, 300, 0.16, 'square');
      addLog('🛡️ 파괴 방지권 발동! 무기가 파괴되지 않았습니다.', 'log-warn');
    } else {
      addLog(`💥 +${w.level} ${WEAPON_TYPES[w.type].name} 파괴됨!`, 'log-bad');
      state.weapon = null;
      playBeep(state.soundOn, 110, 0.4, 'sawtooth');
      saveState();
      renderAll();
      return;
    }
  }

  saveState();
  renderAll();
}

function sellWeapon() {
  if (!state.weapon) return;
  const sell = getSellPrice(state.weapon);
  state.gold += sell.gold;
  state.ore += sell.ore;
  addLog(`💰 +${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name} 판매 완료! (+${sell.gold.toLocaleString()}G, +${sell.ore}💎)`, 'log-ok');
  state.weapon = null;
  saveState();
  renderAll();
}

function storeWeapon() {
  if (!state.weapon) return;
  state.storage.push({ ...state.weapon, dispatch: null });
  addLog(`📦 +${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name} 보관함 이동`, 'log-ok');
  state.weapon = null;
  saveState();
  renderAll();
}

// 3. 사냥터 & 채굴터 배치 시스템
function renderDispatchTabs() {
  const huntGrid = document.getElementById('huntDispatchGrid');
  const mineGrid = document.getElementById('mineDispatchGrid');
  if (!huntGrid || !mineGrid) return;

  // Hunt
  huntGrid.innerHTML = '';
  HUNT_STAGES.forEach(st => {
    const card = document.createElement('div');
    card.className = 'dispatch-card';

    // 해당 스테이지에 배치된 무기 찾기
    const placedWeapon = state.storage.find(w => w.dispatch === `hunt_${st.id}`);
    const availableWeapons = state.storage.filter(w => !w.dispatch && getWeaponAtk(w) >= st.minAtk);

    let statusHtml = '';
    if (placedWeapon) {
      statusHtml = `
        <div class="dispatch-status active">
          🟢 배치중: +${placedWeapon.level} ${WEAPON_TYPES[placedWeapon.type].name} (내구: ${Math.round(placedWeapon.curDur)}/${placedWeapon.maxDur})<br/>
          초당 +${st.rewardGold} G 획득 중
          <button class="btn btn-sm btn-danger" style="margin-top:6px; display:block;" onclick="window.recallWeapon('${placedWeapon.id}')">회수</button>
        </div>
      `;
    } else {
      if (availableWeapons.length > 0) {
        statusHtml = `
          <div class="dispatch-status">
            <select id="huntSelect_${st.id}" style="padding:6px; background:var(--panel); color:#fff; border:1px solid var(--border); border-radius:4px;">
              ${availableWeapons.map(w => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (공격 ${getWeaponAtk(w)})</option>`).join('')}
            </select>
            <button class="btn btn-sm btn-primary" style="margin-left:6px;" onclick="window.dispatchWeapon('${st.id}', 'hunt')">배치</button>
          </div>
        `;
      } else {
        statusHtml = `<div class="dispatch-status" style="color:var(--danger);">요구 공격력 ${st.minAtk} 이상의 보관 무기 없음</div>`;
      }
    }

    card.innerHTML = `
      <div class="dispatch-info">
        <h4>STAGE ${st.id}: ${st.name} <span style="font-size:0.8rem; color:var(--muted);">(${st.monster})</span></h4>
        <div class="reward-tag">💰 초당 +${st.rewardGold} Gold (요구 공격력: ${st.minAtk})</div>
      </div>
      ${statusHtml}
    `;
    huntGrid.appendChild(card);
  });

  // Mine
  mineGrid.innerHTML = '';
  MINE_STAGES.forEach(st => {
    const card = document.createElement('div');
    card.className = 'dispatch-card';

    const placedWeapon = state.storage.find(w => w.dispatch === `mine_${st.id}`);
    const availableWeapons = state.storage.filter(w => !w.dispatch && getWeaponMining(w) >= st.minMine);

    let statusHtml = '';
    if (placedWeapon) {
      statusHtml = `
        <div class="dispatch-status active">
          🟢 채굴중: +${placedWeapon.level} ${WEAPON_TYPES[placedWeapon.type].name} (내구: ${Math.round(placedWeapon.curDur)}/${placedWeapon.maxDur})<br/>
          초당 +${st.rewardOre} 💎 획득 중
          <button class="btn btn-sm btn-danger" style="margin-top:6px; display:block;" onclick="window.recallWeapon('${placedWeapon.id}')">회수</button>
        </div>
      `;
    } else {
      if (availableWeapons.length > 0) {
        statusHtml = `
          <div class="dispatch-status">
            <select id="mineSelect_${st.id}" style="padding:6px; background:var(--panel); color:#fff; border:1px solid var(--border); border-radius:4px;">
              ${availableWeapons.map(w => `<option value="${w.id}">+${w.level} ${WEAPON_TYPES[w.type].name} (채굴 ${getWeaponMining(w)})</option>`).join('')}
            </select>
            <button class="btn btn-sm btn-primary" style="margin-left:6px;" onclick="window.dispatchWeapon('${st.id}', 'mine')">배치</button>
          </div>
        `;
      } else {
        statusHtml = `<div class="dispatch-status" style="color:var(--danger);">요구 채굴력 ${st.minMine} 이상의 보관 무기 없음</div>`;
      }
    }

    card.innerHTML = `
      <div class="dispatch-info">
        <h4>MINE ${st.id}: ${st.name} <span style="font-size:0.8rem; color:var(--muted);">(${st.oreName})</span></h4>
        <div class="reward-tag">💎 초당 +${st.rewardOre} 광석 (요구 채굴력: ${st.minMine})</div>
      </div>
      ${statusHtml}
    `;
    mineGrid.appendChild(card);
  });
}

window.dispatchWeapon = (stageId, type) => {
  const select = document.getElementById(`${type}Select_${stageId}`);
  if (!select) return;
  const wId = select.value;
  const w = state.storage.find(x => x.id === wId);
  if (w) {
    w.dispatch = `${type}_${stageId}`;
    saveState();
    renderAll();
  }
};

window.recallWeapon = (wId) => {
  const w = state.storage.find(x => x.id === wId);
  if (w) {
    w.dispatch = null;
    saveState();
    renderAll();
  }
};

// 배치 자원 수급 타이머
function startDispatchTimer() {
  if (dispatchInterval) clearInterval(dispatchInterval);
  dispatchInterval = setInterval(() => {
    let earnedGold = 0;
    let earnedOre = 0;

    state.storage.forEach(w => {
      if (!w.dispatch) return;
      const [type, stId] = w.dispatch.split('_');
      const idNum = parseInt(stId);

      if (type === 'hunt') {
        const st = HUNT_STAGES.find(s => s.id === idNum);
        if (st) {
          w.curDur = Math.max(0, w.curDur - st.durCostPerSec);
          if (w.curDur > 0) earnedGold += st.rewardGold;
        }
      } else if (type === 'mine') {
        const st = MINE_STAGES.find(s => s.id === idNum);
        if (st) {
          w.curDur = Math.max(0, w.curDur - st.durCostPerSec);
          if (w.curDur > 0) earnedOre += st.rewardOre;
        }
      }

      if (w.curDur <= 0) {
        addLog(`⚠️ [보관함] +${w.level} ${WEAPON_TYPES[w.type].name} 내구도가 소진되어 작업이 중단되었습니다!`, 'log-warn');
        w.dispatch = null;
      }
    });

    if (earnedGold > 0 || earnedOre > 0) {
      state.gold += earnedGold;
      state.ore += earnedOre;
      document.getElementById('goldText').textContent = state.gold.toLocaleString();
      document.getElementById('oreText').textContent = state.ore.toLocaleString();
      saveState();
    }
  }, 1000);
}

// 4. 보스전 (WSAD + Canvas 실시간 액션)
function renderBossStages() {
  const wrapper = document.getElementById('bossStageSelector');
  if (!wrapper) return;
  wrapper.innerHTML = '';

  BOSS_STAGES.forEach(b => {
    const btn = document.createElement('button');
    const isCleared = state.bossStage >= b.id;
    const isLocked = b.id > state.bossStage + 1;

    btn.className = `boss-stage-btn ${isCleared ? 'cleared' : ''} ${isLocked ? 'locked' : ''} ${currentBossId === b.id ? 'active' : ''}`;
    btn.innerHTML = `${isCleared ? '✅' : '⚔️'} STAGE ${b.id}<br/><span style="font-size:0.7rem;">${b.name}</span>`;

    if (!isLocked) {
      btn.onclick = () => {
        currentBossId = b.id;
        renderBossStages();
        updateBossBattleView();
      };
    }
    wrapper.appendChild(btn);
  });
}

function updateBossBattleView() {
  const area = document.getElementById('bossBattleArea');
  const notice = document.getElementById('bossLockedNotice');
  if (!area || !notice) return;

  if (!state.weapon) {
    area.classList.add('hidden');
    notice.classList.remove('hidden');
    notice.textContent = '현재 장착 중인 무기가 없습니다. 무기를 담금질/선택해 주세요!';
    return;
  }

  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b) return;

  // 10단계 보스 기믹 체크: 25강 공격력 4단계(창, 검) 이상 무기 필수
  if (currentBossId === 10) {
    const wType = WEAPON_TYPES[state.weapon.type];
    if (state.weapon.level < 25 || wType.atkTier < 4) {
      area.classList.add('hidden');
      notice.classList.remove('hidden');
      notice.innerHTML = `<span style="color:var(--danger); font-weight:700;">[최종 보스 경고]</span><br/>최종 10단계 보스는 <b style="color:var(--gold);">+25강 & 공격력 4단계 이상 무기(창, 검)</b>로만 도전할 수 있습니다!<br/>(현재: +${state.weapon.level} ${WEAPON_TYPES[state.weapon.type].name})`;
      return;
    }
  }

  area.classList.remove('hidden');
  notice.classList.add('hidden');

  document.getElementById('bossBattleName').textContent = `STAGE ${b.id}: ${b.name} (${b.desc})`;
  document.getElementById('bossHpText').textContent = `${b.hp.toLocaleString()} / ${b.hp.toLocaleString()}`;
  document.getElementById('playerDurText').textContent = `${Math.round(state.weapon.curDur)} / ${state.weapon.maxDur}`;
}

function initBossBattle() {
  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b || !state.weapon) return;

  bossBattleActive = true;
  bossHp = b.hp;
  playerX = 400; playerY = 280;
  bossX = 400; bossY = 110;
  bossVx = 2.5; bossVy = 0;
  keys = {};
  warningAreas = [];
  particles = [];
  bossPatternTimer = 0;

  document.getElementById('startBossBtn').disabled = true;
  playBeep(state.soundOn, 440, 0.2, 'sawtooth');

  const canvas = document.getElementById('bossCanvas');
  const ctx = canvas.getContext('2d');

  function gameLoop() {
    if (!bossBattleActive) return;
    updateBattle();
    drawBattle(ctx, canvas);
    requestAnimationFrame(gameLoop);
  }
  requestAnimationFrame(gameLoop);
}

function updateBattle() {
  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b || !state.weapon) return;

  // 플레이어 이동 (WSAD)
  if (keys['KeyW'] || keys['ArrowUp']) playerY = Math.max(30, playerY - playerSpeed);
  if (keys['KeyS'] || keys['ArrowDown']) playerY = Math.min(370, playerY + playerSpeed);
  if (keys['KeyA'] || keys['ArrowLeft']) playerX = Math.max(20, playerX - playerSpeed);
  if (keys['KeyD'] || keys['ArrowRight']) playerX = Math.min(780, playerX + playerSpeed);

  // 보스 이동
  bossX += bossVx;
  if (bossX < 60 || bossX > 740) bossVx *= -1;

  // 패턴 타이머
  bossPatternTimer++;
  if (bossPatternTimer % 90 === 0) {
    // 빨간 위험 지역 생성
    const patternType = Math.random();
    if (patternType < 0.4) {
      // 플레이어 타겟 원형 범위 공격
      warningAreas.push({ type: 'circle', x: playerX, y: playerY, r: 70, timer: 45 });
    } else if (patternType < 0.7) {
      // 십자 가로세로 공격
      warningAreas.push({ type: 'rect', x: 0, y: bossY - 20, w: 800, h: 45, timer: 45 });
      warningAreas.push({ type: 'rect', x: bossX - 25, y: 0, w: 50, h: 400, timer: 45 });
    } else {
      // 무작위 돌진 범위
      warningAreas.push({ type: 'circle', x: Math.random() * 600 + 100, y: Math.random() * 200 + 150, r: 85, timer: 50 });
    }
  }

  // 경고 영역 처리
  for (let i = warningAreas.length - 1; i >= 0; i--) {
    const wa = warningAreas[i];
    wa.timer--;
    if (wa.timer <= 0) {
      // 폭발 및 데미지 판정
      let hit = false;
      if (wa.type === 'circle') {
        const dist = Math.hypot(playerX - wa.x, playerY - wa.y);
        if (dist < wa.r) hit = true;
      } else if (wa.type === 'rect') {
        if (playerX >= wa.x && playerX <= wa.x + wa.w && playerY >= wa.y && playerY <= wa.y + wa.h) {
          hit = true;
        }
      }
      if (hit) {
        state.weapon.curDur = Math.max(0, state.weapon.curDur - b.damage);
        playBeep(state.soundOn, 150, 0.2, 'sawtooth', 0.15);
        for (let k = 0; k < 12; k++) {
          particles.push({
            x: playerX, y: playerY,
            vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
            color: '#ef4444', life: 25, size: 4
          });
        }
      }
      warningAreas.splice(i, 1);
    }
  }

  // 파티클 처리
  particles.forEach((p, idx) => {
    p.x += p.vx; p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(idx, 1);
  });

  // 실시간 UI 업데이트
  document.getElementById('bossHpFill').style.width = `${Math.max(0, (bossHp / b.hp) * 100)}%`;
  document.getElementById('bossHpText').textContent = `${Math.max(0, Math.round(bossHp)).toLocaleString()} / ${b.hp.toLocaleString()}`;
  document.getElementById('playerDurFill').style.width = `${(state.weapon.curDur / state.weapon.maxDur) * 100}%`;
  document.getElementById('playerDurText').textContent = `${Math.max(0, Math.round(state.weapon.curDur))} / ${state.weapon.maxDur}`;

  // 패배 및 승리 판정
  if (state.weapon.curDur <= 0) {
    endBattle(false);
  } else if (bossHp <= 0) {
    endBattle(true);
  }
}

function drawBattle(ctx, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 배경 바닥 그리드
  ctx.strokeStyle = '#1e1b29';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // 경고 구역 그리기
  warningAreas.forEach(wa => {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + (1 - wa.timer / 50) * 0.35})`;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    if (wa.type === 'circle') {
      ctx.beginPath(); ctx.arc(wa.x, wa.y, wa.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (wa.type === 'rect') {
      ctx.fillRect(wa.x, wa.y, wa.w, wa.h); ctx.strokeRect(wa.x, wa.y, wa.w, wa.h);
    }
  });

  // 파티클 그리기
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  });

  // 보스 그리기
  ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 15;
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath(); ctx.arc(bossX, bossY, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fca5a5';
  ctx.beginPath(); ctx.arc(bossX - 10, bossY - 6, 5, 0, Math.PI * 2); ctx.arc(bossX + 10, bossY - 6, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f87171'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(bossX, bossY + 12, 10, Math.PI, 0); ctx.stroke();
  ctx.shadowBlur = 0;

  // 플레이어 그리기
  ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
  ctx.fillStyle = '#0284c7';
  ctx.beginPath(); ctx.arc(playerX, playerY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath(); ctx.arc(playerX, playerY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function handleCanvasClick(e) {
  if (!bossBattleActive || !state.weapon) return;
  const now = Date.now();
  if (now - lastPlayerAttackTime < 180) return; // 공격 쿨타임 (0.18초)
  lastPlayerAttackTime = now;

  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b) return;

  // 무기 공격 범위 내에 보스가 있는지 체크
  const dist = Math.hypot(playerX - bossX, playerY - bossY);
  const range = 180; // 무기 기본 사거리

  if (dist <= range) {
    const dmg = getWeaponAtk(state.weapon);
    bossHp -= dmg;
    state.weapon.curDur = Math.max(0, state.weapon.curDur - 0.5); // 타격 시 미세 내구도 소모

    playBeep(state.soundOn, 580, 0.08, 'triangle', 0.1);

    // 타격 이펙트
    for (let k = 0; k < 8; k++) {
      particles.push({
        x: bossX, y: bossY,
        vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
        color: '#fbbf24', life: 18, size: 3
      });
    }
  }
}

function endBattle(victory) {
  bossBattleActive = false;
  document.getElementById('startBossBtn').disabled = false;

  const b = BOSS_STAGES.find(x => x.id === currentBossId);
  if (!b) return;

  if (victory) {
    playBeep(state.soundOn, 880, 0.3, 'sine');
    state.gold += b.rewardGold;
    state.ore += b.rewardOre;

    if (currentBossId > state.bossStage) {
      state.bossStage = currentBossId;
      if (b.unlockWeapon && !state.unlockedWeapons.includes(b.unlockWeapon)) {
        state.unlockedWeapons.push(b.unlockWeapon);
        addLog(`🎉 STAGE ${currentBossId} 클리어! 신규 무기 [${WEAPON_TYPES[b.unlockWeapon].name}] 해금!`, 'log-ok');
      } else {
        addLog(`🎉 STAGE ${currentBossId} 클리어! 보상: +${b.rewardGold.toLocaleString()}G, +${b.rewardOre}💎`, 'log-ok');
      }
    }

    if (currentBossId === 10) {
      alert('👑 축하합니다! 최종 10단계 보스를 격파하고 전설의 대장간의 절대 권위자가 되었습니다! 엔딩 달성! 👑');
    }
  } else {
    playBeep(state.soundOn, 120, 0.4, 'sawtooth');
    addLog(`❌ 토벌 실패... 무기 내구도가 다했습니다. 무기를 수리/강화해 다시 도전하세요.`, 'log-bad');
  }

  saveState();
  renderAll();
}

// 5. 보관함 렌더링
function renderStorage() {
  const grid = document.getElementById('storageGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (state.storage.length === 0) {
    grid.innerHTML = '<div style="color:var(--muted); text-align:center; grid-column:span 4; padding:20px;">보관함이 비어있습니다.</div>';
    return;
  }

  state.storage.forEach(w => {
    const card = document.createElement('div');
    card.className = 'storage-card';
    card.innerHTML = `
      <div class="weapon-title" style="color:${weaponColor(w.level)};">+${w.level} ${WEAPON_TYPES[w.type].name}</div>
      <div class="weapon-detail">
        품질: ${w.qualityName}<br/>
        공격력: ${getWeaponAtk(w).toLocaleString()} | 채굴력: ${getWeaponMining(w).toLocaleString()}<br/>
        내구도: ${Math.round(w.curDur)} / ${w.maxDur}<br/>
        <span style="color:var(--gold);">${w.dispatch ? '🟢 ' + w.dispatch : '📦 대기 중'}</span>
      </div>
      <div style="display:flex; gap:6px; justify-content:center;">
        <button class="btn btn-sm btn-primary" onclick="window.retrieveToMain('${w.id}')" ${state.weapon || w.dispatch ? 'disabled' : ''}>장착</button>
        <button class="btn btn-sm btn-danger" onclick="window.scrapWeapon('${w.id}')" ${w.dispatch ? 'disabled' : ''}>해체</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

window.retrieveToMain = (id) => {
  if (state.weapon) return;
  const idx = state.storage.findIndex(x => x.id === id);
  if (idx !== -1) {
    state.weapon = state.storage[idx];
    state.storage.splice(idx, 1);
    saveState();
    renderAll();
  }
};

window.scrapWeapon = (id) => {
  if (!confirm('무기를 해체하여 소량의 광석과 골드를 회수할까요?')) return;
  const idx = state.storage.findIndex(x => x.id === id);
  if (idx !== -1) {
    const w = state.storage[idx];
    const sell = getSellPrice(w);
    state.gold += Math.round(sell.gold * 0.4);
    state.ore += Math.round(sell.ore * 0.4);
    state.storage.splice(idx, 1);
    saveState();
    renderAll();
  }
};

// 전체 화면 렌더링 동기화
function renderAll() {
  document.getElementById('goldText').textContent = state.gold.toLocaleString();
  document.getElementById('oreText').textContent = state.ore.toLocaleString();
  document.getElementById('bossStageText').textContent = `${state.bossStage} / 10`;

  const w = state.weapon;
  const stage = document.getElementById('weaponStage');

  if (!w) {
    document.getElementById('weaponSvgBox').innerHTML = `<div style="font-size:3.5rem; color:var(--muted);">⚒️</div><div style="font-size:0.85rem; color:var(--muted); margin-top:8px;">무기 없음 (상단에서 선택)</div>`;
    document.getElementById('weaponName').textContent = '제작된 무기 없음';
    document.getElementById('weaponName').style.color = 'var(--muted)';
    document.getElementById('weaponMeta').textContent = '상단의 무기 선택 버튼을 눌러 새 무기를 제작하세요.';
    document.getElementById('statLevel').textContent = '-';
    document.getElementById('statAtk').textContent = '-';
    document.getElementById('statMining').textContent = '-';
    document.getElementById('statDurability').textContent = '-';
    document.getElementById('statCost').textContent = '-';
    document.getElementById('statSell').textContent = '-';
    document.getElementById('probBar').innerHTML = '';
    document.getElementById('enhanceBtn').disabled = true;
    document.getElementById('protectBtn').disabled = true;
    document.getElementById('sellBtn').disabled = true;
    document.getElementById('storeBtn').disabled = true;
  } else {
    const cfg = WEAPON_TYPES[w.type];
    document.getElementById('weaponSvgBox').innerHTML = renderWeaponSvg(w.type, w.level);
    document.getElementById('weaponName').textContent = `+${w.level} ${TIER_NAMES[w.level] || '전설'} ${cfg.name}`;
    document.getElementById('weaponName').style.color = weaponColor(w.level);
    document.getElementById('weaponMeta').textContent = `품질: ${w.qualityName} (x${w.qualityMult.toFixed(2)}) · ${cfg.trait}`;
    document.getElementById('statLevel').textContent = `+${w.level} / +${MAX_LEVEL}`;
    document.getElementById('statAtk').textContent = getWeaponAtk(w).toLocaleString();
    document.getElementById('statMining').textContent = getWeaponMining(w).toLocaleString();
    document.getElementById('statDurability').textContent = `${Math.round(w.curDur)} / ${w.maxDur}`;

    const cost = getEnhanceCost(w.level, w.type);
    document.getElementById('statCost').textContent = `${cost.gold.toLocaleString()} G + ${cost.ore} 💎`;

    const sell = getSellPrice(w);
    document.getElementById('statSell').textContent = `${sell.gold.toLocaleString()} G + ${sell.ore} 💎`;

    const probs = getProbs(w.level);
    document.getElementById('probBar').innerHTML = `
      <span class="badge" style="color:#4ade80;">성공 ${probs.succ}%</span>
      <span class="badge" style="color:#cbd5e1;">유지 ${probs.stay}%</span>
      <span class="badge" style="color:#fbbf24;">하락 ${probs.down}%</span>
      <span class="badge" style="color:#f87171;">파괴 ${probs.brk}%</span>
    `;

    const pCost = getProtectCost(w.level, w.type);
    document.getElementById('protectBtn').textContent = state.protectOn
      ? `🛡️ 파방 ON (+${pCost.gold.toLocaleString()}G +${pCost.ore}💎)`
      : `🛡️ 파방 OFF (+${pCost.gold.toLocaleString()}G +${pCost.ore}💎)`;

    document.getElementById('enhanceBtn').disabled = w.level >= MAX_LEVEL;
    document.getElementById('protectBtn').disabled = w.level >= MAX_LEVEL;
    document.getElementById('sellBtn').disabled = false;
    document.getElementById('storeBtn').disabled = false;
  }

  renderDispatchTabs();
  renderBossStages();
  updateBossBattleView();
  renderStorage();
}

// 이벤트 바인딩
window.addEventListener('keydown', e => {
  if (bossBattleActive) {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  } else if (e.code === 'Space' && !document.getElementById('forgeView').classList.contains('hidden')) {
    e.preventDefault();
    strikeAnvil();
  }
});
window.addEventListener('keyup', e => {
  if (bossBattleActive) keys[e.code] = false;
});

document.getElementById('bossCanvas').addEventListener('mousedown', handleCanvasClick);
document.getElementById('startBossBtn').onclick = initBossBattle;
document.getElementById('exitBossBtn').onclick = () => {
  bossBattleActive = false;
  document.getElementById('startBossBtn').disabled = false;
  renderAll();
};

document.getElementById('weaponSelectBtn').onclick = () => {
  const modal = document.getElementById('weaponSelectView');
  modal.classList.toggle('hidden');
  renderWeaponSelection();
};
document.getElementById('closeSelectBtn').onclick = () => {
  document.getElementById('weaponSelectView').classList.add('hidden');
};

document.getElementById('strikeBtn').onclick = strikeAnvil;
document.getElementById('enhanceBtn').onclick = doEnhance;
document.getElementById('protectBtn').onclick = () => {
  state.protectOn = !state.protectOn;
  saveState();
  renderAll();
};
document.getElementById('sellBtn').onclick = sellWeapon;
document.getElementById('storeBtn').onclick = storeWeapon;

document.getElementById('soundToggleBtn').onclick = () => {
  state.soundOn = !state.soundOn;
  document.getElementById('soundToggleBtn').textContent = state.soundOn ? '🔊 사운드 ON' : '🔇 사운드 OFF';
  saveState();
};

document.getElementById('resetBtn').onclick = () => {
  if (!confirm('모든 진행 데이터를 초기화할까요?')) return;
  resetState();
  location.reload();
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    ['enhance', 'hunt', 'mine', 'boss', 'storage'].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab);
    });
  };
});

// 초기화 실행
loadState();
startDispatchTimer();
renderAll();
