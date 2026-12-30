// ============================================================================
// Arch Hotel — PixiJS v7 WebGL Nitro Isometric Room & Avatar Engine
// - Butter-smooth 60 FPS sub-tile & stair Z-interpolation + preloaded walk frames
// - Live animated furniture FX (Dragon Lamp fire, Fountain water jets,
//   Holo-Dice 1s spin tumble, Samovar steam, Gold Bar glint)
// - Live avatar animations (speaking mouth 'spk', eye blink, 2-frame wave,
//   pixel typing speech bubble '[...]', floating pixel 'Zzz')
// - Core Habbo Retro mechanics: Doorway spawn protection, Avatar tile collision,
//   allow_walkthrough, strict Z-stacking validation, walk-to-adjacent-tile
//   proximity interaction, doorway exit, and click-avatar look-at!
// ============================================================================

import * as PIXI from 'pixi.js';
import { DEFAULT_FIGURE, FURNI_BY_KEY, ROOM_GEOMETRY, ROOM_MODELS } from '../config/hotelData.js';
import { getAvatarUrl, getCachedTexture, getFurniRenderUrl, loadPixiTexture, preloadAvatarFrames } from '../services/imager.js';
import { sound } from '../services/sound.js';

const { tileWidth: TW, tileHeight: TH, elevationStep: ELEV, floorThickness: F_THICK, wallHeight: W_H, wallThickness: W_THICK } = ROOM_GEOMETRY;

function hexToNum(hex, fallback = 0x989865) {
  if (!hex || typeof hex !== 'string') return fallback;
  const n = parseInt(hex.replace('#', ''), 16);
  return Number.isNaN(n) ? fallback : n;
}

function shadeNum(num, pct) {
  const amt = Math.round(2.55 * pct);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amt));
  return (r << 16) | (g << 8) | b;
}

export function deltaToHabboDir(dx, dy, fallback = 2) {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === -1) return 0;
  if (sx === 1 && sy === -1) return 1;
  if (sx === 1 && sy === 0) return 2;
  if (sx === 1 && sy === 1) return 3;
  if (sx === 0 && sy === 1) return 4;
  if (sx === -1 && sy === 1) return 5;
  if (sx === -1 && sy === 0) return 6;
  if (sx === -1 && sy === -1) return 7;
  return fallback;
}

export class PixiRoomEngine {
  constructor(mountEl, callbacks = {}) {
    this.mountEl = mountEl;
    this.cb = callbacks;
    // callbacks: onWalk, onSelectAvatar, onSelectFurni, onDoubleClickFurni,
    //            onPlaceFurni, onMoveFurni, onBlockedPlacement, onDoorExit

    this.app = new PIXI.Application({
      resizeTo: mountEl,
      backgroundColor: 0x000000,
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      preserveDrawingBuffer: true
    });
    mountEl.innerHTML = '';
    mountEl.appendChild(this.app.view);
    this.app.view.style.imageRendering = 'pixelated';

    this.world = new PIXI.Container();
    this.wallLayer = new PIXI.Container();
    this.floorLayer = new PIXI.Container();
    this.cursorLayer = new PIXI.Graphics();
    this.objectLayer = new PIXI.Container();
    this.objectLayer.sortableChildren = true;
    this.ghostLayer = new PIXI.Container();

    this.world.addChild(this.wallLayer, this.floorLayer, this.cursorLayer, this.objectLayer, this.ghostLayer);
    this.app.stage.addChild(this.world);

    this.room = null;
    this.grid = [];
    this.rows = 0;
    this.cols = 0;
    this.items = [];
    this.furniSprites = new Map();
    this.diceRolls = new Map(); // itemId -> { until, finalVal }
    this.avatars = new Map();
    this.myId = null;
    this.pendingAdjacentInteract = null; // item waiting for avatar to arrive next to it

    this.hoverTile = null;
    this.selectedEntity = null;
    this.placementMode = null;
    this.movingFurni = null;
    this.ghostSprite = null;

    this.zoom = 1;
    this.dragging = false;
    this.dragDist = 0;
    this.dragStart = { x: 0, y: 0 };
    this.lastClickTime = 0;
    this.lastClickKey = '';

    this.elapsed = 0;
    this._bindInput();
    this.app.ticker.add((delta) => this._tick(Math.min(0.05, delta / 60)));
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKey);
    this.app.destroy(true, { children: true });
  }

  tileToScreen(gx, gy, gz = 0) {
    return {
      x: (gx - gy) * (TW / 2),
      y: (gx + gy) * (TH / 2) - gz * ELEV
    };
  }

  globalToWorld(clientX, clientY) {
    const rect = this.app.view.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      sx, sy,
      wx: (sx - this.world.x) / this.zoom,
      wy: (sy - this.world.y) / this.zoom
    };
  }

  pickTileAt(wx, wy) {
    let best = null;
    let bestDepth = -Infinity;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const z = this.getTileZ(x, y);
        if (z === null) continue;
        const p = this.tileToScreen(x, y, z);
        const dx = Math.abs(wx - p.x) / (TW / 2);
        const dy = Math.abs(wy - (p.y + TH / 2)) / (TH / 2);
        if (dx + dy <= 1.02) {
          const depth = x + y + z * 0.5;
          if (depth >= bestDepth) {
            bestDepth = depth;
            best = { x, y, z };
          }
        }
      }
    }
    return best;
  }

  getTileZ(x, y) {
    if (y < 0 || y >= this.rows || x < 0 || x >= this.cols) return null;
    return this.grid[y][x];
  }

  // Smooth bilinear/continuous Z lookup so climbing stairs never snaps vertically!
  getSmoothTileZ(fx, fy) {
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.ceil(fx), y1 = Math.ceil(fy);
    const z0 = this.getTileZ(x0, y0) ?? this.getTileZ(Math.round(fx), Math.round(fy)) ?? 0;
    const z1 = this.getTileZ(x1, y1) ?? z0;
    const frac = Math.hypot(fx - x0, fy - y0) / Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    return z0 + (z1 - z0) * Math.min(1, frac);
  }

  setRoom(room, items = []) {
    this.room = room;
    this.pendingAdjacentInteract = null;
    this._parseHeightmap(room);
    this._drawRoomArchitecture();
    this.setItems(items);
    this.centerCamera();
  }

  _parseHeightmap(room) {
    let raw = (room.heightmap || '').trim();
    if (!raw) {
      const tpl = ROOM_MODELS[room.model_name] || ROOM_MODELS.model_a;
      raw = tpl.heightmap;
    }
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    this.rows = lines.length;
    this.cols = Math.max(...lines.map(l => l.length));
    this.grid = lines.map(line => {
      const row = [];
      for (let x = 0; x < this.cols; x++) {
        const ch = (line[x] || 'x').toLowerCase();
        if (ch === 'x') row.push(null);
        else {
          const n = parseInt(ch, 36);
          row.push(Number.isNaN(n) ? 0 : n);
        }
      }
      return row;
    });
  }

  centerCamera() {
    if (!this.rows || !this.cols) return;
    const mid = this.tileToScreen(this.cols / 2, this.rows / 2, 0.4);
    const vw = this.app.renderer.width / this.app.renderer.resolution;
    const vh = this.app.renderer.height / this.app.renderer.resolution;
    this.world.scale.set(this.zoom);
    this.world.x = Math.round(vw / 2 - mid.x * this.zoom);
    this.world.y = Math.round(vh / 2 - mid.y * this.zoom + 42);
  }

  setZoom(nextZoom) {
    this.zoom = Math.max(0.5, Math.min(2.0, Number(nextZoom.toFixed(2))));
    this.world.scale.set(this.zoom);
  }

  rebuildArchitecture() {
    if (!this.room) return;
    this._drawRoomArchitecture();
  }

  // ==========================================================================
  // CORE HABBO RETRO PLACEMENT & COLLISION VALIDATION RULES
  // ==========================================================================
  validateFurniPlacement(furniKey, x, y, excludeItemId = null) {
    if (this.getTileZ(x, y) === null) {
      return { ok: false, reason: 'Invalid floor tile.' };
    }
    const doorX = this.room?.door_x ?? 0;
    const doorY = this.room?.door_y ?? 5;
    // Rule 1: NEVER allow placing furniture in the room doorway spawn or immediate entry step!
    if ((x === doorX && y === doorY) || (x === doorX + 1 && y === doorY)) {
      return { ok: false, reason: 'Cannot place furniture in the room doorway entrance!' };
    }

    const def = FURNI_BY_KEY[furniKey];
    // Rule 2: Cannot place solid non-walkable/non-sittable furniture onto an avatar's tile!
    if (!def?.walkable && !def?.sittable && !def?.layable) {
      for (const av of this.avatars.values()) {
        if (Math.round(av.x) === x && Math.round(av.y) === y) {
          return { ok: false, reason: 'Cannot place solid furniture on a tile occupied by a Habbo!' };
        }
      }
    }

    // Rule 3: Strict Z-stacking check — existing items on this tile must either be flat rugs OR stackable tables/bars!
    const existing = this.items.filter(it => it.x === x && it.y === y && it.id !== excludeItemId);
    for (const it of existing) {
      const exDef = FURNI_BY_KEY[it.furni_key];
      if (!exDef?.walkable && !exDef?.canStackOn) {
        return { ok: false, reason: `Cannot stack on top of ${exDef?.name || 'that item'}!` };
      }
    }
    return { ok: true, reason: '' };
  }

  isAvatarOccupying(x, y, ignoreAvatarId = null) {
    if (this.room?.allow_walkthrough) return false;
    for (const av of this.avatars.values()) {
      if (av.id === ignoreAvatarId) continue;
      if (Math.round(av.x) === x && Math.round(av.y) === y) return true;
    }
    return false;
  }

  // ==========================================================================
  // ROOM ARCHITECTURE DRAWING
  // ==========================================================================
  _drawRoomArchitecture() {
    this.wallLayer.removeChildren();
    this.floorLayer.removeChildren();

    const floorCol = hexToNum(this.room?.floor_color || '#989865', 0x989865);
    const wallCol = hexToNum(this.room?.wall_color || '#9299a8', 0x9299a8);
    const doorX = this.room?.door_x ?? 0;
    const doorY = this.room?.door_y ?? 5;

    let maxZ = 0;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const z = this.getTileZ(x, y);
        if (z !== null && z > maxZ) maxZ = z;
      }
    }
    const wallTopYOffset = W_H + maxZ * ELEV;

    const wg = new PIXI.Graphics();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const z = this.getTileZ(x, y);
        if (z === null) continue;
        const p = this.tileToScreen(x, y, z);
        const topAbsOffset = wallTopYOffset - z * ELEV;
        const isDoor = (x === doorX && y === doorY);

        if (this.getTileZ(x - 1, y) === null) {
          const x0 = p.x, y0 = p.y;
          const x1 = p.x - TW / 2, y1 = p.y + TH / 2;

          if (isDoor) {
            const doorH = 76;
            wg.beginFill(shadeNum(wallCol, 6));
            wg.lineStyle(1, shadeNum(wallCol, -22), 0.5);
            wg.moveTo(x0, y0 - doorH);
            wg.lineTo(x1, y1 - doorH);
            wg.lineTo(x1, y1 - topAbsOffset);
            wg.lineTo(x0, y0 - topAbsOffset);
            wg.closePath();
            wg.endFill();

            wg.beginFill(0x000000);
            wg.lineStyle(1, shadeNum(wallCol, -35), 0.8);
            wg.moveTo(x0, y0);
            wg.lineTo(x1, y1);
            wg.lineTo(x1, y1 - doorH);
            wg.lineTo(x0, y0 - doorH);
            wg.closePath();
            wg.endFill();
          } else {
            wg.beginFill(shadeNum(wallCol, 6));
            wg.lineStyle(1, shadeNum(wallCol, -12), 0.25);
            wg.moveTo(x0, y0);
            wg.lineTo(x1, y1);
            wg.lineTo(x1, y1 - topAbsOffset);
            wg.lineTo(x0, y0 - topAbsOffset);
            wg.closePath();
            wg.endFill();
          }

          wg.beginFill(shadeNum(wallCol, 22));
          wg.lineStyle(1, 0x000000, 0.55);
          wg.moveTo(x0, y0 - topAbsOffset);
          wg.lineTo(x1, y1 - topAbsOffset);
          wg.lineTo(x1 - W_THICK, y1 - topAbsOffset - W_THICK / 2);
          wg.lineTo(x0 - W_THICK, y0 - topAbsOffset - W_THICK / 2);
          wg.closePath();
          wg.endFill();

          if (this.getTileZ(x, y + 1) === null) {
            wg.beginFill(shadeNum(wallCol, -28));
            wg.lineStyle(1, 0x000000, 0.6);
            wg.moveTo(x1, y1 + F_THICK);
            wg.lineTo(x1 - W_THICK, y1 + F_THICK - W_THICK / 2);
            wg.lineTo(x1 - W_THICK, y1 - topAbsOffset - W_THICK / 2);
            wg.lineTo(x1, y1 - topAbsOffset);
            wg.closePath();
            wg.endFill();
          }
        }

        if (this.getTileZ(x, y - 1) === null && !isDoor) {
          const x0 = p.x, y0 = p.y;
          const x1 = p.x + TW / 2, y1 = p.y + TH / 2;

          wg.beginFill(shadeNum(wallCol, -10));
          wg.lineStyle(1, shadeNum(wallCol, -24), 0.25);
          wg.moveTo(x0, y0);
          wg.lineTo(x1, y1);
          wg.lineTo(x1, y1 - topAbsOffset);
          wg.lineTo(x0, y0 - topAbsOffset);
          wg.closePath();
          wg.endFill();

          wg.beginFill(shadeNum(wallCol, 22));
          wg.lineStyle(1, 0x000000, 0.55);
          wg.moveTo(x0, y0 - topAbsOffset);
          wg.lineTo(x1, y1 - topAbsOffset);
          wg.lineTo(x1 + W_THICK, y1 - topAbsOffset - W_THICK / 2);
          wg.lineTo(x0 + W_THICK, y0 - topAbsOffset - W_THICK / 2);
          wg.closePath();
          wg.endFill();

          if (this.getTileZ(x + 1, y) === null) {
            wg.beginFill(shadeNum(wallCol, -36));
            wg.lineStyle(1, 0x000000, 0.6);
            wg.moveTo(x1, y1 + F_THICK);
            wg.lineTo(x1 + W_THICK, y1 + F_THICK - W_THICK / 2);
            wg.lineTo(x1 + W_THICK, y1 - topAbsOffset - W_THICK / 2);
            wg.lineTo(x1, y1 - topAbsOffset);
            wg.closePath();
            wg.endFill();
          }
        }
      }
    }
    this.wallLayer.addChild(wg);

    const fg = new PIXI.Graphics();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const z = this.getTileZ(x, y);
        if (z === null) continue;
        const p = this.tileToScreen(x, y, z);

        const zNorth = this.getTileZ(x, y - 1);
        const zWest = this.getTileZ(x - 1, y);
        const isStairNorth = zNorth !== null && zNorth === z + 1;
        const isStairWest = !isStairNorth && zWest !== null && zWest === z + 1;
        const tileTone = (x + y) % 2 === 0 ? floorCol : shadeNum(floorCol, -3);

        if (isStairNorth || isStairWest) {
          this._drawIsoStairs(fg, p.x, p.y, tileTone, isStairNorth ? 'north' : 'west');
        } else {
          fg.beginFill(tileTone);
          fg.lineStyle(1, shadeNum(floorCol, -19), 0.85);
          fg.moveTo(p.x, p.y);
          fg.lineTo(p.x + TW / 2, p.y + TH / 2);
          fg.lineTo(p.x, p.y + TH);
          fg.lineTo(p.x - TW / 2, p.y + TH / 2);
          fg.closePath();
          fg.endFill();

          fg.lineStyle(1, shadeNum(floorCol, -11), 0.35);
          fg.moveTo(p.x - TW / 4, p.y + TH / 4);
          fg.lineTo(p.x + TW / 4, p.y + (TH * 3) / 4);
        }

        const zFrontLeft = this.getTileZ(x, y + 1);
        if (zFrontLeft === null || zFrontLeft < z) {
          const dropPx = zFrontLeft === null ? F_THICK : (z - zFrontLeft) * ELEV;
          fg.beginFill(shadeNum(floorCol, -24));
          fg.lineStyle(1, 0x000000, 0.55);
          fg.moveTo(p.x - TW / 2, p.y + TH / 2);
          fg.lineTo(p.x, p.y + TH);
          fg.lineTo(p.x, p.y + TH + dropPx);
          fg.lineTo(p.x - TW / 2, p.y + TH / 2 + dropPx);
          fg.closePath();
          fg.endFill();
        }

        const zFrontRight = this.getTileZ(x + 1, y);
        if (zFrontRight === null || zFrontRight < z) {
          const dropPx = zFrontRight === null ? F_THICK : (z - zFrontRight) * ELEV;
          fg.beginFill(shadeNum(floorCol, -36));
          fg.lineStyle(1, 0x000000, 0.55);
          fg.moveTo(p.x + TW / 2, p.y + TH / 2);
          fg.lineTo(p.x, p.y + TH);
          fg.lineTo(p.x, p.y + TH + dropPx);
          fg.lineTo(p.x + TW / 2, p.y + TH / 2 + dropPx);
          fg.closePath();
          fg.endFill();
        }
      }
    }
    this.floorLayer.addChild(fg);
  }

  _drawIsoStairs(g, px, py, col, dir) {
    const steps = 4;
    const stepH = ELEV / steps;
    const wStep = (TW / 2) / steps;
    const hStep = (TH / 2) / steps;

    for (let s = 3; s >= 0; s--) {
      const t0 = s / steps;
      const elevOffset = (3 - s) * stepH;
      if (dir === 'north') {
        const sx = px - (TW / 2) * t0;
        const sy = py + (TH / 2) * t0 - elevOffset;
        g.beginFill(shadeNum(col, s * 3));
        g.lineStyle(1, 0x000000, 0.45);
        g.moveTo(sx, sy);
        g.lineTo(sx + TW / 2, sy + TH / 2);
        g.lineTo(sx + TW / 2 - wStep, sy + TH / 2 + hStep);
        g.lineTo(sx - wStep, sy + hStep);
        g.closePath();
        g.endFill();

        g.beginFill(shadeNum(col, -26));
        g.moveTo(sx - wStep, sy + hStep);
        g.lineTo(sx + TW / 2 - wStep, sy + TH / 2 + hStep);
        g.lineTo(sx + TW / 2 - wStep, sy + TH / 2 + hStep + stepH);
        g.lineTo(sx - wStep, sy + hStep + stepH);
        g.closePath();
        g.endFill();
      } else {
        const sx = px + (TW / 2) * t0;
        const sy = py + (TH / 2) * t0 - elevOffset;
        g.beginFill(shadeNum(col, s * 3));
        g.lineStyle(1, 0x000000, 0.45);
        g.moveTo(sx, sy);
        g.lineTo(sx - TW / 2, sy + TH / 2);
        g.lineTo(sx - TW / 2 + wStep, sy + TH / 2 + hStep);
        g.lineTo(sx + wStep, sy + hStep);
        g.closePath();
        g.endFill();

        g.beginFill(shadeNum(col, -32));
        g.moveTo(sx + wStep, sy + hStep);
        g.lineTo(sx - TW / 2 + wStep, sy + TH / 2 + hStep);
        g.lineTo(sx - TW / 2 + wStep, sy + TH / 2 + hStep + stepH);
        g.lineTo(sx + wStep, sy + hStep + stepH);
        g.closePath();
        g.endFill();
      }
    }
  }

  // ==========================================================================
  // FURNITURE + LIVE 60 FPS ANIMATED PIXEL FX LAYER
  // ==========================================================================
  setItems(items = []) {
    for (const c of this.furniSprites.values()) c.destroy({ children: true });
    this.furniSprites.clear();
    this.items = items.map(i => ({ ...i, z: Number(i.z || 0) }));
    for (const it of this.items) this._mountFurniSprite(it);
  }

  upsertItem(item) {
    const norm = { ...item, z: Number(item.z || 0) };
    const idx = this.items.findIndex(x => x.id === norm.id);
    if (idx >= 0) this.items[idx] = norm;
    else this.items.push(norm);
    this._mountFurniSprite(norm);
  }

  removeItem(itemId) {
    this.items = this.items.filter(x => x.id !== itemId);
    const sp = this.furniSprites.get(itemId);
    if (sp) {
      sp.destroy({ children: true });
      this.furniSprites.delete(itemId);
    }
  }

  // Trigger 1-second animated Holo-Dice tumble before landing on rolled number!
  triggerDiceSpin(itemId, finalVal) {
    this.diceRolls.set(itemId, {
      until: this.elapsed + 0.95,
      finalVal
    });
  }

  computeStackZ(x, y, excludeId = null) {
    const baseZ = this.getTileZ(x, y) ?? 0;
    const stackHere = this.items.filter(it => it.x === x && it.y === y && it.id !== excludeId);
    if (!stackHere.length) return baseZ;
    let top = baseZ;
    for (const it of stackHere) {
      const def = FURNI_BY_KEY[it.furni_key];
      const h = def?.canStackOn ? (def?.stackHeight || 0.8) : 0;
      const candidate = Number(it.z || baseZ) + h;
      if (candidate > top) top = candidate;
    }
    return Number(top.toFixed(2));
  }

  async _mountFurniSprite(item) {
    let container = this.furniSprites.get(item.id);
    if (!container) {
      container = new PIXI.Container();
      container.eventMode = 'static';
      container.cursor = 'pointer';

      const glow = new PIXI.Graphics();
      const sprite = new PIXI.Sprite();
      sprite.anchor.set(0.5, 0.92);
      const fx = new PIXI.Graphics();
      const diceLabel = new PIXI.Text('', {
        fontFamily: 'Ubuntu, monospace',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0x7ef9ff,
        stroke: 0x000000,
        strokeThickness: 3
      });
      diceLabel.anchor.set(0.5, 1.0);
      diceLabel.y = -32;

      container.addChild(glow, sprite, fx, diceLabel);
      container._glow = glow;
      container._sprite = sprite;
      container._fx = fx;
      container._diceLabel = diceLabel;

      container.on('pointertap', (e) => {
        e.stopPropagation();
        const now = performance.now();
        const key = `furni:${item.id}`;
        const cur = this.items.find(x => x.id === item.id) || item;
        if (this.lastClickKey === key && now - this.lastClickTime < 380) {
          this._handleFurniDoubleClick(cur);
          this.lastClickKey = '';
        } else {
          this.lastClickKey = key;
          this.lastClickTime = now;
          this.selectedEntity = { type: 'furni', id: cur.id };
          this.cb.onSelectFurni?.(cur);
        }
      });

      this.objectLayer.addChild(container);
      this.furniSprites.set(item.id, container);
    }

    container._item = item;
    const def = FURNI_BY_KEY[item.furni_key];
    const z = Math.max(this.getTileZ(item.x, item.y) ?? 0, Number(item.z || 0));
    const p = this.tileToScreen(item.x, item.y, z);
    container.x = Math.round(p.x);
    container.y = Math.round(p.y + TH * 0.82);
    const flatBonus = def?.walkable ? -0.48 : 0.1;
    container.zIndex = (item.x + item.y) * 100 + z * 15 + flatBonus * 100;

    const validDirs = def?.dirs || [0, 2, 4, 6];
    const dir = validDirs.includes(item.rot) ? item.rot : validDirs[0];
    const url = getFurniRenderUrl(item.furni_key, { direction: dir, state: item.state || 0, size: 64 });
    const tex = await loadPixiTexture(url, 'furni', def?.name || item.furni_key);
    if (!container.destroyed) container._sprite.texture = tex;
  }

  // Real Habbo Proximity Rule: Holo-Dice & Samovar require standing on an adjacent tile!
  _handleFurniDoubleClick(item) {
    const me = this.avatars.get(this.myId);
    const def = FURNI_BY_KEY[item.furni_key];
    if (!me) return;

    const requiresProximity = def?.isDice || def?.givesHanditem;
    const dist = Math.max(Math.abs(Math.round(me.x) - item.x), Math.abs(Math.round(me.y) - item.y));

    if (requiresProximity && dist > 1) {
      // Find closest walkable adjacent tile around item
      const adjCandidates = [
        [item.x + 1, item.y], [item.x, item.y + 1], [item.x - 1, item.y], [item.x, item.y - 1],
        [item.x + 1, item.y + 1], [item.x - 1, item.y + 1], [item.x + 1, item.y - 1], [item.x - 1, item.y - 1]
      ].filter(([ax, ay]) => this.isTileWalkable(ax, ay, true));

      adjCandidates.sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.y) - Math.hypot(b[0] - me.x, b[1] - me.y));

      for (const [ax, ay] of adjCandidates) {
        if (this.walkMeTo(ax, ay)) {
          this.pendingAdjacentInteract = item;
          return;
        }
      }
      this.cb.onBlockedPlacement?.(`You must stand next to the ${def?.name || 'item'} to use it!`);
      return;
    }

    // Face the item before interacting
    if (dist === 1) {
      me.dir = deltaToHabboDir(item.x - Math.round(me.x), item.y - Math.round(me.y), me.dir);
      me.headDir = me.dir;
    }
    this.cb.onDoubleClickFurni?.(item);
  }

  _animateFurnitureFX() {
    const t = this.elapsed;
    for (const [itemId, container] of this.furniSprites.entries()) {
      const item = container._item;
      if (!item || container.destroyed) continue;
      const fx = container._fx;
      const glow = container._glow;
      const diceLbl = container._diceLabel;
      fx.clear();
      glow.clear();
      diceLbl.text = '';

      const key = item.furni_key;

      // 1. Dragon Lamps — multi-frame animated pixel fire flame & floor glow when state=1!
      if (key.startsWith('rare_dragonlamp') && item.state > 0) {
        const isBlue = key.endsWith('*1');
        const isSilver = key.endsWith('*2');
        const isJade = key.endsWith('*3');
        const cOuter = isBlue ? 0x1e88e5 : isSilver ? 0x90caf9 : isJade ? 0x2ecc71 : 0xe65100;
        const cMid = isBlue ? 0x4fc3f7 : isSilver ? 0xe3f2fd : isJade ? 0x69f0ae : 0xff9800;
        const cCore = isBlue ? 0xe1f5fe : 0xfff59d;

        const dirSign = item.rot === 4 ? -1 : 1;
        const mx = 14 * dirSign;
        const my = -34;
        const flicker = Math.floor(t * 12) % 3;

        glow.beginFill(cMid, 0.14 + Math.sin(t * 8) * 0.04);
        glow.drawEllipse(mx * 0.5, -6, 24, 12);
        glow.endFill();

        // Crisp 2px pixel-grid fire blocks
        fx.beginFill(cOuter, 0.92);
        fx.drawRect(mx - 3, my - 4 - flicker * 2, 8, 8);
        fx.drawRect(mx + dirSign * 3, my - 8 - flicker * 2, 6, 6);
        fx.endFill();

        fx.beginFill(cMid, 0.96);
        fx.drawRect(mx - 1, my - 5 - flicker * 2, 5, 6);
        fx.drawRect(mx + dirSign * 2, my - 10 - ((flicker + 1) % 3) * 2, 4, 4);
        fx.endFill();

        fx.beginFill(cCore, 1);
        fx.drawRect(mx, my - 3 - flicker, 3, 3);
        fx.endFill();
      }

      // 2. Granite Fountain — animated pixel water droplets when state=1!
      if (key === 'rare_fountain_niko' && item.state > 0) {
        const phase = (t * 6) % 1;
        fx.beginFill(0xb3e5fc, 0.9);
        for (let i = 0; i < 4; i++) {
          const p = (phase + i * 0.25) % 1;
          const dx = (i % 2 === 0 ? -1 : 1) * (4 + p * 11);
          const dy = -42 + (p * p - p * 0.65) * 32;
          fx.drawRect(Math.round(dx), Math.round(dy), 2, 2);
        }
        fx.endFill();
      }

      // 3. Holo-Dice — 1s rapid casino tumble spin animation + floating holo number!
      if (key === 'edicehc') {
        const spin = this.diceRolls.get(itemId);
        if (spin && t < spin.until) {
          const face = 1 + (Math.floor(t * 16) % 6);
          glow.beginFill(0x00e5ff, 0.25 + Math.sin(t * 24) * 0.1);
          glow.drawEllipse(0, -16, 16, 16);
          glow.endFill();
          diceLbl.text = String(face);
          diceLbl.style.fill = 0x7ef9ff;
        } else {
          if (spin) this.diceRolls.delete(itemId);
          if (item.state > 0) {
            diceLbl.text = String(item.state);
            diceLbl.style.fill = 0xfff59d;
          }
        }
      }

      // 4. Russian Samovar — rising pixel steam puffs when state=1!
      if (key === 'samovar' && item.state > 0) {
        const p = (t * 1.4) % 1;
        fx.beginFill(0xffffff, (1 - p) * 0.65);
        fx.drawRect(Math.round(Math.sin(t * 4) * 3), Math.round(-38 - p * 14), 3, 3);
        fx.endFill();
      }

      // 5. Gold Bullion Bar — subtle periodic pixel sparkle
      if (key === 'CF_50_goldbar') {
        const cycle = (t * 0.9 + (item.x + item.y) * 0.37) % 3.5;
        if (cycle < 0.35) {
          fx.beginFill(0xffffff, 0.95);
          fx.drawRect(-3, -15, 7, 1);
          fx.drawRect(0, -18, 1, 7);
          fx.endFill();
        }
      }
    }
  }

  // ==========================================================================
  // AVATARS + SMOOTH 60 FPS WALK, SPEAK MOUTH, BLINK, WAVE & PIXEL TYPING BUBBLE
  // ==========================================================================
  markAvatarSpeaking(usernameOrId, durationSec = 2.4) {
    for (const av of this.avatars.values()) {
      if (av.id === usernameOrId || av.username === usernameOrId) {
        av.speakingUntil = this.elapsed + durationSec;
      }
    }
  }

  upsertAvatar(data) {
    let av = this.avatars.get(data.id);
    if (!av) {
      const container = new PIXI.Container();
      container.eventMode = 'static';
      container.cursor = 'pointer';

      const shadow = new PIXI.Graphics();
      shadow.beginFill(0x000000, 0.26);
      shadow.drawEllipse(0, 0, 14, 7);
      shadow.endFill();

      const sprite = new PIXI.Sprite();
      sprite.anchor.set(0.5, 0.89);

      // Pixel-art typing speech bubble & Zzz sleep graphics (ZERO emojis!)
      const statusGfx = new PIXI.Graphics();
      const statusTxt = new PIXI.Text('', {
        fontFamily: 'Ubuntu, monospace',
        fontSize: 10,
        fontWeight: 'bold',
        fill: 0xdbeafe,
        stroke: 0x000000,
        strokeThickness: 3
      });
      statusTxt.anchor.set(0.5, 1.0);

      const selArrow = new PIXI.Graphics();
      selArrow.beginFill(0x52e052);
      selArrow.lineStyle(1, 0x000000, 1);
      selArrow.moveTo(-6, -96);
      selArrow.lineTo(6, -96);
      selArrow.lineTo(0, -88);
      selArrow.closePath();
      selArrow.endFill();
      selArrow.visible = false;

      container.addChild(shadow, sprite, statusGfx, statusTxt, selArrow);

      const startX = data.x ?? (this.room?.door_x ?? 0);
      const startY = data.y ?? (this.room?.door_y ?? 5);

      av = {
        id: data.id,
        username: data.username || 'Habbo',
        motto: data.motto || '',
        figure: data.figure || DEFAULT_FIGURE,
        rank: data.rank || 'Member',
        badges: data.badges || ['HC1'],
        x: startX,
        y: startY,
        z: this.getTileZ(startX, startY) ?? 0,
        dir: data.dir ?? 2,
        headDir: data.headDir ?? data.dir ?? 2,
        path: [],
        sitting: !!data.sitting,
        laying: !!data.laying,
        wavingUntil: 0,
        speakingUntil: 0,
        nextBlinkAt: this.elapsed + 3 + Math.random() * 5,
        blinkUntil: 0,
        dancing: !!data.dancing,
        idle: !!data.idle,
        typing: !!data.typing,
        faceless: !!data.faceless,
        handitem: data.handitem || 0,
        speedMult: data.speedMult || 1,
        moonwalk: !!data.moonwalk,
        isMe: !!data.isMe,
        isBot: !!data.isBot,
        walkFrame: 0,
        walkFrameTimer: 0,
        lastSpriteKey: '',
        pendingKey: '',
        container,
        sprite,
        statusGfx,
        statusTxt,
        selArrow
      };

      preloadAvatarFrames(av.figure);

      container.on('pointertap', (e) => {
        e.stopPropagation();
        this.selectedEntity = { type: 'avatar', id: av.id };
        // Core Habbo mechanic: clicking another Habbo makes YOUR avatar turn to look at them!
        const me = this.avatars.get(this.myId);
        if (me && me.id !== av.id) {
          const lookDir = deltaToHabboDir(av.x - me.x, av.y - me.y, me.dir);
          me.headDir = lookDir;
          if (!me.sitting && !me.laying && (!me.path || !me.path.length)) {
            me.dir = lookDir;
          }
        }
        this.cb.onSelectAvatar?.(av);
      });

      this.objectLayer.addChild(container);
      this.avatars.set(av.id, av);
    } else {
      if (data.figure && data.figure !== av.figure) {
        preloadAvatarFrames(data.figure);
      }
      if (typeof data.x === 'number' && typeof data.y === 'number') {
        const curX = Math.round(av.x);
        const curY = Math.round(av.y);
        if (!av.isMe && !data.teleport && (curX !== data.x || curY !== data.y)) {
          const path = this.findPath(curX, curY, data.x, data.y, av.id);
          if (path.length) av.path = path;
          else { av.x = data.x; av.y = data.y; }
        } else if (data.teleport) {
          av.path = [];
          av.x = data.x;
          av.y = data.y;
        }
      }
      for (const k of ['username', 'motto', 'figure', 'rank', 'badges', 'sitting', 'laying', 'dancing', 'idle', 'typing', 'faceless', 'handitem', 'speedMult', 'moonwalk']) {
        if (data[k] !== undefined) av[k] = data[k];
      }
      if (data.dir !== undefined) { av.dir = data.dir; av.headDir = data.headDir ?? data.dir; }
      if (data.headDir !== undefined) av.headDir = data.headDir;
      if (data.waving) av.wavingUntil = this.elapsed + 3.2;
    }

    this._syncAvatarSeatAndTexture(av);
    return av;
  }

  removeAvatar(id) {
    const av = this.avatars.get(id);
    if (av) {
      av.container.destroy({ children: true });
      this.avatars.delete(id);
    }
  }

  clearAvatars() {
    for (const av of this.avatars.values()) av.container.destroy({ children: true });
    this.avatars.clear();
  }

  getAvatarScreenPos(usernameOrId) {
    for (const av of this.avatars.values()) {
      if (av.id === usernameOrId || av.username === usernameOrId) {
        return {
          x: this.world.x + av.container.x * this.zoom,
          y: this.world.y + (av.container.y - 84) * this.zoom,
          figure: av.figure
        };
      }
    }
    const vw = this.app.renderer.width / this.app.renderer.resolution;
    return { x: vw / 2, y: 140, figure: DEFAULT_FIGURE };
  }

  turnAllHeadsToward(targetX, targetY) {
    for (const av of this.avatars.values()) {
      const dx = targetX - av.x;
      const dy = targetY - av.y;
      if (Math.hypot(dx, dy) < 0.2) continue;
      av.headDir = deltaToHabboDir(dx, dy, av.dir);
    }
  }

  isTileWalkable(x, y, isGoal = false, moverId = null) {
    const z = this.getTileZ(x, y);
    if (z === null) return false;

    // Avatar blocking check (cannot walk onto another avatar's tile unless allow_walkthrough!)
    if (this.isAvatarOccupying(x, y, moverId)) {
      return false;
    }

    const here = this.items.filter(it => it.x === x && it.y === y);
    for (const it of here) {
      const def = FURNI_BY_KEY[it.furni_key];
      if (!def) continue;
      if (def.walkable) continue;
      if (isGoal && (def.sittable || def.layable)) continue;
      return false;
    }
    return true;
  }

  findPath(sx, sy, gx, gy, moverId = null) {
    if (sx === gx && sy === gy) return [];
    if (!this.isTileWalkable(gx, gy, true, moverId)) return [];

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.41], [-1, -1, 1.41], [1, -1, 1.41], [-1, 1, 1.41]
    ];
    const open = [{ x: sx, y: sy, g: 0, f: 0, path: [] }];
    const bestG = new Map([[`${sx},${sy}`, 0]]);

    while (open.length) {
      open.sort((a, b) => a.f - b.f);
      const cur = open.shift();
      const curZ = this.getTileZ(cur.x, cur.y) ?? 0;

      for (const [dx, dy, cost] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const isGoal = (nx === gx && ny === gy);
        if (!this.isTileWalkable(nx, ny, isGoal, moverId)) continue;
        const nextZ = this.getTileZ(nx, ny) ?? 0;
        if (Math.abs(nextZ - curZ) > 1.2) continue;

        // Prevent diagonal corner-cutting between two solid blocked orthogonal tiles!
        if (dx !== 0 && dy !== 0) {
          if (!this.isTileWalkable(cur.x + dx, cur.y, false, moverId) && !this.isTileWalkable(cur.x, cur.y + dy, false, moverId)) {
            continue;
          }
        }

        const ng = cur.g + cost;
        const key = `${nx},${ny}`;
        if (bestG.has(key) && bestG.get(key) <= ng) continue;
        bestG.set(key, ng);

        const np = [...cur.path, { x: nx, y: ny }];
        if (isGoal) return np;
        if (np.length < 52) {
          open.push({ x: nx, y: ny, g: ng, f: ng + Math.hypot(gx - nx, gy - ny), path: np });
        }
      }
    }
    return [];
  }

  walkMeTo(gx, gy) {
    const me = this.avatars.get(this.myId);
    if (!me) return false;
    this.pendingAdjacentInteract = null;
    const sx = Math.round(me.x);
    const sy = Math.round(me.y);
    const path = this.findPath(sx, sy, gx, gy, me.id);
    if (!path.length) return false;
    me.path = path;
    me.sitting = false;
    me.laying = false;
    me.idle = false;
    const first = path[0];
    this.cb.onWalk?.(gx, gy, deltaToHabboDir(first.x - sx, first.y - sy, me.dir));
    return true;
  }

  _drawAvatarStatusBubble(av) {
    const g = av.statusGfx;
    g.clear();
    av.statusTxt.text = '';

    if (av.typing) {
      // Authentic Habbo pixel-art mini white speech bubble with 3 animated bouncing black dots!
      const bx = 10, by = -96;
      g.beginFill(0x000000);
      g.drawRect(bx - 1, by - 1, 24, 14);
      g.drawRect(bx + 3, by + 13, 3, 2);
      g.endFill();
      g.beginFill(0xffffff);
      g.drawRect(bx, by, 22, 12);
      g.drawRect(bx + 4, by + 12, 1, 2);
      g.endFill();

      const activeDot = Math.floor(this.elapsed * 6) % 3;
      g.beginFill(0x111111);
      for (let d = 0; d < 3; d++) {
        const lift = d === activeDot ? -2 : 0;
        g.drawRect(bx + 4 + d * 6, by + 5 + lift, 3, 3);
      }
      g.endFill();
    } else if (av.idle) {
      const drift = (this.elapsed * 12) % 10;
      av.statusTxt.text = 'Zzz';
      av.statusTxt.x = 12;
      av.statusTxt.y = -84 - drift;
      av.statusTxt.alpha = 1 - drift / 14;
    }
  }

  _tick(dt) {
    this.elapsed += dt;
    this._renderCursorAndGhost();
    this._animateFurnitureFX();

    const doorX = this.room?.door_x ?? 0;
    const doorY = this.room?.door_y ?? 5;

    for (const av of this.avatars.values()) {
      const isSelected = this.selectedEntity?.type === 'avatar' && this.selectedEntity.id === av.id;
      av.selArrow.visible = isSelected;
      if (isSelected) av.selArrow.y = Math.round(Math.sin(this.elapsed * 6) * 3);

      this._drawAvatarStatusBubble(av);

      // Periodic natural eye blink
      if (this.elapsed >= av.nextBlinkAt) {
        av.blinkUntil = this.elapsed + 0.15;
        av.nextBlinkAt = this.elapsed + 4.5 + Math.random() * 5;
      }

      const isWalking = av.path && av.path.length > 0;
      if (isWalking) {
        const next = av.path[0];
        const dx = next.x - av.x;
        const dy = next.y - av.y;
        const dist = Math.hypot(dx, dy);
        // Authentic Habbo walk cadence: 2.65 tiles/sec, 12 FPS 4-frame leg cycle
        const speed = 2.65 * (av.speedMult || 1);

        const stepDir = deltaToHabboDir(next.x - av.x, next.y - av.y, av.dir);
        av.dir = av.moonwalk ? ((stepDir + 4) % 8) : stepDir;
        av.headDir = av.dir;

        av.walkFrameTimer += dt * (av.speedMult || 1);
        if (av.walkFrameTimer >= 0.085) {
          av.walkFrameTimer -= 0.085;
          av.walkFrame = (av.walkFrame + 1) % 4;
        }

        if (dist <= speed * dt) {
          av.x = next.x;
          av.y = next.y;
          av.path.shift();
          if (!av.path.length) {
            av.walkFrame = 0;
            this._syncAvatarSeatAndTexture(av);

            // Check if player walked onto doorway exit tile!
            if (av.isMe && av.x === doorX && av.y === doorY) {
              this.cb.onDoorExit?.();
            }

            // Check if player arrived adjacent to a double-clicked Holo-Dice / Samovar!
            if (av.isMe && this.pendingAdjacentInteract) {
              const targetItem = this.pendingAdjacentInteract;
              this.pendingAdjacentInteract = null;
              av.dir = deltaToHabboDir(targetItem.x - av.x, targetItem.y - av.y, av.dir);
              av.headDir = av.dir;
              this.cb.onDoubleClickFurni?.(targetItem);
            }
          }
        } else {
          av.x += (dx / dist) * speed * dt;
          av.y += (dy / dist) * speed * dt;
        }
      } else if (av.dancing) {
        av.walkFrameTimer += dt;
        if (av.walkFrameTimer >= 0.22) {
          av.walkFrameTimer = 0;
          av.walkFrame = (av.walkFrame + 1) % 4;
          av.dir = (av.dir + (av.walkFrame % 2 === 0 ? 1 : 7)) % 8;
          av.headDir = av.dir;
        }
      }

      const gx = Math.round(av.x);
      const gy = Math.round(av.y);
      const smoothBaseZ = isWalking ? this.getSmoothTileZ(av.x, av.y) : (this.getTileZ(gx, gy) ?? 0);
      const seat = !isWalking
        ? this.items.find(it => it.x === gx && it.y === gy && (FURNI_BY_KEY[it.furni_key]?.sittable || FURNI_BY_KEY[it.furni_key]?.layable))
        : null;

      let yAdjust = 0;
      if (seat) {
        const def = FURNI_BY_KEY[seat.furni_key];
        const validDirs = def?.dirs || [0, 2, 4, 6];
        av.dir = validDirs.includes(seat.rot) ? seat.rot : 2;
        if (this.elapsed >= av.speakingUntil) av.headDir = av.dir;
        av.z = Math.max(smoothBaseZ, Number(seat.z || 0));
        if (def?.layable) {
          av.laying = true;
          av.sitting = false;
          yAdjust = -12;
        } else {
          av.sitting = true;
          av.laying = false;
          yAdjust = -14;
        }
      } else {
        av.z = smoothBaseZ;
      }

      const p = this.tileToScreen(av.x, av.y, av.z);
      const danceBounce = av.dancing && !isWalking ? Math.round(Math.abs(Math.sin(this.elapsed * 10)) * 3) : 0;
      // Smooth sub-pixel positioning while walking so glide has zero stair-stepping jitter!
      av.container.x = isWalking ? p.x : Math.round(p.x);
      av.container.y = (isWalking ? p.y : Math.round(p.y)) + TH / 2 + yAdjust - danceBounce;
      av.container.zIndex = (av.x + av.y) * 100 + av.z * 15 + 38;

      this._updateAvatarTexture(av, isWalking);
    }
  }

  _syncAvatarSeatAndTexture(av) {
    const gx = Math.round(av.x);
    const gy = Math.round(av.y);
    const seat = this.items.find(it => it.x === gx && it.y === gy && (FURNI_BY_KEY[it.furni_key]?.sittable || FURNI_BY_KEY[it.furni_key]?.layable));
    if (seat) {
      const def = FURNI_BY_KEY[seat.furni_key];
      av.dir = seat.rot ?? 2;
      av.headDir = av.dir;
      av.laying = !!def?.layable;
      av.sitting = !def?.layable;
    }
    this._updateAvatarTexture(av, av.path?.length > 0);
  }

  _updateAvatarTexture(av, isWalking = false) {
    const acts = [];
    if (isWalking) acts.push('wlk');
    else if (av.laying) acts.push('lay');
    else if (av.sitting) acts.push('sit');
    else acts.push('std');

    const isWaving = !av.laying && (this.elapsed < av.wavingUntil || av.dancing);
    if (isWaving) acts.push('wav');
    if (!av.laying && av.handitem) acts.push(`crr=${av.handitem}`);

    const actionStr = acts.join(',');
    const isSpeaking = this.elapsed < av.speakingUntil && (Math.floor(this.elapsed * 6) % 2 === 0);
    const isBlinking = !isSpeaking && (av.idle || this.elapsed < av.blinkUntil);
    const gesture = isSpeaking ? 'spk' : isBlinking ? 'eyb' : 'sml';

    const frame = isWalking
      ? av.walkFrame
      : isWaving
        ? (Math.floor(this.elapsed * 6) % 2)
        : undefined;

    const fig = av.faceless ? av.figure.replace(/hd-\d+-(\d+)/, 'hd-180-$1.fa-1205-62') : av.figure;
    const key = `${fig}|${av.dir}|${av.headDir}|${actionStr}|${gesture}|${frame ?? ''}`;
    if (av.lastSpriteKey === key) return;

    const url = getAvatarUrl({
      figure: fig,
      direction: av.dir,
      headDirection: av.headDir,
      action: actionStr,
      gesture,
      size: 'm',
      frame
    });

    // Synchronous zero-stutter swap if already pre-cached!
    const cached = getCachedTexture(url);
    if (cached) {
      av.sprite.texture = cached;
      av.lastSpriteKey = key;
      av.pendingKey = '';
      return;
    }

    if (av.pendingKey === key) return;
    av.pendingKey = key;
    loadPixiTexture(url, 'avatar', av.username).then(tex => {
      if (!av.container.destroyed && av.pendingKey === key) {
        av.sprite.texture = tex;
        av.lastSpriteKey = key;
        av.pendingKey = '';
      }
    });
  }

  _renderCursorAndGhost() {
    this.cursorLayer.clear();
    if (!this.hoverTile) {
      if (this.ghostSprite) this.ghostSprite.visible = false;
      return;
    }

    const { x, y, z } = this.hoverTile;
    const p = this.tileToScreen(x, y, z);
    const activeFurniKey = this.placementMode?.furniKey || this.movingFurni?.furni_key;

    let cursorColor = 0xffffff;
    let validPlace = true;
    if (activeFurniKey) {
      const check = this.validateFurniPlacement(activeFurniKey, x, y, this.movingFurni?.id);
      validPlace = check.ok;
      cursorColor = check.ok ? 0x4ade80 : 0xef4444; // Green if valid, Red if doorway/avatar/non-stackable!
    }

    this.cursorLayer.lineStyle(4, 0x000000, 0.78);
    this.cursorLayer.moveTo(p.x, p.y);
    this.cursorLayer.lineTo(p.x + TW / 2, p.y + TH / 2);
    this.cursorLayer.lineTo(p.x, p.y + TH);
    this.cursorLayer.lineTo(p.x - TW / 2, p.y + TH / 2);
    this.cursorLayer.closePath();

    this.cursorLayer.lineStyle(2, cursorColor, 1);
    this.cursorLayer.moveTo(p.x, p.y);
    this.cursorLayer.lineTo(p.x + TW / 2, p.y + TH / 2);
    this.cursorLayer.lineTo(p.x, p.y + TH);
    this.cursorLayer.lineTo(p.x - TW / 2, p.y + TH / 2);
    this.cursorLayer.closePath();

    const activeRot = this.placementMode?.rot ?? this.movingFurni?.rot ?? 2;
    if (activeFurniKey) {
      const stackZ = this.computeStackZ(x, y, this.movingFurni?.id);
      const sp = this.tileToScreen(x, y, stackZ);
      if (!this.ghostSprite) {
        this.ghostSprite = new PIXI.Sprite();
        this.ghostSprite.anchor.set(0.5, 0.92);
        this.ghostLayer.addChild(this.ghostSprite);
      }
      this.ghostSprite.visible = true;
      this.ghostSprite.alpha = validPlace ? 0.78 : 0.45;
      this.ghostSprite.tint = validPlace ? 0xffffff : 0xff6b6b;
      this.ghostSprite.x = Math.round(sp.x);
      this.ghostSprite.y = Math.round(sp.y + TH * 0.82);

      const def = FURNI_BY_KEY[activeFurniKey];
      const validDirs = def?.dirs || [0, 2, 4, 6];
      const dir = validDirs.includes(activeRot) ? activeRot : validDirs[0];
      const gKey = `${activeFurniKey}|${dir}`;
      if (this.ghostSprite._gKey !== gKey) {
        this.ghostSprite._gKey = gKey;
        loadPixiTexture(getFurniRenderUrl(activeFurniKey, { direction: dir, state: 0, size: 64 }), 'furni', activeFurniKey)
          .then(tex => { if (this.ghostSprite) this.ghostSprite.texture = tex; });
      }
    } else if (this.ghostSprite) {
      this.ghostSprite.visible = false;
    }
  }

  capturePhoto(filter = 'none') {
    const srcCanvas = this.app.view;
    const out = document.createElement('canvas');
    out.width = 320;
    out.height = 320;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    if (filter === 'sepia') ctx.filter = 'sepia(0.75) contrast(1.08)';
    else if (filter === 'night') ctx.filter = 'hue-rotate(190deg) saturate(1.3) brightness(0.9)';
    else if (filter === 'vivid') ctx.filter = 'saturate(1.45) contrast(1.1)';

    const side = Math.min(srcCanvas.width, srcCanvas.height);
    const sx = (srcCanvas.width - side) / 2;
    const sy = (srcCanvas.height - side) / 2;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 320, 320);
    ctx.drawImage(srcCanvas, sx, sy, side, side, 0, 0, 320, 320);
    ctx.filter = 'none';

    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 294, 320, 26);
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 11px Ubuntu, sans-serif';
    ctx.fillText(`ARCH HOTEL V7 · ${(this.room?.name || 'Room').toUpperCase()}`, 10, 311);
    return out.toDataURL('image/png');
  }

  _bindInput() {
    const view = this.app.view;

    view.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.dragDist = 0;
      this.dragStart = { x: e.clientX, y: e.clientY };
    });

    view.addEventListener('pointermove', (e) => {
      const { wx, wy } = this.globalToWorld(e.clientX, e.clientY);
      this.hoverTile = this.pickTileAt(wx, wy);

      if (this.dragging) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        this.dragDist += Math.hypot(dx, dy);
        if (this.dragDist > 5) {
          this.world.x += dx;
          this.world.y += dy;
          this.dragStart = { x: e.clientX, y: e.clientY };
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.dragDist <= 5 && e.target === view) {
        const { wx, wy } = this.globalToWorld(e.clientX, e.clientY);
        const tile = this.pickTileAt(wx, wy);
        if (!tile) {
          this.selectedEntity = null;
          this.cb.onSelectAvatar?.(null);
          return;
        }
        if (this.placementMode) {
          const check = this.validateFurniPlacement(this.placementMode.furniKey, tile.x, tile.y);
          if (!check.ok) {
            this.cb.onBlockedPlacement?.(check.reason);
            return;
          }
          const stackZ = this.computeStackZ(tile.x, tile.y);
          this.cb.onPlaceFurni?.(this.placementMode, tile.x, tile.y, stackZ);
          return;
        }
        if (this.movingFurni) {
          const check = this.validateFurniPlacement(this.movingFurni.furni_key, tile.x, tile.y, this.movingFurni.id);
          if (!check.ok) {
            this.cb.onBlockedPlacement?.(check.reason);
            return;
          }
          const stackZ = this.computeStackZ(tile.x, tile.y, this.movingFurni.id);
          this.cb.onMoveFurni?.(this.movingFurni, tile.x, tile.y, stackZ, this.movingFurni.rot);
          this.movingFurni = null;
          return;
        }
        sound.click();
        this.walkMeTo(tile.x, tile.y);
      }
    });

    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setZoom(e.deltaY < 0 ? this.zoom + 0.15 : this.zoom - 0.15);
    }, { passive: false });

    this._onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        this.placementMode = null;
        this.movingFurni = null;
      } else if (e.key === 'r' || e.key === 'R') {
        if (this.placementMode) {
          const dirs = FURNI_BY_KEY[this.placementMode.furniKey]?.dirs || [0, 2, 4, 6];
          this.placementMode.rot = dirs[(dirs.indexOf(this.placementMode.rot) + 1) % dirs.length];
        } else if (this.movingFurni) {
          const dirs = FURNI_BY_KEY[this.movingFurni.furni_key]?.dirs || [0, 2, 4, 6];
          this.movingFurni.rot = dirs[(dirs.indexOf(this.movingFurni.rot) + 1) % dirs.length];
        }
      }
    };
    window.addEventListener('keydown', this._onKey);
    this._onResize = () => this.centerCamera();
    window.addEventListener('resize', this._onResize);
  }
}
