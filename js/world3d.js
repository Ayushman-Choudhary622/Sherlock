// PROJECT SHERLOCK v3 — Bright GTA-6-Style Island Metropolis, Real Web GLB Humans & Cars, Crash Physics, Ships, Planes & Clouds
import * as THREE from 'https://esm.sh/three@0.165.0';
import { GLTFLoader } from 'https://esm.sh/three@0.165.0/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'https://esm.sh/three@0.165.0/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'https://esm.sh/three@0.165.0/examples/jsm/utils/SkeletonUtils.js';
import { LOCATIONS, EVIDENCE, NPCS, ISLAND_BOUNDS } from './storyData.js';

const SOLDIER_GLB = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r165/examples/models/gltf/Soldier.glb';
const MICHELLE_GLB = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r165/examples/models/gltf/Michelle.glb';
const FERRARI_GLB = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r165/examples/models/gltf/ferrari.glb';

export class World3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks; // { onCrash(intensity) }

    this.scene = new THREE.Scene();
    this.timeMode = 'day'; // 'day' | 'sunset' | 'night'
    this.weather = 'clear'; // 'clear' | 'rain'
    this.scene.background = new THREE.Color(0x60c5f7);
    this.scene.fog = new THREE.Fog(0x9be2ff, 120, 420);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 650);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // Player & Physics State
    this.cameraMode = 'third';
    this.avatarChoice = 'detective_a';
    this.yaw = Math.PI;
    this.pitch = -0.14;
    this.inCar = false;
    this.activeCar = null;
    this.carVel = 0;
    this.carSteer = 0;
    this.crashCooldown = 0;
    this.camShake = 0;
    this.playerVel = new THREE.Vector2(0, 0);
    this.partnerTarget = new THREE.Vector3(6, 0, 10);
    this.partnerRotY = 0;
    this.partnerInCar = false;
    this.partnerCarId = null;

    // Collections
    this.evidenceMeshes = new Map();
    this.npcMeshes = new Map();
    this.npcEntities = [];
    this.pedestrians = [];
    this.cars = [];
    this.trafficCars = [];
    this.colliders = []; // { x, z, hw, hd }
    this.mixers = [];
    this.clouds = [];
    this.ships = [];
    this.airplanes = [];
    this.smokePuffs = [];
    this.streetLightBulbs = [];
    this.playerAnim = { mixer: null, idle: null, run: null, active: 'idle' };
    this.partnerAnim = { mixer: null, idle: null, run: null, active: 'idle' };
    this.loadedHumans = { soldier: null, michelle: null };
    this.waypoint = null;
    this.waypointMesh = null;

    this.initSkyAndLights();
    this.buildOceanAndIsland();
    this.buildRoadNetwork();
    this.buildDistrictLandmarks();
    this.buildCityBlocks();
    this.buildSkyPropsAndShips();
    this.buildPlayerAndPartner();
    this.buildDrivableCars();
    this.buildTrafficCars();
    this.buildInteractables();
    this.buildPedestrians();
    this.buildWaypointBeacon();
    this.buildRain();

    // Progressive async streaming of real web 3D GLB humans & cars
    this.loadWebGLBAssets();

    window.addEventListener('resize', () => this.onResize());
  }

  initSkyAndLights() {
    const skyGeo = new THREE.SphereGeometry(540, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x0284c7) },
        midColor: { value: new THREE.Color(0x38bdf8) },
        botColor: { value: new THREE.Color(0xe0f2fe) }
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
          vec3 col = mix(botColor, midColor, smoothstep(-0.02, 0.28, h));
          col = mix(col, topColor, smoothstep(0.28, 0.78, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));

    // Bright Sun Disc
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
    );
    this.sunDisc.position.set(220, 260, -180);
    this.sunDisc.lookAt(0, 0, 0);
    this.scene.add(this.sunDisc);

    // Bright mobile-safe lighting (guarantees zero black surfaces on any GPU)
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xe0f7ff, 0x94a3b8, 1.35);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    this.sunLight.position.set(110, 160, 80);
    this.scene.add(this.sunLight);
  }

  buildOceanAndIsland() {
    // Vast shimmering turquoise ocean extending to the horizon
    const oceanGeo = new THREE.PlaneGeometry(1800, 1800, 16, 16);
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.22,
      metalness: 0.15
    });
    this.ocean = new THREE.Mesh(oceanGeo, this.oceanMat);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.y = -0.55;
    this.scene.add(this.ocean);

    // Golden Sandy Beach apron around the island
    const beach = new THREE.Mesh(
      new THREE.BoxGeometry(426, 0.45, 426),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9, metalness: 0.02 })
    );
    beach.position.y = -0.35;
    this.scene.add(beach);

    // Main Elevated City Island Slab
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(390, 0.5, 390),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85, metalness: 0.05 })
    );
    island.position.y = -0.22;
    this.scene.add(island);

    // Concrete Seawall Perimeter + Guard Posts (physical map boundary)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    const edge = ISLAND_BOUNDS + 2;
    const sides = [
      { x: 0, z: -edge, w: edge * 2 + 4, d: 2 },
      { x: 0, z: edge, w: edge * 2 + 4, d: 2 },
      { x: -edge, z: 0, w: 2, d: edge * 2 + 4 },
      { x: edge, z: 0, w: 2, d: edge * 2 + 4 }
    ];
    sides.forEach((s) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(s.w, 1.3, s.d), wallMat);
      w.position.set(s.x, 0.45, s.z);
      this.scene.add(w);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.18, s.d), railMat);
      trim.position.set(s.x, 1.15, s.z);
      this.scene.add(trim);
    });

    // Coastal Lighthouse at SE corner
    const lh = new THREE.Group();
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, 18, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    lhBase.position.y = 9;
    const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.0, 4.5, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }));
    lhStripe.position.y = 10;
    const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.5, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lhTop.position.y = 19;
    lh.add(lhBase, lhStripe, lhTop);
    lh.position.set(184, 0, 184);
    this.scene.add(lh);
    this.colliders.push({ x: 184, z: 184, hw: 4, hd: 4 });
  }

  buildRoadNetwork() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.08 });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const coords = [-140, -70, 0, 70, 140];
    for (const c of coords) {
      const rx = new THREE.Mesh(new THREE.PlaneGeometry(376, 13), roadMat);
      rx.rotation.x = -Math.PI / 2;
      rx.position.set(0, 0.05, c);
      this.scene.add(rx);

      const rz = new THREE.Mesh(new THREE.PlaneGeometry(13, 376), roadMat);
      rz.rotation.x = -Math.PI / 2;
      rz.position.set(c, 0.06, 0);
      this.scene.add(rz);

      const lineX = new THREE.Mesh(new THREE.PlaneGeometry(370, 0.25), yellowLineMat);
      lineX.rotation.x = -Math.PI / 2;
      lineX.position.set(0, 0.07, c);
      this.scene.add(lineX);

      const lineZ = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 370), yellowLineMat);
      lineZ.rotation.x = -Math.PI / 2;
      lineZ.position.set(c, 0.075, 0);
      this.scene.add(lineZ);
    }

    // Crosswalks & Streetlamps at major intersections
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    for (let x = -140; x <= 140; x += 70) {
      for (let z = -140; z <= 140; z += 70) {
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), whiteLineMat);
        cw.rotation.x = -Math.PI / 2;
        cw.position.set(x, 0.08, z + 7.5);
        this.scene.add(cw);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 6), poleMat);
        pole.position.set(x + 8.5, 3.1, z + 8.5);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), poleMat);
        arm.position.set(x + 7.7, 6.1, z + 8.5);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bulbMat);
        bulb.position.set(x + 6.9, 5.95, z + 8.5);
        this.scene.add(pole, arm, bulb);
        this.streetLightBulbs.push(bulb);
      }
    }
  }

  makeFacadeTexture(bgTop, bgBot, winColor, label = '') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, bgTop);
    g.addColorStop(1, bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 18; y < 236; y += 26) {
      for (let x = 14; x < 242; x += 28) {
        ctx.fillStyle = winColor;
        ctx.fillRect(x, y, 16, 15);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.strokeRect(x, y, 16, 15);
      }
    }
    if (label) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(18, 6, 220, 28);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 128, 25);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  makeSignBoard(text, bg = '#0f172a', fg = '#fbbf24') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex });
  }

  addSolidBox(parent, w, h, d, x, y, z, mat, worldOffsetX = 0, worldOffsetZ = 0, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (addCol) {
      this.colliders.push({ x: worldOffsetX + x, z: worldOffsetZ + z, hw: w / 2 + 0.8, hd: d / 2 + 0.8 });
    }
    return m;
  }

  buildDistrictLandmarks() {
    LOCATIONS.forEach((loc) => {
      const grp = new THREE.Group();
      const ox = loc.x;
      const oz = loc.z - 16; // Positioned right behind the location plaza
      grp.position.set(ox, 0, oz);

      if (loc.type === 'hq') {
        const stone = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#e2e8f0', '#cbd5e1', '#1d4ed8'), roughness: 0.6 });
        this.addSolidBox(grp, 24, 14, 16, 0, 7, 0, stone, ox, oz);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(25, 1.2, 17), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
        roof.position.set(0, 14.6, 0);
        // Helipad H on roof
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x334155 }));
        pad.position.set(0, 15.3, 0);
        const radar = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        radar.position.set(-7, 16.5, -3);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), this.makeSignBoard('CENTRAL POLICE HQ', '#1e3a8a', '#f8fafc'));
        sign.position.set(0, 11.5, 8.1);
        grp.add(roof, pad, radar, sign);
      } else if (loc.type === 'station') {
        const brick = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#b45309', '#92400e', '#fef08a'), roughness: 0.75 });
        this.addSolidBox(grp, 26, 12, 16, 0, 6, 0, brick, ox, oz);
        // Clocktower
        this.addSolidBox(grp, 6, 24, 6, -9, 12, 5, brick, ox, oz);
        const clock = new THREE.Mesh(new THREE.CircleGeometry(1.8, 16), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
        clock.position.set(-9, 20, 8.1);
        // Vintage railcar outside
        const railCar = new THREE.Mesh(new THREE.BoxGeometry(12, 3.6, 3.6), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 }));
        railCar.position.set(16, 1.8, 2);
        this.colliders.push({ x: ox + 16, z: oz + 2, hw: 6.5, hd: 2.3 });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.6), this.makeSignBoard('RAILWAY ARCHIVE 1928', '#451a03', '#fbbf24'));
        sign.position.set(2, 9.5, 8.1);
        grp.add(clock, railCar, sign);
      } else if (loc.type === 'tower') {
        const glass1 = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#0284c7', '#0369a1', '#bae6fd'), roughness: 0.25, metalness: 0.22 });
        const glass2 = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#38bdf8', '#0284c7', '#e0f2fe'), roughness: 0.25, metalness: 0.22 });
        this.addSolidBox(grp, 22, 26, 20, 0, 13, 0, glass1, ox, oz);
        this.addSolidBox(grp, 16, 26, 14, 0, 38, 0, glass2, ox, oz, false);
        this.addSolidBox(grp, 10, 14, 10, 0, 56, 0, glass1, ox, oz, false);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 14, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        spire.position.set(0, 70, 0);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), this.makeSignBoard('MERIDIAN FINTECH', '#0c4a6e', '#38bdf8'));
        sign.position.set(0, 18, 10.2);
        grp.add(spire, sign);
      } else if (loc.type === 'hospital') {
        const whiteMat = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#f8fafc', '#e2e8f0', '#38bdf8'), roughness: 0.55 });
        this.addSolidBox(grp, 26, 15, 16, 0, 7.5, 0, whiteMat, ox, oz);
        const crossMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.4, 0.3), crossMat);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.5, 0.3), crossMat);
        c1.position.set(0, 11.5, 8.2);
        c2.position.set(0, 11.5, 8.2);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xbe123c }));
        canopy.position.set(0, 4.2, 10.5);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), this.makeSignBoard('ST. JUDE HOSPITAL', '#ffffff', '#e11d48'));
        sign.position.set(0, 6.2, 8.15);
        grp.add(c1, c2, canopy, sign);
      } else if (loc.type === 'harbor') {
        const steel = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
        this.addSolidBox(grp, 26, 10, 18, 0, 5, 0, steel, ox, oz);
        // Stacked shipping containers
        const cCols = [0xef4444, 0x2563eb, 0x16a34a, 0xf59e0b];
        cCols.forEach((col, i) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 3.2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
          box.position.set(-16 + (i % 2) * 8, 1.6 + Math.floor(i / 2) * 3.2, 6);
          grp.add(box);
        });
        this.colliders.push({ x: ox - 12, z: oz + 6, hw: 8.5, hd: 3 });
        // Wooden Pier extending right
        const pier = new THREE.Mesh(new THREE.BoxGeometry(24, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x92400e }));
        pier.position.set(20, 0.3, 12);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), this.makeSignBoard('PIER 9 WAREHOUSE', '#7c2d12', '#fef08a'));
        sign.position.set(0, 8.2, 9.15);
        grp.add(pier, sign);
      } else if (loc.type === 'mansion') {
        const marble = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#f5f3ff', '#ddd6fe', '#4c1d95'), roughness: 0.45 });
        this.addSolidBox(grp, 24, 12, 16, 0, 6, 0, marble, ox, oz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(16, 6, 4), new THREE.MeshStandardMaterial({ color: 0x4c1d95 }));
        roof.rotation.y = Math.PI / 4;
        roof.position.set(0, 15, 0);
        // Classical front columns
        for (let cx = -8; cx <= 8; cx += 4) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
          col.position.set(cx, 4.5, 8.8);
          grp.add(col);
        }
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), this.makeSignBoard('BLACKWOOD ESTATE', '#3b0764', '#fbbf24'));
        sign.position.set(0, 10.5, 8.15);
        grp.add(roof, sign);
      } else if (loc.type === 'museum') {
        const sand = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
        this.addSolidBox(grp, 26, 11, 18, 0, 5.5, 0, sand, ox, oz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }));
        dome.position.set(0, 11, 0);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.5), this.makeSignBoard('CITY MUSEUM', '#78350f', '#fef9c3'));
        sign.position.set(0, 9, 9.15);
        grp.add(dome, sign);
      } else if (loc.type === 'tunnel') {
        const rock = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
        this.addSolidBox(grp, 16, 9, 12, 0, 4.5, 0, rock, ox, oz);
        const gate = new THREE.Mesh(new THREE.BoxGeometry(6, 5.5, 1), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        gate.position.set(0, 2.75, 6.1);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), this.makeSignBoard('SUB-TUNNEL GATE 4', '#0f172a', '#f59e0b'));
        sign.position.set(0, 7.6, 6.2);
        grp.add(gate, sign);
      } else if (loc.type === 'school') {
        const redBrick = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#dc2626', '#b91c1c', '#fef9c3'), roughness: 0.7 });
        this.addSolidBox(grp, 28, 12, 14, 0, 6, 0, redBrick, ox, oz);
        const cupola = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 7, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        cupola.position.set(0, 15.5, 0);
        // Campus sports court in front-side
        const court = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8 }));
        court.rotation.x = -Math.PI / 2;
        court.position.set(-22, 0.09, 6);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.6), this.makeSignBoard('VERIDIA HIGH & INSTITUTE', '#7f1d1d', '#ffffff'));
        sign.position.set(0, 9.8, 7.15);
        grp.add(cupola, court, sign);
      } else if (loc.type === 'factory') {
        const metal = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#64748b', '#475569', '#fde047'), roughness: 0.6 });
        this.addSolidBox(grp, 26, 11, 18, 0, 5.5, 0, metal, ox, oz);
        // Twin tall smokestacks + storage silo
        for (const sx of [-7, 7]) {
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 22, 10), new THREE.MeshStandardMaterial({ color: 0x334155 }));
          stack.position.set(sx, 11, -3);
          grp.add(stack);
          const puff = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.6 }));
          puff.position.set(ox + sx, 23, oz - 3);
          this.scene.add(puff);
          this.smokePuffs.push({ mesh: puff, baseX: ox + sx, baseY: 23, baseZ: oz - 3, phase: sx });
        }
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 13, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        silo.position.set(16, 6.5, 0);
        this.colliders.push({ x: ox + 16, z: oz, hw: 3.5, hd: 3.5 });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), this.makeSignBoard('IRONWORKS FACTORY', '#1e293b', '#facc15'));
        sign.position.set(0, 8.8, 9.15);
        grp.add(silo, sign);
      } else if (loc.type === 'mine') {
        const earth = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.92 });
        this.addSolidBox(grp, 24, 10, 16, 0, 5, 0, earth, ox, oz);
        const arch = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 2), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
        arch.position.set(0, 3, 8.5);
        const portal = new THREE.Mesh(new THREE.BoxGeometry(5, 4.6, 0.6), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        portal.position.set(0, 2.3, 9.3);
        const cart = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 3), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        cart.position.set(6, 0.7, 11);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), this.makeSignBoard('SILVERWOOD QUARRY MINE', '#451a03', '#fde68a'));
        sign.position.set(0, 8.4, 8.2);
        grp.add(arch, portal, cart, sign);
      } else if (loc.type === 'cafe') {
        // Lush Central Park lawn + Cafe pavilion + pond
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 32), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 }));
        lawn.position.set(0, 0.08, 12);
        const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 20), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2 }));
        pond.rotation.x = -Math.PI / 2;
        pond.position.set(-8, 0.17, 16);
        const cafeBody = new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#ec4899', '#be185d', '#fef9c3'), roughness: 0.5 });
        this.addSolidBox(grp, 16, 7, 12, 8, 3.5, 0, cafeBody, ox, oz);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        awning.position.set(8, 4.2, 7.5);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.4), this.makeSignBoard('NOIR CAFE & PARK', '#831843', '#fef08a'));
        sign.position.set(8, 6.2, 6.15);
        grp.add(lawn, pond, awning, sign);
      }

      // Tall Gold Landmark Beacon Pillar (subtle vertical glow)
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 36, 8),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.35 })
      );
      beacon.position.set(loc.x, 18, loc.z);
      this.scene.add(grp, beacon);
    });
  }

  buildCityBlocks() {
    // Diverse modern offices, pastel Vice apartments, shops, parks & palm trees filling the city grid
    const palettes = [
      ['#f472b6', '#db2777', '#fef08a', 'APARTMENTS'],
      ['#38bdf8', '#0284c7', '#e0f2fe', 'TECH OFFICE'],
      ['#fbbf24', '#d97706', '#ffffff', 'CITY PLAZA'],
      ['#34d399', '#059669', '#ecfdf5', 'INSTITUTE'],
      ['#a78bfa', '#7c3aed', '#f5f3ff', 'SUITES']
    ];
    const mats = palettes.map(([a, b, w, lbl]) =>
      new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture(a, b, w, lbl), roughness: 0.45, metalness: 0.1 })
    );

    const blockCenters = [
      [-35, -35], [35, -35], [-35, 35], [35, -105], [-35, -105],
      [105, -105], [-105, -105], [-105, 35], [105, 35], [105, 115], [-35, 105], [45, -35]
    ];

    blockCenters.forEach(([bx, bz], i) => {
      const h = 14 + (i % 4) * 8;
      const w = 15 + (i % 2) * 4;
      const d = 14;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[i % mats.length]);
      b.position.set(bx, h / 2, bz);
      this.scene.add(b);
      this.colliders.push({ x: bx, z: bz, hw: w / 2 + 0.8, hd: d / 2 + 0.8 });

      // Rooftop AC / accent trim
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x38bdf8 : 0xf472b6 }));
      trim.position.set(bx, h + 0.25, bz);
      this.scene.add(trim);
    });

    // Palm Trees along main avenues
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
    for (let i = -165; i <= 165; i += 33) {
      for (const offset of [9.5, -9.5]) {
        const palm = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 6.2, 6), trunkMat);
        trunk.position.y = 3.1;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.0, 7), leafMat);
        crown.position.y = 6.6;
        palm.add(trunk, crown);
        palm.position.set(i + 12, 0, offset);
        this.scene.add(palm);
        this.colliders.push({ x: i + 12, z: offset, hw: 0.7, hd: 0.7 });
      }
    }
  }

  buildSkyPropsAndShips() {
    // 18 Fluffy 3D Clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 18; i++) {
      const c = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + p * 1.4, 8, 8), cloudMat);
        puff.position.set((p - 1) * 5.5, p === 1 ? 1.5 : 0, 0);
        puff.scale.set(1.4, 0.65, 1.0);
        c.add(puff);
      }
      c.position.set((Math.random() - 0.5) * 550, 72 + Math.random() * 42, (Math.random() - 0.5) * 550);
      this.scene.add(c);
      this.clouds.push({ mesh: c, speed: 1.8 + Math.random() * 2.2 });
    }

    // 4 Ocean Vessels (Cargo ships & Yachts) cruising outside the island seawall
    const shipRadii = [245, 275, 310, 260];
    const shipColors = [0xef4444, 0xf8fafc, 0x2563eb, 0xf59e0b];
    shipRadii.forEach((rad, i) => {
      const s = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 18), new THREE.MeshStandardMaterial({ color: shipColors[i], roughness: 0.5 }));
      hull.position.y = 1.2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 5.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      deck.position.set(0, 3.6, -4);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3.2), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      cabin.position.set(0, 5.3, -4);
      s.add(hull, deck, cabin);
      this.scene.add(s);
      this.ships.push({ mesh: s, radius: rad, angle: (i * Math.PI) / 2, speed: 0.045 + i * 0.01 });
    });

    // 2 Commercial Airplanes + 1 Police Helicopter flying overhead
    for (let i = 0; i < 2; i++) {
      const plane = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      body.rotation.x = Math.PI / 2;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 3.2), new THREE.MeshStandardMaterial({ color: i === 0 ? 0x0284c7 : 0xec4899 }));
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 2.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      tail.position.set(0, 1.6, -5.8);
      plane.add(body, wings, tail);
      plane.position.set(-280 + i * 200, 88 + i * 18, -100 + i * 160);
      this.scene.add(plane);
      this.airplanes.push({ mesh: plane, radius: 220 + i * 60, angle: i * 3, speed: 0.14, y: 86 + i * 16 });
    }
  }

  createFallbackHuman(coatColor) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.34), new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.5 }));
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 }));
    head.position.y = 1.92;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.25), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    legL.position.set(-0.17, 0.41, 0);
    const legR = legL.clone();
    legR.position.x = 0.17;
    g.add(torso, head, legL, legR);
    return g;
  }

  buildPlayerAndPartner() {
    this.player = new THREE.Group();
    this.playerFallback = this.createFallbackHuman(0x2563eb);
    this.player.add(this.playerFallback);
    this.player.position.set(0, 0, 12);
    this.scene.add(this.player);

    this.partner = new THREE.Group();
    this.partnerFallback = this.createFallbackHuman(0xec4899);
    this.partner.add(this.partnerFallback);
    this.partner.position.set(6, 0, 12);
    this.partner.visible = false;
    this.scene.add(this.partner);
  }

  loadWebGLBAssets() {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);

    // Load Soldier.glb (Rigged Human with Idle/Walk/Run)
    loader.load(SOLDIER_GLB, (gltf) => {
      this.loadedHumans.soldier = gltf;
      this.upgradePlayerWithGLB(gltf, this.player, this.playerFallback, this.playerAnim);
      this.upgradePlayerWithGLB(gltf, this.partner, this.partnerFallback, this.partnerAnim);
      this.upgradeNPCsAndPedestrians('soldier', gltf);
    }, undefined, () => {});

    // Load Michelle.glb (Second distinct rigged web 3D human)
    loader.load(MICHELLE_GLB, (gltf) => {
      this.loadedHumans.michelle = gltf;
      this.upgradeNPCsAndPedestrians('michelle', gltf);
      if (this.avatarChoice === 'detective_b') {
        this.upgradePlayerWithGLB(gltf, this.player, this.playerFallback, this.playerAnim);
      }
    }, undefined, () => {});

    // Load Ferrari.glb for the 2 Detective Interceptor Sports Cars
    loader.load(FERRARI_GLB, (gltf) => {
      const carIds = ['car_A', 'car_B'];
      const colors = [0x7c3aed, 0x06b6d4];
      carIds.forEach((cid, idx) => {
        const targetCar = this.cars.find((c) => c.id === cid);
        if (!targetCar) return;
        const model = gltf.scene.clone(true);
        model.traverse((obj) => {
          if (obj.isMesh && obj.material) {
            if (obj.name.toLowerCase().includes('body') || obj.material.name?.toLowerCase().includes('paint')) {
              obj.material = obj.material.clone();
              obj.material.color.setHex(colors[idx]);
              obj.material.metalness = 0.45;
              obj.material.roughness = 0.25;
            }
          }
        });
        model.scale.set(1.02, 1.02, 1.02);
        targetCar.bodyGroup.clear();
        targetCar.bodyGroup.add(model);
      });
    }, undefined, () => {});
  }

  upgradePlayerWithGLB(gltf, container, fallback, animSlot) {
    if (!gltf) return;
    if (fallback && fallback.parent === container) container.remove(fallback);
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.scale.set(1.05, 1.05, 1.05);
    clone.rotation.y = Math.PI;
    container.add(clone);

    const mixer = new THREE.AnimationMixer(clone);
    const idleClip = gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
    const runClip = gltf.animations.find((a) => /run|walk/i.test(a.name)) || gltf.animations[1] || idleClip;
    if (idleClip) {
      animSlot.mixer = mixer;
      animSlot.idle = mixer.clipAction(idleClip);
      animSlot.run = mixer.clipAction(runClip);
      animSlot.idle.play();
      animSlot.active = 'idle';
      this.mixers.push(mixer);
    }
  }

  upgradeNPCsAndPedestrians(kind, gltf) {
    // Upgrade NPCs (alternate Soldier & Michelle across NPCs)
    this.npcEntities.forEach((npcObj, idx) => {
      const wantMichelle = idx % 2 === 1;
      if ((wantMichelle && kind === 'michelle') || (!wantMichelle && kind === 'soldier')) {
        if (npcObj.fallback && npcObj.fallback.parent === npcObj.group) {
          npcObj.group.remove(npcObj.fallback);
        }
        const clone = SkeletonUtils.clone(gltf.scene);
        clone.scale.set(1.02, 1.02, 1.02);
        npcObj.group.add(clone);
        const mixer = new THREE.AnimationMixer(clone);
        const clip = gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
        if (clip) { mixer.clipAction(clip).play(); this.mixers.push(mixer); }
      }
    });

    // Upgrade walking pedestrians
    this.pedestrians.forEach((ped, idx) => {
      const wantMichelle = idx % 2 === 1;
      if ((wantMichelle && kind === 'michelle') || (!wantMichelle && kind === 'soldier')) {
        if (ped.fallback && ped.fallback.parent === ped.group) {
          ped.group.remove(ped.fallback);
        }
        const clone = SkeletonUtils.clone(gltf.scene);
        clone.scale.set(0.98, 0.98, 0.98);
        ped.group.add(clone);
        const mixer = new THREE.AnimationMixer(clone);
        const walkClip = gltf.animations.find((a) => /walk|run/i.test(a.name)) || gltf.animations[0];
        if (walkClip) { mixer.clipAction(walkClip).play(); this.mixers.push(mixer); }
      }
    });
  }

  createDetailedVehicle(bodyColor, type = 'sedan') {
    const car = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.35, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

    const chassisH = type === 'suv' ? 0.82 : 0.62;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, chassisH, 4.6), paintMat);
    chassis.position.y = 0.58;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, type === 'suv' ? 0.68 : 0.54, type === 'suv' ? 2.8 : 2.1), glassMat);
    cabin.position.set(0, type === 'suv' ? 1.25 : 1.12, -0.2);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(0, 0.62, 2.31);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tl.position.set(0, 0.65, -2.31);

    bodyGroup.add(chassis, cabin, hl, tl);

    if (type === 'police') {
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      barR.position.set(-0.35, 1.48, -0.1);
      const barB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      barB.position.set(0.35, 1.48, -0.1);
      bodyGroup.add(barR, barB);
    }

    car.add(bodyGroup);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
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

  buildDrivableCars() {
    const specs = [
      { id: 'car_A', name: 'Detective Coupe (Purple)', color: 0x7c3aed, type: 'sedan', x: -7, z: 16 },
      { id: 'car_B', name: 'Detective Coupe (Cyan)', color: 0x06b6d4, type: 'sedan', x: 7, z: 16 },
      { id: 'car_C', name: 'Police Interceptor', color: 0x1e3a8a, type: 'police', x: 15, z: 4 },
      { id: 'car_D', name: 'Veridia SUV', color: 0xf59e0b, type: 'suv', x: -72, z: -56 },
      { id: 'car_E', name: 'Harbor Utility Truck', color: 0xe11d48, type: 'suv', x: 84, z: 75 }
    ];
    specs.forEach((sp) => {
      const c = this.createDetailedVehicle(sp.color, sp.type);
      c.mesh.position.set(sp.x, 0, sp.z);
      this.scene.add(c.mesh);
      this.cars.push({ id: sp.id, name: sp.name, vx: 0, vz: 0, ...c });
    });
  }

  buildTrafficCars() {
    // 8 AI Traffic Cars cruising along the main avenues (and crashable!)
    const colors = [0xef4444, 0x10b981, 0xfbbf24, 0x3b82f6, 0xec4899, 0xf97316, 0x14b8a6, 0xf8fafc];
    const lanes = [
      { axis: 'x', road: 0, dir: 1, z: 3.2, x: -120 },
      { axis: 'x', road: -70, dir: -1, z: -73.2, x: 110 },
      { axis: 'x', road: 70, dir: 1, z: 73.2, x: -80 },
      { axis: 'z', road: 0, dir: 1, x: -3.2, z: -120 },
      { axis: 'z', road: 70, dir: -1, x: 73.2, z: 100 },
      { axis: 'z', road: -70, dir: 1, x: -73.2, z: -40 },
      { axis: 'x', road: 140, dir: -1, z: 136.8, x: 90 },
      { axis: 'z', road: 140, dir: 1, x: 136.8, z: -90 }
    ];
    lanes.forEach((ln, i) => {
      const v = this.createDetailedVehicle(colors[i], i % 3 === 0 ? 'suv' : 'sedan');
      v.mesh.position.set(ln.x, 0, ln.z);
      v.mesh.rotation.y = ln.axis === 'x' ? (ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (ln.dir > 0 ? 0 : Math.PI);
      this.scene.add(v.mesh);
      this.trafficCars.push({ ...v, ...ln, speed: 12 + (i % 3) * 3, stunTimer: 0 });
    });
  }

  buildInteractables() {
    const evGeo = new THREE.OctahedronGeometry(0.55, 0);
    const evMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, roughness: 0.2, metalness: 0.4 });
    EVIDENCE.forEach((ev) => {
      const m = new THREE.Mesh(evGeo, evMat);
      m.position.set(ev.x, 1.25, ev.z);
      this.scene.add(m);
      this.evidenceMeshes.set(ev.id, m);
    });

    const npcColors = [0xf59e0b, 0xec4899, 0x10b981, 0x3b82f6, 0x8b5cf6, 0xd97706, 0xef4444, 0x78350f];
    NPCS.forEach((npc, idx) => {
      const g = new THREE.Group();
      const fb = this.createFallbackHuman(npcColors[idx % npcColors.length]);
      g.add(fb);
      // Blue story ring under NPC feet
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.85, 20),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);
      g.position.set(npc.x, 0, npc.z);
      this.scene.add(g);
      this.npcMeshes.set(npc.id, g);
      this.npcEntities.push({ id: npc.id, group: g, fallback: fb, vx: 0, vz: 0 });
    });
  }

  buildPedestrians() {
    // 16 Living City Pedestrians walking sidewalks
    const colors = [0x38bdf8, 0xf472b6, 0xfacc15, 0x34d399, 0xa78bfa, 0xfb7185];
    const routes = [
      { axis: 'x', fixed: 8.5, min: -150, max: 150 },
      { axis: 'x', fixed: -8.5, min: -150, max: 150 },
      { axis: 'z', fixed: 8.5, min: -150, max: 150 },
      { axis: 'z', fixed: -8.5, min: -150, max: 150 },
      { axis: 'x', fixed: 78.5, min: -120, max: 120 },
      { axis: 'z', fixed: -78.5, min: -120, max: 120 }
    ];
    for (let i = 0; i < 16; i++) {
      const r = routes[i % routes.length];
      const g = new THREE.Group();
      const fb = this.createFallbackHuman(colors[i % colors.length]);
      g.add(fb);
      const startPos = r.min + ((i * 37) % (r.max - r.min));
      if (r.axis === 'x') g.position.set(startPos, 0, r.fixed);
      else g.position.set(r.fixed, 0, startPos);
      this.scene.add(g);
      this.pedestrians.push({
        group: g,
        fallback: fb,
        axis: r.axis,
        fixed: r.fixed,
        min: r.min,
        max: r.max,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 2.2 + (i % 3) * 0.45,
        vy: 0,
        knockVx: 0,
        knockVz: 0
      });
    }
  }

  buildWaypointBeacon() {
    const geo = new THREE.CylinderGeometry(0.6, 0.6, 80, 12, 1, true);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    this.waypointMesh = new THREE.Mesh(geo, mat);
    this.waypointMesh.visible = false;
    this.scene.add(this.waypointMesh);
  }

  setWaypoint(x, z) {
    if (x === null || z === null) {
      this.waypoint = null;
      this.waypointMesh.visible = false;
      return;
    }
    this.waypoint = { x, z };
    this.waypointMesh.position.set(x, 40, z);
    this.waypointMesh.visible = true;
  }

  buildRain() {
    const count = 480;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 34;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.22, transparent: true, opacity: 0.6 });
    this.rainParticles = new THREE.Points(geo, mat);
    this.rainParticles.visible = false;
    this.scene.add(this.rainParticles);
  }

  setGraphicsQuality(level) {
    if (level === 'low') this.renderer.setPixelRatio(0.85);
    else if (level === 'high') this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.9));
    else this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
  }

  setAvatarChoice(choice) {
    this.avatarChoice = choice;
    if (choice === 'detective_b' && this.loadedHumans.michelle) {
      this.upgradePlayerWithGLB(this.loadedHumans.michelle, this.player, this.playerFallback, this.playerAnim);
    }
  }

  toggleCamera() {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.player.visible = (this.cameraMode === 'third' && !this.inCar);
    return this.cameraMode;
  }

  setWeatherMode(mode) {
    const m = mode.toLowerCase();
    this.rainParticles.visible = (m === 'rain');
    this.weather = m === 'rain' ? 'rain' : 'clear';
    this.timeMode = m === 'rain' ? 'night' : m;

    if (this.timeMode === 'day') {
      this.skyMat.uniforms.topColor.value.set(0x0284c7);
      this.skyMat.uniforms.midColor.value.set(0x38bdf8);
      this.skyMat.uniforms.botColor.value.set(0xe0f2fe);
      this.scene.fog.color.set(0x9be2ff);
      this.sunLight.intensity = 1.85;
      this.hemiLight.intensity = 1.35;
      this.ambientLight.intensity = 0.78;
      this.sunDisc.visible = true;
    } else if (this.timeMode === 'sunset') {
      this.skyMat.uniforms.topColor.value.set(0x4c1d95);
      this.skyMat.uniforms.midColor.value.set(0xf472b6);
      this.skyMat.uniforms.botColor.value.set(0xfbbf24);
      this.scene.fog.color.set(0xf472b6);
      this.sunLight.intensity = 1.5;
      this.hemiLight.intensity = 1.1;
      this.ambientLight.intensity = 0.65;
      this.sunDisc.visible = true;
    } else {
      this.skyMat.uniforms.topColor.value.set(0x0f172a);
      this.skyMat.uniforms.midColor.value.set(0x1e1b4b);
      this.skyMat.uniforms.botColor.value.set(0x312e81);
      this.scene.fog.color.set(0x1e293b);
      this.sunLight.intensity = 0.85;
      this.hemiLight.intensity = 0.85;
      this.ambientLight.intensity = 0.55;
      this.sunDisc.visible = false;
    }
    return m.toUpperCase();
  }

  cycleWeather() {
    const modes = ['day', 'sunset', 'night', 'rain'];
    const curr = this.weather === 'rain' ? 'rain' : this.timeMode;
    const next = modes[(modes.indexOf(curr) + 1) % modes.length];
    return this.setWeatherMode(next);
  }

  toggleCar() {
    if (this.inCar) {
      this.inCar = false;
      const exitX = this.activeCar.mesh.position.x + Math.cos(this.activeCar.mesh.rotation.y) * 2.7;
      const exitZ = this.activeCar.mesh.position.z - Math.sin(this.activeCar.mesh.rotation.y) * 2.7;
      this.player.position.set(
        THREE.MathUtils.clamp(exitX, -ISLAND_BOUNDS + 2, ISLAND_BOUNDS - 2),
        0,
        THREE.MathUtils.clamp(exitZ, -ISLAND_BOUNDS + 2, ISLAND_BOUNDS - 2)
      );
      this.player.visible = (this.cameraMode === 'third');
      this.activeCar = null;
      this.carVel = 0;
      return { inCar: false };
    } else {
      let nearest = null;
      let minDist = 7.5;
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
      return { inCar: false, msg: 'Walk closer to any car to drive.' };
    }
  }

  checkBuildingOrBoundaryCollision(nx, nz, radius = 0.75) {
    if (Math.abs(nx) > ISLAND_BOUNDS - radius || Math.abs(nz) > ISLAND_BOUNDS - radius) return true;
    for (const c of this.colliders) {
      if (Math.abs(nx - c.x) < c.hw + radius && Math.abs(nz - c.z) < c.hd + radius) return true;
    }
    return false;
  }

  triggerCrash(intensity = 1) {
    if (this.crashCooldown > 0) return;
    this.crashCooldown = 0.32;
    this.camShake = Math.min(0.65, 0.25 * intensity);
    if (this.cb.onCrash) this.cb.onCrash(intensity);
  }

  update(dt, joyX, joyY, collectedIds) {
    if (this.crashCooldown > 0) this.crashCooldown -= dt;
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 2.2);

    for (const m of this.mixers) m.update(dt);

    // Animate Sky Clouds, Ocean Ships, Airplanes & Factory Smoke
    const t = performance.now() * 0.001;
    this.clouds.forEach((cl) => {
      cl.mesh.position.x += cl.speed * dt;
      if (cl.mesh.position.x > 300) cl.mesh.position.x = -300;
    });
    this.ships.forEach((sh) => {
      sh.angle += sh.speed * dt;
      sh.mesh.position.set(Math.cos(sh.angle) * sh.radius, -0.25 + Math.sin(t * 2 + sh.angle) * 0.15, Math.sin(sh.angle) * sh.radius);
      sh.mesh.rotation.y = -sh.angle;
    });
    this.airplanes.forEach((ap) => {
      ap.angle += ap.speed * dt;
      ap.mesh.position.set(Math.cos(ap.angle) * ap.radius, ap.y, Math.sin(ap.angle) * ap.radius);
      ap.mesh.rotation.y = -ap.angle;
      ap.mesh.rotation.z = 0.14;
    });
    this.smokePuffs.forEach((sp) => {
      const cycle = ((t * 0.45 + sp.phase) % 1 + 1) % 1;
      sp.mesh.position.y = sp.baseY + cycle * 12;
      sp.mesh.position.x = sp.baseX + cycle * 4;
      const sc = 0.7 + cycle * 1.4;
      sp.mesh.scale.set(sc, sc, sc);
    });

    // Evidence Floating Spin
    this.evidenceMeshes.forEach((mesh, id) => {
      if (collectedIds.includes(id)) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        mesh.rotation.y = t * 2.1;
        mesh.position.y = 1.2 + Math.sin(t * 3.5) * 0.16;
      }
    });

    // Partner Smooth Interpolation
    if (this.partner.visible) {
      const k = 1 - Math.exp(-10 * dt);
      this.partner.position.lerp(this.partnerTarget, k);
      this.partner.rotation.y += (this.partnerRotY - this.partner.rotation.y) * k;
    }

    // Update AI Traffic Cars (stoppable & crashable!)
    this.trafficCars.forEach((tc) => {
      if (tc.stunTimer > 0) { tc.stunTimer -= dt; return; }
      const step = tc.speed * dt * tc.dir;
      let nx = tc.mesh.position.x + (tc.axis === 'x' ? step : 0);
      let nz = tc.mesh.position.z + (tc.axis === 'z' ? step : 0);
      if (nx > 175) nx = -175; if (nx < -175) nx = 175;
      if (nz > 175) nz = -175; if (nz < -175) nz = 175;

      // Pause traffic car if active player or parked car is directly ahead
      let blocked = false;
      for (const c of this.cars) {
        if (Math.hypot(nx - c.mesh.position.x, nz - c.mesh.position.z) < 4.5) { blocked = true; break; }
      }
      if (!this.inCar && Math.hypot(nx - this.player.position.x, nz - this.player.position.z) < 3.6) blocked = true;

      if (!blocked) {
        tc.mesh.position.x = nx;
        tc.mesh.position.z = nz;
        tc.wheels.forEach((w) => { w.rotation.x += tc.speed * dt * 2.0; });
      }
    });

    // Update Walking City Pedestrians + Knockback physics
    this.pedestrians.forEach((p) => {
      if (p.vy !== 0 || p.group.position.y > 0) {
        p.group.position.x += p.knockVx * dt;
        p.group.position.z += p.knockVz * dt;
        p.group.position.y += p.vy * dt;
        p.vy -= 18 * dt;
        if (p.group.position.y <= 0) {
          p.group.position.y = 0;
          p.vy = 0;
          p.knockVx = 0;
          p.knockVz = 0;
        }
        return;
      }
      if (p.axis === 'x') {
        p.group.position.x += p.dir * p.speed * dt;
        if (p.group.position.x > p.max || p.group.position.x < p.min) p.dir *= -1;
        p.group.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.group.position.z += p.dir * p.speed * dt;
        if (p.group.position.z > p.max || p.group.position.z < p.min) p.dir *= -1;
        p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
      }
    });

    // Active Player / Vehicle Physics + REAL Collisions
    if (this.inCar && this.activeCar) {
      const throttle = -joyY;
      const accelRate = throttle >= 0 ? 36 : 26;
      this.carVel += throttle * accelRate * dt;
      this.carVel *= Math.pow(0.32, dt);
      this.carVel = THREE.MathUtils.clamp(this.carVel, -18, 38);

      const targetSteer = -joyX * 0.62;
      this.carSteer += (targetSteer - this.carSteer) * (1 - Math.exp(-10 * dt));

      if (Math.abs(this.carVel) > 0.4) {
        const dir = this.carVel >= 0 ? 1 : -1;
        this.activeCar.mesh.rotation.y += this.carSteer * 3.3 * dt * dir * Math.min(1, Math.abs(this.carVel) / 10);
      }

      let nx = this.activeCar.mesh.position.x + Math.sin(this.activeCar.mesh.rotation.y) * this.carVel * dt;
      let nz = this.activeCar.mesh.position.z + Math.cos(this.activeCar.mesh.rotation.y) * this.carVel * dt;

      // 1. Building & Seawall Boundary Collision
      if (this.checkBuildingOrBoundaryCollision(nx, nz, 1.85)) {
        if (Math.abs(this.carVel) > 4) this.triggerCrash(Math.abs(this.carVel) / 18);
        this.carVel *= -0.4;
      } else {
        // 2. Crash into Parked / Other Drivable Cars
        let crashedCar = false;
        for (const other of this.cars) {
          if (other === this.activeCar) continue;
          const dx = nx - other.mesh.position.x;
          const dz = nz - other.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 3.4) {
            crashedCar = true;
            const impact = Math.abs(this.carVel);
            if (impact > 3) this.triggerCrash(impact / 15);
            // Push other car forward slightly!
            const push = Math.min(1.8, impact * 0.06);
            const px = other.mesh.position.x - (dx / (dist || 1)) * push;
            const pz = other.mesh.position.z - (dz / (dist || 1)) * push;
            if (!this.checkBuildingOrBoundaryCollision(px, pz, 1.8)) {
              other.mesh.position.x = px;
              other.mesh.position.z = pz;
            }
            this.carVel *= -0.45;
            break;
          }
        }

        // 3. Crash into AI Traffic Cars
        if (!crashedCar) {
          for (const tc of this.trafficCars) {
            const dx = nx - tc.mesh.position.x;
            const dz = nz - tc.mesh.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 3.4) {
              crashedCar = true;
              const impact = Math.abs(this.carVel) + tc.speed * 0.4;
              this.triggerCrash(impact / 16);
              tc.stunTimer = 1.6;
              this.carVel *= -0.45;
              break;
            }
          }
        }

        // 4. Crash into Pedestrians & NPCs (no ghosting through people!)
        for (const ped of this.pedestrians) {
          const dx = ped.group.position.x - nx;
          const dz = ped.group.position.z - nz;
          const dist = Math.hypot(dx, dz);
          if (dist < 2.2) {
            const speed = Math.abs(this.carVel);
            if (speed > 2.5) {
              this.triggerCrash(0.6);
              ped.vy = 5.5;
              ped.knockVx = (dx / (dist || 1)) * Math.max(6, speed * 0.6);
              ped.knockVz = (dz / (dist || 1)) * Math.max(6, speed * 0.6);
              this.carVel *= 0.65;
            } else {
              this.carVel = 0;
            }
          }
        }
        for (const npc of this.npcEntities) {
          const dx = npc.group.position.x - nx;
          const dz = npc.group.position.z - nz;
          if (Math.hypot(dx, dz) < 2.3) {
            if (Math.abs(this.carVel) > 3) this.triggerCrash(0.5);
            this.carVel *= -0.3;
            crashedCar = true;
            break;
          }
        }

        if (!crashedCar) {
          this.activeCar.mesh.position.x = nx;
          this.activeCar.mesh.position.z = nz;
        }
      }

      this.activeCar.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.activeCar.bodyGroup.rotation.z, -this.carSteer * (this.carVel * 0.008), 0.15);
      this.activeCar.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.activeCar.bodyGroup.rotation.x, -throttle * 0.04, 0.15);
      this.activeCar.wheels.forEach((w) => { w.rotation.x += this.carVel * dt * 2.2; });

      this.player.position.copy(this.activeCar.mesh.position);
      this.player.rotation.y = this.activeCar.mesh.rotation.y;
    } else {
      // On-foot Movement with Axis-Separated Sliding Collision
      const maxSpeed = 12.0;
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const tx = (fx * -joyY + rx * joyX) * maxSpeed;
      const tz = (fz * -joyY + rz * joyX) * maxSpeed;

      const damp = 1 - Math.exp(-13 * dt);
      this.playerVel.x += (tx - this.playerVel.x) * damp;
      this.playerVel.y += (tz - this.playerVel.y) * damp;

      const tryMove = (px, pz) => {
        if (this.checkBuildingOrBoundaryCollision(px, pz, 0.65)) return false;
        for (const c of this.cars) {
          if (Math.hypot(px - c.mesh.position.x, pz - c.mesh.position.z) < 2.2) return false;
        }
        for (const npc of this.npcEntities) {
          if (Math.hypot(px - npc.group.position.x, pz - npc.group.position.z) < 1.1) return false;
        }
        return true;
      };

      const nx = this.player.position.x + this.playerVel.x * dt;
      if (tryMove(nx, this.player.position.z)) this.player.position.x = nx;
      const nz = this.player.position.z + this.playerVel.y * dt;
      if (tryMove(this.player.position.x, nz)) this.player.position.z = nz;

      const speedMag = this.playerVel.length();
      if (speedMag > 0.6) {
        const targetRot = Math.atan2(this.playerVel.x, this.playerVel.y);
        let diff = targetRot - this.player.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.rotation.y += diff * (1 - Math.exp(-14 * dt));
      }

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

    // Smooth Camera + Micro Crash Shake
    const targetPos = this.inCar ? this.activeCar.mesh.position : this.player.position;
    const camDamp = 1 - Math.exp(-9 * dt);
    const sx = (Math.random() - 0.5) * this.camShake;
    const sy = (Math.random() - 0.5) * this.camShake;

    if (this.cameraMode === 'first') {
      const eyeY = this.inCar ? 1.55 : 1.78;
      this.camera.position.set(targetPos.x + sx, eyeY + sy, targetPos.z);
      const lookYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      this.camera.lookAt(
        targetPos.x - Math.sin(lookYaw) * 10,
        eyeY + Math.sin(this.pitch) * 6,
        targetPos.z - Math.cos(lookYaw) * 10
      );
    } else {
      const dist = this.inCar ? 9.5 : 5.4;
      const height = this.inCar ? 3.8 : 2.75;
      const camYaw = this.inCar ? this.activeCar.mesh.rotation.y + Math.PI : this.yaw;
      const desired = new THREE.Vector3(
        targetPos.x + Math.sin(camYaw) * dist + sx,
        height - this.pitch * 2.4 + sy,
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
        if (arr[i] < 0) arr[i] = 32;
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  updatePartner(payload) {
    this.partner.visible = !payload.inCar;
    this.partnerTarget.set(payload.x, payload.y || 0, payload.z);
    this.partnerRotY = payload.rotY || 0;
    this.partnerInCar = !!payload.inCar;
    if (payload.inCar && payload.carId) {
      const pc = this.cars.find((c) => c.id === payload.carId);
      if (pc && pc !== this.activeCar) {
        pc.mesh.position.set(payload.x, 0, payload.z);
        pc.mesh.rotation.y = payload.rotY || 0;
      }
    }
  }

  getNearestInteractable(collectedIds) {
    const p = this.player.position;
    for (const ev of EVIDENCE) {
      if (collectedIds.includes(ev.id)) continue;
      if (Math.hypot(p.x - ev.x, p.z - ev.z) < 5.0) return { type: 'evidence', data: ev };
    }
    for (const npc of NPCS) {
      if (Math.hypot(p.x - npc.x, p.z - npc.z) < 5.4) return { type: 'npc', data: npc };
    }
    return null;
  }

  getCurrentLocationName() {
    let best = 'Veridia Streets';
    let minD = 30;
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
