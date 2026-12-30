// ============================================================================
// Arch Hotel — PixiJS v7 WebGL Nitro Isometric Room & Avatar Renderer
// Pure #000000 Habbo room void, Golden-Oak 64x32 floor slabs, multi-elevation
// stairs, cutaway plaster walls + doorway, exact Habbo sprite foot anchors,
// 8-direction A* pathfinding, sitting & bed-laying, and Camera PNG capture.
// ============================================================================

import * as PIXI from 'pixi.js';
import { DEFAULT_FIGURE, FURNI_BY_KEY, ROOM_GEOMETRY, ROOM_MODELS } from '../config/hotelData.js';
import { getAvatarUrl, getFurniRenderUrl, loadPixiTexture } from '../services/imager.js';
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

    this.app = new PIXI.Application({
      resizeTo: mountEl,
      backgroundColor: 0x000000, // Pure classic Habbo R63B / Nitro black void!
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
    this.avatars = new Map();
    this.myId = null;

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
    this.app.ticker.add((delta) => this._tick(delta / 60));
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

  setRoom(room, items = []) {
    this.room = room;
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

    // 1. Cutaway Back Walls + Top Cutaway Plaster Cap + Doorway
    const wg = new PIXI.Graphics();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const z = this.getTileZ(x, y);
        if (z === null) continue;
        const p = this.tileToScreen(x, y, z);
        const topAbsOffset = wallTopYOffset - z * ELEV;
        const isDoor = (x === doorX && y === doorY);

        // Left wall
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

            // Pure black Habbo doorway opening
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

          // Crisp lighter cutaway top plaster rim (exact Habbo R63B wall top!)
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

        // Right wall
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

    // 2. Classic Habbo Golden-Oak Floor Slabs & Stairs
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

          // Subtle diagonal wood-plank seam (authentic Habbo default floor detail)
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
  // FURNITURE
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
      const sprite = new PIXI.Sprite();
      sprite.anchor.set(0.5, 0.92);
      container.addChild(sprite);
      container._sprite = sprite;

      container.on('pointertap', (e) => {
        e.stopPropagation();
        const now = performance.now();
        const key = `furni:${item.id}`;
        const cur = this.items.find(x => x.id === item.id) || item;
        if (this.lastClickKey === key && now - this.lastClickTime < 380) {
          this.cb.onDoubleClickFurni?.(cur);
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

  // ==========================================================================
  // AVATARS
  // ==========================================================================
  upsertAvatar(data) {
    let av = this.avatars.get(data.id);
    if (!av) {
      const container = new PIXI.Container();
      container.eventMode = 'static';
      container.cursor = 'pointer';

      const shadow = new PIXI.Graphics();
      shadow.beginFill(0x000000, 0.25);
      shadow.drawEllipse(0, 0, 14, 7);
      shadow.endFill();

      const sprite = new PIXI.Sprite();
      // Official habbo-imaging 64x110 PNG places feet ~12px above bottom edge
      sprite.anchor.set(0.5, 0.89);

      const badgeText = new PIXI.Text('', {
        fontFamily: 'Ubuntu, Inter, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0xffffff,
        stroke: 0x000000,
        strokeThickness: 3
      });
      badgeText.anchor.set(0.5, 1.0);
      badgeText.y = -88;

      const selArrow = new PIXI.Graphics();
      selArrow.beginFill(0x52e052);
      selArrow.lineStyle(1, 0x000000, 1);
      selArrow.moveTo(-6, -96);
      selArrow.lineTo(6, -96);
      selArrow.lineTo(0, -88);
      selArrow.closePath();
      selArrow.endFill();
      selArrow.visible = false;

      container.addChild(shadow, sprite, badgeText, selArrow);

      av = {
        id: data.id,
        username: data.username || 'Habbo',
        motto: data.motto || '',
        figure: data.figure || DEFAULT_FIGURE,
        rank: data.rank || 'Member',
        badges: data.badges || ['HC1'],
        x: data.x ?? (this.room?.door_x ?? 0),
        y: data.y ?? (this.room?.door_y ?? 5),
        z: this.getTileZ(data.x ?? 0, data.y ?? 5) ?? 0,
        dir: data.dir ?? 2,
        headDir: data.headDir ?? data.dir ?? 2,
        path: [],
        sitting: !!data.sitting,
        laying: !!data.laying,
        wavingUntil: 0,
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
        container,
        sprite,
        badgeText,
        selArrow
      };

      container.on('pointertap', (e) => {
        e.stopPropagation();
        this.selectedEntity = { type: 'avatar', id: av.id };
        this.cb.onSelectAvatar?.(av);
      });

      this.objectLayer.addChild(container);
      this.avatars.set(av.id, av);
    } else {
      if (typeof data.x === 'number' && typeof data.y === 'number') {
        const curX = Math.round(av.x);
        const curY = Math.round(av.y);
        if (!av.isMe && !data.teleport && (curX !== data.x || curY !== data.y)) {
          const path = this.findPath(curX, curY, data.x, data.y);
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
      if (data.waving) av.wavingUntil = this.elapsed + 3.0;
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
      this._updateAvatarTexture(av);
    }
  }

  isTileWalkable(x, y, isGoal = false) {
    const z = this.getTileZ(x, y);
    if (z === null) return false;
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

  findPath(sx, sy, gx, gy) {
    if (sx === gx && sy === gy) return [];
    if (!this.isTileWalkable(gx, gy, true)) return [];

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
        if (!this.isTileWalkable(nx, ny, isGoal)) continue;
        const nextZ = this.getTileZ(nx, ny) ?? 0;
        if (Math.abs(nextZ - curZ) > 1.2) continue;

        const ng = cur.g + cost;
        const key = `${nx},${ny}`;
        if (bestG.has(key) && bestG.get(key) <= ng) continue;
        bestG.set(key, ng);

        const np = [...cur.path, { x: nx, y: ny }];
        if (isGoal) return np;
        if (np.length < 48) {
          open.push({ x: nx, y: ny, g: ng, f: ng + Math.hypot(gx - nx, gy - ny), path: np });
        }
      }
    }
    return [];
  }

  walkMeTo(gx, gy) {
    const me = this.avatars.get(this.myId);
    if (!me) return false;
    const sx = Math.round(me.x);
    const sy = Math.round(me.y);
    const path = this.findPath(sx, sy, gx, gy);
    if (!path.length) return false;
    me.path = path;
    me.sitting = false;
    me.laying = false;
    me.idle = false;
    const first = path[0];
    this.cb.onWalk?.(gx, gy, deltaToHabboDir(first.x - sx, first.y - sy, me.dir));
    return true;
  }

  _tick(dt) {
    this.elapsed += dt;
    this._renderCursorAndGhost();

    for (const av of this.avatars.values()) {
      const isSelected = this.selectedEntity?.type === 'avatar' && this.selectedEntity.id === av.id;
      av.selArrow.visible = isSelected;
      if (isSelected) av.selArrow.y = Math.sin(this.elapsed * 6) * 3;

      av.badgeText.text = av.typing ? '💬 ...' : av.idle ? '💤 Zzz' : '';

      const isWalking = av.path && av.path.length > 0;
      if (isWalking) {
        const next = av.path[0];
        const dx = next.x - av.x;
        const dy = next.y - av.y;
        const dist = Math.hypot(dx, dy);
        const speed = 3.1 * (av.speedMult || 1);

        const stepDir = deltaToHabboDir(Math.round(next.x) - Math.round(av.x), Math.round(next.y) - Math.round(av.y), av.dir);
        av.dir = av.moonwalk ? ((stepDir + 4) % 8) : stepDir;
        av.headDir = av.dir;

        av.walkFrameTimer += dt * (av.speedMult || 1);
        if (av.walkFrameTimer >= 0.11) {
          av.walkFrameTimer = 0;
          av.walkFrame = (av.walkFrame + 1) % 4;
        }

        if (dist <= speed * dt) {
          av.x = next.x;
          av.y = next.y;
          av.path.shift();
          if (!av.path.length) {
            av.walkFrame = 0;
            this._syncAvatarSeatAndTexture(av);
          }
        } else {
          av.x += (dx / dist) * speed * dt;
          av.y += (dy / dist) * speed * dt;
        }
      } else if (av.dancing) {
        av.walkFrameTimer += dt;
        if (av.walkFrameTimer >= 0.28) {
          av.walkFrameTimer = 0;
          av.walkFrame = (av.walkFrame + 1) % 4;
          av.headDir = (av.dir + (av.walkFrame % 2 === 0 ? 0 : 1)) % 8;
        }
      }

      const gx = Math.round(av.x);
      const gy = Math.round(av.y);
      const baseZ = this.getTileZ(gx, gy) ?? 0;
      const seat = !isWalking
        ? this.items.find(it => it.x === gx && it.y === gy && (FURNI_BY_KEY[it.furni_key]?.sittable || FURNI_BY_KEY[it.furni_key]?.layable))
        : null;

      let yAdjust = 0;
      if (seat) {
        const def = FURNI_BY_KEY[seat.furni_key];
        const validDirs = def?.dirs || [0, 2, 4, 6];
        av.dir = validDirs.includes(seat.rot) ? seat.rot : 2;
        av.headDir = av.dir;
        av.z = Math.max(baseZ, Number(seat.z || 0));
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
        av.z = baseZ;
      }

      const p = this.tileToScreen(av.x, av.y, av.z);
      const danceBounce = av.dancing && !isWalking ? Math.round(Math.abs(Math.sin(this.elapsed * 9)) * 4) : 0;
      // Exact diamond center is (p.x, p.y + TH / 2)
      av.container.x = Math.round(p.x);
      av.container.y = Math.round(p.y + TH / 2 + yAdjust - danceBounce);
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

  async _updateAvatarTexture(av, isWalking = false) {
    const acts = [];
    if (isWalking) acts.push('wlk');
    else if (av.laying) acts.push('lay');
    else if (av.sitting) acts.push('sit');
    else acts.push('std');

    if (!av.laying && (this.elapsed < av.wavingUntil || av.dancing)) acts.push('wav');
    if (!av.laying && av.handitem) acts.push(`crr=${av.handitem}`);

    const actionStr = acts.join(',');
    const gesture = av.idle ? 'eyb' : 'sml';
    const frame = isWalking ? av.walkFrame : undefined;
    const fig = av.faceless ? av.figure.replace(/hd-\d+-(\d+)/, 'hd-180-$1.fa-1205-62') : av.figure;

    const key = `${fig}|${av.dir}|${av.headDir}|${actionStr}|${gesture}|${frame ?? ''}`;
    if (av.lastSpriteKey === key) return;
    av.lastSpriteKey = key;

    const url = getAvatarUrl({
      figure: fig,
      direction: av.dir,
      headDirection: av.headDir,
      action: actionStr,
      gesture,
      size: 'm',
      frame
    });

    const tex = await loadPixiTexture(url, 'avatar', av.username);
    if (!av.container.destroyed && av.lastSpriteKey === key) {
      av.sprite.texture = tex;
    }
  }

  _renderCursorAndGhost() {
    this.cursorLayer.clear();
    if (!this.hoverTile) {
      if (this.ghostSprite) this.ghostSprite.visible = false;
      return;
    }

    const { x, y, z } = this.hoverTile;
    const p = this.tileToScreen(x, y, z);
    const cursorColor = this.placementMode || this.movingFurni ? 0x64f58d : 0xffffff;

    this.cursorLayer.lineStyle(4, 0x000000, 0.75);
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

    const activeFurniKey = this.placementMode?.furniKey || this.movingFurni?.furni_key;
    const activeRot = this.placementMode?.rot ?? this.movingFurni?.rot ?? 2;
    if (activeFurniKey) {
      const stackZ = this.computeStackZ(x, y, this.movingFurni?.id);
      const sp = this.tileToScreen(x, y, stackZ);
      if (!this.ghostSprite) {
        this.ghostSprite = new PIXI.Sprite();
        this.ghostSprite.anchor.set(0.5, 0.92);
        this.ghostSprite.alpha = 0.75;
        this.ghostLayer.addChild(this.ghostSprite);
      }
      this.ghostSprite.visible = true;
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
          const stackZ = this.computeStackZ(tile.x, tile.y);
          this.cb.onPlaceFurni?.(this.placementMode, tile.x, tile.y, stackZ);
          return;
        }
        if (this.movingFurni) {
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
