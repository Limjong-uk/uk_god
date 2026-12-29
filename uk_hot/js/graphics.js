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
  const t = level >= 25 ? 5 : level >= 20 ? 4 : level >= 15 ? 3 : level >= 10 ? 2 : level >= 5 ? 1 : 0;

  const glowPx = t === 5 ? 36 : t === 4 ? 28 : t === 3 ? 20 : t === 2 ? 12 : t === 1 ? 6 : 0;
  const filterStyle = glowPx > 0
    ? `filter: drop-shadow(0 0 ${glowPx}px ${accent}) drop-shadow(0 12px 18px rgba(0,0,0,0.92));`
    : `filter: drop-shadow(0 12px 18px rgba(0,0,0,0.9));`;

  const defs = `
    <defs>
      <linearGradient id="b_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${t >= 3 ? '#0f172a' : '#3f4652'}"/>
        <stop offset="28%" stop-color="${t >= 4 ? '#fffdf0' : '#f1f5f9'}"/>
        <stop offset="50%" stop-color="#ffffff"/>
        <stop offset="76%" stop-color="${t >= 2 ? accent : '#cbd5e1'}"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
      <linearGradient id="g_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff3b0"/>
        <stop offset="45%" stop-color="${t >= 3 ? '#f5c542' : '#b8943c'}"/>
        <stop offset="100%" stop-color="#6e4e10"/>
      </linearGradient>
      <linearGradient id="n_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#0b1026"/>
        <stop offset="50%" stop-color="${t >= 3 ? '#1e3a8a' : '#2c3a8c'}"/>
        <stop offset="100%" stop-color="#070a18"/>
      </linearGradient>
      <radialGradient id="gem_${uid}" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="${accent}"/>
        <stop offset="100%" stop-color="#140711"/>
      </radialGradient>
    </defs>`;

  // 배경 아우라 & 부유 오브(티어에 따라 실루엣 자체가 화려해짐)
  let bg = '';
  if (t >= 2) {
    bg += `<circle cx="150" cy="150" r="102" fill="none" stroke="${accent}" stroke-width="1.6" stroke-dasharray="14 10" opacity="0.5">
      <animateTransform attributeName="transform" type="rotate" from="0 150 150" to="360 150 150" dur="14s" repeatCount="indefinite"/>
    </circle>`;
  }
  if (t >= 3) {
    // 날개 실루엣
    bg += `<path d="M150,152 C108,82 52,70 22,112 C58,112 88,130 116,164 M150,152 C192,82 248,70 278,112 C242,112 212,130 184,164"
      fill="none" stroke="${accent}" stroke-width="3" opacity="0.72"/>`;
  }
  if (t >= 4) {
    // 부유 크리스탈 4개
    bg += `
      <g fill="url(#gem_${uid})" stroke="#fff" stroke-width="0.6">
        <polygon points="55,68 62,80 55,92 48,80"/>
        <polygon points="245,68 252,80 245,92 238,80"/>
        <polygon points="55,208 62,220 55,232 48,220"/>
        <polygon points="245,208 252,220 245,232 238,220"/>
      </g>
      <circle cx="150" cy="150" r="122" fill="none" stroke="${accent}" stroke-width="1.8" stroke-dasharray="6 8" opacity="0.7">
        <animateTransform attributeName="transform" type="rotate" from="360 150 150" to="0 150 150" dur="9s" repeatCount="indefinite"/>
      </circle>`;
  }
  if (t === 5) {
    // 25강 절대신 후광 + 4방향 신성 창살
    bg += `
      <circle cx="150" cy="150" r="134" fill="none" stroke="#fff3a0" stroke-width="3" opacity="0.9"/>
      <polygon points="150,8 160,42 140,42" fill="#fff3a0"/>
      <polygon points="150,292 160,258 140,258" fill="#fff3a0"/>
      <polygon points="8,150 42,140 42,160" fill="#fff3a0"/>
      <polygon points="292,150 258,140 258,160" fill="#fff3a0"/>`;
  }

  // 무기별 진화 파츠
  const spikes = t >= 2 ? `<polygon points="136,112 118,128 136,134" fill="url(#g_${uid})"/><polygon points="164,112 182,128 164,134" fill="url(#g_${uid})"/>` : '';
  const crownGuard = t >= 3 ? `<path d="M90,188 L112,172 L150,182 L188,172 L210,188" fill="none" stroke="url(#g_${uid})" stroke-width="3.2"/>` : '';
  const extraBlades = t >= 1 ? `<polygon points="150,18 166,48 162,186 138,186 134,48" fill="none" stroke="${accent}" stroke-width="1.2" opacity="0.6"/>` : '';

  const shapes = {
    sword: `
      <g transform="rotate(42 150 150)">
        ${extraBlades}
        <polygon points="150,${t >= 3 ? 6 : 16} 164,42 ${t >= 2 ? 164 : 158},188 ${t >= 2 ? 136 : 142},188 136,42" fill="url(#b_${uid})" stroke="#1f2937" stroke-width="1"/>
        ${spikes}
        <line x1="150" y1="24" x2="150" y2="180" stroke="${accent}" stroke-width="${t >= 2 ? 2.4 : 1.1}"/>
        <polygon points="138,150 162,150 164,188 136,188" fill="url(#n_${uid})" stroke="url(#g_${uid})" stroke-width="1.6"/>
        <circle cx="150" cy="168" r="${3.2 + t * 0.5}" fill="url(#gem_${uid})"/>
        ${crownGuard}
        <path d="M${98 - t * 4},192 Q122,178 150,186 Q178,178 ${202 + t * 4},192 L${194 + t * 3},206 Q172,194 150,202 Q128,194 ${106 - t * 3},206 Z" fill="url(#g_${uid})" stroke="#4f3b0e" stroke-width="1"/>
        <circle cx="150" cy="194" r="${4 + t * 0.3}" fill="url(#gem_${uid})"/>
        <polygon points="144,203 156,203 154,256 146,256" fill="url(#n_${uid})"/>
        <path d="M144,216 L156,220 M144,230 L156,234 M144,244 L156,248" stroke="url(#g_${uid})" stroke-width="1.5"/>
        <ellipse cx="150" cy="262" rx="${8 + t}" ry="${6 + t * 0.4}" fill="url(#g_${uid})"/>
        <circle cx="150" cy="264" r="4.5" fill="url(#gem_${uid})"/>
      </g>`,
    spear: `
      <g transform="rotate(40 150 150)">
        <rect x="146" y="88" width="8" height="190" rx="2" fill="url(#n_${uid})"/>
        <path d="M145,155 L155,159 M145,190 L155,194 M145,225 L155,229" stroke="url(#g_${uid})" stroke-width="1.6"/>
        <polygon points="150,${t >= 3 ? 4 : 14} ${166 + t * 2},70 150,98 ${134 - t * 2},70" fill="url(#b_${uid})" stroke="#1f2937" stroke-width="1.1"/>
        ${t >= 2 ? `<polygon points="132,76 112,96 138,94" fill="url(#g_${uid})"/><polygon points="168,76 188,96 162,94" fill="url(#g_${uid})"/>` : ''}
        <circle cx="150" cy="88" r="${4 + t * 0.4}" fill="url(#gem_${uid})"/>
        <circle cx="150" cy="278" r="${5 + t * 0.5}" fill="url(#g_${uid})"/>
      </g>`,
    axe: `
      <g transform="rotate(26 150 150)">
        <rect x="145" y="42" width="10" height="232" rx="3" fill="url(#n_${uid})"/>
        <path d="M150,70 C${198 + t * 4},38 ${240 + t * 4},48 ${248 + t * 4},114 C226,138 192,136 150,110 C108,136 74,138 ${52 - t * 4},114 C${60 - t * 4},48 ${102 - t * 4},38 150,70 Z" fill="url(#b_${uid})" stroke="#1f2937" stroke-width="1.2"/>
        ${t >= 2 ? `<polygon points="150,10 162,62 138,62" fill="url(#b_${uid})" stroke="url(#g_${uid})"/>` : ''}
        <rect x="137" y="62" width="26" height="54" rx="3" fill="url(#n_${uid})" stroke="url(#g_${uid})" stroke-width="1.6"/>
        <circle cx="150" cy="89" r="${5.5 + t * 0.5}" fill="url(#gem_${uid})"/>
      </g>`,
    scythe: `
      <g transform="rotate(14 150 150)">
        <path d="M168,268 L138,50" stroke="url(#n_${uid})" stroke-width="10" stroke-linecap="round"/>
        <path d="M138,50 C84,${22 - t * 3} ${36 - t * 3},54 ${22 - t * 3},134 C58,82 98,64 138,66 L142,84 C102,82 66,96 38,136 C62,78 96,52 140,44 Z" fill="url(#b_${uid})" stroke="#1f2937" stroke-width="1.2"/>
        ${t >= 2 ? `<path d="M142,42 L172,22 L152,58 Z" fill="url(#g_${uid})"/>` : ''}
        <rect x="130" y="40" width="18" height="30" rx="3" fill="url(#n_${uid})" stroke="url(#g_${uid})" stroke-width="1.5" transform="rotate(-10 139 55)"/>
        <circle cx="139" cy="55" r="${4 + t * 0.4}" fill="url(#gem_${uid})"/>
      </g>`,
    pickaxe: `
      <g transform="rotate(22 150 150)">
        <rect x="144" y="62" width="12" height="210" rx="3" fill="url(#n_${uid})"/>
        <path d="M144,185 L156,189 M144,210 L156,214 M144,235 L156,239" stroke="url(#g_${uid})" stroke-width="2"/>
        <path d="M150,58 C${198 + t * 4},58 ${238 + t * 4},86 ${254 + t * 4},122 C222,98 186,84 150,82 C114,84 78,98 ${46 - t * 4},122 C${62 - t * 4},86 ${102 - t * 4},58 150,58 Z" fill="url(#b_${uid})" stroke="#1f2937" stroke-width="1.2"/>
        ${t >= 2 ? `<polygon points="150,18 162,56 138,56" fill="url(#g_${uid})"/>` : ''}
        ${t >= 3 ? `<path d="M150,12 L150,56 M132,34 L168,34" stroke="#fff3a0" stroke-width="3.6" stroke-linecap="round"/>` : ''}
        <rect x="137" y="54" width="26" height="34" rx="3" fill="url(#n_${uid})" stroke="url(#g_${uid})" stroke-width="1.6"/>
        <circle cx="150" cy="71" r="${5 + t * 0.4}" fill="url(#gem_${uid})"/>
      </g>`
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="250" height="250" style="${filterStyle}">${defs}${bg}${shapes[type] || shapes.pickaxe}</svg>`;
}
