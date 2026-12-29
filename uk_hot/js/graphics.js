export function weaponColor(level) {
  if (level >= 22) return '#f59e0b';
  if (level >= 18) return '#c084fc';
  if (level >= 14) return '#38bdf8';
  if (level >= 10) return '#fb7185';
  if (level >= 5) return '#cbd5e1';
  return '#94a3b8';
}

export function renderWeaponSvg(type, level) {
  const col = weaponColor(level);
  const glow = level >= 10 ? `drop-shadow(0 0 ${Math.min(24, level)}px ${col})` : 'none';
  const aura = level >= 15
    ? `<circle cx="100" cy="100" r="${58 + (level - 15) * 2}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="8 6" opacity="0.7" />`
    : '';
  const stars = level >= 20
    ? `<text x="35" y="45" fill="${col}" font-size="18">✦</text><text x="150" y="55" fill="${col}" font-size="16">✦</text><text x="148" y="155" fill="${col}" font-size="18">✦</text>`
    : '';

  const shapes = {
    sword: `
      <polygon points="100,18 112,48 108,132 92,132 88,48" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <rect x="74" y="130" width="52" height="10" rx="4" fill="#d97706"/>
      <rect x="94" y="140" width="12" height="32" rx="3" fill="#475569"/>
      <circle cx="100" cy="176" r="8" fill="#fbbf24"/>`,
    katana: `
      <path d="M98,20 Q125,75 104,132 L92,132 Q110,75 90,26 Z" fill="${col}" stroke="#fff" stroke-width="1.2"/>
      <ellipse cx="98" cy="133" rx="18" ry="5" fill="#d97706"/>
      <rect x="93" y="138" width="10" height="40" rx="2" fill="#1e293b" stroke="#94a3b8"/>`,
    axe: `
      <rect x="95" y="34" width="10" height="145" rx="4" fill="#78350f"/>
      <path d="M100,45 Q150,35 152,85 Q125,95 100,82 Z" fill="${col}" stroke="#fff" stroke-width="1.4"/>
      <path d="M100,45 Q50,35 48,85 Q75,95 100,82 Z" fill="${col}" stroke="#fff" stroke-width="1.4"/>`,
    spear: `
      <rect x="96" y="65" width="8" height="118" rx="3" fill="#7c2d12"/>
      <polygon points="100,14 114,56 100,72 86,56" fill="${col}" stroke="#fff" stroke-width="1.4"/>
      <circle cx="100" cy="68" r="6" fill="#fbbf24"/>`,
    mace: `
      <rect x="95" y="68" width="10" height="112" rx="4" fill="#64748b"/>
      <rect x="64" y="32" width="72" height="40" rx="8" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <rect x="58" y="38" width="8" height="28" rx="2" fill="#fbbf24"/>
      <rect x="134" y="38" width="8" height="28" rx="2" fill="#fbbf24"/>`
  };

  return `<svg viewBox="0 0 200 200" width="190" height="190" style="filter:${glow};">${aura}${stars}${shapes[type]}</svg>`;
}
