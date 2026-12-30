import { TIER_NAMES } from "./config.js?v=121";
let serial = 0;
export const WEAPON_GRADES = [
  "기초 금속",
  "강철 가공",
  "접쇠 강철",
  "왕실 미스릴",
  "용혈 흑강",
  "태양의 유산",
];
export function weaponGrade(level) {
  return Math.min(5, Math.floor(Math.max(0, level) / 5));
}
export function weaponColor(level) {
  return "#cf8962 #ff996b #e8b454 #aeb7ba #c5cdd2 #dbeafe #a7c7e1 #97accd #c0d2ec #edffff #ff493a #ffe54c #86f8ff #a468ff #fff0a2 #ff6541 #74daff #c895ff #47ffda #ffa939 #fff4ad #e276ff #ff9859 #fff6cf #71edff #ffdc77 #bd81ff #ff375d #efffff #77baff #ffea96".split(
    " ",
  )[level];
}
// Profiles are drawn from the socket outward, then mirrored across the haft.
const profiles = [
  "",
  "M0 -6H13V6H0Z",
  "M0 -9L17 -5V4L0 9Z",
  "M0 0L18 -12L14 0L18 12Z",
  "M0 -10L24 -6L17 0L24 6L0 10Z",
  "M0 5Q24 0 31 -24L20 4L0 11Z",
  "M0 -7H15L22 -17L27 -5L15 9H0Z",
  "M0 4Q33 5 30 -27Q44 7 0 12Z",
  "M0 8L30 13L24 0L32 -13L18 -8L14 0L0 -8Z",
  "M0 9L20 -4L34 -34L29 -4L14 9Z",
  "M0 9Q30 12 36 -18Q23 -6 28 -44Q18 -27 17 -11L12 -21Z",
  "M0 7L38 -15L24 -16L42 -49L9 -13L22 -12Z",
  "M0 7L25 4L44 -30L25 -19L20 -53L11 -12Z",
  "M0 5Q44 24 42 -34L28 -9Q19 -4 24 -40L5 -7Z",
  "M0 13L46 -9L43 -21L28 -14L25 -34L17 -12L0 -19Z",
  "M0 9L32 5L26 -5L46 -16L30 -18L41 -48L15 -25L19 -16Z",
  "M0 6Q33 11 50 -12L33 -8L54 -31L32 -21L48 -51Q18 -32 0 6Z",
  "M0 6Q54 21 47 -36Q35 1 13 -7L27 -33L9 -19Z",
  "M0 10Q52 -9 32 -57Q34 -29 17 -21Q2 -15 18 -2Z",
  "M0 12L49 -9L48 -33L33 -17L24 -50L13 -18L0 -27Z",
  "M0 10L56 -24L34 -20L29 -63L14 -25L4 -30Z",
  "M0 10L49 -2L26 -6L51 -47L8 -19L32 -18Z",
  "M0 12L65 -17L38 -18L53 -49L27 -30L23 -68L9 -12Z",
  "M0 12Q49 8 58 -30L37 -16L43 -56L20 -29L14 -61L9 -12Z",
  "M0 4C49 -57 74 26 31 14C10 9 12 -20 0 -6L0 4M18 -2C43 16 55 -8 37 -11Q27 -12 18 -2Z",
  "M0 16L64 -12L43 -15L61 -40L33 -29L40 -72L19 -39L11 -64L5 -19Z",
  "M0 14L52 -3L26 -14L51 -60L12 -30Z",
  "M0 9L66 0L32 -18L55 -47L19 -31L9 -73Z",
  "M0 10Q58 8 67 -48L39 -22L48 -70L15 -26Z",
  "M0 12L63 -31L29 -23L24 -75L10 -31Z",
  "M0 17L72 -4L50 -16L67 -46L32 -27L38 -76L15 -40L9 -69Z",
];
function evolution(type, n, c, metal, trim) {
  if (!n) return ["", ""];
  const [x, y, scale] = {
    sword: [150, 182, 1],
    spear: [150, 98, 0.8],
    axe: [153, 80, 0.79],
    pickaxe: [151, 72, 0.71],
    scythe: [150, 72, 0.76],
  }[type];
  const sides = (fn) => [1, -1].map(fn).join("");
  const repeat = (k, fn) => Array.from({ length: k }, (_, i) => fn(i)).join("");
  const gem = (x, y, r) =>
    `<g transform="translate(${x} ${y}) scale(${r})"><path d="M0 -1.5L1 0 0 1.5 -1 0Z" fill="${c}" stroke="#ffeabc" stroke-width=".12"/><path d="M0 -1.4V.2L-.87 0Z" fill="white" opacity=".8"/><path d="M0 .2L.95 0 0 1.4Z" fill="#111333" opacity=".6"/></g>`;
  const alloy = n < 6 ? metal : trim;
  const wings = sides(
    (s) =>
      `<g transform="scale(${s} 1)"><path d="${profiles[n]}" fill="${alloy}" fill-rule="evenodd" stroke="#151222" stroke-width="2"/><path d="${profiles[n]}" transform="scale(.85 .79)" fill="#192132" fill-rule="evenodd" stroke="${c}" stroke-width="1.4"/><path d="${profiles[n]}" transform="scale(.69 .52)" fill="${metal}" fill-rule="evenodd"/>${n > 9 ? gem(14, -6, 3) : ""}</g>`,
  );
  const hilt = `<g transform="translate(${x} ${y}) scale(${scale})">${wings}${n >= 6 ? `<path d="M0 -20L13 -4L9 11L0 21L-9 11L-13 -4Z" fill="#161b2d" stroke="${trim}" stroke-width="3"/>${gem(0, 0, 7)}` : gem(0, 0, 3)}</g>`;
  const orbit = (r, a, tilt) =>
    `<g transform="rotate(${tilt} 150 150)"><ellipse cx="150" cy="150" rx="${r}" ry="${a}" fill="none" stroke="${c}" stroke-width="1.3" opacity=".7"/>${gem(150 + r, 150, 4)}${gem(150 - r, 150, 4)}</g>`;
  let sky = "";
  if (n >= 10) {
    const motifs = [
      "M0 0Q-22 -19 2 -45Q-4 -23 9 -21L14 -31Q19 -10 0 0",
      "M0 0L17 -29L6 -27L18 -53L-9 -19L2 -21Z",
      "M0 0V-35M-10 -25L0 -17L10 -25M-8 -34L0 -26L8 -34",
      "M0 0Q-27 -24 10 -49Q-8 -19 13 -15Z",
      "M-4 0V-16H-13V-22H-4V-34H4V-22H13V-16H4V0Z",
      "M0 0L-15 -43L6 -30L13 -40L10 -13Z",
      "M0 0Q-17 -25 11 -42Q18 -16 0 0",
      "M0 0L-3 -15L-14 -19L-3 -22L0 -37L3 -22L14 -19L3 -15Z",
      "M0 0C-27 -17 9 -24 6 -44C30 -7 0 -17 0 0",
      "M0 0L-14 -32L-5 -24L0 -47L5 -24L14 -32Z",
      "M0 0L-9 -16L0 -38L9 -16Z",
      "M-12 -2L8 -38L13 -29L-4 -2Z",
      "M0 0L-7 -20L0 -59L7 -20Z",
      "M0 0Q-20 -19 0 -42Q20 -19 0 0M0 -8L5 -21L0 -31L-5 -21Z",
      "M0 -2C-35 -48 35 -48 0 -2C-35 37 35 37 0 -2",
      "M0 0L-5 -24L-18 -26L-5 -30L0 -54L5 -30L18 -26L5 -24Z",
    ];
    const count = [
      7, 5, 6, 9, 4, 8, 10, 11, 5, 6, 12, 8, 16, 10, 4, 12, 7, 11, 8, 16, 20,
    ][n - 10];
    sky = repeat(
      count,
      (i) =>
        `<path d="${motifs[n > 25 ? [11, 0, 4, 7, 15][n - 26] : n - 10]}" transform="rotate(${(i * 360) / count + n * 7} 150 150) translate(150 ${n === 24 ? 55 : 65 + (i % 3) * 6}) scale(${i % 2 ? 0.72 : 1})" fill="${[12, 24].includes(n) ? "none" : c}" fill-rule="evenodd" fill-opacity=".23" stroke="${c}" stroke-opacity=".75" stroke-width="1.5"/>`,
    );
    if ([13, 14, 17, 19, 20, 21, 23, 25].includes(n))
      sky += orbit(108, n === 17 ? 37 : 108, 25);
    if (n >= 21) sky += orbit(132, 43, -36) + orbit(124, 32, 55);
    if (n >= 26) sky += orbit(116, 62, n * 31) + orbit(96, 96, 0);
    if (n === 25 || n === 30)
      sky +=
        orbit(129, 129, 0) +
        repeat(
          60,
          (i) =>
            `<path transform="rotate(${6 * i} 150 150)" d="M150 22v${i % 5 ? 4 : 12}" stroke="#fff6c4"/>`,
        );
  }
  const wrap =
    type === "sword"
      ? ""
      : `<g transform="translate(150 142) rotate(${type === "scythe" ? -4 : 1})">${repeat(Math.floor(n / 3), (i) => `<path d="M-6 ${i * 7 - 35}l6 4 6-4v4l-6 4-6-4Z" fill="${i % 2 ? c : trim}"/>`)}</g>`;
  const spine =
    type === "sword" && n >= 8
      ? sides(
          (s) =>
            `<g transform="translate(150 175) scale(${s} 1)"><path d="M3 0L9 -${n * 4}L13 -39L${12 + n * 0.64} -${n * 3}L16 -12L8 0Z" fill="${metal}" stroke="${c}" stroke-width="1"/><path d="M5 0L10 -${n * 3.4}L11 -15Z" fill="#122034"/>${repeat(Math.floor(n / 6), (i) => gem(8, -15 - i * 12, 2))}</g>`,
        )
      : "";
  return [sky, wrap + spine + hilt];
}
// Each instance gets its own paint servers, including thumbnails of identical weapons.
export function renderWeaponSvg(type, level = 0) {
  const tier = weaponGrade(level),
    id = `w${++serial}`,
    accent = weaponColor(level);
  const paint = (key) => `url(#${id}-${key})`;
  const steel = paint(level === 8 ? "damascus" : "steel"),
    gold = paint("gold"),
    wood = paint("wood"),
    leather = paint("leather");
  const outline = "#171e22";
  // Individual materials through +9, then one palette per five levels.
  const metalStops = [
    ["#39221a", "#86462a", "#c58354", "#603323", "#9c5733", "#36241c"],
    ["#622818", "#c96237", "#ffdab1", "#9f401f", "#ea8551", "#682a18"],
    ["#4c3418", "#ac762b", "#ffe2a0", "#825323", "#d39b43", "#503719"],
    ["#34393b", "#727b7e", "#b8bdbc", "#50595d", "#8a9295", "#293339"],
    ["#353f46", "#899599", "#d3dada", "#56646b", "#9fa9ac", "#314047"],
    ["#435660", "#a7bac4", "#ecf6ff", "#708997", "#b7c9d3", "#34464f"],
    ["#304258", "#829fb9", "#f7ffff", "#506980", "#acc8dc", "#26394a"],
    ["#151c2a", "#46546e", "#dcefff", "#24314b", "#7488a6", "#121e31"],
    ["#253250", "#859aba", "#f5fbff", "#425377", "#aec2e3", "#25304a"],
    ["#344662", "#c9e3ef", "#ffffff", "#57799b", "#e2f8ff", "#243c5b"],
    ["#274a55", "#87aeb6", "#d7e9e4", "#456b79", "#8cadb4", "#233a46"],
    ["#57556e", "#b1aec9", "#f1f1f8", "#7d7c99", "#bfcbd5", "#444b63"],
    ["#131e26", "#3d5967", "#9ab3bd", "#213943", "#526b75", "#131d25"],
    ["#67513a", "#cfb984", "#fff0ba", "#9b855a", "#e4d5ae", "#4a4235"],
  ][level < 10 ? level : 10 + (tier - 2)];
  const [sky, detail] = evolution(type, level, accent, steel, gold);
  const swordTip = 35 - level * 0.83;
  const spearTip = 30 - level * 0.82;
  const pickLeft = 78 - level * 0.8,
    pickRight = 223 + level * 0.8;
  const scytheTip = 49 - level,
    scytheDrop = 142 + level;
  const axeEdgeX = 204 + level * 0.6,
    axeEdgeY = 40 - tier * 1.6;
  const axeBottomX = 217 + tier * 2,
    axeBottomY = 113 + level * 0.6;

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
  const bladeWidth = 8 + level * 0.36;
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img" aria-label="${type} +${level} · ${TIER_NAMES[level]}" class="weapon-art" style="--weapon-accent:${accent}">
    <defs>
      <linearGradient id="${id}-steel">${metalStops.map((color, i) => `<stop offset="${[0, 0.27, 0.47, 0.5, 0.78, 1][i]}" stop-color="${color}"/>`).join("")}</linearGradient>
      ${level === 8 ? `<pattern id="${id}-damascus" patternUnits="userSpaceOnUse" width="30" height="12" patternTransform="rotate(-24)">
        <rect width="30" height="12" fill="${paint("steel")}"/>
        <path d="M0 3 Q7 -1 15 3 T30 3 M0 8 Q7 4 15 8 T30 8" stroke="#142439" stroke-width="1.6" opacity=".65" fill="none"/>
        <path d="M0 5 Q7 1 15 5 T30 5" stroke="#f1fbff" opacity=".85" fill="none"/>
      </pattern>` : ""}
      <linearGradient id="${id}-gold" x2=".8" y2="1"><stop stop-color="#f6e4b3"/><stop offset=".35" stop-color="#b99452"/><stop offset=".65" stop-color="#e5c785"/><stop offset="1" stop-color="#674c2b"/></linearGradient>
      <linearGradient id="${id}-wood"><stop stop-color="#291e18"/><stop offset=".35" stop-color="#856044"/><stop offset=".6" stop-color="#59402e"/><stop offset="1" stop-color="#221e1b"/></linearGradient>
      <linearGradient id="${id}-leather"><stop stop-color="#171d20"/><stop offset=".45" stop-color="${tier >= 3 ? "#51403f" : "#654536"}"/><stop offset="1" stop-color="#201e1d"/></linearGradient>
      <radialGradient id="${id}-aura"><stop stop-color="${accent}" stop-opacity="${tier > 2 ? ".38" : ".10"}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="150" cy="156" rx="128" ry="135" fill="${paint("aura")}"/>
    ${sky}
    ${tier === 5 ? `<circle cx="150" cy="151" r="116" fill="none" stroke="${accent}" opacity=".2" stroke-width=".6"/><path d="M150 29v9m0 227v9M29 151h9m227 0h9" stroke="${accent}" opacity=".5"/>` : ""}
    <g transform="rotate(${type === "scythe" ? 20 : 32} 150 150)" style="filter:drop-shadow(3px 5px 3px #000b) drop-shadow(0 0 ${level >= 10 ? 4 : 0}px ${accent}66)">${shapes[type] || shapes.pickaxe}${["sword", "spear"].includes(type) ? scratches + runes : ""}${detail}</g>
    ${tier === 5 ? `<g fill="#f6e6b6"><path d="M83 74l1-5 1 5 5 1-5 1-1 5-1-5-5-1z"/><circle cx="221" cy="173" r="1"/><circle cx="83" cy="215" r="1.2"/></g>` : ""}
  </svg>`;
}
