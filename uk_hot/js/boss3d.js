let scene,
  camera,
  renderer,
  boss,
  player,
  warningsGroup,
  particles,
  observer,
  host;
let frame = 0,
  clock = 0,
  hitTime = 0,
  lastFrame = 0;
const joints = [],
  warningPool = [],
  effects = [];
const PALETTES = [
  0x76ab71, 0x849c56, 0x725a97, 0xd16e3e, 0x8bc9e2, 0x9272bd, 0xac534a,
  0xe49a56, 0xe2cca0, 0xa49adc,
];
const metal = (color, roughness = 0.48, metalness = 0.65, glow = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: glow,
    emissiveIntensity: 0.65,
  });
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function orb(parent, mat, x, y, z, sx, sy, sz, detail = 20) {
  const m = mesh(parent, new THREE.SphereGeometry(1, detail, 14), mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}
function link(parent, a, b, r1, r2, mat, sides = 10) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b),
    d = end.clone().sub(start);
  const m = mesh(
    parent,
    new THREE.CylinderGeometry(r2, r1, d.length(), sides),
    mat,
  );
  m.position.copy(start.add(end).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function spike(parent, a, b, r, mat) {
  return link(parent, a, b, r, 0.015, mat);
}
function plate(parent, mat, x, y, z, sx, sy, sz) {
  const m = mesh(parent, new THREE.DodecahedronGeometry(1, 0), mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}
function ring(parent, r, color, x, y, z) {
  const m = mesh(
    parent,
    new THREE.TorusGeometry(r, 0.025, 6, 64),
    metal(color, 0.35, 0.7, color),
    x,
    y,
    z,
  );
  return m;
}
function blade(parent, x, y, z, mat, scale = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.13, 0);
  shape.lineTo(-0.18, 1.5);
  shape.lineTo(0, 2);
  shape.lineTo(0.18, 1.5);
  shape.lineTo(0.13, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 1,
    steps: 1,
  });
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);
  mesh(g, geo, mat);
  link(g, [-0.38, 0, 0], [0.38, 0, 0], 0.055, 0.055, metal(0xb4a178));
  link(g, [0, -0.5, 0], [0, 0, 0], 0.07, 0.07, metal(0x39343b));
  return g;
}
function wing(parent, side, mat, bone, scale = 1) {
  const g = new THREE.Group();
  g.position.set(side * 0.5, 2.3, -0.25);
  g.scale.set(scale, scale, scale);
  parent.add(g);
  const coords = [
    [0, 0, 0],
    [side * 1.1, 1.5, -0.35],
    [side * 3, 1.15, -0.75],
    [side * 2, 0.1, -0.35],
    [side * 1.5, -0.65, 0.1],
    [side * 0.65, -0.2, 0.1],
  ];
  const verts = [];
  for (let i = 1; i < coords.length - 1; i++)
    verts.push(...coords[0], ...coords[i], ...coords[i + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  mesh(g, geo, mat);
  [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [0, 5],
  ].forEach(([a, b]) => link(g, coords[a], coords[b], 0.055, 0.025, bone));
  joints.push({ node: g, kind: "wing", side, base: 0 });
  return g;
}
function humanoid(id, small = false) {
  const g = new THREE.Group(),
    color = PALETTES[id - 1],
    armor = metal(id === 5 ? 0x68899c : id === 9 ? 0xd8c8a0 : 0x363c49),
    trim = metal(id === 5 ? 0xbdeafa : 0xb09b72),
    skin = metal(small ? 0x71835a : 0x554b64, 0.8, 0.1),
    dark = metal(0x20232f, 0.9, 0.05),
    glow = metal(color, 0.25, 0.5, color);
  // Articulated legs, layered greaves and grounded feet.
  [-1, 1].forEach((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.39, 1.1, 0);
    g.add(leg);
    link(leg, [0, 0, 0], [s * 0.09, -0.52, 0.08], 0.21, 0.16, dark);
    plate(leg, armor, s * 0.09, -0.5, 0.16, 0.25, 0.3, 0.23);
    link(
      leg,
      [s * 0.09, -0.54, 0.06],
      [s * 0.12, -0.98, 0.14],
      0.18,
      0.13,
      armor,
    );
    orb(leg, trim, s * 0.12, -0.93, 0.16, 0.18, 0.08, 0.17);
    plate(leg, armor, s * 0.12, -1.02, 0.32, 0.24, 0.13, 0.4);
    joints.push({ node: leg, kind: "leg", side: s, base: 0 });
  });
  orb(g, dark, 0, 1.43, 0, 0.55, 0.6, 0.36);
  plate(g, armor, 0, 1.77, 0.03, 0.66, 0.62, 0.4);
  plate(g, trim, 0, 1.95, 0.34, 0.48, 0.28, 0.1);
  plate(g, armor, 0, 1.69, 0.41, 0.39, 0.28, 0.08);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 3; i++) {
      const p = plate(
        g,
        armor,
        s * (0.37 + i * 0.06),
        1.15 - i * 0.18,
        0.06,
        0.26,
        0.23,
        0.38,
      );
      p.rotation.z = s * 0.15;
    }
    const arm = new THREE.Group();
    arm.position.set(s * 0.72, 2.04, 0);
    g.add(arm);
    orb(arm, dark, 0, 0, 0, 0.26, 0.27, 0.27);
    plate(arm, armor, 0, 0.06, 0, 0.42, 0.29, 0.42);
    plate(arm, trim, 0, 0.18, 0.04, 0.31, 0.08, 0.3);
    link(
      arm,
      [0, -0.12, 0],
      [s * 0.17, -0.63, 0.04],
      0.19,
      0.14,
      small ? skin : dark,
    );
    plate(arm, armor, s * 0.15, -0.64, 0.03, 0.22, 0.25, 0.25);
    orb(arm, skin, s * 0.18, -0.95, 0.1, 0.17, 0.21, 0.18);
    if (id >= 6) spike(arm, [0, 0.2, 0], [s * 0.24, 0.69, -0.08], 0.15, trim);
    joints.push({ node: arm, kind: "arm", side: s, base: 0 });
    if (s === 1) {
      const sword = blade(
        arm,
        0.24,
        -0.8,
        0.25,
        id === 5 ? glow : trim,
        id >= 8 ? 1.2 : 0.85,
      );
      sword.rotation.z = -0.3;
      g.userData.weapon = sword;
    } else {
      const shield = plate(arm, armor, -0.06, -0.68, 0.35, 0.42, 0.58, 0.13);
      shield.rotation.z = -0.15;
      plate(arm, trim, -0.06, -0.64, 0.5, 0.12, 0.38, 0.04);
    }
  });
  link(g, [0, 2.1, 0], [0, 2.45, 0], 0.18, 0.18, dark);
  if (small) {
    orb(g, skin, 0, 2.6, 0.04, 0.4, 0.45, 0.35);
    orb(g, skin, 0, 2.46, 0.34, 0.27, 0.17, 0.2);
    [-1, 1].forEach((s) => {
      spike(g, [s * 0.28, 2.65, 0], [s * 0.85, 2.86, -0.06], 0.23, skin);
      spike(g, [s * 0.17, 2.37, 0.43], [s * 0.16, 2.6, 0.49], 0.065, trim);
    });
    mesh(g, new THREE.ConeGeometry(0.42, 0.24, 8), armor, 0, 2.98, 0);
  } else {
    plate(g, armor, 0, 2.58, 0, 0.35, 0.43, 0.34);
    plate(g, trim, 0, 2.58, 0.3, 0.28, 0.08, 0.06);
    spike(g, [0, 2.68, 0.33], [0, 2.35, 0.44], 0.17, armor);
    if (id >= 6)
      [-1, 1].forEach((s) => {
        link(g, [s * 0.24, 2.82, 0], [s * 0.5, 3.12, -0.08], 0.13, 0.09, trim);
        spike(g, [s * 0.5, 3.12, -0.08], [s * 0.42, 3.49, -0.16], 0.09, trim);
      });
  }
  [-1, 1].forEach((s) =>
    orb(g, glow, s * 0.14, 2.66, 0.32, 0.075, 0.035, 0.04, 10),
  );
  // Split cloak panels rather than a single primitive cone.
  [-1, 1].forEach((s) => {
    const p = plate(g, dark, s * 0.28, 1.45, -0.36, 0.36, 0.88, 0.1);
    p.rotation.x = -0.15;
    p.rotation.z = s * 0.1;
  });
  if (id === 8 || id === 9) {
    const membrane = new THREE.MeshStandardMaterial({
      color: id === 9 ? 0xc8ba8c : 0x702e24,
      roughness: 0.8,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    [-1, 1].forEach((s) => wing(g, s, membrane, trim, id === 9 ? 0.8 : 0.85));
  }
  if (id === 9) {
    const halo = ring(g, 0.62, 0xe8cf8a, 0, 3.27, -0.15);
    halo.rotation.x = 0.3;
    joints.push({ node: halo, kind: "halo" });
  }
  g.scale.setScalar(small ? 0.9 : 1.05);
  return g;
}
function buildBoss(id) {
  const g = new THREE.Group(),
    color = PALETTES[id - 1],
    dark = metal(0x282b35, 0.82, 0.2),
    bone = metal(0xb5a98e, 0.62, 0.25),
    glow = metal(color, 0.3, 0.3, color);
  if ([2, 5, 6, 8, 9].includes(id)) return humanoid(id, id === 2);
  if (id === 1) {
    const jelly = new THREE.MeshPhysicalMaterial({
      color: 0x668e4a,
      roughness: 0.18,
      metalness: 0.12,
      transparent: true,
      opacity: 0.83,
      clearcoat: 1,
    });
    orb(g, jelly, 0, 0.85, 0, 1.6, 1.1, 1.25, 40);
    const core = orb(g, glow, 0, 0.7, 0, 0.45, 0.52, 0.45);
    g.userData.core = core;
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      orb(g, jelly, Math.cos(a) * 1.3, 0.17, Math.sin(a) * 0.9, 0.4, 0.21, 0.4);
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 2.399,
        r = 0.5 + (i % 4) * 0.2;
      orb(
        g,
        metal(0x9eae6a, 0.7, 0.05),
        Math.cos(a) * r,
        0.7 + (i % 3) * 0.25,
        Math.sin(a) * r,
        0.09,
        0.06,
        0.08,
        8,
      );
    }
    [-1, 1].forEach((s) => {
      orb(g, dark, s * 0.46, 1.19, 0.98, 0.17, 0.22, 0.07);
      orb(g, glow, s * 0.44, 1.23, 1.05, 0.055, 0.08, 0.025, 10);
    });
  } else if (id === 3) {
    const shell = metal(0x40344f, 0.38, 0.55);
    orb(g, shell, 0, 1.15, -0.55, 0.92, 0.7, 1.15);
    orb(g, dark, 0, 0.87, 0.6, 0.65, 0.45, 0.65);
    for (let i = 0; i < 5; i++)
      plate(g, shell, 0, 1.5 - i * 0.08, -1 + i * 0.3, 0.7, 0.18, 0.2);
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Group();
        leg.position.set(s * 0.49, 0.95, -0.8 + i * 0.46);
        g.add(leg);
        const a = [0, 0, 0],
          b = [s * (1.2 + i * 0.1), 0.55, -0.55 + i * 0.3],
          c = [s * (1.7 + i * 0.12), -0.88, -0.7 + i * 0.5];
        link(leg, a, b, 0.12, 0.09, shell);
        orb(leg, bone, ...b, 0.14, 0.14, 0.14, 10);
        spike(leg, b, c, 0.095, dark);
        joints.push({ node: leg, kind: "spider", side: s, base: i });
      }
      spike(g, [s * 0.29, 0.65, 1.02], [s * 0.43, 0.22, 1.4], 0.15, bone);
      for (let j = 0; j < 3; j++)
        orb(
          g,
          glow,
          s * (0.16 + j * 0.17),
          1.03 - (j % 2) * 0.1,
          1.12,
          0.075,
          0.075,
          0.055,
          10,
        );
    });
  } else if (id === 4) {
    orb(g, glow, 0, 1.45, 0, 0.8, 0.95, 0.6);
    plate(g, dark, 0, 1.8, 0.36, 0.8, 0.6, 0.4);
    for (let i = 0; i < 7; i++)
      plate(
        g,
        dark,
        Math.sin(i * 2.4) * 0.5,
        1.1 + i * 0.2,
        Math.cos(i * 2.4) * 0.4,
        0.4,
        0.37,
        0.3,
      );
    [-1, 1].forEach((s) => {
      plate(g, dark, s * 0.56, 0.5, 0, 0.4, 0.65, 0.45);
      plate(g, dark, s * 0.6, 0.18, 0.25, 0.44, 0.23, 0.6);
      plate(g, dark, s * 1, 1.85, 0, 0.62, 0.65, 0.63);
      plate(g, dark, s * 1.2, 0.94, 0.2, 0.48, 0.6, 0.5);
      for (let i = 0; i < 3; i++)
        spike(
          g,
          [s * (0.8 + i * 0.14), 2.2, 0],
          [s * (0.9 + i * 0.3), 2.9 - i * 0.1, -0.1],
          0.2,
          dark,
        );
    });
    plate(g, dark, 0, 2.7, 0, 0.48, 0.52, 0.45);
    [-1, 1].forEach((s) => orb(g, glow, s * 0.2, 2.8, 0.4, 0.09, 0.055, 0.05));
  } else if (id === 7) {
    const scales = metal(0x603b3b, 0.6, 0.4),
      membrane = new THREE.MeshStandardMaterial({
        color: 0x743e35,
        side: THREE.DoubleSide,
        roughness: 0.85,
      });
    orb(g, scales, 0, 1.5, 0, 0.75, 1.05, 1.2);
    orb(g, bone, 0, 1.35, 0.7, 0.46, 0.75, 0.45);
    link(g, [0, 1.8, 0.5], [0, 2.7, 1.2], 0.4, 0.27, scales);
    orb(g, scales, 0, 2.8, 1.35, 0.4, 0.38, 0.6);
    plate(g, scales, 0, 2.65, 1.88, 0.33, 0.18, 0.45);
    [-1, 1].forEach((s) => {
      orb(g, glow, s * 0.27, 2.93, 1.65, 0.08, 0.045, 0.06);
      spike(g, [s * 0.25, 3, 1.1], [s * 0.5, 3.65, 0.6], 0.14, bone);
      link(g, [s * 0.55, 1.3, 0], [s * 0.9, 0.53, 0.3], 0.25, 0.2, scales);
      link(g, [s * 0.9, 0.53, 0.3], [s * 0.9, 0.16, 0.8], 0.2, 0.12, scales);
      for (let i = 0; i < 3; i++)
        spike(
          g,
          [s * 0.9 + (i - 1) * 0.13, 0.14, 0.8],
          [s * 0.9 + (i - 1) * 0.15, 0.08, 1.12],
          0.07,
          bone,
        );
      wing(g, s, membrane, scales, 0.85);
    });
    const tail = [
      [0, 1, -0.7],
      [0.3, 0.65, -1.7],
      [1, 0.35, -2.3],
      [1.8, 0.22, -2.7],
    ];
    for (let i = 0; i < 3; i++)
      link(g, tail[i], tail[i + 1], 0.3 - i * 0.08, 0.22 - i * 0.07, scales);
    for (let i = 0; i < 6; i++)
      spike(
        g,
        [0, 2.3 - i * 0.17, 0.5 - i * 0.4],
        [0, 2.8 - i * 0.18, 0.3 - i * 0.4],
        0.13,
        bone,
      );
  } else {
    // An armored celestial body suspended inside three independent orbital rings.
    const body = humanoid(6);
    body.scale.setScalar(0.78);
    body.position.y = 0.65;
    g.add(body);
    const core = orb(
      g,
      metal(0x282439, 0.15, 0.9, 0x41345b),
      0,
      2,
      0.05,
      0.62,
      0.7,
      0.6,
      32,
    );
    g.userData.core = core;
    for (let i = 0; i < 3; i++) {
      const r = ring(
        g,
        1.55 + i * 0.35,
        i === 1 ? 0xd3ba83 : 0x8476b0,
        0,
        1.9,
        0,
      );
      r.rotation.set(i * 0.8, 0.4 + i * 0.7, i * 0.4);
      joints.push({ node: r, kind: "orbit", base: i });
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const p = plate(
        g,
        bone,
        Math.cos(a) * 1.85,
        1.9 + Math.sin(a) * 1.85,
        0,
        0.15,
        0.3,
        0.15,
      );
      p.rotation.z = -a;
    }
  }
  return g;
}
function stoneMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#202832";
  ctx.fillRect(0, 0, 512, 512);
  let seed = 37;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const k = Math.floor(38 + rand() * 16);
      ctx.fillStyle = `rgb(${k},${k + 5},${k + 9})`;
      ctx.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
      ctx.strokeStyle = "#59616a";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x * 64 + 2, y * 64 + 2, 60, 60);
      for (let j = 0; j < 28; j++) {
        ctx.fillStyle = rand() > 0.5 ? "#ffffff0b" : "#00000022";
        ctx.fillRect(
          x * 64 + rand() * 62,
          y * 64 + rand() * 62,
          1 + rand() * 8,
          1,
        );
      }
    }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}
export function initBoss3D(containerId, id = 1) {
  disposeBoss3D();
  host = document.getElementById(containerId);
  if (!host || typeof THREE === "undefined") return false;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.replaceChildren(renderer.domElement);
    renderer.domElement.setAttribute(
      "aria-label",
      "보스 아레나 · WASD 이동, 클릭 또는 Space 공격",
    );
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101720);
    scene.fog = new THREE.Fog(0x101720, 30, 68);
    camera = new THREE.OrthographicCamera(-15, 15, 10, -10, 0.1, 100);
    camera.position.set(0, 20, 22);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xaac8de, 0x3b302c, 0.55));
    const key = new THREE.DirectionalLight(0xf0ddbc, 1.25);
    key.position.set(-7, 15, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -14,
      right: 14,
      top: 14,
      bottom: -14,
      near: 0.5,
      far: 45,
    });
    key.shadow.bias = -0.001;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7baccf, 0.85);
    rim.position.set(6, 8, -8);
    scene.add(rim);
    const floor = mesh(
      scene,
      new THREE.PlaneGeometry(24, 20),
      new THREE.MeshStandardMaterial({
        map: stoneMap(),
        roughness: 0.92,
        metalness: 0.16,
      }),
      0,
      -0.04,
      0,
    );
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    const borderMat = metal(0x5c6265, 0.72, 0.35),
      stone = metal(0x39444f, 0.85, 0.15),
      trim = metal(0x9e8b65, 0.5, 0.65);
    for (let i = 0; i < 1; i++) {
      const r = ring(scene, 3.9 + i * 0.08, 0x7b735b, 0, 0.006, 0);
      r.rotation.x = Math.PI / 2;
      r.material.emissiveIntensity = 0.08;
    }
    // Four corner monuments leave the playable rectangle readable.
    [-1, 1].forEach((s) =>
      [-1, 1].forEach((z) => {
        const x = s * 10.4,
          pz = z * 8.3;
        mesh(
          scene,
          new THREE.BoxGeometry(1.6, 0.35, 1.6),
          borderMat,
          x,
          0.15,
          pz,
        );
        mesh(
          scene,
          new THREE.CylinderGeometry(0.48, 0.65, 3.2, 8),
          stone,
          x,
          1.9,
          pz,
        );
        mesh(scene, new THREE.BoxGeometry(1.3, 0.22, 1.3), trim, x, 3.55, pz);
        const brazier = mesh(
          scene,
          new THREE.CylinderGeometry(0.4, 0.2, 0.3, 10),
          trim,
          x,
          3.78,
          pz,
        );
        const fire = orb(
          scene,
          metal(0xffc18c, 0.4, 0.1, 0xff8744),
          x,
          4.03,
          pz,
          0.18,
          0.4,
          0.18,
          10,
        );
        effects.push({ fire, phase: x + pz });
        const light = new THREE.PointLight(0xff9c5b, 1.5, 9);
        light.position.set(x, 4.3, pz);
        scene.add(light);
      }),
    );
    for (let i = 0; i < 10; i++)
      [-1, 1].forEach((s) => {
        mesh(
          scene,
          new THREE.BoxGeometry(1.8, 0.24, 0.3),
          borderMat,
          -9 + i * 2,
          0.1,
          s * 7.3,
        );
      });
    boss = buildBoss(id);
    boss.position.set(0, 0, -3.08);
    scene.add(boss);
    const bossRing = ring(boss, 1.2, PALETTES[id - 1], 0, 0.03, 0);
    bossRing.rotation.x = Math.PI / 2;
    bossRing.material.emissiveIntensity = 0.25;
    player = humanoid(5);
    player.scale.setScalar(0.43);
    player.position.set(0, 0, 3.08);
    player.rotation.y = Math.PI;
    scene.add(player);
    const marker = ring(player, 1.05, 0x95e7df, 0, 0.04, 0);
    marker.rotation.x = Math.PI / 2;
    warningsGroup = new THREE.Group();
    scene.add(warningsGroup);
    const positions = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      positions[i * 3] = Math.sin(i * 13) * 11;
      positions[i * 3 + 1] = 0.4 + (i % 13) * 0.4;
      positions[i * 3 + 2] = Math.cos(i * 7) * 8;
    }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particles = new THREE.Points(
      pgeo,
      new THREE.PointsMaterial({
        color: 0xd8bd88,
        size: 0.035,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    scene.add(particles);
    observer = new ResizeObserver(() => {
      if (!renderer || !host) return;
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      const halfWidth = Math.max(10.4, (6.9 * w) / h);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = (halfWidth * h) / w;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    observer.observe(host);
    lastFrame = performance.now();
    const draw = (now) => {
      if (!renderer) return;
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      clock += dt;
      animate(clock, dt);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return true;
  } catch (e) {
    console.warn("3D 초기화 실패, 2D 모드로 전환합니다.", e);
    disposeBoss3D();
    return false;
  }
}
function animate(t, dt) {
  if (boss) {
    boss.position.y = Math.sin(t * 2) * 0.035;
    boss.scale.y = 1 + Math.sin(t * 2) * 0.018;
  }
  joints.forEach(({ node, kind, side = 1, base = 0 }) => {
    if (kind === "wing")
      node.rotation.y = side * (0.2 + Math.sin(t * 1.8) * 0.16);
    if (kind === "arm") node.rotation.x = Math.sin(t * 2 + side) * 0.035;
    if (kind === "leg") {
      const walking = node.parent === player && player.userData.moving;
      node.rotation.x = walking
        ? Math.sin(t * 10 + (side * Math.PI) / 2) * 0.25
        : 0;
    }
    if (kind === "spider") node.rotation.y = Math.sin(t * 4 + base) * 0.035;
    if (kind === "halo") node.rotation.y = t * 0.3;
    if (kind === "orbit") {
      node.rotation.y = t * (0.18 + base * 0.08);
      node.rotation.z = t * 0.13 + base;
    }
  });
  effects.forEach(
    ({ fire, phase }) => (fire.scale.y = 0.36 + Math.sin(t * 9 + phase) * 0.07),
  );
  if (particles) particles.rotation.y = t * 0.012;
  hitTime = Math.max(0, hitTime - dt);
  if (player?.userData.weapon) player.userData.weapon.rotation.x = -hitTime * 5;
  if (boss?.userData.core)
    boss.userData.core.material.emissiveIntensity =
      0.7 + Math.sin(t * 2) * 0.25;
}
export function updateBoss3D(px, py, bx, t, warnings = []) {
  if (!renderer) return;
  player.userData.moving =
    Math.hypot(
      player.position.x - (px - 400) / 50,
      player.position.z - (py - 180) / 26,
    ) > 0.005;
  player.position.x = (px - 400) / 50;
  player.position.z = (py - 180) / 26;
  boss.position.x = (bx - 400) / 50;
  player.rotation.y = Math.atan2(
    boss.position.x - player.position.x,
    boss.position.z - player.position.z,
  );
  boss.rotation.y =
    Math.atan2(
      player.position.x - boss.position.x,
      player.position.z - boss.position.z,
    ) * 0.25;
  warnings.forEach((w, i) => {
    if (!warningPool[i]) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf36b53,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = mesh(warningsGroup, new THREE.PlaneGeometry(1, 1), mat);
      m.rotation.x = -Math.PI / 2;
      m.castShadow = false;
      warningPool.push(m);
    }
    const m = warningPool[i];
    m.visible = true;
    m.material.opacity = 0.18 + (1 - w.timer / 42) * 0.4;
    // Plane coordinates use the same x/y scale as the actual hit detection.
    const width = w.type === "circle" ? w.r * 2 : w.w,
      height = w.type === "circle" ? w.r * 2 : w.h;
    m.scale.set(width / 50, height / 26, 1);
    m.position.set(
      (w.x + (w.type === "rect" ? w.w / 2 : 0) - 400) / 50,
      0.035,
      (w.y + (w.type === "rect" ? w.h / 2 : 0) - 180) / 26,
    );
    if (w.type === "circle" && m.userData.shape !== "circle") {
      m.geometry.dispose();
      m.geometry = new THREE.CircleGeometry(0.5, 48);
      m.userData.shape = "circle";
    }
    if (w.type === "rect" && m.userData.shape !== "rect") {
      m.geometry.dispose();
      m.geometry = new THREE.PlaneGeometry(1, 1);
      m.userData.shape = "rect";
    }
  });
  for (let i = warnings.length; i < warningPool.length; i++)
    warningPool[i].visible = false;
}
export function hitBoss3D() {
  if (!boss) return;
  hitTime = 0.25;
  const flash = new THREE.PointLight(0xffe4ab, 5, 5);
  flash.position.copy(boss.position);
  flash.position.y = 1.3;
  scene.add(flash);
  const currentScene = scene;
  setTimeout(() => {
    currentScene.remove(flash);
    flash.dispose?.();
  }, 100);
}
export function disposeBoss3D() {
  cancelAnimationFrame(frame);
  observer?.disconnect();
  observer = null;
  if (scene) {
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set();
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          materials.add(m);
          Object.values(m).forEach((v) => {
            if (v?.isTexture) textures.add(v);
          });
        });
    });
    geometries.forEach((g) => g.dispose());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
  }
  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
  }
  renderer = scene = camera = boss = player = warningsGroup = particles = null;
  host = null;
  joints.length = warningPool.length = effects.length = 0;
  clock = hitTime = 0;
}
