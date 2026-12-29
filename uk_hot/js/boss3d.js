let scene, camera, renderer, bossMesh, playerMesh, warnGroup, torches = [], animId = null;

function createStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#26211c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#14110e';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 256; x += 64) {
    for (let y = 0; y <= 256; y += 64) {
      ctx.fillStyle = `rgb(${32 + Math.random()*16}, ${28 + Math.random()*14}, ${24 + Math.random()*12})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeRect(x, y, 64, 64);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function initBoss3D(containerId, bossId) {
  const container = document.getElementById(containerId);
  if (!container || typeof THREE === 'undefined') return false;
  disposeBoss3D();
  container.innerHTML = '';
  torches = [];

  const width = container.clientWidth || 780;
  const height = 360;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090705);
  scene.fog = new THREE.FogExp2(0x090705, 0.036);

  camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
  camera.position.set(0, 10.5, 14.5);
  camera.lookAt(0, 0.6, -1);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  // 조명
  scene.add(new THREE.AmbientLight(0xd9cbb8, 0.48));
  const moon = new THREE.DirectionalLight(0xffe6b3, 0.9);
  moon.position.set(6, 15, 8);
  scene.add(moon);

  // 실사풍 석재 아레나 바닥
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(12, 48),
    new THREE.MeshStandardMaterial({ map: createStoneTexture(), roughness: 0.92, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // 신전 기둥 8개 + 횃불
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const px = Math.cos(ang) * 10.2;
    const pz = Math.sin(ang) * 10.2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.8, 7.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.85 })
    );
    pillar.position.set(px, 3.75, pz);
    scene.add(pillar);

    // 횃불 불꽃
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 8),
      new THREE.MeshBasicMaterial({ color: 0xff9429 })
    );
    flame.position.set(px * 0.92, 4.2, pz * 0.92);
    scene.add(flame);

    const light = new THREE.PointLight(0xff7a1a, 0.9, 9);
    light.position.set(px * 0.92, 4.5, pz * 0.92);
    scene.add(light);
    torches.push({ flame, light, phase: i * 1.1 });
  }

  warnGroup = new THREE.Group();
  scene.add(warnGroup);

  bossMesh = buildBossModel(bossId);
  bossMesh.position.set(0, 1.8, -3.8);
  scene.add(bossMesh);

  playerMesh = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.5, 1.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.5, roughness: 0.3 })
  );
  body.position.y = 0.6;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x38bdf8, emissiveIntensity: 0.45 })
  );
  head.position.y = 1.45;
  playerMesh.add(body, head);
  playerMesh.position.set(0, 0, 3.8);
  scene.add(playerMesh);

  return true;
}

function buildBossModel(id) {
  const g = new THREE.Group();
  const add = (geo, col, x = 0, y = 0, z = 0, em = 0x000000) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.38, roughness: 0.35, metalness: 0.55 }));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  switch (id) {
    case 1:
      add(new THREE.SphereGeometry(1.55, 24, 24), 0x22c55e, 0, 0, 0, 0x15803d);
      add(new THREE.SphereGeometry(0.28, 12, 12), 0xffffff, -0.55, 0.35, 1.3);
      add(new THREE.SphereGeometry(0.28, 12, 12), 0xffffff, 0.55, 0.35, 1.3);
      break;
    case 2:
      add(new THREE.BoxGeometry(1.7, 2.1, 1.2), 0x4d7c0f);
      add(new THREE.SphereGeometry(0.78, 16, 16), 0x65a30d, 0, 1.45, 0);
      add(new THREE.ConeGeometry(0.22, 1.0, 8), 0xe5e7eb, -0.6, 2.05, 0);
      add(new THREE.ConeGeometry(0.22, 1.0, 8), 0xe5e7eb, 0.6, 2.05, 0);
      break;
    case 3:
      add(new THREE.SphereGeometry(1.35, 18, 18), 0x3b0764, 0, 0, 0, 0x581c87);
      for (let i = -1; i <= 1; i += 2) for (let j = -1.2; j <= 1.2; j += 0.8) {
        const leg = add(new THREE.CylinderGeometry(0.11, 0.08, 2.8), 0x1f2937, i * 1.7, -0.2, j);
        leg.rotation.z = i * 0.9;
      }
      break;
    case 4:
      add(new THREE.DodecahedronGeometry(1.7), 0x292524);
      add(new THREE.SphereGeometry(0.85, 16, 16), 0xf97316, 0, 0.2, 1.15, 0xea580c);
      break;
    case 5:
      add(new THREE.BoxGeometry(1.6, 2.5, 1.1), 0x38bdf8, 0, 0.3, 0, 0x0284c7);
      add(new THREE.OctahedronGeometry(0.8), 0xe0f2fe, 0, 2.05, 0, 0x7dd3fc);
      break;
    case 6:
      add(new THREE.ConeGeometry(1.45, 3.1, 6), 0x1e1b4b, 0, 0.3, 0, 0x4c1d95);
      add(new THREE.BoxGeometry(0.28, 3.4, 0.14), 0xa855f7, 1.75, 0.4, 0.4, 0x9333ea);
      break;
    case 7:
      add(new THREE.SphereGeometry(1.3, 18, 18), 0x7f1d1d, 0, 0.2, 0, 0x991b1b);
      const lw = add(new THREE.BoxGeometry(3.4, 1.5, 0.2), 0x450a0a, -2.1, 1.0, -0.4); lw.rotation.z = 0.35;
      const rw = add(new THREE.BoxGeometry(3.4, 1.5, 0.2), 0x450a0a, 2.1, 1.0, -0.4); rw.rotation.z = -0.35;
      break;
    case 8:
      add(new THREE.TorusGeometry(1.9, 0.22, 12, 32), 0xf97316, 0, 0.4, -0.3, 0xea580c);
      add(new THREE.OctahedronGeometry(1.3), 0x450a0a, 0, 0.4, 0, 0xb91c1c);
      break;
    case 9:
      add(new THREE.OctahedronGeometry(1.5), 0xfef3c7, 0, 0.6, 0, 0xf59e0b);
      const halo = add(new THREE.TorusGeometry(2.2, 0.14, 10, 36), 0xfbbf24, 0, 0.6, 0, 0xd97706);
      halo.rotation.x = Math.PI / 2;
      break;
    default:
      add(new THREE.SphereGeometry(1.25, 24, 24), 0x09090b, 0, 0.6, 0, 0x581c87);
      const r1 = add(new THREE.TorusGeometry(2.1, 0.13, 12, 40), 0xc084fc, 0, 0.6, 0, 0x9333ea); r1.rotation.x = Math.PI / 3;
      const r2 = add(new THREE.TorusGeometry(2.6, 0.11, 12, 40), 0xfbbf24, 0, 0.6, 0, 0xd97706); r2.rotation.y = Math.PI / 4;
      break;
  }
  return g;
}

export function updateBoss3D(pxNorm, pyNorm, bxNorm, t, warnings = []) {
  if (!renderer || !scene || !camera) return;
  if (playerMesh) {
    playerMesh.position.x = (pxNorm - 400) / 50;
    playerMesh.position.z = (pyNorm - 180) / 26;
  }
  if (bossMesh) {
    bossMesh.position.x = (bxNorm - 400) / 50;
    bossMesh.rotation.y = t * 0.018;
    bossMesh.position.y = 1.8 + Math.sin(t * 0.06) * 0.3;
  }
  torches.forEach(tc => {
    tc.flame.scale.y = 0.85 + Math.sin(t * 0.25 + tc.phase) * 0.2;
    tc.light.intensity = 0.85 + Math.sin(t * 0.2 + tc.phase) * 0.22;
  });

  // 3D 경고 장판 렌더링
  while (warnGroup.children.length) warnGroup.remove(warnGroup.children[0]);
  warnings.forEach(wa => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3333, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    if (wa.type === 'circle') {
      const m = new THREE.Mesh(new THREE.CircleGeometry(wa.r / 38, 24), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set((wa.x - 400) / 50, 0.04, (wa.y - 180) / 26);
      warnGroup.add(m);
    } else {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.8), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.04, (wa.y - 180) / 26);
      warnGroup.add(m);
    }
  });

  renderer.render(scene, camera);
}

export function disposeBoss3D() {
  if (animId) cancelAnimationFrame(animId);
  if (renderer) { renderer.dispose(); renderer = null; }
  scene = camera = bossMesh = playerMesh = warnGroup = null;
}
