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
  const glow = level >= 10 ? `drop-shadow(0 0 ${Math.min(28, level * 1.2)}px ${col})` : 'none';
  
  // Aura & particle effects
  let auraSvg = '';
  if (level >= 15) {
    const pulseRadius = 75 + Math.min(15, level - 15);
    auraSvg += `<circle cx="120" cy="120" r="${pulseRadius}" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="10 8" opacity="0.6"><animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="8s" repeatCount="indefinite"/></circle>`;
  }
  if (level >= 20) {
    auraSvg += `
      <circle cx="120" cy="120" r="92" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 12" opacity="0.8"><animateTransform attributeName="transform" type="rotate" from="360 120 120" to="0 120 120" dur="4s" repeatCount="indefinite"/></circle>
      <text x="35" y="45" fill="${col}" font-size="20">✦</text>
      <text x="200" y="55" fill="${col}" font-size="18">✦</text>
      <text x="195" y="195" fill="${col}" font-size="20">✦</text>
      <text x="45" y="185" fill="${col}" font-size="16">✦</text>
    `;
  }

  // 웅장한 실사풍 무기 디자인 (셰이딩, 하이라이트, 룬 각인)
  let weaponShape = '';
  if (type === 'pickaxe') {
    weaponShape = `
      <!-- Pickaxe Shaft -->
      <path d="M120,185 L120,65" stroke="#3e2311" stroke-width="10" stroke-linecap="round"/>
      <path d="M120,185 L120,65" stroke="#5c381e" stroke-width="6" stroke-linecap="round"/>
      <rect x="115" y="100" width="10" height="80" fill="#2b180b" opacity="0.4"/>
      <rect x="114" y="150" width="12" height="30" rx="3" fill="#18130f"/>
      <path d="M116,140 L124,140 M116,148 L124,148 M116,156 L124,156" stroke="#92623a" stroke-width="2"/>
      <!-- Head Socket -->
      <rect x="112" y="56" width="16" height="20" rx="2" fill="#2a303d" stroke="#525d73" stroke-width="1.5"/>
      <rect x="115" y="58" width="10" height="16" fill="#1b1f28"/>
      <!-- Heavy Pick Blade -->
      <path d="M120,66 C155,60 195,85 210,110 C180,92 145,78 120,72 C95,78 60,92 30,110 C45,85 85,60 120,66 Z" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <!-- Center Rune / Core -->
      <polygon points="120,54 126,64 120,74 114,64" fill="#ffb703" filter="drop-shadow(0 0 6px #ff7700)"/>
      <circle cx="120" cy="64" r="3" fill="#ffffff"/>
      <!-- Texture & Engravings -->
      <path d="M140,68 C160,72 185,84 198,96" stroke="#1f242e" stroke-width="1.5" fill="none"/>
      <path d="M100,68 C80,72 55,84 42,96" stroke="#1f242e" stroke-width="1.5" fill="none"/>
      <path d="M120,180 L120,188" stroke="#78350f" stroke-width="12" stroke-linecap="round"/>
    `;
  } else if (type === 'scythe') {
    weaponShape = `
      <!-- War Scythe Shaft -->
      <path d="M145,195 L115,42" stroke="#251a13" stroke-width="8" stroke-linecap="round"/>
      <path d="M145,195 L115,42" stroke="#402e21" stroke-width="5" stroke-linecap="round"/>
      <rect x="120" y="100" width="6" height="60" fill="#18110b" opacity="0.4"/>
      <!-- Grip wraps -->
      <path d="M136,140 L142,142 M133,155 L139,157" stroke="#78350f" stroke-width="3"/>
      <!-- Scythe Bracket & Socket -->
      <path d="M115,42 L120,32 L110,28 L108,40 Z" fill="#2d3340" stroke="#4a5568" stroke-width="1.5"/>
      <circle cx="114" cy="35" r="3" fill="#ffd700"/>
      <!-- Massive Curved Blade -->
      <path d="M118,32 C75,18 35,42 22,95 C45,62 82,46 114,40 C110,48 108,55 106,62 C80,64 55,75 35,98 C50,68 85,54 115,48 Z" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <!-- Blade runes & etching -->
      <path d="M92,34 C72,28 50,42 36,65" stroke="#1a1e26" stroke-width="1.5" fill="none"/>
      <polygon points="112,32 116,36 112,40 108,36" fill="#f59e0b"/>
    `;
  } else if (type === 'axe') {
    weaponShape = `
      <!-- Battle Axe Shaft -->
      <path d="M120,195 L120,52" stroke="#321e12" stroke-width="10" stroke-linecap="round"/>
      <path d="M120,195 L120,52" stroke="#54331d" stroke-width="6" stroke-linecap="round"/>
      <path d="M116,130 L124,130 M116,145 L124,145" stroke="#92400e" stroke-width="3"/>
      <!-- Heavy Double Axe Head -->
      <path d="M120,60 C155,42 195,48 205,95 C190,112 165,115 120,95 C75,115 50,112 35,95 C45,48 85,42 120,60 Z" fill="${col}" stroke="#fff" stroke-width="1.8"/>
      <!-- Center Socket & Spikes -->
      <rect x="110" y="52" width="20" height="42" rx="3" fill="#2d3340" stroke="#4a5568" stroke-width="1.5"/>
      <polygon points="120,24 126,52 114,52" fill="#718096" stroke="#a0aec0" stroke-width="1"/>
      <circle cx="120" cy="72" r="5" fill="#f59e0b" filter="drop-shadow(0 0 5px #f59e0b)"/>
      <!-- Ornamental Blade Engravings -->
      <path d="M140,65 C160,65 180,72 190,85" stroke="#1a1e26" stroke-width="1.5" fill="none"/>
      <path d="M100,65 C80,65 60,72 50,85" stroke="#1a1e26" stroke-width="1.5" fill="none"/>
      <line x1="120" y1="185" x2="120" y2="195" stroke="#1a120b" stroke-width="12"/>
    `;
  } else if (type === 'spear') {
    weaponShape = `
      <!-- Long Spear Shaft -->
      <path d="M120,205 L120,65" stroke="#2c1e14" stroke-width="7" stroke-linecap="round"/>
      <path d="M120,205 L120,65" stroke="#4a3322" stroke-width="4" stroke-linecap="round"/>
      <path d="M117,140 L123,140 M117,150 L123,150" stroke="#b45309" stroke-width="2"/>
      <!-- Guard / Socket -->
      <path d="M112,65 L128,65 L125,82 L115,82 Z" fill="#2d3340" stroke="#4a5568" stroke-width="1.5"/>
      <circle cx="120" cy="74" r="4" fill="#38bdf8" filter="drop-shadow(0 0 5px #38bdf8)"/>
      <!-- Razor Spear Tip -->
      <polygon points="120,15 136,55 125,72 120,62 115,72 104,55" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <!-- Fuller / Blade Core -->
      <line x1="120" y1="22" x2="120" y2="60" stroke="#1e293b" stroke-width="2"/>
      <polygon points="120,30 123,45 120,55 117,45" fill="#38bdf8" opacity="0.8"/>
      <!-- Crosswings / Spikes -->
      <polygon points="112,65 98,68 114,74" fill="#4a5568"/>
      <polygon points="128,65 142,68 126,74" fill="#4a5568"/>
    `;
  } else if (type === 'sword') {
    weaponShape = `
      <!-- Blade -->
      <polygon points="120,15 135,45 128,150 112,150 105,45" fill="${col}" stroke="#fff" stroke-width="1.5"/>
      <!-- Central Fuller & Runes -->
      <line x1="120" y1="26" x2="120" y2="148" stroke="#1e293b" stroke-width="2.2"/>
      <polygon points="120,40 124,55 120,120 116,55" fill="#f59e0b" opacity="0.8" filter="drop-shadow(0 0 4px #f59e0b)"/>
      <!-- Crossguard (Dragon/Wing ornate design) -->
      <path d="M82,146 C95,145 110,148 120,152 C130,148 145,145 158,146 C155,154 135,158 120,156 C105,158 85,154 82,146 Z" fill="#78350f" stroke="#d97706" stroke-width="1.5"/>
      <circle cx="120" cy="151" r="5" fill="#fbbf24" filter="drop-shadow(0 0 5px #f59e0b)"/>
      <!-- Hilt / Handle -->
      <rect x="114" y="156" width="12" height="34" rx="2" fill="#2d3748" stroke="#4a5568" stroke-width="1.5"/>
      <path d="M114,164 L126,164 M114,172 L126,172 M114,180 L126,180" stroke="#718096" stroke-width="1.5"/>
      <!-- Pommel -->
      <circle cx="120" cy="195" r="7" fill="#78350f" stroke="#fbbf24" stroke-width="1.5"/>
      <circle cx="120" cy="195" r="3" fill="#fff"/>
    `;
  }

  return `<svg viewBox="0 0 240 240" width="230" height="230" style="filter:${glow};">${auraSvg}${weaponShape}</svg>`;
}
