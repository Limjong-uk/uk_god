const $ = (id) => document.getElementById(id),
  canvas = $("flow"),
  ctx = canvas.getContext("2d"),
  over = $("motion"),
  ink = over.getContext("2d"),
  stage = $("stage");
const cache = new Map(),
  fmt = (x, n = 3) => x.toFixed(n);
async function unpack(key) {
  if (!cache.has(key))
    cache.set(
      key,
      (async () => {
        const res = await fetch("results/" + key + ".txt");
        if (!res.ok) throw Error(key);
        const bytes = Uint8Array.from(atob(await res.text()), (s) =>
          s.charCodeAt(0),
        );
        return new Response(
          new Blob([bytes])
            .stream()
            .pipeThrough(new DecompressionStream("deflate")),
        ).json();
      })().catch((e) => {
        cache.delete(key);
        throw e;
      }),
    );
  return cache.get(key);
}
let cases,
  active,
  grid,
  field,
  history,
  seq = 0,
  mode = 0,
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  zoom = 1,
  cx = 0.5,
  cy = 0,
  W,
  H,
  S,
  x0,
  y0,
  buffer,
  paths = [],
  pin,
  drag;
// Rotate about mid-chord only for display. Probe and VTK stay in airfoil coordinates.
let cosA = 1,
  sinA = 0;
function point(x, y) {
  return [
    x0 + S * (0.5 + (x - 0.5) * cosA + y * sinA),
    y0 - S * (y * cosA - (x - 0.5) * sinA),
  ];
}
function world(x, y) {
  const dx = (x - x0) / S - 0.5,
    dy = (y0 - y) / S;
  return [0.5 + dx * cosA - dy * sinA, dx * sinA + dy * cosA];
}
const M = 121,
  colors = [
    [
      "#101b42",
      "#21478d",
      "#138cb8",
      "#24c3bf",
      "#c2e883",
      "#ffba54",
      "#ef5247",
    ],
    [
      "#24206d",
      "#254cad",
      "#127ec6",
      "#1bbac8",
      "#a3e8d8",
      "#ffd876",
      "#e75537",
    ],
  ];
function palette(stops) {
  const rgb = stops.map((s) =>
    [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
  );
  return Array.from({ length: 256 }, (_, i) => {
    const t = (i / 255) * (rgb.length - 1),
      j = Math.min(rgb.length - 2, Math.floor(t));
    return rgb[j].map((x, k) => x + (t - j) * (rgb[j + 1][k] - x));
  });
}
function raster() {
  const angle = $("levelFlow").checked ? (active.a * Math.PI) / 180 : 0;
  cosA = Math.cos(angle);
  sinA = Math.sin(angle);
  const xs = [],
    ys = [];
  for (let i = 0; i < grid[0].length; i++)
    [xs[i], ys[i]] = point(grid[0][i], grid[1][i]);
  buffer = Array.from({ length: 3 }, () => new Float32Array(W * H).fill(NaN));
  function tri(i, j, k) {
    const x = xs[i],
      y = ys[i],
      a = xs[j] - x,
      b = ys[j] - y,
      c = xs[k] - x,
      d = ys[k] - y,
      det = a * d - b * c;
    const l = Math.max(0, Math.ceil(Math.min(x, xs[j], xs[k]))),
      r = Math.min(W - 1, Math.max(x, xs[j], xs[k]));
    const top = Math.max(0, Math.ceil(Math.min(y, ys[j], ys[k]))),
      bot = Math.min(H - 1, Math.max(y, ys[j], ys[k]));
    for (let Y = top; Y <= bot; Y++)
      for (let X = l; X <= r; X++) {
        const p = ((X - x) * d - (Y - y) * c) / det,
          q = ((Y - y) * a - (X - x) * b) / det;
        if (p >= -1e-6 && q >= -1e-6 && p + q <= 1.000001)
          for (let f = 0; f < 3; f++)
            buffer[f][Y * W + X] =
              field[f][i] * (1 - p - q) + field[f][j] * p + field[f][k] * q;
      }
  }
  for (let i = 0; i < xs.length - M; i++) {
    const j = i % M === M - 1 ? i + 1 - M : i + 1;
    tri(i, j, j + M);
    tri(i, j + M, i + M);
  }
  const im = ctx.createImageData(W, H),
    rgb = palette(colors[mode === 1 ? 1 : 0]),
    hi = Math.ceil((active.U * 1.6) / 10) * 10;
  for (let i = 0; i < W * H; i++) {
    const v =
      mode === 1
        ? (buffer[2][i] + 2) / 3
        : Math.hypot(buffer[0][i], buffer[1][i]) / hi;
    const col = isNaN(v)
      ? [241, 246, 252]
      : mode === 2
        ? [14, 40, 64]
        : rgb[Math.min(255, Math.max(0, Math.round(v * 255)))];
    const o = i * 4;
    im.data[o] = col[0];
    im.data[o + 1] = col[1];
    im.data[o + 2] = col[2];
    im.data[o + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  if (mode === 2) {
    ctx.beginPath();
    for (let i = 0; i < xs.length; i++) {
      const j = i % M === M - 1 ? i + 1 - M : i + 1;
      ctx.moveTo(xs[i], ys[i]);
      ctx.lineTo(xs[j], ys[j]);
      if (i + M < xs.length) {
        ctx.moveTo(xs[i], ys[i]);
        ctx.lineTo(xs[i + M], ys[i + M]);
      }
    }
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = "#69cced88";
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < M; i++) ctx.lineTo(xs[i], ys[i]);
  ctx.closePath();
  ctx.fillStyle = "#f5f8ff";
  ctx.fill();
  ctx.strokeStyle = "#122443";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  $("legend").hidden = mode === 2;
  $("scale").style.background =
    "linear-gradient(90deg," + colors[mode === 1 ? 1 : 0].join() + ")";
  $("ticks").innerHTML = (
    mode === 1 ? ["≤−2", "−1", "0", "≥1 Cp"] : [0, hi / 2, "≥" + hi + " m/s"]
  )
    .map((t) => "<span>" + t + "</span>")
    .join("");
}
function buildPaths() {
  paths = [];
  const seeds = Array.from({ length: 25 }, (_, j) => [0, ((j + 0.5) * H) / 25]);
  // At high incidence, part of the flow enters through the lower screen edge.
  if (!$("levelFlow").checked && active.a !== 0) {
    const pitch = H / 25 / Math.abs(Math.tan((active.a * Math.PI) / 180));
    for (let x = pitch / 2; x < W; x += pitch)
      seeds.push([x, active.a > 0 ? H - 1 : 0]);
  }
  for (let [x, y] of seeds) {
    const pts = [];
    for (let k = 0; k < W * 2; k++) {
      const X = Math.round(x),
        Y = Math.round(y);
      if (X < 0 || X >= W || Y < 0 || Y >= H) break;
      const i = Y * W + X,
        u = buffer[0][i] * cosA + buffer[1][i] * sinA,
        v = buffer[1][i] * cosA - buffer[0][i] * sinA;
      if (!Number.isFinite(u) || u < 0.02) break;
      pts.push([x, y]);
      x += (u * 2) / active.U;
      y -= (v * 2) / active.U;
    }
    if (pts.length > 5) paths.push(pts);
  }
}
let tick = 0,
  last = 0;
function draw() {
  ink.clearRect(0, 0, W, H);
  if ($("streams").checked && mode !== 2) {
    ink.lineWidth = 1;
    ink.strokeStyle = "#ffffff55";
    paths.forEach((p, k) => {
      ink.beginPath();
      for (const [x, y] of p) ink.lineTo(x, y);
      ink.stroke();
      ink.fillStyle = "#ffffffd9";
      for (let i = Math.floor((tick + k * 33) % 78); i < p.length; i += 78) {
        ink.beginPath();
        ink.arc(...p[i], 1.7, 0, 7);
        ink.fill();
      }
    });
  }
  if (pin) probe(...point(...pin));
}
function loop(now) {
  if (playing && now - last > 31) {
    tick += Math.min(60, now - last) * 0.042;
    last = now;
    if (buffer) draw();
  }
  requestAnimationFrame(loop);
}
function render() {
  if (!field || !stage.clientWidth) return;
  W = canvas.width = over.width = Math.round(stage.clientWidth * 1.35);
  H = canvas.height = over.height = Math.round(stage.clientHeight * 1.35);
  S = Math.min(0.72 * W, 1.85 * H) * zoom;
  x0 = W / 2 - cx * S;
  y0 = H / 2 + cy * S;
  raster();
  buildPaths();
  draw();
}
function probe(x, y) {
  const i = Math.round(y) * W + Math.round(x),
    tip = $("tip");
  if (x < 0 || x >= W || y < 0 || y >= H || !isFinite(buffer[0][i])) {
    tip.hidden = true;
    return;
  }
  const [a, b] = world(x, y);
  tip.textContent =
    "x/c " +
    fmt(a) +
    "  y/c " +
    fmt(b) +
    "\n" +
    fmt(Math.hypot(buffer[0][i], buffer[1][i]), 1) +
    " m/s   Cp " +
    fmt(buffer[2][i]);
  tip.style.left =
    Math.max(0, Math.min(stage.clientWidth - 197, x / 1.35 + 12)) + "px";
  tip.style.top = Math.max(0, y / 1.35 - 68) + "px";
  tip.hidden = false;
  if (pin) {
    ink.strokeStyle = "white";
    ink.beginPath();
    ink.arc(x, y, 6, 0, 7);
    ink.stroke();
  }
}
function clearPin() {
  pin = null;
  $("tip").hidden = true;
}
function resetView() {
  zoom = 1;
  cx = 0.5;
  cy = 0;
  clearPin();
  render();
}
function scale(z) {
  zoom = Math.min(7, Math.max(1, z));
  if (zoom === 1) return resetView();
  render();
}
$("plus").onclick = () => scale(zoom * 1.5);
$("minus").onclick = () => scale(zoom / 1.5);
$("home").onclick = resetView;
stage.onwheel = (e) => {
  e.preventDefault();
  scale(zoom * (e.deltaY > 0 ? 0.8 : 1.25));
};
const pos = (e) => [e.offsetX * 1.35, e.offsetY * 1.35];
over.onpointerdown = (e) => {
  over.setPointerCapture(e.pointerId);
  drag = [...pos(e), cx, cy];
};
over.onpointermove = (e) => {
  if (!buffer) return;
  if (!drag) {
    if (!pin) probe(...pos(e));
    return;
  }
  let [x, y] = pos(e),
    [u, v, a, b] = drag;
  if (Math.hypot(x - u, y - v) > 5) {
    clearPin();
    cx = Math.min(1.2, Math.max(-0.2, a - (x - u) / S));
    cy = Math.min(0.5, Math.max(-0.5, b + (y - v) / S));
    render();
  }
};
over.onpointerup = (e) => {
  if (!drag) return;
  const [x, y] = pos(e);
  if (Math.hypot(x - drag[0], y - drag[1]) < 6) {
    if (pin) clearPin();
    else pin = world(x, y);
    draw();
  }
  drag = null;
};
over.onpointercancel = () => (drag = null);
over.onpointerleave = () => {
  if (!pin) clearPin();
};
function plot(target, lines, invert = false, selected = null) {
  const pts = lines.flatMap((l) => l[1]),
    xx = pts.map((p) => p[0]),
    yy = pts.map((p) => p[1]);
  const lo = Math.min(...xx),
    hi = Math.max(...xx),
    low = Math.min(...yy),
    high = Math.max(...yy),
    span = high - low || 1;
  const X = (x) => 62 + (415 * (x - lo)) / (hi - lo || 1),
    Y = (y) =>
      invert ? 32 + (153 * (y - low)) / span : 185 - (153 * (y - low)) / span;
  let out =
    '<svg viewBox="0 0 500 220" role="img" aria-label="' + target + '">';
  for (let i = 0; i <= 4; i++) {
    const x = lo + (i * (hi - lo)) / 4,
      y = low + (i * span) / 4;
    out +=
      '<path stroke="#dfebf4" d="M62 ' +
      Y(y) +
      'H477"/><text x="54" y="' +
      (Y(y) + 4) +
      '" text-anchor="end">' +
      Number(y.toFixed(span < 0.01 ? 5 : 3)) +
      '</text><text x="' +
      X(x) +
      '" y="207" text-anchor="middle">' +
      Number(x.toFixed(2)) +
      "</text>";
  }
  lines.forEach(([name, data, col], k) => {
    out +=
      '<text x="' +
      (62 + k * 153) +
      '" y="13" style="fill:' +
      col +
      '">● ' +
      name +
      '</text><polyline fill="none" stroke="' +
      col +
      '" stroke-width="2.4" points="' +
      data.map(([x, y]) => X(x) + "," + Y(y)).join(" ") +
      '"/>';
    if (selected)
      for (const [x, y] of data)
        out +=
          '<circle cx="' +
          X(x) +
          '" cy="' +
          Y(y) +
          '" r="' +
          (name === selected[0] && x === selected[1] ? 6 : 3.4) +
          '" fill="' +
          col +
          '" stroke="white"><title>' +
          x +
          "° · " +
          fmt(y, 5) +
          "</title></circle>";
  });
  $(target).innerHTML = out + "</svg>";
}
const blue = "#1766da",
  red = "#e46637";
function polar() {
  const key = $("metric").value;
  plot(
    "polar",
    ["b", "c"].map((s, i) => [
      s.toUpperCase() + " · α (°)",
      cases
        .filter((r) => r.s === s && r.n === 60 && r.M === 0.15)
        .map((r) => [r.a, r[key]]),
      i ? red : blue,
    ]),
    false,
    [active.s.toUpperCase() + " · α (°)", active.M === 0.15 ? active.a : null],
  );
}
function charts() {
  const p = grid[0].slice(0, M).map((x, i) => [x, field[2][i]]);
  plot(
    "cpPlot",
    [
      ["윗면 · x/c", p.slice(0, 61), blue],
      ["아랫면 · x/c", p.slice(60), red],
    ],
    true,
  );
  polar();
  $("historyPlots").innerHTML = '<div id="res"></div><div id="lift"></div>';
  plot("res", [
    ["log₁₀ RMS ρ · 반복", history.map((r) => r.slice(0, 2)), blue],
  ]);
  plot("lift", [["CL · 반복", history.map((r) => [r[0], r[2]]), red]]);
}
function ui() {
  const r = active;
  $("speed").textContent = fmt(r.U, 2) + " m/s";
  $("mach").textContent = fmt(r.M, 2);
  $("wind").value = fmt(r.M, 2).slice(1);
  $("angle").textContent = r.a + "°";
  $("profile").textContent =
    "737" +
    r.s.toUpperCase() +
    "　·　중간 단면　·　두께비 " +
    (r.s === "b" ? "12.55%" : "10.00%");
  $("label").textContent =
    "B737" + r.s.toUpperCase() + "　/　α " + r.a + "°　/　M " + fmt(r.M, 2);
  $("units").textContent = [
    "속도 크기 · m/s",
    "압력계수 · Cp",
    "O형 · " + r.cells + " 셀",
  ][mode];
  $("metrics").innerHTML = [
    ["양력계수　CL", fmt(r.cl, 4)],
    ["항력계수　CD", fmt(r.cd, 5)],
    ["양항비　L/D", fmt(r.ld, 2)],
    ["반복 " + r.it + "회", r.res <= -9 ? "잔차 기준 충족" : "잔차 기준 미달"],
  ]
    .map(([t, v]) => "<div>" + t + "<b>" + v + "</b></div>")
    .join("");
  $("quality").textContent =
    "밀도 잔차 log₁₀ RMS " +
    fmt(r.res, 2) +
    " (목표 −9) · 최근 100회 범위 ΔCL " +
    fmt(r.dcl, 6) +
    " / ΔCD " +
    fmt(r.dcd, 6) +
    " · 추정 최대 y⁺ " +
    fmt(r.yp, 2) +
    (r.res <= -9 ? " · 잔차 기준 충족" : " · 수렴 전 탐색값");
  const angles = cases.filter((x) => x.s === r.s && x.M === 0.15 && x.n === 60);
  $("aoaNote").hidden = r.a < 10;
  $("alpha").setAttribute("aria-valuetext", r.a + "도");
  $("alpha").max = angles.length - 1;
  $("alpha").value = angles.findIndex((x) => x.a === r.a);
  $("alpha").oninput = (e) => choose(angles[+e.target.value]);
  $("angles").replaceChildren(
    ...angles.map((x) => btn(x.a + "°", () => choose(x), x.a === r.a)),
  );
  $("sections").replaceChildren(
    ...["b", "c"].map((s) =>
      btn(
        "737" + s.toUpperCase(),
        () => choose(find(s, r.a) || find(s, 2)),
        s === r.s,
      ),
    ),
  );
  $("metric").onchange = polar;
  Array.from($("mode").children).forEach((el, i) => {
    el.setAttribute("aria-pressed", i === mode);
    el.onclick = () => {
      mode = i;
      ui();
      render();
    };
  });
  $("play").textContent = playing ? "Ⅱ　일시정지" : "▶　재생";
  $("play").disabled = mode === 2 || !$("streams").checked;
}
function btn(text, fn, pressed) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  if (pressed != null) b.setAttribute("aria-pressed", pressed);
  return b;
}
const find = (s, a, m = 0.15) =>
  cases.find((x) => x.n === 60 && x.s === s && x.a === a && x.M === m);
async function choose(r) {
  const id = ++seq;
  try {
    const [[x, y], [u, v, p, h]] = await Promise.all([
      unpack(r.s),
      unpack(r.case),
    ]);
    if (seq !== id) return;
    grid = [x, y].map((arr) => arr.map((t) => t / 1e7));
    field = [u, v, p].map((arr, i) =>
      arr.map((t) => t / (i === 2 ? 1000 : 100)),
    );
    if (!pin) $("tip").hidden = true;
    history = h;
    active = r;
    $("load").hidden = true;
    $("lab").hidden = false;
    ui();
    charts();
    render();
  } catch (e) {
    fail(e);
  }
}
function fail(e) {
  $("load").hidden = false;
  $("load").textContent =
    "계산 자료를 불러오지 못했습니다. 최신 브라우저로 새로고침해 주세요.";
  console.error(e);
}
$("wind").onchange = (e) => choose(find("b", 2, +e.target.value));
$("play").onclick = () => {
  playing = !playing;
  ui();
  draw();
};
$("levelFlow").onchange = resetView;
$("streams").onchange = () => {
  ui();
  draw();
};
$("reset").onclick = () => {
  mode = 0;
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("levelFlow").checked = true;
  $("streams").checked = true;
  $("metric").value = "cl";
  resetView();
  choose(find("b", 2));
};
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("csv").onclick = () =>
  download(
    new Blob(
      [
        Object.keys(cases[0]).join(",") +
          "\n" +
          cases.map((r) => Object.values(r).join(",")).join("\n"),
      ],
      { type: "text/csv" },
    ),
    "737-sweep.csv",
  );
$("vtk").onclick = () => {
  const count = grid[0].length,
    rows = count / M,
    lines = [
      "# vtk DataFile Version 3.0",
      active.case,
      "ASCII",
      "DATASET STRUCTURED_GRID",
      "DIMENSIONS " + (M + 1) + " " + rows + " 1",
      "POINTS " + (M + 1) * rows + " float",
    ];
  function add(fn) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i <= M; i++) lines.push(fn(j * M + (i % M)));
  }
  add((i) => grid[0][i] + " " + grid[1][i] + " 0");
  lines.push("POINT_DATA " + (M + 1) * rows, "VECTORS velocity float");
  add((i) => field[0][i] + " " + field[1][i] + " 0");
  lines.push("SCALARS Cp float 1", "LOOKUP_TABLE default");
  add((i) => field[2][i]);
  download(new Blob([lines.join("\n") + "\n"]), active.case + ".vtk");
};
$("png").onclick = () => {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H + 48;
  const g = c.getContext("2d");
  g.drawImage(canvas, 0, 0);
  g.drawImage(over, 0, 0);
  g.fillStyle = "#081c32";
  g.fillRect(0, H, W, 48);
  g.fillStyle = "white";
  g.font = "15px system-ui";
  g.fillText(
    $("label").textContent + " · " + $("units").textContent + " · 탐색값",
    12,
    H + 30,
    W - 20,
  );
  c.toBlob((b) => download(b, active.case + ".png"));
};
async function start() {
  cases = await (await fetch("results/index.json?aoa=22")).json();
  await choose(find("b", 2));
  new ResizeObserver(render).observe(stage);
  requestAnimationFrame(loop);
}
start().catch(fail);
