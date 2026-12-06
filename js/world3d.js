// PROJECT SHERLOCK v2 — GTA 6 Vice-Noir 3D Engine (60 FPS Mobile, Real GLB Humans, Glossy Reflections, Car Physics)
import * as THREE from 'https://esm.sh/three@0.165.0';
import { GLTFLoader } from 'https://esm.sh/three@0.165.0/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'https://esm.sh/three@0.165.0/examples/jsm/environments/RoomEnvironment.js';
import { LOCATIONS, EVIDENCE, NPCS } from './storyData.js';

const HUMAN_GLB_URL = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r165/examples/models/gltf/Soldier.glb';

export class World3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();

    // Bright GTA 6 Vice-City Golden Sunset Day opening
    this.timeMode = 'day'; // 'day' | 'sunset' | 'night'
    this.weather = 'clear'; // 'clear' | 'rain'
    this.scene.background = new THREE.Color(0x5b3a7d);
    this.scene.fog = new THREE.FogExp2(0x7c4a8a, 0.0042);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 460);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    container.appendChild(this.renderer.domElement);

    // Glossy GTA-style reflections on cars & glass buildings (fast on mobile)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Player & Physics State
    this.cameraMode = 'third';
    this.yaw = Math.PI;
    this.pitch = -0.14;
    this.inCar = false;
    this.activeCar = null;
    this.carVel = 0;
    this.carSteer = 0;
    this.playerVel = new THREE.Vector2(0, 0);
    this.partnerTarget = new THREE.Vector3(4, 0, 8);
    this.partnerRotY = 0;

    // Entities & Animations
    this.evidenceMeshes = new Map();
    this.npcMeshes = new Map();
    this.cars = [];
    this.colliders = [];
    this.mixers = [];
    this.playerAnim = { mixer: null, idle: null, run: null, active: 'idle' };
    this.timeOfDay = 16.5; // Starts at 4:30 PM bright golden-purple afternoon
    this.rainParticles = null;

    this.initSkyAndLights();
    this.buildViceCity();
    this.buildPlayerAndPartner();
    this.buildSportsSedans();
    this.buildInteractables();
    this.buildRain();
    this.loadRealHumanModels();

    window.addEventListener('resize', () => this.onResize());
  }

  initSkyAndLights() {
    // Vibrant GTA 6 Purple-Orange-Cyan Sky Dome
    const skyGeo = new THREE.SphereGeometry(380, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x2e1065) },
        midColor: { value: new THREE.Color(0xc026d3) },
        botColor: { value: new THREE.Color(0xfb923c) }
      },
      vertexShader: `
        varying vec3 vPos;
        void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform vec3 topColor; uniform vec3 midColor; uniform vec3 botColor;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = mix(botColor, midColor, smoothstep(-0.05, 0.25, h));
          col = mix(col, topColor, smoothstep(0.25, 0.75, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyMat = skyMat;
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    this.hemiLight = new THREE.HemisphereLight(0xfde68a, 0x3b1d5e, 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffedd5, 1.9);
    this.sunLight.position.set(90, 120, 60);
    this.scene.add(this.sunLight);
  }

  createGlassBuildingTexture(tintHex) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#3b1f5e');
    grad.addColorStop(1, tintHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 10; y < 248; y += 18) {
      for (let x = 8; x < 120; x += 20) {
        ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255, 224, 150, 0.85)' : 'rgba(56, 242, 255, 0.55)';
        ctx.fillRect(x, y, 12, 10);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  buildViceCity() {
    // Glossy reflective asphalt ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 380),
      new THREE.MeshStandardMaterial({ color: 0x1e162e, roughness: 0.22, metalness: 0.45 })
    );
    ground.rotation.x = -Math.PI / 2;
    this.scene.add(ground);

    // Wide Roads + Neon Gold Lane Lines
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x261d38, roughness: 0.18, metalness: 0.5 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffcf56 });
    for (let i = -120; i <= 120; i += 40) {
      const rx = new THREE.Mesh(new THREE.PlaneGeometry(340, 11), roadMat);
      rx.rotation.x = -Math.PI / 2; rx.position.set(0, 0.03, i);
      this.scene.add(rx);

      const rz = new THREE.Mesh(new THREE.PlaneGeometry(11, 340), roadMat);
      rz.rotation.x = -Math.PI / 2; rz.position.set(i, 0.035, 0);
      this.scene.add(rz);

      const dash = new THREE.Mesh(new THREE.PlaneGeometry(320, 0.26), lineMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.04, i);
      this.scene.add(dash);
    }

    // Shared Reflective Glass Materials for fast 60 FPS rendering
    const sharedTex = this.createGlassBuildingTexture('#2a1746');
    const sharedBldgMat = new THREE.MeshStandardMaterial({ map: sharedTex, roughness: 0.18, metalness: 0.65 });
    const neonPurpleMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x38f2ff });

    // 8 Landmark Skyscrapers with Neon Roof Trims
    LOCATIONS.forEach((loc, idx) => {
      const h = loc.id === 'meridian_tower' ? 52 : (loc.id === 'underground_tunnel' ? 7 : 22 + (idx % 3) * 6);
      const w = loc.id === 'harbor_warehouse' ? 22 : 16;
      const d = 16;
      const mat = new THREE.MeshStandardMaterial({
        map: this.createGlassBuildingTexture(loc.color),
        roughness: 0.16, metalness: 0.7
      });
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      bldg.position.set(loc.x, h / 2, loc.z - 12);
      this.scene.add(bldg);
      this.colliders.push({ x: loc.x, z: loc.z - 12, hw: w / 2 + 1.2, hd: d / 2 + 1.2 });

      // Neon Roof Halo
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), idx % 2 === 0 ? neonPurpleMat : neonCyanMat);
      trim.position.set(loc.x, h + 0.2, loc.z - 12);
      this.scene.add(trim);

      // Landmark Gold Beacon
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 24, 6),
        new THREE.MeshBasicMaterial({ color: 0xffcf56, transparent: true, opacity: 0.35 })
      );
      beacon.position.set(loc.x, 12, loc.z);
      this.scene.add(beacon);
    });

    // Filler Skyline Towers + Vice-City Palm Trees
    const fillerCoords = [
      [-40, -20], [40, -20], [-40, 20], [40, 20], [-120, -20], [120, 40],
      [-40, -100], [40, -100], [-40, 100], [40, 100], [-120, 100], [120, -100]
    ];
    fillerCoords.forEach(([fx, fz], idx) => {
      const h = 18 + (idx % 4) * 10;
      const b = new THREE.Mesh(new THREE.BoxGeometry(14, h, 14), sharedBldgMat);
      b.position.set(fx, h / 2, fz);
      this.scene.add(b);
      this.colliders.push({ x: fx, z: fz, hw: 8, hd: 8 });
    });

    // Palm Trees along main boulevard
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
    for (let i = -100; i <= 100; i += 25) {
      const palm = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 6.5, 6), trunkMat);
      trunk.position.y = 3.25;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 7), leafMat);
      crown.position.y = 6.8;
      palm.add(trunk, crown);
      palm.position.set(i + 7.5, 0, 7.5);
      this.scene.add(palm);
    }
  }

  createFallbackHuman(coatColor) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.35), new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.4 }));
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe5b899, roughness: 0.5 }));
    head.position.y = 1.92;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.26), new THREE.MeshStandardMaterial({ color: 0x1e1b2e }));
    legL.position.set(-0.18, 0.42, 0);
    const legR = legL.clone(); legR.position.x = 0.18;
    g.add(torso, head, legL, legR);
    return g;
  }

  buildPlayerAndPartner() {
    this.player = new THREE.Group();
    this.playerFallback = this.createFallbackHuman(0x3b82f6);
    this.player.add(this.playerFallback);
    this.player.position.set(0, 0, 8);
    this.scene.add(this.player);

    this.partner = new THREE.Group();
    this.partnerFallback = this.createFallbackHuman(0xec4899);
    this.partner.add(this.partnerFallback);
    this.partner.position.set(4, 0, 8);
    this.partner.visible = false;
    this.scene.add(this.partner);
  }

  loadRealHumanModels() {
    const loader = new GLTFLoader();
    loader.load(HUMAN_GLB_URL, (gltf) => {
      // Replace player fallback with real rigged 3D human model + animations
      const model = gltf.scene;
      model.scale.set(1.05, 1.05, 1.05);
      model.rotation.y = Math.PI;
      this.player.remove(this.playerFallback);
      this.player.add(model);

      const mixer = new THREE.AnimationMixer(model);
      const idleClip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
      const runClip = gltf.animations.find((a) => a.name === 'Run') || gltf.animations[1];
      if (idleClip && runClip) {
        const idleAct = mixer.clipAction(idleClip);
        const runAct = mixer.clipAction(runClip);
        idleAct.play();
        this.playerAnim = { mixer, idle: idleAct, run: runAct, active: 'idle' };
        this.mixers.push(mixer);
      }
    }, undefined, () => {
      // Silently keep clean humanoid fallback if offline
    });
  }

  createSportsCar(bodyColor, underglowColor) {
    const car = new THREE.Group();
    const bodyGroup = new THREE.Group();

    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.85, roughness: 0.14 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.95, roughness: 0.08 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.62, 4.6), paintMat);
    chassis.position.y = 0.58;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.56, 2.2), glassMat);
    cabin.position.set(0, 1.12, -0.25);
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.38), paintMat);
    spoiler.position.set(0, 1.05, -2.1);

    // Neon Underglow Strip
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 4.2),
      new THREE.MeshBasicMaterial({ color: underglowColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.08;

    // Headlights & Tail Lights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.08), hlMat);
    hl.position.set(0, 0.62, 2.31);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.08), tlMat);
    tl.position.set(0, 0.65, -2.31);

    bodyGroup.add(chassis, cabin, spoiler, hl, tl);
    car.add(bodyGroup, glow);

    // 4 Spinning Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 });
    const wheels = [];
    [[-1.05, 0.36, 1.4], [1.05, 0.36, 1.4], [-1.05, 0.36, -1.4], [1.05, 0.36, -1.4]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      car.add(w);
      wheels.push(w);
    });

    return { mesh: car, bodyGroup, wheels };
  }

  buildSportsSedans() {
    const carA = this.createSportsCar(0x9333ea, 0xe879f9); // Vice Purple Sports Sedan
    carA.mesh.position.set(-6, 0, 14);
    this.scene.add(carA.mesh);

    const carB = this.createSportsCar(0x06b6d4, 0x38f2ff); // Neon Cyan Sports Sedan
    carB.mesh.position.set(6, 0, 14);
    this.scene.add(carB.mesh);

    this.cars.push({ id: 'car_A', name: 'Vice Interceptor A', ...carA });
    this.cars.push({ id: 'car_B', name: 'Vice Interceptor B', ...carB });
  }

  buildInteractables() {
    const evGeo = new THREE.OctahedronGeometry(0.48, 0);
    const evMat = new THREE.MeshStandardMaterial({ color: 0xffcf56, emissive: 0xd97706, roughness: 0.15, metalness: 0.8 });

    EVIDENCE.forEach((ev) => {
      const m = new THREE.Mesh(evGeo, evMat);
      m.position.set(ev.x, 1.15, ev.z);
      this.scene.add(m);
      this.evidenceMeshes.set(ev.id, m);
    });

    NPCS.forEach((npc) => {
      const m = this.createFallbackHuman(0xf59e0b);
      m.position.set(npc.x, 0, npc.z);
      this.scene.add(m);
      this.npcMeshes.set(npc.id, m);
    });
  }

  buildRain() {
    const count = 450;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 32;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.2, transparent: true, opacity: 0.55 });
    this.rainParticles = new THREE.Points(geo, mat);
    this.rainParticles.visible = false; // Starts Clear & Bright!
    this.scene.add(this.rainParticles);
  }

  setGraphicsQuality(level) {
    if (level === 'low') this.renderer.setPixelRatio(0.85);
    else if (level === 'high') this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.85));
    else this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.3));
  }

  toggleCamera() {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.player.visible = (this.cameraMode === 'third' && !this.inCar);
    return this.cameraMode;
  }

  cycleWeather() {
    const modes = ['day', 'sunset', 'night', 'rain'];
    const curr = this.weather === 'rain' ? 'rain' : this.timeMode;
    const next = modes[(modes.indexOf(curr) + 1) % modes.length];

    this.rainParticles.visible = (next === 'rain');
    this.weather = next === 'rain' ? 'rain' : 'clear';
    this.timeMode = next === 'rain' ? 'night' : next;

    if (this.timeMode === 'day') {
      this.skyMat.uniforms.topColor.value.set(0x2e1065);
      this.skyMat.uniforms.midColor.value.set(0xc026d3);
      this.skyMat.uniforms.botColor.value.set(0xfb923c);
      this.scene.fog.color.set(0x7c4a8a);
      this.sunLight.intensity = 1.9;
      this.hemiLight.intensity = 1.15;
    } else if (this.timeMode === 'sunset') {
      this.skyMat.uniforms.topColor.value.set(0x3b0764);
      this.skyMat.uniforms.midColor.value.set(0xec4899);
      this.skyMat.uniforms.botColor.value.set(0xf59e0b);
      this.scene.fog.color.set(0x831843);
      this.sunLight.intensity = 1.5;
      this.hemiLight.intensity = 0.95;
    } else {
      this.skyMat.uniforms.topColor.value.set(0x090514);
      this.skyMat.uniforms.midColor.value.set(0x2e1065);
      this.skyMat.uniforms.botColor.value.set(0x4c1d95);
      this.scene.fog.color.set(0x160c2b);
      this.sunLight.intensity = 0.8;
      this.hemiLight.intensity = 0.7;
    }
    return next.toUpperCase();
  }

  toggleCar() {
    if (this.inCar) {
      this.inCar = false;
      this.player.position.set(this.activeCar.mesh.position.x + 2.6, 0, this.activeCar.mesh.position.z);
      this.player.visible = (this.cameraMode === 'third');
      this.activeCar = null;
      this.carVel = 0;
      return { inCar: false };
    } else {
      let nearest = null;
      let minDist = 7.0;
      for (const c of this.cars) {
        const d = this.player.position.distanceTo(c.mesh.position);
        if (d < minDist) { minDist = d; nearest = c; }
      }
      if (nearest) {
        this.inCar = true;
        this.activeCar = nearest;
        this.player.visible = false;
        this.yaw = nearest.mesh.rotation.y + Math.PI;
        return { inCar: true, carName: nearest.name };
      }
      return { inCar: false, msg: 'Walk closer to a car to drive.' };
    }
  }

  checkCollision(nx, nz) {
    for (const c of this.colliders) {
      if (Math.abs(nx - c.x) < c.hw && Math.abs(nz - c.z) < c.hd) return true;
    }
    return Math.abs(nx) > 160 || Math.abs(nz) > 160;
  }

  update(dt, joyX, joyY, collectedIds) {
    // Update skeletal human animations
    for (const m of this.mixers) m.update(dt);

    // Animate evidence crystals
    const t = performance.now() * 0.0025;
    this.evidenceMeshes.forEach((mesh, id) => {
      if (collectedIds.includes(id)) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        mesh.rotation.y = t;
        mesh.position.y = 1.15 + Math.sin(t * 2) * 0.16;
      }
    });

    // Smooth partner interpolation
    if (this.partner.visible) {
      const k = 1 - Math.exp(-10 * dt);
      this.partner.position.lerp(this.partnerTarget, k);
      this.partner.rotation.y += (this.partnerRotY - this.partner.rotation.y) * k;
    }

    // Engineering-grade Smooth Car & Character Physics
    if (this.inCar && this.activeCar) {
      const throttle = -joyY;
      const accelRate = throttle >= 0 ? 34 : 26;
      this.carVel += throttle * accelRate * dt;
      this.carVel *= Math.pow(0.28, dt); // Smooth aerodynamic drag
      this.carVel = THREE.MathUtils.clamp(this.carVel, -16, 36);

      // Smooth steering & chassis roll/pitch suspension
      const targetSteer = -joyX * 0.6;
      this.carSteer += (targetSteer - this.carSteer) * (1 - Math.exp(-10 * dt));

      if (Math.abs(this.carVel) > 0.4) {
        const dir = this.carVel >= 0 ? 1 : -1;
        this.activeCar.mesh.rotation.y += this.carSteer * 3.4 * dt * dir * Math.min(1, Math.abs(this.carVel) / 10);
      }

      const nx = this.activeCar.mesh.position.x + Math.sin(this.activeCar.mesh.rotation.y) * this.carVel * dt;
      const nz = this.activeCar.mesh.position.z + Math.cos(this.activeCar.mesh.rotation.y) * this.carVel * dt;
      if (!this.checkCollision(nx, nz)) {
        this.activeCar.mesh.position.x = nx;
        this.activeCar.mesh.position.z = nz;
      } else {
        this.carVel *= -0.35;
      }

      // Suspension body roll & pitch + wheel spin
      this.activeCar.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.activeCar.bodyGroup.rotation.z, -this.carSteer * (this.carVel * 0.008), 0.15);
      this.activeCar.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.activeCar.bodyGroup.rotation.x, -throttle * 0.045, 0.15);
      this.activeCar.wheels.forEach((w) => { w.rotation.x += this.carVel * dt * 2.2; });

      this.player.position.copy(this.activeCar.mesh.position);
      this.player.rotation.y = this.activeCar.mesh.rotation.y;
    } else {
      // Smooth character acceleration & animation switching
      const maxSpeed = 11.5;
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const tx = (fx * -joyY + rx * joyX) * maxSpeed;
      const tz = (fz * -joyY + rz * joyX) * maxSpeed;

      const damp = 1 - Math.exp(-12 * dt);
      this.playerVel.x += (tx - this.playerVel.x) * damp;
      this.playerVel.y += (tz - this.playerVel.y) * damp;

      const nx = this.player.position.x + this.playerVel.x * dt;
      const nz = this.player.position.z + this.playerVel.y * dt;
      if (!this.checkCollision(nx, nz)) {
        this.player.position.x = nx;
        this.player.position.z = nz;
      }

      const speedMag = this.playerVel.length();
      if (speedMag > 0.6) {
        const targetRot = Math.atan2(this.playerVel.x, this.playerVel.y);
        let diff = targetRot - this.player.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.rotation.y += diff * (1 - Math.exp(-14 * dt));
      }

      // Crossfade Idle <-> Run on real 3D human model
      if (this.playerAnim.mixer) {
        const want = speedMag > 1.0 ? 'run' : 'idle';
        if (want !== this.playerAnim.active) {
          const from = this.playerAnim[this.playerAnim.active];
          const to = this.playerAnim[want];
          to.reset().fadeIn(0.2).play();
          from.fadeOut(0.2);
          this.playerAnim.active = want;
        }
      }
    }

    // Frame-rate independent smooth GTA Camera
    const targetPos = this.inCar ? this.activeCar.mesh.position : this.player.position;
    const camDamp = 1 - Math.exp(-9 * dt);
    if (this.cameraMode === 'first') {
      const eyeY = this.inCar ? 1.55 : 1.78;
      this.camera.position.set(targetPos.x, eyeY, targetPos.z);
      const lookYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      this.camera.lookAt(
        targetPos.x - Math.sin(lookYaw) * 10,
        eyeY + Math.sin(this.pitch) * 6,
        targetPos.z - Math.cos(lookYaw) * 10
      );
    } else {
      const dist = this.inCar ? 9.2 : 5.4;
      const height = this.inCar ? 3.8 : 2.8;
      const camYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      const desired = new THREE.Vector3(
        targetPos.x + Math.sin(camYaw) * dist,
        height - this.pitch * 2.4,
        targetPos.z + Math.cos(camYaw) * dist
      );
      this.camera.position.lerp(desired, camDamp);
      this.camera.lookAt(targetPos.x, 1.45, targetPos.z);
    }

    if (this.rainParticles && this.rainParticles.visible) {
      this.rainParticles.position.set(targetPos.x, 0, targetPos.z);
      const arr = this.rainParticles.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= 28 * dt;
        if (arr[i] < 0) arr[i] = 30;
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  updatePartner(payload) {
    this.partner.visible = true;
    this.partnerTarget.set(payload.x, payload.y || 0, payload.z);
    this.partnerRotY = payload.rotY || 0;
  }

  getNearestInteractable(collectedIds) {
    const p = this.player.position;
    for (const ev of EVIDENCE) {
      if (collectedIds.includes(ev.id)) continue;
      if (Math.hypot(p.x - ev.x, p.z - ev.z) < 4.8) return { type: 'evidence', data: ev };
    }
    for (const npc of NPCS) {
      if (Math.hypot(p.x - npc.x, p.z - npc.z) < 5.2) return { type: 'npc', data: npc };
    }
    return null;
  }

  getCurrentLocationName() {
    let best = 'Vice Blvd';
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
