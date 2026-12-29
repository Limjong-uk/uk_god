import { WEAPON_TYPES } from './config.js';
import { playBeep } from './audio.js';

let forgeTimer = null;
let cursorPos = 0;
let cursorDir = 1;
let forgeHits = 0;
let forgeScore = 0;
let sweetStart = 35;
let sweetWidth = 24;
let perfStart = 43;
let perfWidth = 8;

let onFinishCallback = null;
let getSoundEnabled = () => true;

function randomizeSpot() {
  sweetStart = 20 + Math.random() * 50;
  sweetWidth = 24;
  perfStart = sweetStart + 8;
  perfWidth = 8;

  const ss = document.getElementById('sweetSpot');
  const ps = document.getElementById('perfectSpot');
  ss.style.left = `${sweetStart}%`;
  ss.style.width = `${sweetWidth}%`;
  ps.style.left = `${perfStart}%`;
  ps.style.width = `${perfWidth}%`;
}

export function startForge({ onFinish, isSoundOn }) {
  onFinishCallback = onFinish;
  getSoundEnabled = isSoundOn;

  document.getElementById('forgeView').classList.remove('hidden');
  document.getElementById('mainView').classList.add('hidden');

  forgeHits = 0;
  forgeScore = 0;
  cursorPos = 0;
  cursorDir = 1;

  document.getElementById('forgeHitInfo').textContent = '타격 0 / 3';
  document.getElementById('forgeResultMsg').textContent = '';
  randomizeSpot();

  if (forgeTimer) clearInterval(forgeTimer);
  forgeTimer = setInterval(() => {
    cursorPos += cursorDir * 2.2;
    if (cursorPos >= 100) { cursorPos = 100; cursorDir = -1; }
    if (cursorPos <= 0) { cursorPos = 0; cursorDir = 1; }
    document.getElementById('gaugeCursor').style.left = `calc(${cursorPos}% - 3px)`;
  }, 16);
}

export function strikeAnvil() {
  if (forgeHits >= 3) return;
  const ingot = document.getElementById('ingotEl');
  ingot.classList.add('hit');
  setTimeout(() => ingot.classList.remove('hit'), 120);

  const soundOn = getSoundEnabled();
  let pts = 1;
  let msg = '일반 타격 (+1)';

  if (cursorPos >= perfStart && cursorPos <= perfStart + perfWidth) {
    pts = 3; msg = '✨ 완벽한 타격! (+3)'; playBeep(soundOn, 720, 0.12, 'triangle');
  } else if (cursorPos >= sweetStart && cursorPos <= sweetStart + sweetWidth) {
    pts = 2; msg = '👍 좋은 타격! (+2)'; playBeep(soundOn, 520, 0.1, 'triangle');
  } else {
    playBeep(soundOn, 260, 0.09, 'square');
  }

  forgeScore += pts;
  forgeHits++;
  document.getElementById('forgeHitInfo').textContent = `타격 ${forgeHits} / 3`;
  document.getElementById('forgeResultMsg').textContent = msg;

  if (forgeHits >= 3) {
    clearInterval(forgeTimer);
    setTimeout(() => {
      const types = Object.keys(WEAPON_TYPES);
      const pickedType = types[Math.floor(Math.random() * types.length)];
      let qualityName = '일반', qualityMult = 1.0, startBonus = 0;

      if (forgeScore >= 8) { qualityName = '신의 손'; qualityMult = 1.45; startBonus = 500; }
      else if (forgeScore >= 6) { qualityName = '명장'; qualityMult = 1.25; startBonus = 250; }
      else if (forgeScore >= 4) { qualityName = '우수'; qualityMult = 1.1; startBonus = 100; }

      document.getElementById('forgeView').classList.add('hidden');
      document.getElementById('mainView').classList.remove('hidden');

      if (onFinishCallback) {
        onFinishCallback({
          weapon: { type: pickedType, level: 0, qualityName, qualityMult },
          startBonus
        });
      }
    }, 550);
  } else {
    randomizeSpot();
  }
}
