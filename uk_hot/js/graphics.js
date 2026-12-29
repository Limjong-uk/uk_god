export function weaponColor(level) {
  if (level >= 25) return '#fff3a0';
  if (level >= 22) return '#f59e0b';
  if (level >= 19) return '#c084fc';
  if (level >= 16) return '#f43f5e';
  if (level >= 13) return '#38bdf8';
  if (level >= 10) return '#fb923c';
  if (level >= 7)  return '#a3e635';
  if (level >= 4)  return '#e2e8f0';
  return '#94a3b8';
}

export function renderWeaponSvg(type, level) {
  const accent = weaponColor(level);
  const uid = `${type}_${level}`;
  const glowPx = level >= 20 ? 34 : level >= 15 ? 26 : level >= 10 ? 18 : level >= 5 ? 10 : 0;
  const filterStyle = glowPx > 0
    ? `filter: drop-shadow(0 0 ${glowPx}px ${accent}) drop-shadow(0 12px 18px rgba(0,0,0,0.9));`
    : `filter: drop-shadow(0 12px 18px rgba(0,0,0,0.9));`;

  // 강화 단계별 배경 오라/문장/날개/마법진
  let aura = '';
  if (level >= 5 && level < 10) {
    aura += `<circle cx="150" cy="150" r="96" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.35"/>`;
  }
  if (level >= 10) {
    aura += `<circle cx="150" cy="150" r="102" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="16 10" opacity="0.6">
      <animateTransform attributeName="transform" type="rotate" from="0 150 150" to="360 150 150" dur="14s" repeatCount="indefinite"/>
    </circle>`;
  }
  if (level >= 14) {
    // 날개 실루엣
    aura += `<path d="M150,145 C110,95 62,85 38,118 C66,120 92,135 120,162 M150,145 C190,95 238,85 262,118 C234,120 208,135 180,162"
      fill="none" stroke="${accent}" stroke-width="2.6" opacity="0.72"/>`;
  }
  if (level >= 18) {
    aura += `<circle cx="150" cy="150" r="122" fill="none" stroke="${accent}" stroke-width="1.8" stroke-dasharray="6 8" opacity="0.68">
      <animateTransform attributeName="transform" type="rotate" from="360 150 150" to="0 150 150" dur="10s" repeatCount="indefinite"/>
    </circle>`;
  }
  if (level >= 22) {
    aura += `<polygon points="150,24 260,150 150,276 40,150" fill="none" stroke="${accent}" stroke-width="1.6" opacity="0.55"/>`;
  }
  if (level >= 25) {
    aura += `<circle cx="150" cy="150" r="134" fill="none" stroke="#fff3a0" stroke-width="3" opacity="0.85"/>
      <g opacity="0.7" stroke="#fff3a0" stroke-width="2">
        <line x1="150" y1="8" x2="150" y2="292"/>
        <line x1="8" y1="150" x2="292" y2="150"/>
      </g>`;
  }

  // 레벨별 날/장식 색상 변화
  const bladeTop = level >= 20 ? '#fffbe6' : (level >= 14 ? '#e0f2fe' : '#f7f4eb');
  const bladeMid = level >= 10 ? accent : '#d2cab8';
  const bladeBot = level >= 15 ? '#0f172a' : '#4b5563';

  const defs = `
    <defs>
      <linearGradient id="blade_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${bladeBot}"/>
        <stop offset="28%" stop-color="${bladeTop}"/>
        <stop offset="50%" stop-color="#ffffff"/>
        <stop offset="76%" stop-color="${bladeMid}"/>
        <stop offset="100%" stop-color="${bladeBot}"/>
      </linearGradient>
      <linearGradient id="gold_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff2b5"/>
        <stop offset="40%" stop-color="${level >= 14 ? '#f5d061' : '#b8943c'}"/>
        <stop offset="75%" stop-color="#7c5c16"/>
        <stop offset="100%" stop-color="#f0d98c"/>
      </linearGradient>
      <linearGradient id="navy_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#0b1026"/>
        <stop offset="50%" stop-color="${level >= 15 ? '#1e3a8a' : '#2c3a8c'}"/>
        <stop offset="100%" stop-color="#070a18"/>
      </linearGradient>
      <radialGradient id="gem_${uid}" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="${accent}"/>
        <stop offset="100%" stop-color="#1a0914"/>
      </radialGradient>
    </defs>`;

  // 25단계에 비례해 날 위 룬 보석 개수 증가
  const runeCount = Math.min(10, Math.floor(level / 2.5) + 1);
  let runes = '';
  for (let i = 0; i < runeCount; i++) {
    runes += `<circle cx="150" cy="${62 + i * 11}" r="${1.4 + (level >= 15 ? 0.6 : 0)}" fill="${accent}"/>`;
  }

  const shapes = {
    sword: `
      <g transform="rotate(42 150 150)">
        <polygon points="150,16 162,42 159,188 141,188 138,42" fill="url(#blade_${uid})" stroke="#222" stroke-width="1"/>
        <line x1="150" y1="26" x2="150" y2="180" stroke="${accent}" stroke-width="${level >= 12 ? 2.4 : 1.2}" opacity="0.85"/>
        ${runes}
        <polygon points="141,152 159,152 162,188 138,188" fill="url(#navy_${uid})" stroke="url(#gold_${uid})" stroke-width="1.5"/>
        <circle cx="150" cy="168" r="${3 + Math.min(2.5, level * 0.1)}" fill="url(#gem_${uid})"/>
        <path d="M98,192 Q122,180 150,186 Q178,180 202,192 L195,204 Q173,194 150,200 Q127,194 105,204 Z" fill="url(#gold_${uid})" stroke="#4f3b0e" stroke-width="1"/>
        <polygon points="150,178 158,193 150,206 142,193" fill="url(#navy_${uid})" stroke="url(#gold_${uid})" stroke-width="1.2"/>
        <circle cx="150" cy="193" r="4" fill="url(#gem_${uid})"/>
        <polygon points="144,203 156,203 154,256 146,256" fill="url(#navy_${uid})" stroke="#0d1130" stroke-width="1"/>
        <line x1="145" y1="216" x2="155" y2="220" stroke="url(#gold_${uid})" stroke-width="1.3"/>
        <line x1="145" y1="230" x2="155" y2="234" stroke="url(#gold_${uid})" stroke-width="1.3"/>
        <line x1="145" y1="244" x2="155" y2="248" stroke="url(#gold_${uid})" stroke-width="1.3"/>
        <ellipse cx="150" cy="262" rx="9" ry="7" fill="url(#gold_${uid})" stroke="#4f3b0e" stroke-width="1"/>
        <circle cx="150" cy="264" r="4.5" fill="url(#gem_${uid})"/>
      </g>`,
    spear: `
      <g transform="rotate(40 150 150)">
        <rect x="146" y="88" width="8" height="190" rx="2" fill="url(#navy_${uid})" stroke="#0b0e24" stroke-width="1"/>
        <path d="M146,160 L154,164 M146,195 L154,199 M146,230 L154,234" stroke="url(#gold_${uid})" stroke-width="1.5"/>
        <polygon points="150,14 167,72 150,96 133,72" fill="url(#blade_${uid})" stroke="#2a2d36" stroke-width="1.1"/>
        <polygon points="150,24 155,70 150,86 145,70" fill="url(#navy_${uid})"/>
        ${runes}
        <path d="M124,90 Q138,78 150,82 Q162,78 176,90 L169,99 Q158,92 150,96 Q142,92 131,99 Z" fill="url(#gold_${uid})" stroke="#4f3b0e" stroke-width="1"/>
        <circle cx="150" cy="88" r="4.5" fill="url(#gem_${uid})"/>
        <circle cx="150" cy="278" r="5.5" fill="url(#gold_${uid})"/>
      </g>`,
    axe: `
      <g transform="rotate(26 150 150)">
        <rect x="145" y="42" width="10" height="232" rx="3" fill="url(#navy_${uid})" stroke="#0b0e24" stroke-width="1"/>
        <path d="M145,175 L155,179 M145,205 L155,209 M145,235 L155,239" stroke="url(#gold_${uid})" stroke-width="1.8"/>
        <path d="M150,70 C196,42 238,50 246,112 C226,134 192,134 150,110 C108,134 74,134 54,112 C62,50 104,42 150,70 Z" fill="url(#blade_${uid})" stroke="#2a2d36" stroke-width="1.2"/>
        <polygon points="150,20 158,64 142,64" fill="url(#blade_${uid})" stroke="#2a2d36"/>
        <rect x="137" y="62" width="26" height="54" rx="3" fill="url(#navy_${uid})" stroke="url(#gold_${uid})" stroke-width="1.6"/>
        <circle cx="150" cy="89" r="6" fill="url(#gem_${uid})"/>
        ${runes}
      </g>`,
    scythe: `
      <g transform="rotate(14 150 150)">
        <path d="M168,268 L138,50" stroke="url(#navy_${uid})" stroke-width="10" stroke-linecap="round"/>
        <path d="M138,50 C88,24 40,56 26,130 C58,82 98,64 138,66 L142,84 C102,82 66,96 40,132 C62,78 96,52 140,44 Z" fill="url(#blade_${uid})" stroke="#2a2d36" stroke-width="1.2"/>
        <rect x="130" y="40" width="18" height="30" rx="3" fill="url(#navy_${uid})" stroke="url(#gold_${uid})" stroke-width="1.5" transform="rotate(-10 139 55)"/>
        <circle cx="139" cy="55" r="4.5" fill="url(#gem_${uid})"/>
        ${runes}
      </g>`,
    pickaxe: `
      <g transform="rotate(22 150 150)">
        <rect x="144" y="62" width="12" height="210" rx="3" fill="url(#navy_${uid})" stroke="#0b0e24" stroke-width="1"/>
        <path d="M144,185 L156,189 M144,210 L156,214 M144,235 L156,239" stroke="url(#gold_${uid})" stroke-width="2"/>
        <path d="M150,60 C196,60 236,88 252,120 C222,98 186,84 150,82 C114,84 78,98 48,120 C64,88 104,60 150,60 Z" fill="url(#blade_${uid})" stroke="#2a2d36" stroke-width="1.2"/>
        ${level >= 14 ? '<path d="M150,22 L150,58 M136,38 L164,38" stroke="url(#gold_' + uid + ')" stroke-width="4" stroke-linecap="round"/>' : ''}
        <rect x="137" y="54" width="26" height="34" rx="3" fill="url(#navy_${uid})" stroke="url(#gold_${uid})" stroke-width="1.6"/>
        <circle cx="150" cy="71" r="5.5" fill="url(#gem_${uid})"/>
        ${runes}
      </g>`
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="250" height="250" style="${filterStyle}">${defs}${aura}${shapes[type] || shapes.pickaxe}</svg>`;
}
