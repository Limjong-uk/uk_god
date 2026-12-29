let serial = 0;
export const WEAPON_GRADES = [
  "거친 철",
  "단조 강철",
  "접쇠 강철",
  "왕실 미스릴",
  "용혈 흑강",
  "태양의 유산",
];
export function weaponGrade(level) {
  return Math.min(5, Math.floor(Math.max(0, level) / 5));
}
export function weaponColor(level) {
  return ["#a1aaa8", "#b7c9ce", "#7ebfc5", "#b2a4de", "#e5a274", "#f0d795"][
    weaponGrade(level)
  ];
}

// Each instance gets its own paint servers, including thumbnails of identical weapons.
export function renderWeaponSvg(type, level = 0) {
  const tier = weaponGrade(level),
    id = `w${++serial}`,
    accent = weaponColor(level);
  const paint = (key) => `url(#${id}-${key})`;
  const steel = paint("steel"),
    gold = paint("gold"),
    wood = paint("wood"),
    leather = paint("leather");
  const outline = "#171e22";
  const metalStops = [
    ["#343e42", "#718186", "#a6b4b4", "#4d5e65", "#798a8f", "#29383f"],
    ["#455861", "#a8bfc4", "#e5eeeb", "#778f98", "#b7c7ca", "#34464f"],
    ["#274a55", "#87aeb6", "#d7e9e4", "#456b79", "#8cadb4", "#233a46"],
    ["#57556e", "#b1aec9", "#f1f1f8", "#7d7c99", "#bfcbd5", "#444b63"],
    ["#131e26", "#3d5967", "#9ab3bd", "#213943", "#526b75", "#131d25"],
    ["#67513a", "#cfb984", "#fff0ba", "#9b855a", "#e4d5ae", "#4a4235"],
  ][tier];
  const swordTip = 34 - tier * 3.8;
  const spearTip = 28 - tier * 3.6;
  const pickLeft = 78 - tier * 4,
    pickRight = 223 + tier * 4;
  const scytheTip = 49 - tier * 5,
    scytheDrop = 142 + tier * 5;
  const axeEdgeX = 204 + tier * 3,
    axeEdgeY = 40 - tier * 1.6;
  const axeBottomX = 217 + tier * 2,
    axeBottomY = 113 + tier * 3;

  const binding = (x, y, n, width = 12) =>
    Array.from(
      { length: n },
      (_, i) =>
        `<path d="M${x} ${y + i * 5}l${width} 3" stroke="#ac8060" stroke-opacity=".6" stroke-width="1.2"/>`,
    ).join("");
  const rivet = (x, y, r = 2) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${gold}" stroke="#372d22" stroke-width=".7"/><circle cx="${x - 0.5}" cy="${y - 0.6}" r=".6" fill="#fff0bd"/>`;
  const grip = (x, y, h, w = 12) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${leather}" stroke="${outline}"/>${binding(x, y + 3, Math.floor((h - 3) / 5), w)}`;
  const collar = (x, y, w = 18, h = 7) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${tier > 1 ? gold : steel}" stroke="${outline}" stroke-width=".8"/>`;
  const etch =
    tier >= 2
      ? `<path d="M148 70l2-7 2 7-2 7z M148 91l2-7 2 7-2 7z M148 112l2-7 2 7-2 7z" fill="none" stroke="${accent}" stroke-width=".8"/>`
      : "";
  const jewel =
    tier >= 3
      ? `<path d="M150 183l4 5-4 5-4-5z" fill="${accent}" stroke="#f0d795" stroke-width=".8"/>`
      : "";
  const fuller = `<path d="M150 44V169" stroke="${tier > 3 ? accent : "#667c86"}" stroke-width="${tier > 3 ? 1.6 : 1}" opacity=".85"/>`;
  const bladeWidth = 9 + tier * 1.3;
  const shapes = {
    sword: `<path d="M150 ${swordTip} L${150 + bladeWidth} 49 L${150 + bladeWidth - 2} 177 L${150 - bladeWidth + 2} 177 L${150 - bladeWidth} 49Z" fill="${steel}" stroke="${outline}"/>
      <path d="M150 ${swordTip + 1}V177H${150 - bladeWidth + 2}L${150 - bladeWidth} 49Z" fill="#e5f0f2" opacity=".23"/>
      <path d="M150 ${swordTip + 2}L${150 + bladeWidth} 49l-2 127" fill="none" stroke="#e7f1ee" stroke-width="1"/>${fuller}${etch}
      ${tier >= 1 ? `<path d="M${150 - bladeWidth} 151l3-6m${2 * bladeWidth - 3} 6l-3-6" stroke="${gold}" stroke-width="2"/>` : ""}
      <path d="M${113 - tier * 2} 181 Q126 174 150 179 Q174 174 ${187 + tier * 2} 181 L${185 + tier * 2} 189 Q169 183 150 186 Q131 183 ${115 - tier * 2} 189Z" fill="${tier > 1 ? gold : steel}" stroke="${outline}"/>
      ${collar(142, 178, 16, 12)}${jewel}${grip(144, 191, 45)}${collar(141, 234, 18, 5)}
      <path d="M142 241l8-5 8 5-2 10-6 4-6-4z" fill="${tier > 1 ? gold : steel}" stroke="${outline}"/>${rivet(150, 245, 3)}`,
    spear: `<rect x="146" y="89" width="8" height="185" rx="2" fill="${wood}" stroke="${outline}"/>
      <path d="M150 ${spearTip}L${164 + tier} 69 156 98H144L${136 - tier} 69Z" fill="${steel}" stroke="${outline}"/>
      <path d="M150 ${spearTip + 1}V96L${136 - tier} 69Z" fill="#e6f4f4" opacity=".24"/>
      <path d="M150 ${spearTip + 8}V88" stroke="${tier > 2 ? accent : "#70858b"}" stroke-width="1.2"/>${tier >= 2 ? `<path d="M143 61l7 16 7-16M146 53l4 8 4-8" fill="none" stroke="${gold}"/>` : ""}
      ${collar(141, 93, 18, 9)}${tier >= 3 ? `<path d="M127 97l6-5 17 4 17-4 6 5-23 6z" fill="${gold}" stroke="${outline}"/>` : ""}
      ${grip(145, 171, 48, 10)}${collar(143, 169, 14, 5)}${collar(143, 218, 14, 5)}${collar(144, 263, 12, 7)}<path d="M146 270h8l-4 14z" fill="${steel}"/>`,
    axe: `<path d="M147 65 Q140 152 151 269L162 268Q152 161 158 65Z" fill="${wood}" stroke="${outline}"/>
      <path d="M150 62 Q177 66 ${axeEdgeX} ${axeEdgeY} Q${223 + tier * 2} 69 ${axeBottomX} ${axeBottomY} Q181 ${112 + tier * 1.5} 153 94Z" fill="${steel}" stroke="${outline}" stroke-width="1.2"/>
      <path d="M${axeEdgeX} ${axeEdgeY}Q${223 + tier * 2} 69 ${axeBottomX} ${axeBottomY}L${axeBottomX - 7} ${axeBottomY - 6}Q${216 + tier * 2} 71 ${axeEdgeX - 5} ${axeEdgeY + 7}Z" fill="#e0ecec"/>
      <path d="M155 72L193 57Q203 79 199 99L155 88Z" fill="#31434a" opacity=".45"/>
      ${tier >= 1 ? `<path d="M155 72L193 57Q203 79 199 99L155 88" fill="none" stroke="${tier > 1 ? gold : "#9caeb4"}" stroke-width="1.2"/>` : ""}
      ${tier >= 3 ? `<path d="M156 67l-29-5-8 9 34 11z" fill="${steel}" stroke="${outline}"/><path d="M178 73l7-4 6 14-8 5z" fill="none" stroke="${accent}"/>` : ""}
      ${collar(143, 62, 20, 34)}${rivet(153, 71)}${rivet(153, 87)}${grip(148, 207, 48, 13)}${collar(147, 254, 17, 7)}`,
    pickaxe: `<path d="M147 73H158L155 272H145Z" fill="${wood}" stroke="${outline}"/>
      <path d="M${pickLeft} ${96 + tier * 1.6}Q91 ${56 - tier} 149 60Q205 ${55 - tier} ${pickRight} ${89 + tier * 1.6}Q191 73 153 81Q102 71 ${pickLeft} ${96 + tier * 1.6}Z" fill="${steel}" stroke="${outline}" stroke-width="1.3"/>
      <path d="M${pickLeft + 1} ${95 + tier * 1.6}Q99 65 149 69Q204 61 ${pickRight - 1} ${89 + tier * 1.6}" fill="none" stroke="#d0e1e2" stroke-width="1.4"/>
      <path d="M71 95Q110 63 145 68M162 67q33-4 64 19" fill="none" stroke="#25333b" stroke-width="2"/>
      ${collar(139, 58, 23, 28)}${rivet(150, 66)}${rivet(150, 78)}${tier >= 2 ? `<path d="M140 61l9-5 12 5v21l-11 5-10-5z" fill="none" stroke="${gold}" stroke-width="2"/>` : ""}
      ${tier >= 3 ? `<path d="M174 69l8-2m4 4 8-2m4 5 8-2" stroke="${accent}" stroke-width="1.4"/>` : ""}
      ${grip(145, 202, 52, 11)}${collar(143, 254, 15, 7)}`,
    scythe: `<path d="M166 272Q155 181 151 71L141 70Q143 183 155 273Z" fill="${wood}" stroke="${outline}"/>
      <path d="M149 61Q77 ${36 - tier * 1.8} ${scytheTip} ${scytheDrop}Q79 81 146 79L164 76 162 63Z" fill="${steel}" stroke="${outline}" stroke-width="1.2"/>
      <path d="M${scytheTip + 1} ${scytheDrop - 1}Q80 75 145 73" fill="none" stroke="#e1ecea" stroke-width="2"/>
      <path d="M147 63Q88 43 47 123" fill="none" stroke="#43565b" stroke-width="2.5"/>
      ${tier >= 2 ? `<path d="M135 63Q100 58 79 77" fill="none" stroke="${gold}" stroke-width="1.2"/>` : ""}
      ${collar(138, 62, 26, 20)}${rivet(146, 69)}${rivet(157, 75)}${tier >= 3 ? `<path d="M145 64l6 8-6 8-5-8z" fill="${accent}"/>` : ""}
      <path d="M157 177l26-7 3 8-27 8" fill="${wood}" stroke="${outline}"/>${grip(153, 217, 43, 12)}${collar(152, 260, 16, 6)}`,
  };
  const scratches =
    tier < 2
      ? `<path d="M145 59l4-3m-4 9 3-2m5 63 3-5m-8 21 4-4" stroke="#293c45" stroke-width=".7" opacity=".5"/>`
      : "";
  const runes =
    tier >= 4
      ? `<path d="M150 122l3 4-3 4-3-4zM150 137l3 4-3 4-3-4z" fill="${accent}" opacity=".8"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img" aria-label="${type} +${level} · ${WEAPON_GRADES[tier]}" class="weapon-art" style="--weapon-accent:${accent}">
    <defs>
      <linearGradient id="${id}-steel">${metalStops.map((color, i) => `<stop offset="${[0, 0.27, 0.47, 0.5, 0.78, 1][i]}" stop-color="${color}"/>`).join("")}</linearGradient>
      <linearGradient id="${id}-gold" x2=".8" y2="1"><stop stop-color="#f6e4b3"/><stop offset=".35" stop-color="#b99452"/><stop offset=".65" stop-color="#e5c785"/><stop offset="1" stop-color="#674c2b"/></linearGradient>
      <linearGradient id="${id}-wood"><stop stop-color="#291e18"/><stop offset=".35" stop-color="#856044"/><stop offset=".6" stop-color="#59402e"/><stop offset="1" stop-color="#221e1b"/></linearGradient>
      <linearGradient id="${id}-leather"><stop stop-color="#171d20"/><stop offset=".45" stop-color="${tier >= 3 ? "#51403f" : "#654536"}"/><stop offset="1" stop-color="#201e1d"/></linearGradient>
      <radialGradient id="${id}-aura"><stop stop-color="${accent}" stop-opacity="${tier > 2 ? ".16" : ".05"}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="150" cy="156" rx="128" ry="135" fill="${paint("aura")}"/>
    ${tier === 5 ? `<circle cx="150" cy="151" r="116" fill="none" stroke="${accent}" opacity=".2" stroke-width=".6"/><path d="M150 29v9m0 227v9M29 151h9m227 0h9" stroke="${accent}" opacity=".5"/>` : ""}
    <g transform="rotate(${type === "scythe" ? 20 : 32} 150 150)" style="filter:drop-shadow(6px 9px 4px #0009)">${shapes[type] || shapes.pickaxe}${["sword", "spear"].includes(type) ? scratches + runes : ""}</g>
    ${tier === 5 ? `<g fill="#f6e6b6"><path d="M83 74l1-5 1 5 5 1-5 1-1 5-1-5-5-1z"/><circle cx="221" cy="173" r="1"/><circle cx="83" cy="215" r="1.2"/></g>` : ""}
  </svg>`;
}
