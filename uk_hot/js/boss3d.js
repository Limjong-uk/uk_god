let scene, camera, renderer, bossMesh, playerMesh, arenaGroup, animId = null;

export function initBoss3D(containerId, bossId) {
  const container = document.getElementById(containerId);
  if (!container || typeof THREE === 'undefined') return false;

  disposeBoss3D();
  container.innerHTML = '';

  const width = container.clientWidth || 780;
  const height = 340;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0907);
  scene.fog = new THREE.FogExp2(0x0b0907, 0.032);

  camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
  camera.position.set(0, 9.5, 13.5);
  camera.lookAt(0, 0.5, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  // 조명
  const amb = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(amb);
  const dir = new THREE.DirectionalLight(0xffe6b3, 1.1);
  dir.position.set(6, 12, 8);
  scene.add(dir);

  // 아레나 바닥
  arenaGroup = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(11, 32),
    new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.9, metalness: 0.2 })
  );
  floor.rotation.x = -Math.PI / 2;
  arenaGroup.add(floor);
  const grid = new THREE.GridHelper(20, 20, 0x6b5323, 0x2a2318);
  grid.position.y = 0.01;
  arenaGroup.add(grid);
  scene.add(arenaGroup);

  // 보스별 3D 모델링 생성
  bossMesh = buildBossModel(bossId);
  bossMesh.position.set(0, 1.6, -3.5);
  scene.add(bossMesh);

  // 플레이어 캐릭터
  playerMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.4 })
  );
  playerMesh.position.set(0, 0.7, 3.8);
  scene.add(playerMesh);

  return true;
}

function buildBossModel(id) {
  const g = new THREE.Group();
  const add = (geo, col, x = 0, y = 0, z = 0, em = 0x000000) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.5 }));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  switch (id) {
    case 1: // 거대 점박이 슬라임
      add(new THREE.SphereGeometry(1.5, 24, 24), 0x22c55e, 0, 0, 0, 0x15803d);
      add(new THREE.SphereGeometry(0.28, 12, 12), 0xffffff, -0.55, 0.35, 1.25);
      add(new THREE.SphereGeometry(0.28, 12, 12), 0xffffff, 0.55, 0.35, 1.25);
      break;
    case 2: // 고블린 대장 스카
      add(new THREE.BoxGeometry(1.6, 2.0, 1.1), 0x4d7c0f, 0, 0, 0);
      add(new THREE.SphereGeometry(0.75, 16, 16), 0x65a30d, 0, 1.4, 0);
      add(new THREE.ConeGeometry(0.2, 0.9, 8), 0xe5e7eb, -0.55, 2.0, 0);
      add(new THREE.ConeGeometry(0.2, 0.9, 8), 0xe5e7eb, 0.55, 2.0, 0);
      break;
    case 3: // 동굴 군주 거미
      add(new THREE.SphereGeometry(1.3, 18, 18), 0x3b0764, 0, 0, 0, 0x581c87);
      for (let i = -1; i <= 1; i += 2) {
        for (let j = -1.2; j <= 1.2; j += 0.8) {
          const leg = add(new THREE.CylinderGeometry(0.1, 0.08, 2.6), 0x1f2937, i * 1.6, -0.2, j);
          leg.rotation.z = i * 0.9;
        }
      }
      break;
    case 4: // 용암 거수 마그마스
      add(new THREE.DodecahedronGeometry(1.6), 0x292524, 0, 0.2, 0);
      add(new THREE.SphereGeometry(0.8, 16, 16), 0xf97316, 0, 0.2, 1.1, 0xea580c);
      break;
    case 5: // 서리 서약의 기사
      add(new THREE.BoxGeometry(1.5, 2.4, 1.0), 0x38bdf8, 0, 0.3, 0, 0x0284c7);
      add(new THREE.OctahedronGeometry(0.75), 0xe0f2fe, 0, 2.0, 0, 0x7dd3fc);
      break;
    case 6: // 심연의 집행자
      add(new THREE.ConeGeometry(1.4, 3.0, 6), 0x1e1b4b, 0, 0.3, 0, 0x4c1d95);
      add(new THREE.BoxGeometry(0.25, 3.2, 0.12), 0xa855f7, 1.7, 0.4, 0.4, 0x9333ea);
      break;
    case 7: // 타락한 드래곤 아자젤
      add(new THREE.SphereGeometry(1.2, 18, 18), 0x7f1d1d, 0, 0.2, 0, 0x991b1b);
      const lw = add(new THREE.BoxGeometry(3.2, 1.4, 0.18), 0x450a0a, -2.0, 0.9, -0.4);
      lw.rotation.z = 0.35;
      const rw = add(new THREE.BoxGeometry(3.2, 1.4, 0.18), 0x450a0a, 2.0, 0.9, -0.4);
      rw.rotation.z = -0.35;
      break;
    case 8: // 황혼의 군주 발록
      add(new THREE.TorusGeometry(1.8, 0.2, 12, 32), 0xf97316, 0, 0.4, -0.3, 0xea580c);
      add(new THREE.OctahedronGeometry(1.25), 0x450a0a, 0, 0.4, 0, 0xb91c1c);
      break;
    case 9: // 신계의 심판자 메타트론
      add(new THREE.OctahedronGeometry(1.45), 0xfef3c7, 0, 0.6, 0, 0xf59e0b);
      const halo = add(new THREE.TorusGeometry(2.1, 0.12, 10, 36), 0xfbbf24, 0, 0.6, 0, 0xd97706);
      halo.rotation.x = Math.PI / 2;
      break;
    default: // 10 공허의 창조신 데미우르고스
      add(new THREE.SphereGeometry(1.2, 24, 24), 0x09090b, 0, 0.6, 0, 0x581c87);
      const r1 = add(new THREE.TorusGeometry(2.0, 0.12, 12, 40), 0xc084fc, 0, 0.6, 0, 0x9333ea);
      r1.rotation.x = Math.PI / 3;
      const r2 = add(new THREE.TorusGeometry(2.5, 0.1, 12, 40), 0xfbbf24, 0, 0.6, 0, 0xd97706);
      r2.rotation.y = Math.PI / 4;
      break;
  }
  return g;
}

export function updateBoss3D(pxNorm, pyNorm, bxNorm, t) {
  if (!renderer || !scene || !camera) return;
  if (playerMesh) {
    playerMesh.position.x = (pxNorm - 400) / 55;
    playerMesh.position.z = (pyNorm - 180) / 30;
  }
  if (bossMesh) {
    bossMesh.position.x = (bxNorm - 400) / 55;
    bossMesh.rotation.y = t * 0.015;
    bossMesh.position.y = 1.6 + Math.sin(t * 0.06) * 0.28;
  }
  renderer.render(scene, camera);
}

export function disposeBoss3D() {
  if (animId) cancelAnimationFrame(animId);
  if (renderer) { renderer.dispose(); renderer = null; }
  scene = camera = bossMesh = playerMesh = arenaGroup = null;
}
