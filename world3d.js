// Three.js 3D Modern Open-World City Engine (Mobile-Optimized, Realistic Noir PBR)
import * as THREE from 'https://esm.sh/three@0.165.0';
import { LOCATIONS, EVIDENCE, NPCS } from './storyData.js';

export class World3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b111c);
    this.scene.fog = new THREE.FogExp2(0x0b111c, 0.0085);

    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.2, 420);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    // Camera & Player state
    this.cameraMode = 'third'; // 'third' | 'first'
    this.yaw = 0;
    this.pitch = -0.15;
    this.inCar = false;
    this.activeCar = null;
    this.carSpeed = 0;

    // World entities
    this.evidenceMeshes = new Map();
    this.npcMeshes = new Map();
    this.cars = [];
    this.colliders = [];
    this.timeOfDay = 21.5; // Starts at moody 9:30 PM night
    this.weather = 'rain'; // 'clear' | 'rain' | 'fog'
    this.rainParticles = null;

    this.initLights();
    this.buildCity();
    this.buildPlayerAndPartner();
    this.buildCars();
    this.buildInteractables();
    this.buildRain();

    window.addEventListener('resize', () => this.onResize());
  }

  initLights() {
    this.hemiLight = new THREE.HemisphereLight(0x8fa8c8, 0x1a1e26, 0.65);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xcfe0ff, 1.1);
    this.sunLight.position.set(60, 110, 40);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 300;
    const d = 130;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
  }

  createBuildingTexture(baseColor) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 12; y < 245; y += 22) {
      for (let x = 10; x < 118; x += 22) {
        const lit = Math.random() > 0.45;
        ctx.fillStyle = lit ? (Math.random() > 0.3 ? '#ffd98a' : '#9ad0ff') : '#121824';
        ctx.fillRect(x, y, 12, 14);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  buildCity() {
    // Ground / Wet Asphalt
    const groundGeo = new THREE.PlaneGeometry(360, 360);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x151921, roughness: 0.35, metalness: 0.25 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Road Grid
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.28, metalness: 0.3 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xd4af37 });
    for (let i = -120; i <= 120; i += 40) {
      const roadX = new THREE.Mesh(new THREE.PlaneGeometry(320, 10), roadMat);
      roadX.rotation.x = -Math.PI / 2;
      roadX.position.set(0, 0.03, i);
      roadX.receiveShadow = true;
      this.scene.add(roadX);

      const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(10, 320), roadMat);
      roadZ.rotation.x = -Math.PI / 2;
      roadZ.position.set(i, 0.035, 0);
      roadZ.receiveShadow = true;
      this.scene.add(roadZ);

      const dash = new THREE.Mesh(new THREE.PlaneGeometry(300, 0.25), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.04, i);
      this.scene.add(dash);
    }

    // 8 Landmark Buildings
    LOCATIONS.forEach((loc) => {
      const h = loc.id === 'meridian_tower' ? 42 : (loc.id === 'underground_tunnel' ? 6 : 18);
      const w = loc.id === 'harbor_warehouse' ? 22 : 16;
      const d = 16;
      const tex = this.createBuildingTexture(loc.color);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.2 });
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      bldg.position.set(loc.x, h / 2, loc.z - 12);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      this.scene.add(bldg);
      this.colliders.push({ x: loc.x, z: loc.z - 12, hw: w / 2 + 1, hd: d / 2 + 1 });

      // Glowing Landmark Beacon
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 28, 8),
        new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.28 })
      );
      beacon.position.set(loc.x, 14, loc.z);
      this.scene.add(beacon);
    });

    // Filler City Skyline Buildings
    const fillerCoords = [
      [-40, -20], [40, -20], [-40, 20], [40, 20], [-120, -20], [120, 40],
      [-40, -100], [40, -100], [-40, 100], [40, 100], [-120, 100], [120, -100]
    ];
    fillerCoords.forEach(([fx, fz], idx) => {
      const h = 14 + (idx % 4) * 8;
      const tex = this.createBuildingTexture('#252d3b');
      const b = new THREE.Mesh(new THREE.BoxGeometry(14, h, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      b.position.set(fx, h / 2, fz);
      b.castShadow = true;
      b.receiveShadow = true;
      this.scene.add(b);
      this.colliders.push({ x: fx, z: fz, hw: 8, hd: 8 });
    });

    // Streetlights along main avenues
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x333a47, metalness: 0.8 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a1 });
    for (let i = -100; i <= 100; i += 40) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 6), poleMat);
      pole.position.set(i + 6, 3.5, 6);
      this.scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), bulbMat);
      bulb.position.set(i + 6, 7, 6);
      this.scene.add(bulb);
    }
  }

  createCharacterMesh(coatColor) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.42, 1.0, 4, 8),
      new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.7 })
    );
    body.position.y = 1.0;
    body.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe0b899, roughness: 0.6 })
    );
    head.position.y = 1.85;
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.42, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x1a1d24 })
    );
    hat.position.y = 2.12;
    group.add(body, head, hat);
    return group;
  }

  buildPlayerAndPartner() {
    this.player = this.createCharacterMesh(0x2c3e50);
    this.player.position.set(0, 0, 8);
    this.scene.add(this.player);

    this.partner = this.createCharacterMesh(0x7a2e2e);
    this.partner.position.set(4, 0, 8);
    this.partner.visible = false;
    this.scene.add(this.partner);
  }

  createCarMesh(colorHex) {
    const car = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.75, 4.4),
      new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.65, roughness: 0.25 })
    );
    chassis.position.y = 0.65;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.65, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x111822, metalness: 0.8, roughness: 0.15 })
    );
    cabin.position.set(0, 1.25, -0.2);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff5cc });
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.1), hlMat);
    hl1.position.set(-0.7, 0.7, 2.21);
    const hl2 = hl1.clone(); hl2.position.x = 0.7;

    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    [[-1.05, 0.38, 1.35], [1.05, 0.38, 1.35], [-1.05, 0.38, -1.35], [1.05, 0.38, -1.35]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    car.add(chassis, cabin, hl1, hl2);
    return car;
  }

  buildCars() {
    // Two separate detective vehicles so both players can drive independently
    const carA = this.createCarMesh(0x1f2a38);
    carA.position.set(-6, 0, 12);
    this.scene.add(carA);

    const carB = this.createCarMesh(0x3a2024);
    carB.position.set(6, 0, 12);
    this.scene.add(carB);

    this.cars.push({ id: 'car_A', name: 'Detective Sedan A', mesh: carA });
    this.cars.push({ id: 'car_B', name: 'Detective Sedan B', mesh: carB });
  }

  buildInteractables() {
    const evGeo = new THREE.OctahedronGeometry(0.45, 0);
    const evMat = new THREE.MeshStandardMaterial({ color: 0xf0c040, emissive: 0x8a6400, roughness: 0.2 });

    EVIDENCE.forEach((ev) => {
      const m = new THREE.Mesh(evGeo, evMat.clone());
      m.position.set(ev.x, 1.1, ev.z);
      this.scene.add(m);
      this.evidenceMeshes.set(ev.id, m);
    });

    NPCS.forEach((npc) => {
      const m = this.createCharacterMesh(0x3b4d3b);
      m.position.set(npc.x, 0, npc.z);
      this.scene.add(m);
      this.npcMeshes.set(npc.id, m);
    });
  }

  buildRain() {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 100;
      pos[i * 3 + 1] = Math.random() * 35;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0x9bb8d8, size: 0.22, transparent: true, opacity: 0.55 });
    this.rainParticles = new THREE.Points(geo, mat);
    this.scene.add(this.rainParticles);
  }

  setGraphicsQuality(level) {
    if (level === 'low') {
      this.renderer.setPixelRatio(0.85);
      this.renderer.shadowMap.enabled = false;
    } else if (level === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      this.renderer.shadowMap.enabled = true;
    }
  }

  toggleCamera() {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.player.visible = (this.cameraMode === 'third' && !this.inCar);
    return this.cameraMode;
  }

  cycleWeather() {
    const order = ['rain', 'fog', 'clear'];
    this.weather = order[(order.indexOf(this.weather) + 1) % order.length];
    this.rainParticles.visible = (this.weather === 'rain');
    this.scene.fog.density = this.weather === 'fog' ? 0.018 : (this.weather === 'rain' ? 0.009 : 0.004);
    return this.weather;
  }

  toggleCar() {
    if (this.inCar) {
      this.inCar = false;
      this.player.position.set(this.activeCar.mesh.position.x + 2.5, 0, this.activeCar.mesh.position.z);
      this.player.visible = (this.cameraMode === 'third');
      this.activeCar = null;
      this.carSpeed = 0;
      return { inCar: false };
    } else {
      let nearest = null;
      let minDist = 6.5;
      for (const c of this.cars) {
        const d = this.player.position.distanceTo(c.mesh.position);
        if (d < minDist) { minDist = d; nearest = c; }
      }
      if (nearest) {
        this.inCar = true;
        this.activeCar = nearest;
        this.player.visible = false;
        this.yaw = nearest.mesh.rotation.y;
        return { inCar: true, carName: nearest.name };
      }
      return { inCar: false, msg: 'Move closer to a Detective Sedan to drive.' };
    }
  }

  checkCollision(nx, nz) {
    for (const c of this.colliders) {
      if (Math.abs(nx - c.x) < c.hw && Math.abs(nz - c.z) < c.hd) return true;
    }
    return Math.abs(nx) > 155 || Math.abs(nz) > 155;
  }

  update(dt, joyX, joyY, collectedIds) {
    // Animate evidence crystals
    const t = performance.now() * 0.002;
    this.evidenceMeshes.forEach((mesh, id) => {
      if (collectedIds.includes(id)) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        mesh.rotation.y = t;
        mesh.position.y = 1.1 + Math.sin(t * 2) * 0.18;
      }
    });

    // Day/Night progression
    this.timeOfDay = (this.timeOfDay + dt * 0.04) % 24;
    const isDay = this.timeOfDay > 6 && this.timeOfDay < 18;
    const targetBg = isDay ? 0x26384d : 0x0b111c;
    this.scene.background.lerp(new THREE.Color(targetBg), 0.01);
    this.scene.fog.color.copy(this.scene.background);
    this.sunLight.intensity = isDay ? 1.4 : 0.65;

    // Movement
    if (this.inCar && this.activeCar) {
      const accel = -joyY * 26;
      this.carSpeed += accel * dt;
      this.carSpeed *= 0.94;
      this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, -14, 28);
      if (Math.abs(this.carSpeed) > 0.3) {
        const dir = this.carSpeed >= 0 ? 1 : -1;
        this.activeCar.mesh.rotation.y -= joyX * 2.1 * dt * dir;
      }
      const nx = this.activeCar.mesh.position.x + Math.sin(this.activeCar.mesh.rotation.y) * this.carSpeed * dt;
      const nz = this.activeCar.mesh.position.z + Math.cos(this.activeCar.mesh.rotation.y) * this.carSpeed * dt;
      if (!this.checkCollision(nx, nz)) {
        this.activeCar.mesh.position.x = nx;
        this.activeCar.mesh.position.z = nz;
      } else {
        this.carSpeed *= -0.3;
      }
      this.player.position.copy(this.activeCar.mesh.position);
      this.player.rotation.y = this.activeCar.mesh.rotation.y;
    } else {
      const speed = 10.5;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const mx = (forwardX * -joyY + rightX * joyX) * speed * dt;
      const mz = (forwardZ * -joyY + rightZ * joyX) * speed * dt;
      const nx = this.player.position.x + mx;
      const nz = this.player.position.z + mz;
      if (!this.checkCollision(nx, nz)) {
        this.player.position.x = nx;
        this.player.position.z = nz;
      }
      if (Math.hypot(joyX, joyY) > 0.1) {
        this.player.rotation.y = Math.atan2(mx, mz);
      }
    }

    // Camera Follow (Both First-Person & Third-Person)
    const targetPos = this.inCar ? this.activeCar.mesh.position : this.player.position;
    if (this.cameraMode === 'first') {
      const eyeY = this.inCar ? 1.55 : 1.85;
      this.camera.position.set(targetPos.x, eyeY, targetPos.z);
      const lookYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      const lx = targetPos.x - Math.sin(lookYaw) * 10;
      const lz = targetPos.z - Math.cos(lookYaw) * 10;
      this.camera.lookAt(lx, eyeY + Math.sin(this.pitch) * 6, lz);
    } else {
      const dist = this.inCar ? 9.5 : 6.0;
      const height = this.inCar ? 4.2 : 3.2;
      const camYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      const cx = targetPos.x + Math.sin(camYaw) * dist;
      const cz = targetPos.z + Math.cos(camYaw) * dist;
      this.camera.position.lerp(new THREE.Vector3(cx, height - this.pitch * 2.5, cz), 0.14);
      this.camera.lookAt(targetPos.x, 1.5, targetPos.z);
    }

    // Rain animation
    if (this.rainParticles && this.rainParticles.visible) {
      this.rainParticles.position.set(targetPos.x, 0, targetPos.z);
      const arr = this.rainParticles.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= 28 * dt;
        if (arr[i] < 0) arr[i] = 32;
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  updatePartner(payload) {
    this.partner.visible = true;
    this.partner.position.set(payload.x, payload.y || 0, payload.z);
    this.partner.rotation.y = payload.rotY || 0;
  }

  getNearestInteractable(collectedIds) {
    const p = this.player.position;
    for (const ev of EVIDENCE) {
      if (collectedIds.includes(ev.id)) continue;
      if (Math.hypot(p.x - ev.x, p.z - ev.z) < 4.5) return { type: 'evidence', data: ev };
    }
    for (const npc of NPCS) {
      if (Math.hypot(p.x - npc.x, p.z - npc.z) < 5.0) return { type: 'npc', data: npc };
    }
    return null;
  }

  getCurrentLocationName() {
    let best = 'City Streets';
    let minD = 26;
    const p = this.player.position;
    for (const loc of LOCATIONS) {
      const d = Math.hypot(p.x - loc.x, p.z - loc.z);
      if (d < minD) { minD = d; best = loc.name; }
    }
    return best;
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
