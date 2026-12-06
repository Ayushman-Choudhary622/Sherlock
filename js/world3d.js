// PROJECT SHERLOCK v4 — Dense AAA-Style Island Metropolis, Complex Multi-Part Skyscrapers & Institutions,
// Rich Daylight Contrast, Real Web GLB Humans & Cars, Fixed Car Orientation & Crash Physics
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
    this.cb = callbacks;

    this.scene = new THREE.Scene();
    this.timeMode = 'day';
    this.weather = 'clear';
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.Fog(0x7dd3fc, 195, 540);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 700);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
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
    this.partnerTarget = new THREE.Vector3(6, 0, 12);
    this.partnerRotY = 0;
    this.partnerInCar = false;

    // World Entities
    this.evidenceMeshes = new Map();
    this.npcMeshes = new Map();
    this.npcEntities = [];
    this.pedestrians = [];
    this.cars = [];
    this.trafficCars = [];
    this.colliders = [];
    this.mixers = [];
    this.clouds = [];
    this.ships = [];
    this.airplanes = [];
    this.helicopters = [];
    this.smokePuffs = [];
    this.playerAnim = { mixer: null, idle: null, run: null, active: 'idle' };
    this.partnerAnim = { mixer: null, idle: null, run: null, active: 'idle' };
    this.loadedHumans = { soldier: null, michelle: null };
    this.waypoint = null;
    this.waypointMesh = null;

    // Shared Unit Geometries for high performance with complex city density
    this.unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

    this.initSharedMaterials();
    this.initSkyAndLights();
    this.buildOceanAndIsland();
    this.buildRoadNetworkAndStreetLife();
    this.buildDistrictLandmarks();
    this.buildDenseMetropolis();
    this.buildSkyPropsAndShips();
    this.buildPlayerAndPartner();
    this.buildDrivableCars();
    this.buildTrafficCars();
    this.buildInteractables();
    this.buildPedestrians();
    this.buildWaypointBeacon();
    this.buildRain();
    this.loadWebGLBAssets();

    window.addEventListener('resize', () => this.onResize());
  }

  makeFacadeTexture(bgTop, bgBot, winOn, winOff, mullions = '#1e293b', floors = 10, cols = 6) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, bgTop);
    g.addColorStop(1, bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    const fw = 256 / cols;
    const fh = 256 / floors;
    for (let r = 0; r < floors; r++) {
      // Horizontal floor spandrel band
      ctx.fillStyle = mullions;
      ctx.fillRect(0, r * fh, 256, 4);
      for (let col = 0; col < cols; col++) {
        const lit = ((r * 7 + col * 13) % 5) !== 0;
        ctx.fillStyle = lit ? winOn : winOff;
        ctx.fillRect(col * fw + 4, r * fh + 6, fw - 8, fh - 10);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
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

  initSharedMaterials() {
    this.mats = {
      darkGlass: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#0c4a6e', '#082f49', '#7dd3fc', '#0369a1', '#0f172a', 12, 7), roughness: 0.25, metalness: 0.25 }),
      tealTower: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#0f766e', '#134e4a', '#99f6e4', '#115e59', '#0f172a', 14, 8), roughness: 0.3, metalness: 0.2 }),
      corpSteel: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#334155', '#1e293b', '#fde68a', '#475569', '#0f172a', 11, 6), roughness: 0.4, metalness: 0.2 }),
      warmBrick: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#9a3412', '#7c2d12', '#fef08a', '#451a03', '#431407', 8, 5), roughness: 0.78 }),
      sandstone: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#b45309', '#92400e', '#fef9c3', '#78350f', '#451a03', 8, 6), roughness: 0.72 }),
      viceCoral: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#db2777', '#9d174d', '#fef08a', '#831843', '#500724', 9, 5), roughness: 0.55 }),
      viceMint: new THREE.MeshStandardMaterial({ map: this.makeFacadeTexture('#059669', '#065f46', '#ecfdf5', '#064e3b', '#022c22', 9, 5), roughness: 0.55 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 }),
      darkTrim: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }),
      whiteTrim: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }),
      goldAccent: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      cyanAccent: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      pinkAccent: new THREE.MeshBasicMaterial({ color: 0xf472b6 }),
      hvacMetal: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
    };
  }

  initSkyAndLights() {
    const skyGeo = new THREE.SphereGeometry(560, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x0369a1) },
        midColor: { value: new THREE.Color(0x38bdf8) },
        botColor: { value: new THREE.Color(0xbae6fd) }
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

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(22, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3, fog: false })
    );
    this.sunDisc.position.set(220, 240, -180);
    this.sunDisc.lookAt(0, 0, 0);
    this.scene.add(this.sunDisc);

    // Rich, high-contrast daylight lighting (deep shadows + crisp sunlit highlights, never washed out!)
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.34);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.68);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.48);
    this.sunLight.position.set(130, 150, 85);
    this.scene.add(this.sunLight);
  }

  buildOceanAndIsland() {
    this.oceanMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.2 });
    this.ocean = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), this.oceanMat);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.y = -0.55;
    this.scene.add(this.ocean);

    const beach = new THREE.Mesh(
      new THREE.BoxGeometry(430, 0.45, 430),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.9 })
    );
    beach.position.y = -0.35;
    this.scene.add(beach);

    // Concrete city base (rich slate-gray sidewalks instead of washed-out white!)
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(390, 0.5, 390),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
    );
    island.position.y = -0.22;
    this.scene.add(island);

    // Seawall Perimeter Guardrail
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const edge = ISLAND_BOUNDS + 2;
    [
      { x: 0, z: -edge, w: edge * 2 + 4, d: 2 },
      { x: 0, z: edge, w: edge * 2 + 4, d: 2 },
      { x: -edge, z: 0, w: 2, d: edge * 2 + 4 },
      { x: edge, z: 0, w: 2, d: edge * 2 + 4 }
    ].forEach((s) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(s.w, 1.3, s.d), wallMat);
      w.position.set(s.x, 0.45, s.z);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.2, s.d), railMat);
      trim.position.set(s.x, 1.15, s.z);
      this.scene.add(w, trim);
    });

    // Coastal Lighthouse
    const lh = new THREE.Group();
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, 20, 12), this.mats.whiteTrim);
    lhBase.position.y = 10;
    const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.0, 5, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    lhStripe.position.y = 11;
    const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.5, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lhTop.position.y = 21;
    lh.add(lhBase, lhStripe, lhTop);
    lh.position.set(184, 0, 184);
    this.scene.add(lh);
    this.colliders.push({ x: 184, z: 184, hw: 4, hd: 4 });
  }

  buildRoadNetworkAndStreetLife() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

    const coords = [-140, -70, 0, 70, 140];
    for (const c of coords) {
      const rx = new THREE.Mesh(new THREE.PlaneGeometry(378, 14), roadMat);
      rx.rotation.x = -Math.PI / 2;
      rx.position.set(0, 0.04, c);
      this.scene.add(rx);

      const rz = new THREE.Mesh(new THREE.PlaneGeometry(14, 378), roadMat);
      rz.rotation.x = -Math.PI / 2;
      rz.position.set(c, 0.05, 0);
      this.scene.add(rz);

      const lineX = new THREE.Mesh(new THREE.PlaneGeometry(372, 0.28), yellowLineMat);
      lineX.rotation.x = -Math.PI / 2;
      lineX.position.set(0, 0.06, c);
      this.scene.add(lineX);

      const lineZ = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 372), yellowLineMat);
      lineZ.rotation.x = -Math.PI / 2;
      lineZ.position.set(c, 0.065, 0);
      this.scene.add(lineZ);
    }

    // Traffic Signals, Streetlamps, Crosswalks & Sidewalk Trees
    const poleMat = this.mats.darkTrim;
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    for (let x = -140; x <= 140; x += 70) {
      for (let z = -140; z <= 140; z += 70) {
        // Crosswalk stripes
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.8), whiteLineMat);
        cw.rotation.x = -Math.PI / 2;
        cw.position.set(x, 0.07, z + 8);
        this.scene.add(cw);

        // Traffic light gantry post
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.5, 6), poleMat);
        pole.position.set(x + 8.5, 3.25, z + 8.5);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.16), poleMat);
        arm.position.set(x + 7.0, 6.2, z + 8.5);
        const sig = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), poleMat);
        sig.position.set(x + 5.6, 5.7, z + 8.5);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), (x + z) % 140 === 0 ? greenMat : redMat);
        lamp.position.set(x + 5.6, 5.5, z + 8.8);
        const sBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), bulbMat);
        sBulb.position.set(x + 8.0, 6.4, z + 8.5);
        this.scene.add(pole, arm, sig, lamp, sBulb);
      }
    }

    // Lush Palms & Urban Trees lining avenues
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
    for (let i = -165; i <= 165; i += 28) {
      for (const offset of [10, -10]) {
        if (Math.abs(i) < 18 || Math.abs(i % 70) < 12) continue;
        const palm = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 6.4, 6), trunkMat);
        trunk.position.y = 3.2;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.2, 7), leafMat);
        crown.position.y = 6.8;
        palm.add(trunk, crown);
        palm.position.set(i, 0, offset);
        this.scene.add(palm);
        this.colliders.push({ x: i, z: offset, hw: 0.7, hd: 0.7 });
      }
    }
  }

  addBox(parent, w, h, d, x, y, z, mat, ox = 0, oz = 0, addCol = true) {
    const m = new THREE.Mesh(this.unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    if (addCol) {
      this.colliders.push({ x: ox + x, z: oz + z, hw: w / 2 + 0.6, hd: d / 2 + 0.6 });
    }
    return m;
  }

  // Complex Architectural Skyscrapers & City Towers (multi-tiered setbacks, lobbies, spires, HVAC, billboards)
  buildComplexBuilding(ox, oz, w, d, totalH, mainMat, accentMat, style = 'tiered', signText = '') {
    const grp = new THREE.Group();
    grp.position.set(ox, 0, oz);

    // Ground-floor dark glass podium lobby
    const lobbyH = 4.5;
    this.addBox(grp, w + 1.4, lobbyH, d + 1.4, 0, lobbyH / 2, 0, this.mats.darkTrim, ox, oz);
    // Entrance awning
    this.addBox(grp, w * 0.55, 0.45, 2.8, 0, 3.8, d / 2 + 1.4, accentMat, ox, oz, false);

    if (style === 'tiered') {
      const h1 = totalH * 0.48;
      const h2 = totalH * 0.34;
      const h3 = totalH * 0.18;
      this.addBox(grp, w, h1, d, 0, lobbyH + h1 / 2, 0, mainMat, ox, oz, false);
      this.addBox(grp, w * 0.76, h2, d * 0.76, 0, lobbyH + h1 + h2 / 2, 0, mainMat, ox, oz, false);
      this.addBox(grp, w * 0.5, h3, d * 0.5, 0, lobbyH + h1 + h2 + h3 / 2, 0, mainMat, ox, oz, false);
      this.addBox(grp, w * 0.54, 0.6, d * 0.54, 0, lobbyH + totalH + 0.3, 0, accentMat, ox, oz, false);
      // Spire
      const spire = new THREE.Mesh(this.unitCyl, this.mats.whiteTrim);
      spire.scale.set(0.6, 10, 0.6);
      spire.position.set(0, lobbyH + totalH + 5, 0);
      grp.add(spire);
    } else if (style === 'twin') {
      const tw = w * 0.42;
      this.addBox(grp, tw, totalH, d, -w * 0.28, lobbyH + totalH / 2, 0, mainMat, ox, oz, false);
      this.addBox(grp, tw, totalH * 0.88, d, w * 0.28, lobbyH + (totalH * 0.88) / 2, 0, mainMat, ox, oz, false);
      // Skybridge connecting twin towers
      this.addBox(grp, w * 0.45, 3.2, d * 0.45, 0, lobbyH + totalH * 0.55, 0, accentMat, ox, oz, false);
    } else if (style === 'L_complex') {
      this.addBox(grp, w, totalH, d * 0.55, 0, lobbyH + totalH / 2, -d * 0.2, mainMat, ox, oz, false);
      this.addBox(grp, w * 0.55, totalH * 0.62, d * 0.6, -w * 0.22, lobbyH + (totalH * 0.62) / 2, d * 0.2, mainMat, ox, oz, false);
      // Rooftop HVAC & water tank
      this.addBox(grp, 3.5, 2.2, 3.5, 2, lobbyH + totalH + 1.1, -d * 0.2, this.mats.hvacMetal, ox, oz, false);
    } else {
      this.addBox(grp, w, totalH, d, 0, lobbyH + totalH / 2, 0, mainMat, ox, oz, false);
      this.addBox(grp, w + 0.5, 0.7, d + 0.5, 0, lobbyH + totalH + 0.35, 0, accentMat, ox, oz, false);
      this.addBox(grp, 4, 2.4, 3, -2, lobbyH + totalH + 1.4, 0, this.mats.hvacMetal, ox, oz, false);
    }

    if (signText) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(14, w * 0.9), 2.2), this.makeSignBoard(signText));
      sign.position.set(0, lobbyH + 1.6, d / 2 + 0.85);
      grp.add(sign);
    }

    this.scene.add(grp);
  }

  buildDistrictLandmarks() {
    LOCATIONS.forEach((loc) => {
      const grp = new THREE.Group();
      const ox = loc.x;
      const oz = loc.z - 16;
      grp.position.set(ox, 0, oz);

      if (loc.type === 'hq') {
        this.addBox(grp, 26, 14, 16, 0, 7, 0, this.mats.corpSteel, ox, oz);
        this.addBox(grp, 18, 8, 12, 0, 18, -1, this.mats.darkGlass, ox, oz, false);
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.3, 16), this.mats.darkTrim);
        pad.position.set(0, 22.2, -1);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.8), this.makeSignBoard('CENTRAL POLICE HQ', '#1e3a8a', '#f8fafc'));
        sign.position.set(0, 11.5, 8.2);
        grp.add(pad, sign);
      } else if (loc.type === 'station') {
        this.addBox(grp, 28, 11, 16, 0, 5.5, 0, this.mats.warmBrick, ox, oz);
        this.addBox(grp, 6, 26, 6, -10, 13, 5, this.mats.warmBrick, ox, oz);
        const clock = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        clock.position.set(-10, 22, 8.1);
        const railCar = new THREE.Mesh(new THREE.BoxGeometry(12, 3.6, 3.6), new THREE.MeshStandardMaterial({ color: 0x7f1d1d }));
        railCar.position.set(17, 1.8, 4);
        this.colliders.push({ x: ox + 17, z: oz + 4, hw: 6.5, hd: 2.3 });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), this.makeSignBoard('RAILWAY ARCHIVE 1928', '#451a03', '#fbbf24'));
        sign.position.set(2, 9, 8.2);
        grp.add(clock, railCar, sign);
      } else if (loc.type === 'tower') {
        this.buildComplexBuilding(ox, oz, 22, 20, 76, this.mats.darkGlass, this.mats.cyanAccent, 'tiered', 'MERIDIAN TOWER');
      } else if (loc.type === 'hospital') {
        this.addBox(grp, 28, 16, 16, 0, 8, 0, this.mats.whiteTrim, ox, oz);
        this.addBox(grp, 14, 10, 12, -5, 21, 0, this.mats.darkGlass, ox, oz, false);
        const crossMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 0.35), crossMat);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 0.35), crossMat);
        c1.position.set(6, 12, 8.2); c2.position.set(6, 12, 8.2);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), this.makeSignBoard('ST. JUDE HOSPITAL', '#ffffff', '#e11d48'));
        sign.position.set(-2, 6, 8.2);
        grp.add(c1, c2, sign);
      } else if (loc.type === 'harbor') {
        this.addBox(grp, 26, 10, 18, 0, 5, 0, this.mats.sandstone, ox, oz);
        [0xef4444, 0x2563eb, 0x16a34a, 0xf59e0b].forEach((col, i) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 3.2), new THREE.MeshStandardMaterial({ color: col }));
          box.position.set(-16 + (i % 2) * 8, 1.6 + Math.floor(i / 2) * 3.2, 6);
          grp.add(box);
        });
        this.colliders.push({ x: ox - 12, z: oz + 6, hw: 8.5, hd: 3 });
        const pier = new THREE.Mesh(new THREE.BoxGeometry(24, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        pier.position.set(20, 0.3, 12);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), this.makeSignBoard('PIER 9 WAREHOUSE', '#7c2d12', '#fef08a'));
        sign.position.set(0, 8.2, 9.2);
        grp.add(pier, sign);
      } else if (loc.type === 'mansion') {
        this.addBox(grp, 26, 12, 16, 0, 6, 0, this.mats.whiteTrim, ox, oz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(16, 6, 4), new THREE.MeshStandardMaterial({ color: 0x3b0764 }));
        roof.rotation.y = Math.PI / 4; roof.position.set(0, 15, 0);
        for (let cx = -9; cx <= 9; cx += 4.5) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9, 10), this.mats.whiteTrim);
          col.position.set(cx, 4.5, 8.8);
          grp.add(col);
        }
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), this.makeSignBoard('BLACKWOOD ESTATE', '#3b0764', '#fbbf24'));
        sign.position.set(0, 10.5, 8.2);
        grp.add(roof, sign);
      } else if (loc.type === 'museum') {
        this.addBox(grp, 26, 11, 18, 0, 5.5, 0, this.mats.sandstone, ox, oz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
        dome.position.set(0, 11, 0);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.5), this.makeSignBoard('CITY MUSEUM', '#78350f', '#fef9c3'));
        sign.position.set(0, 9, 9.2);
        grp.add(dome, sign);
      } else if (loc.type === 'tunnel') {
        this.addBox(grp, 16, 9, 12, 0, 4.5, 0, this.mats.concrete, ox, oz);
        const gate = new THREE.Mesh(new THREE.BoxGeometry(6, 5.5, 1), this.mats.darkTrim);
        gate.position.set(0, 2.75, 6.1);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), this.makeSignBoard('SUB-TUNNEL GATE 4', '#0f172a', '#f59e0b'));
        sign.position.set(0, 7.6, 6.2);
        grp.add(gate, sign);
      } else if (loc.type === 'school') {
        this.addBox(grp, 28, 12, 14, 0, 6, 0, this.mats.warmBrick, ox, oz);
        this.addBox(grp, 10, 8, 10, -14, 4, 4, this.mats.warmBrick, ox, oz);
        const cupola = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 7, 8), this.mats.whiteTrim);
        cupola.position.set(0, 15.5, 0);
        const court = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
        court.rotation.x = -Math.PI / 2; court.position.set(-22, 0.08, 10);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.6), this.makeSignBoard('VERIDIA HIGH & INSTITUTE', '#7f1d1d', '#ffffff'));
        sign.position.set(0, 9.8, 7.2);
        grp.add(cupola, court, sign);
      } else if (loc.type === 'factory') {
        this.addBox(grp, 26, 11, 18, 0, 5.5, 0, this.mats.corpSteel, ox, oz);
        for (const sx of [-7, 7]) {
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 24, 10), this.mats.darkTrim);
          stack.position.set(sx, 12, -3);
          grp.add(stack);
          const puff = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 8), new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.6 }));
          puff.position.set(ox + sx, 25, oz - 3);
          this.scene.add(puff);
          this.smokePuffs.push({ mesh: puff, baseX: ox + sx, baseY: 25, baseZ: oz - 3, phase: sx });
        }
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 13, 12), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
        silo.position.set(16, 6.5, 0);
        this.colliders.push({ x: ox + 16, z: oz, hw: 3.5, hd: 3.5 });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), this.makeSignBoard('IRONWORKS FACTORY', '#1e293b', '#facc15'));
        sign.position.set(0, 8.8, 9.2);
        grp.add(silo, sign);
      } else if (loc.type === 'mine') {
        this.addBox(grp, 24, 10, 16, 0, 5, 0, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 }), ox, oz);
        const arch = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 2), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
        arch.position.set(0, 3, 8.5);
        const portal = new THREE.Mesh(new THREE.BoxGeometry(5, 4.6, 0.6), new THREE.MeshBasicMaterial({ color: 0x090d16 }));
        portal.position.set(0, 2.3, 9.3);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), this.makeSignBoard('SILVERWOOD QUARRY MINE', '#451a03', '#fde68a'));
        sign.position.set(0, 8.4, 8.2);
        grp.add(arch, portal, sign);
      } else if (loc.type === 'cafe') {
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 34), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
        lawn.position.set(0, 0.08, 12);
        const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 20), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2 }));
        pond.rotation.x = -Math.PI / 2; pond.position.set(-8, 0.17, 16);
        this.addBox(grp, 16, 7, 12, 8, 3.5, 0, this.mats.viceCoral, ox, oz);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        awning.position.set(8, 4.2, 7.5);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.4), this.makeSignBoard('NOIR CAFE & PARK', '#831843', '#fef08a'));
        sign.position.set(8, 6.2, 6.2);
        grp.add(lawn, pond, awning, sign);
      }

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 40, 8),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.32 })
      );
      beacon.position.set(loc.x, 20, loc.z);
      this.scene.add(grp, beacon);
    });
  }

  buildDenseMetropolis() {
    // Pack ALL city blocks between avenues (-170 to +170) with diverse, multi-part skyscrapers, banks, malls, universities, hotels & apartments!
    const urbanDistricts = [
      // Downtown Financial Skyscrapers (NE & Center)
      [35, -35, 18, 16, 54, this.mats.darkGlass, this.mats.cyanAccent, 'tiered', 'VERIDIA BANK'],
      [35, -105, 18, 18, 62, this.mats.tealTower, this.mats.goldAccent, 'twin', 'APEX TOWERS'],
      [105, -105, 20, 16, 48, this.mats.corpSteel, this.mats.cyanAccent, 'tiered', 'CYBER CORP'],
      [110, -40, 16, 16, 42, this.mats.darkGlass, this.mats.pinkAccent, 'L_complex', 'GRAND HOTEL'],
      [35, 105, 18, 16, 38, this.mats.tealTower, this.mats.cyanAccent, 'tiered', 'TECH HUB'],
      [105, 115, 18, 16, 34, this.mats.corpSteel, this.mats.goldAccent, 'L_complex', 'PORT LOGISTICS'],

      // Civic, Academic & Institutional Complexes (NW & W)
      [-35, -35, 20, 16, 26, this.mats.sandstone, this.mats.goldAccent, 'L_complex', 'CITY COURTHOUSE'],
      [-35, -105, 18, 16, 30, this.mats.warmBrick, this.mats.goldAccent, 'twin', 'LAW INSTITUTE'],
      [-105, -105, 20, 16, 24, this.mats.sandstone, this.mats.cyanAccent, 'L_complex', 'PUBLIC LIBRARY'],
      [-105, -30, 16, 16, 28, this.mats.corpSteel, this.mats.goldAccent, 'box', 'METRO TELECOM'],
      [-165, -95, 16, 18, 22, this.mats.warmBrick, this.mats.goldAccent, 'L_complex', 'SCIENCE LABS'],
      [-165, 35, 16, 18, 24, this.mats.viceMint, this.mats.goldAccent, 'box', 'MEDICAL CLINIC'],

      // Commercial Malls, Hotels & Vice Apartments (SW & S)
      [-35, 35, 18, 16, 32, this.mats.viceCoral, this.mats.goldAccent, 'L_complex', 'VICE MALL'],
      [-35, 105, 18, 16, 28, this.mats.viceMint, this.mats.pinkAccent, 'twin', 'PALM SUITES'],
      [-105, 30, 16, 16, 26, this.mats.viceCoral, this.mats.cyanAccent, 'box', 'SUNSET APARTMENTS'],
      [-105, 115, 18, 16, 24, this.mats.warmBrick, this.mats.goldAccent, 'L_complex', 'FOUNDRY ANNEX'],
      [165, -95, 16, 18, 36, this.mats.darkGlass, this.mats.cyanAccent, 'tiered', 'OCEAN VIEW TOWER'],
      [165, -35, 16, 16, 28, this.mats.viceCoral, this.mats.goldAccent, 'box', 'RESORT HOTEL'],
      [165, 110, 16, 18, 20, this.mats.corpSteel, this.mats.goldAccent, 'L_complex', 'POWER PLANT'],
      [35, 165, 18, 16, 26, this.mats.viceMint, this.mats.cyanAccent, 'twin', 'BAYSIDE CONDOS'],
      [-45, 165, 18, 16, 24, this.mats.sandstone, this.mats.goldAccent, 'box', 'CITY COLLEGE'],
      [-105, -165, 18, 16, 28, this.mats.viceCoral, this.mats.pinkAccent, 'tiered', 'NORTH PLAZA'],
      [45, -165, 18, 16, 44, this.mats.darkGlass, this.mats.goldAccent, 'twin', 'SKYLINE TOWERS'],
      [115, -165, 18, 16, 36, this.mats.tealTower, this.mats.cyanAccent, 'tiered', 'MARINA HOTEL'],

      // Inner infill mid-rises so streets feel tightly packed & urban
      [22, -52, 12, 12, 22, this.mats.warmBrick, this.mats.goldAccent, 'box', ''],
      [-22, -52, 12, 12, 20, this.mats.corpSteel, this.mats.cyanAccent, 'box', ''],
      [22, 22, 12, 12, 24, this.mats.viceMint, this.mats.goldAccent, 'box', ''],
      [-22, 22, 12, 12, 19, this.mats.sandstone, this.mats.pinkAccent, 'box', ''],
      [52, -22, 12, 12, 34, this.mats.darkGlass, this.mats.cyanAccent, 'tiered', ''],
      [-52, 22, 12, 12, 22, this.mats.viceCoral, this.mats.goldAccent, 'box', ''],
      [52, 92, 12, 12, 26, this.mats.corpSteel, this.mats.cyanAccent, 'box', ''],
      [-52, -92, 12, 12, 24, this.mats.warmBrick, this.mats.goldAccent, 'box', '']
    ];

    urbanDistricts.forEach(([x, z, w, d, h, mat, acc, style, label]) => {
      this.buildComplexBuilding(x, z, w, d, h, mat, acc, style, label);
    });
  }

  buildSkyPropsAndShips() {
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 22; i++) {
      const c = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + p * 1.5, 8, 8), cloudMat);
        puff.position.set((p - 1) * 5.5, p === 1 ? 1.5 : 0, 0);
        puff.scale.set(1.4, 0.65, 1.0);
        c.add(puff);
      }
      c.position.set((Math.random() - 0.5) * 580, 78 + Math.random() * 44, (Math.random() - 0.5) * 580);
      this.scene.add(c);
      this.clouds.push({ mesh: c, speed: 1.8 + Math.random() * 2.2 });
    }

    // 6 Ships & Yachts cruising around the island
    [245, 275, 310, 260, 295, 330].forEach((rad, i) => {
      const s = new THREE.Group();
      const cols = [0xef4444, 0xf8fafc, 0x2563eb, 0xf59e0b, 0x10b981, 0x334155];
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 19), new THREE.MeshStandardMaterial({ color: cols[i] }));
      hull.position.y = 1.2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 5.5), this.mats.whiteTrim);
      deck.position.set(0, 3.6, -4);
      s.add(hull, deck);
      this.scene.add(s);
      this.ships.push({ mesh: s, radius: rad, angle: (i * Math.PI) / 3, speed: 0.04 + i * 0.008 });
    });

    // 3 Airplanes + 2 Patrol Helicopters
    for (let i = 0; i < 3; i++) {
      const plane = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 14, 10), this.mats.whiteTrim);
      body.rotation.x = Math.PI / 2;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 3.2), new THREE.MeshStandardMaterial({ color: i === 0 ? 0x0284c7 : 0xec4899 }));
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 2.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      tail.position.set(0, 1.6, -5.8);
      plane.add(body, wings, tail);
      this.scene.add(plane);
      this.airplanes.push({ mesh: plane, radius: 210 + i * 55, angle: i * 2.1, speed: 0.14, y: 90 + i * 16 });
    }

    for (let i = 0; i < 2; i++) {
      const heli = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 4.2), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
      const rotor = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.1, 0.4), this.mats.darkTrim);
      rotor.position.y = 1.1;
      heli.add(body, rotor);
      this.scene.add(heli);
      this.helicopters.push({ mesh: heli, rotor, radius: 110 + i * 50, angle: i * Math.PI, speed: 0.24, y: 68 + i * 12 });
    }
  }

  createFallbackHuman(coatColor) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.34), new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.5 }));
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 }));
    head.position.y = 1.92;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.25), this.mats.darkTrim);
    legL.position.set(-0.17, 0.41, 0);
    const legR = legL.clone(); legR.position.x = 0.17;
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

    loader.load(SOLDIER_GLB, (gltf) => {
      this.loadedHumans.soldier = gltf;
      this.upgradePlayerWithGLB(gltf, this.player, this.playerFallback, this.playerAnim);
      this.upgradePlayerWithGLB(gltf, this.partner, this.partnerFallback, this.partnerAnim);
      this.upgradeNPCsAndPedestrians('soldier', gltf);
    }, undefined, () => {});

    loader.load(MICHELLE_GLB, (gltf) => {
      this.loadedHumans.michelle = gltf;
      this.upgradeNPCsAndPedestrians('michelle', gltf);
      if (this.avatarChoice === 'detective_b') {
        this.upgradePlayerWithGLB(gltf, this.player, this.playerFallback, this.playerAnim);
      }
    }, undefined, () => {});

    // Real Ferrari GLB — rotated PI around Y so its nose points to +Z (forward driving!)
    loader.load(FERRARI_GLB, (gltf) => {
      const carIds = ['car_A', 'car_B'];
      const colors = [0x7c3aed, 0x06b6d4];
      carIds.forEach((cid, idx) => {
        const targetCar = this.cars.find((c) => c.id === cid);
        if (!targetCar) return;
        const model = gltf.scene.clone(true);
        model.rotation.y = Math.PI; // CRITICAL: Align Ferrari nose with +Z forward!
        model.scale.set(1.04, 1.04, 1.04);

        const glbWheels = [];
        model.traverse((obj) => {
          if (obj.isMesh && obj.material) {
            if (obj.name.toLowerCase().includes('body') || obj.material.name?.toLowerCase().includes('paint')) {
              obj.material = obj.material.clone();
              obj.material.color.setHex(colors[idx]);
              obj.material.metalness = 0.45;
              obj.material.roughness = 0.22;
            }
          }
          if (/wheel_f|wheel_r/i.test(obj.name)) glbWheels.push(obj);
        });
        targetCar.wheels.forEach((w) => { w.visible = false; }); // Hide fallback cylinders
        targetCar.glbWheels = glbWheels;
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
    this.npcEntities.forEach((npcObj, idx) => {
      const wantMichelle = idx % 2 === 1;
      if ((wantMichelle && kind === 'michelle') || (!wantMichelle && kind === 'soldier')) {
        if (npcObj.fallback && npcObj.fallback.parent === npcObj.group) npcObj.group.remove(npcObj.fallback);
        const clone = SkeletonUtils.clone(gltf.scene);
        clone.scale.set(1.02, 1.02, 1.02);
        npcObj.group.add(clone);
        const mixer = new THREE.AnimationMixer(clone);
        const clip = gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
        if (clip) { mixer.clipAction(clip).play(); this.mixers.push(mixer); }
      }
    });

    this.pedestrians.forEach((ped, idx) => {
      const wantMichelle = idx % 2 === 1;
      if ((wantMichelle && kind === 'michelle') || (!wantMichelle && kind === 'soldier')) {
        if (ped.fallback && ped.fallback.parent === ped.group) ped.group.remove(ped.fallback);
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
    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.3, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

    // Local +Z is FRONT (sloped front hood + headlights at +Z, taillights + spoiler at -Z)
    const chassisH = type === 'suv' ? 0.8 : 0.6;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, chassisH, 4.6), paintMat);
    chassis.position.y = 0.58;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, type === 'suv' ? 0.68 : 0.52, type === 'suv' ? 2.8 : 2.1), glassMat);
    cabin.position.set(0, type === 'suv' ? 1.24 : 1.1, -0.35); // Cabin shifted slightly rear so front hood is clearly visible!

    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(0, 0.62, 2.32);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tl.position.set(0, 0.65, -2.32);
    bodyGroup.add(chassis, cabin, hl, tl);

    if (type === 'police') {
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      barR.position.set(-0.35, 1.48, -0.2);
      const barB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      barB.position.set(0.35, 1.48, -0.2);
      bodyGroup.add(barR, barB);
    } else if (type === 'taxi') {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.24, 0.35), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      sign.position.set(0, 1.48, -0.2);
      bodyGroup.add(sign);
    }

    car.add(bodyGroup);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    const wheelMat = this.mats.darkTrim;
    const wheels = [];
    [[-1.05, 0.36, 1.4], [1.05, 0.36, 1.4], [-1.05, 0.36, -1.4], [1.05, 0.36, -1.4]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      car.add(w);
      wheels.push(w);
    });

    return { mesh: car, bodyGroup, wheels, glbWheels: [] };
  }

  buildDrivableCars() {
    const specs = [
      { id: 'car_A', name: 'Detective Coupe (Purple)', color: 0x7c3aed, type: 'sedan', x: -7, z: 16 },
      { id: 'car_B', name: 'Detective Coupe (Cyan)', color: 0x06b6d4, type: 'sedan', x: 7, z: 16 },
      { id: 'car_C', name: 'Police Interceptor', color: 0x1e3a8a, type: 'police', x: 15, z: 4 },
      { id: 'car_D', name: 'Veridia Taxi', color: 0xfacc15, type: 'taxi', x: -16, z: 4 },
      { id: 'car_E', name: 'Black Luxury SUV', color: 0x1e293b, type: 'suv', x: 42, z: -20 },
      { id: 'car_F', name: 'Amber SUV', color: 0xd97706, type: 'suv', x: -72, z: -56 },
      { id: 'car_G', name: 'Harbor Utility Truck', color: 0xe11d48, type: 'suv', x: 84, z: 75 }
    ];
    specs.forEach((sp) => {
      const c = this.createDetailedVehicle(sp.color, sp.type);
      c.mesh.position.set(sp.x, 0, sp.z);
      this.scene.add(c.mesh);
      this.cars.push({ id: sp.id, name: sp.name, ...c });
    });
  }

  buildTrafficCars() {
    // 24 AI Traffic Cars driving along all 5 horizontal & 5 vertical avenues!
    const colors = [0xef4444, 0x10b981, 0xfbbf24, 0x3b82f6, 0xec4899, 0xf97316, 0x14b8a6, 0xf8fafc];
    const roads = [-140, -70, 0, 70, 140];
    let idx = 0;
    roads.forEach((r) => {
      // East/West lanes
      [-120, 40].forEach((sx, k) => {
        const dir = k === 0 ? 1 : -1;
        const v = this.createDetailedVehicle(colors[idx % colors.length], idx % 4 === 0 ? 'taxi' : (idx % 3 === 0 ? 'suv' : 'sedan'));
        v.mesh.position.set(sx, 0, r + (dir > 0 ? 3.3 : -3.3));
        v.mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        this.scene.add(v.mesh);
        this.trafficCars.push({ ...v, axis: 'x', dir, speed: 12 + (idx % 4) * 2.5, stunTimer: 0 });
        idx++;
      });
      // North/South lanes
      [-90, 80].forEach((sz, k) => {
        const dir = k === 0 ? 1 : -1;
        const v = this.createDetailedVehicle(colors[idx % colors.length], idx % 3 === 0 ? 'suv' : 'sedan');
        v.mesh.position.set(r + (dir > 0 ? -3.3 : 3.3), 0, sz);
        v.mesh.rotation.y = dir > 0 ? 0 : Math.PI;
        this.scene.add(v.mesh);
        this.trafficCars.push({ ...v, axis: 'z', dir, speed: 11 + (idx % 4) * 2.5, stunTimer: 0 });
        idx++;
      });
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
      this.npcEntities.push({ id: npc.id, group: g, fallback: fb });
    });
  }

  buildPedestrians() {
    // 28 Animated Sidewalk Pedestrians creating a bustling crowded city feel!
    const colors = [0x38bdf8, 0xf472b6, 0xfacc15, 0x34d399, 0xa78bfa, 0xfb7185];
    const routes = [
      { axis: 'x', fixed: 8.5, min: -165, max: 165 },
      { axis: 'x', fixed: -8.5, min: -165, max: 165 },
      { axis: 'z', fixed: 8.5, min: -165, max: 165 },
      { axis: 'z', fixed: -8.5, min: -165, max: 165 },
      { axis: 'x', fixed: 78.5, min: -140, max: 140 },
      { axis: 'x', fixed: -78.5, min: -140, max: 140 },
      { axis: 'z', fixed: 78.5, min: -140, max: 140 },
      { axis: 'z', fixed: -78.5, min: -140, max: 140 }
    ];
    for (let i = 0; i < 28; i++) {
      const r = routes[i % routes.length];
      const g = new THREE.Group();
      const fb = this.createFallbackHuman(colors[i % colors.length]);
      g.add(fb);
      const startPos = r.min + ((i * 41) % (r.max - r.min));
      if (r.axis === 'x') g.position.set(startPos, 0, r.fixed);
      else g.position.set(r.fixed, 0, startPos);
      this.scene.add(g);
      this.pedestrians.push({
        group: g,
        fallback: fb,
        axis: r.axis,
        min: r.min,
        max: r.max,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 2.1 + (i % 3) * 0.45,
        vy: 0,
        knockVx: 0,
        knockVz: 0
      });
    }
  }

  buildWaypointBeacon() {
    const geo = new THREE.CylinderGeometry(0.6, 0.6, 85, 12, 1, true);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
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
    this.waypointMesh.position.set(x, 42.5, z);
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
    else if (level === 'high') this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.85));
    else this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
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
      this.skyMat.uniforms.topColor.value.set(0x0369a1);
      this.skyMat.uniforms.midColor.value.set(0x38bdf8);
      this.skyMat.uniforms.botColor.value.set(0xbae6fd);
      this.scene.fog.color.set(0x7dd3fc);
      this.sunLight.intensity = 1.48;
      this.hemiLight.intensity = 0.68;
      this.ambientLight.intensity = 0.34;
      this.sunDisc.visible = true;
    } else if (this.timeMode === 'sunset') {
      this.skyMat.uniforms.topColor.value.set(0x4c1d95);
      this.skyMat.uniforms.midColor.value.set(0xf472b6);
      this.skyMat.uniforms.botColor.value.set(0xfbbf24);
      this.scene.fog.color.set(0xdb2777);
      this.sunLight.intensity = 1.28;
      this.hemiLight.intensity = 0.6;
      this.ambientLight.intensity = 0.32;
      this.sunDisc.visible = true;
    } else {
      this.skyMat.uniforms.topColor.value.set(0x090d16);
      this.skyMat.uniforms.midColor.value.set(0x1e1b4b);
      this.skyMat.uniforms.botColor.value.set(0x312e81);
      this.scene.fog.color.set(0x0f172a);
      this.sunLight.intensity = 0.75;
      this.hemiLight.intensity = 0.55;
      this.ambientLight.intensity = 0.35;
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

    const t = performance.now() * 0.001;
    this.clouds.forEach((cl) => {
      cl.mesh.position.x += cl.speed * dt;
      if (cl.mesh.position.x > 310) cl.mesh.position.x = -310;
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
    this.helicopters.forEach((he) => {
      he.angle += he.speed * dt;
      he.mesh.position.set(Math.cos(he.angle) * he.radius, he.y, Math.sin(he.angle) * he.radius);
      he.mesh.rotation.y = -he.angle;
      he.rotor.rotation.y += 18 * dt;
    });
    this.smokePuffs.forEach((sp) => {
      const cycle = ((t * 0.45 + sp.phase) % 1 + 1) % 1;
      sp.mesh.position.y = sp.baseY + cycle * 14;
      sp.mesh.position.x = sp.baseX + cycle * 5;
      const sc = 0.7 + cycle * 1.5;
      sp.mesh.scale.set(sc, sc, sc);
    });

    this.evidenceMeshes.forEach((mesh, id) => {
      if (collectedIds.includes(id)) mesh.visible = false;
      else {
        mesh.visible = true;
        mesh.rotation.y = t * 2.1;
        mesh.position.y = 1.2 + Math.sin(t * 3.5) * 0.16;
      }
    });

    if (this.partner.visible) {
      const k = 1 - Math.exp(-10 * dt);
      this.partner.position.lerp(this.partnerTarget, k);
      this.partner.rotation.y += (this.partnerRotY - this.partner.rotation.y) * k;
    }

    this.trafficCars.forEach((tc) => {
      if (tc.stunTimer > 0) { tc.stunTimer -= dt; return; }
      const step = tc.speed * dt * tc.dir;
      let nx = tc.mesh.position.x + (tc.axis === 'x' ? step : 0);
      let nz = tc.mesh.position.z + (tc.axis === 'z' ? step : 0);
      if (nx > 180) nx = -180; if (nx < -180) nx = 180;
      if (nz > 180) nz = -180; if (nz < -180) nz = 180;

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

    this.pedestrians.forEach((p) => {
      if (p.vy !== 0 || p.group.position.y > 0) {
        p.group.position.x += p.knockVx * dt;
        p.group.position.z += p.knockVz * dt;
        p.group.position.y += p.vy * dt;
        p.vy -= 18 * dt;
        if (p.group.position.y <= 0) {
          p.group.position.y = 0; p.vy = 0; p.knockVx = 0; p.knockVz = 0;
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

    if (this.inCar && this.activeCar) {
      const throttle = -joyY;
      const accelRate = throttle >= 0 ? 38 : 26;
      this.carVel += throttle * accelRate * dt;
      this.carVel *= Math.pow(0.32, dt);
      this.carVel = THREE.MathUtils.clamp(this.carVel, -18, 40);

      const targetSteer = -joyX * 0.62;
      this.carSteer += (targetSteer - this.carSteer) * (1 - Math.exp(-10 * dt));

      if (Math.abs(this.carVel) > 0.4) {
        const dir = this.carVel >= 0 ? 1 : -1;
        this.activeCar.mesh.rotation.y += this.carSteer * 3.3 * dt * dir * Math.min(1, Math.abs(this.carVel) / 10);
      }

      const nx = this.activeCar.mesh.position.x + Math.sin(this.activeCar.mesh.rotation.y) * this.carVel * dt;
      const nz = this.activeCar.mesh.position.z + Math.cos(this.activeCar.mesh.rotation.y) * this.carVel * dt;

      if (this.checkBuildingOrBoundaryCollision(nx, nz, 1.85)) {
        if (Math.abs(this.carVel) > 4) this.triggerCrash(Math.abs(this.carVel) / 18);
        this.carVel *= -0.4;
      } else {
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
        if (!crashedCar) {
          for (const tc of this.trafficCars) {
            const dx = nx - tc.mesh.position.x;
            const dz = nz - tc.mesh.position.z;
            if (Math.hypot(dx, dz) < 3.4) {
              crashedCar = true;
              this.triggerCrash((Math.abs(this.carVel) + tc.speed * 0.4) / 16);
              tc.stunTimer = 1.6;
              this.carVel *= -0.45;
              break;
            }
          }
        }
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
            } else this.carVel = 0;
          }
        }
        for (const npc of this.npcEntities) {
          if (Math.hypot(npc.group.position.x - nx, npc.group.position.z - nz) < 2.3) {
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
      if (this.activeCar.glbWheels?.length) {
        this.activeCar.glbWheels.forEach((w) => { w.rotation.x -= this.carVel * dt * 2.2; });
      }

      this.player.position.copy(this.activeCar.mesh.position);
      this.player.rotation.y = this.activeCar.mesh.rotation.y;
    } else {
      const maxSpeed = 12.2;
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
