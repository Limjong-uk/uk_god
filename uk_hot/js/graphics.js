export function weaponColor(level) {
  if (level >= 22) return '#f5b942';
  if (level >= 18) return '#c084fc';
  if (level >= 15) return '#38bdf8';
  if (level >= 10) return '#e05a6d';
  if (level >= 5)  return '#dce3ec';
  return '#a3aebd';
}

export function renderWeaponSvg(type, level) {
  const accent = weaponColor(level);
  const glow = level >= 10 ? `drop-shadow(0 0 ${Math.min(30, level)}px ${accent})` : 'drop-shadow(0 12px 18px rgba(0,0,0,0.85))';
  const aura = level >= 15
    ? `<circle cx="150" cy="150" r="108" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="14 10" opacity="0.55"><animateTransform attributeName="transform" type="rotate" from="0 150 150" to="360 150 150" dur="10s" repeatCount="indefinite"/></circle>`
    : '';

  const defs = `
    <defs>
      <linearGradient id="steelLight" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#4e5866"/>
        <stop offset="32%" stop-color="#e9eef5"/>
        <stop offset="50%" stop-color="#7c8798"/>
        <stop offset="68%" stop-color="#f5f8fc"/>
        <stop offset="100%" stop-color="#2e3540"/>
      </linearGradient>
      <linearGradient id="goldGuard" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f5d98e"/>
        <stop offset="50%" stop-color="#b58328"/>
        <stop offset="100%" stop-color="#52370c"/>
      </linearGradient>
      <linearGradient id="woodShaft" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#26170d"/>
        <stop offset="45%" stop-color="#6b4226"/>
        <stop offset="100%" stop-color="#1e1109"/>
      </linearGradient>
      <linearGradient id="leatherGrip" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#141114"/>
        <stop offset="50%" stop-color="#3c3138"/>
        <stop offset="100%" stop-color="#0d0b0d"/>
      </linearGradient>
      <radialGradient id="gemGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="${accent}"/>
        <stop offset="100%" stop-color="#111111"/>
      </radialGradient>
    </defs>`;

  const shapes = {
    sword: `
      <g transform="rotate(-18 150 150)">
        <polygon points="150,18 164,54 159,192 141,192 136,54" fill="url(#steelLight)" stroke="#1b2028" stroke-width="1.2"/>
        <polygon points="150,24 154,188 150,192 146,188" fill="#1e242e" opacity="0.55"/>
        <line x1="150" y1="36" x2="150" y2="175" stroke="${accent}" stroke-width="${level >= 10 ? 2.5 : 1}" opacity="${level >= 10 ? 0.9 : 0.35}"/>
        <path d="M106,188 Q128,184 150,192 Q172,184 194,188 L190,198 Q170,195 150,203 Q130,195 110,198 Z" fill="url(#goldGuard)" stroke="#2b1b05" stroke-width="1"/>
        <polygon points="150,185 157,194 150,203 143,194" fill="url(#gemGlow)"/>
        <rect x="144" y="201" width="12" height="54" rx="2" fill="url(#leatherGrip)" stroke="#111" stroke-width="1"/>
        <path d="M144,212 L156,216 M144,222 L156,226 M144,232 L156,236 M144,242 L156,246" stroke="#7d6233" stroke-width="1.4"/>
        <polygon points="150,255 160,265 150,276 140,265" fill="url(#goldGuard)" stroke="#2b1b05" stroke-width="1"/>
      </g>`,
    pickaxe: `
      <g transform="rotate(-18 150 150)">
        <rect x="144" y="64" width="12" height="205" rx="3" fill="url(#woodShaft)" stroke="#120a05" stroke-width="1"/>
        <path d="M143,190 L157,194 M143,205 L157,209 M143,220 L157,224 M143,235 L157,239" stroke="#523b28" stroke-width="3"/>
        <path d="M150,62 C192,62 232,88 250,118 C222,98 186,84 150,82 C114,84 78,98 50,118 C68,88 108,62 150,62 Z" fill="url(#steelLight)" stroke="#1b2028" stroke-width="1.2"/>
        <rect x="139" y="56" width="22" height="32" rx="3" fill="url(#goldGuard)" stroke="#241604" stroke-width="1.2"/>
        <polygon points="150,48 157,72 150,90 143,72" fill="url(#gemGlow)"/>
      </g>`,
    scythe: `
      <g transform="rotate(-12 150 150)">
        <path d="M168,268 L138,52" stroke="url(#woodShaft)" stroke-width="11" stroke-linecap="round"/>
        <path d="M138,52 C90,26 42,56 28,128 C58,82 98,64 138,66 L142,84 C102,82 68,94 42,130 C64,78 98,52 140,46 Z" fill="url(#steelLight)" stroke="#181c24" stroke-width="1.3"/>
        <rect x="131" y="42" width="16" height="28" rx="3" fill="url(#goldGuard)" transform="rotate(-10 139 56)"/>
        <circle cx="139" cy="56" r="5" fill="url(#gemGlow)"/>
      </g>`,
    axe: `
      <g transform="rotate(-15 150 150)">
        <rect x="144" y="46" width="12" height="225" rx="3" fill="url(#woodShaft)" stroke="#120a05" stroke-width="1"/>
        <path d="M150,76 C195,50 236,56 244,116 C228,136 196,136 150,114 C104,136 72,136 56,116 C64,56 105,50 150,76 Z" fill="url(#steelLight)" stroke="#181c24" stroke-width="1.4"/>
        <polygon points="150,24 159,66 141,66" fill="url(#steelLight)" stroke="#181c24"/>
        <rect x="138" y="64" width="24" height="54" rx="3" fill="url(#goldGuard)" stroke="#241604" stroke-width="1.2"/>
        <circle cx="150" cy="91" r="7" fill="url(#gemGlow)"/>
      </g>`,
    spear: `
      <g transform="rotate(-18 150 150)">
        <rect x="146" y="88" width="8" height="190" rx="2" fill="url(#woodShaft)" stroke="#120a05" stroke-width="1"/>
        <polygon points="150,16 168,74 150,94 132,74" fill="url(#steelLight)" stroke="#181c24" stroke-width="1.3"/>
        <polygon points="150,26 155,74 150,86 145,74" fill="url(#gemGlow)" opacity="0.85"/>
        <path d="M126,88 L150,80 L174,88 L168,98 L150,92 L132,98 Z" fill="url(#goldGuard)" stroke="#241604" stroke-width="1"/>
      </g>`
  };

  return `<svg viewBox="0 0 300 300" width="250" height="250" style="filter:${glow};">${defs}${aura}${shapes[type] || ''}</svg>`;
}
