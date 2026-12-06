// Live HUD Minimap & Interactive Pan/Zoom City Map Renderer
import { LOCATIONS, ISLAND_BOUNDS } from './storyData.js';

export function renderMinimap(canvas, world) {
  if (!canvas || !world) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 0.42; // world units -> pixels

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 1, 0, Math.PI * 2);
  ctx.clip();

  // Ocean backdrop
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, 0, w, h);

  const px = world.player.position.x;
  const pz = world.player.position.z;

  // Island rectangle in player-centered coords
  ctx.fillStyle = '#334155';
  const ix = cx + (-ISLAND_BOUNDS - px) * scale;
  const iz = cy + (-ISLAND_BOUNDS - pz) * scale;
  const isize = ISLAND_BOUNDS * 2 * scale;
  ctx.fillRect(ix, iz, isize, isize);

  // Road grid lines
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  [-140, -70, 0, 70, 140].forEach((r) => {
    const rx = cx + (r - px) * scale;
    const rz = cy + (r - pz) * scale;
    ctx.beginPath(); ctx.moveTo(rx, iz); ctx.lineTo(rx, iz + isize); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ix, rz); ctx.lineTo(ix + isize, rz); ctx.stroke();
  });

  // Landmarks
  LOCATIONS.forEach((loc) => {
    const lx = cx + (loc.x - px) * scale;
    const lz = cy + (loc.z - pz) * scale;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(lx, lz, 2.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Waypoint
  if (world.waypoint) {
    const wx = cx + (world.waypoint.x - px) * scale;
    const wz = cy + (world.waypoint.z - pz) * scale;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(wx, wz); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(wx, wz, 3.8, 0, Math.PI * 2); ctx.fill();
  }

  // Partner dot
  if (world.partner.visible || world.partnerInCar) {
    const tx = cx + (world.partnerTarget.x - px) * scale;
    const tz = cy + (world.partnerTarget.z - pz) * scale;
    ctx.fillStyle = '#ec4899';
    ctx.beginPath(); ctx.arc(tx, tz, 3.8, 0, Math.PI * 2); ctx.fill();
  }

  // Player direction arrow
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-world.player.rotation.y);
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export class InteractiveMapView {
  constructor(canvas, world, onSelectLocation) {
    this.canvas = canvas;
    this.world = world;
    this.onSelectLocation = onSelectLocation;
    this.zoom = 0.72;
    this.panX = 0;
    this.panZ = 0;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.moved = false;
    this.bindEvents();
    this.draw();
  }

  bindEvents() {
    const start = (x, y) => {
      this.dragging = true;
      this.moved = false;
      this.lastX = x;
      this.lastY = y;
    };
    const move = (x, y) => {
      if (!this.dragging) return;
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      if (Math.hypot(dx, dy) > 3) this.moved = true;
      this.panX -= dx / this.zoom;
      this.panZ -= dy / this.zoom;
      this.lastX = x;
      this.lastY = y;
      this.draw();
    };
    const end = (x, y) => {
      if (this.dragging && !this.moved) this.handleTap(x, y);
      this.dragging = false;
    };

    this.canvas.addEventListener('pointerdown', (e) => start(e.clientX, e.clientY));
    window.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('pointerup', (e) => end(e.clientX, e.clientY));
  }

  setZoom(delta) {
    this.zoom = Math.max(0.42, Math.min(2.2, this.zoom + delta));
    this.draw();
  }

  handleTap(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = (sx - rect.width / 2) / this.zoom + this.panX;
    const wz = (sy - rect.height / 2) / this.zoom + this.panZ;

    let best = null;
    let bestD = 26;
    LOCATIONS.forEach((loc) => {
      const d = Math.hypot(wx - loc.x, wz - loc.z);
      if (d < bestD) { bestD = d; best = loc; }
    });
    if (best && this.onSelectLocation) {
      this.onSelectLocation(best);
      this.draw();
    }
  }

  draw() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0) {
      this.canvas.width = rect.width;
      this.canvas.height = rect.height;
    }
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.canvas.getContext('2d');

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.panX, -this.panZ);

    // Sandy beach + Island land
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-ISLAND_BOUNDS - 14, -ISLAND_BOUNDS - 14, (ISLAND_BOUNDS + 14) * 2, (ISLAND_BOUNDS + 14) * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-ISLAND_BOUNDS, -ISLAND_BOUNDS, ISLAND_BOUNDS * 2, ISLAND_BOUNDS * 2);

    // Park green patch
    ctx.fillStyle = '#166534';
    ctx.fillRect(26, 30, 38, 34);

    // Roads
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 11;
    [-140, -70, 0, 70, 140].forEach((r) => {
      ctx.beginPath(); ctx.moveTo(r, -ISLAND_BOUNDS); ctx.lineTo(r, ISLAND_BOUNDS); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-ISLAND_BOUNDS, r); ctx.lineTo(ISLAND_BOUNDS, r); ctx.stroke();
    });

    // Cars
    this.world.cars.forEach((c) => {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(c.mesh.position.x - 3, c.mesh.position.z - 3, 6, 6);
    });

    // Waypoint route
    if (this.world.waypoint) {
      ctx.strokeStyle = '#38bdf8';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.world.player.position.x, this.world.player.position.z);
      ctx.lineTo(this.world.waypoint.x, this.world.waypoint.z);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Locations + Labels
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    LOCATIONS.forEach((loc) => {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(loc.x, loc.z, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(loc.name, loc.x, loc.z - 10);
    });

    // Partner
    if (this.world.partner.visible || this.world.partnerInCar) {
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(this.world.partnerTarget.x, this.world.partnerTarget.z, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.fillText('Partner', this.world.partnerTarget.x, this.world.partnerTarget.z + 17);
    }

    // You
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(this.world.player.position.x, this.world.player.position.z, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('YOU', this.world.player.position.x, this.world.player.position.z + 18);

    ctx.restore();
  }
}
