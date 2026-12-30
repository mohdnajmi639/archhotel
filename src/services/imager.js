// ============================================================================
// Arch Hotel — Official Habbo Sprite Imager & Crisp PixiJS Nearest-Neighbor Loader
// ============================================================================

import * as PIXI from 'pixi.js';
import { DEFAULT_FIGURE, EDGE_IMAGER_URL, SUPABASE_PUBLISHABLE_KEY } from '../config/hotelData.js';

// Force razor-sharp Habbo pixel rendering globally in PixiJS
if (PIXI?.BaseTexture) {
  PIXI.BaseTexture.defaultOptions.scaleMode = PIXI.SCALE_MODES.NEAREST;
}

let useLocalProxy = null; // auto-detected once

export async function detectLocalImager() {
  if (useLocalProxy !== null) return useLocalProxy;
  try {
    const res = await fetch('/api/imager?type=badge&code=ADM', { method: 'GET' });
    const ct = res.headers.get('content-type') || '';
    useLocalProxy = res.ok && ct.startsWith('image/');
  } catch {
    useLocalProxy = false;
  }
  return useLocalProxy;
}

function buildImagerUrl(paramsObj) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(paramsObj)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  if (useLocalProxy) {
    return `/api/imager?${qs.toString()}`;
  }
  qs.set('apikey', SUPABASE_PUBLISHABLE_KEY);
  return `${EDGE_IMAGER_URL}?${qs.toString()}`;
}

// Official Habbo Avatar Imager URL (supports std, wlk, sit, lay, wav, crr=X, drk=X, 8 directions, headonly)
export function getAvatarUrl({
  figure = DEFAULT_FIGURE,
  direction = 2,
  headDirection = undefined,
  action = 'std',
  gesture = 'sml',
  size = 'm',
  headonly = false,
  frame = undefined
} = {}) {
  return buildImagerUrl({
    type: 'avatar',
    figure: figure || DEFAULT_FIGURE,
    direction,
    head_direction: headDirection ?? direction,
    action,
    gesture,
    size,
    headonly: headonly ? 1 : undefined,
    frame
  });
}

// Official Habbo Furniture Isometric Render URL (HabboAssets imager via CORS proxy)
export function getFurniRenderUrl(classname, { direction = 2, state = 0, size = 64 } = {}) {
  return buildImagerUrl({
    type: 'furni',
    classname,
    direction,
    state,
    size
  });
}

// Official Habbo Catalogue / Inventory 32px Icon URL
export function getFurniIconUrl(classname) {
  return buildImagerUrl({
    type: 'icon',
    classname
  });
}

// Official Habbo Badge GIF URL (album1584)
export function getBadgeUrl(code) {
  return buildImagerUrl({
    type: 'badge',
    code
  });
}

// ============================================================================
// PIXI TEXTURE CACHE WITH NEAREST-NEIGHBOR & CRISP PIXEL FALLBACK
// ============================================================================
const textureCache = new Map();
const pendingLoads = new Map();

function createFallbackTexture(kind = 'furni', label = '?') {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 76;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;

  if (kind === 'avatar') {
    // Crisp 1px-outlined classic pixel Habbo silhouette
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(20, 66, 24, 6);
    c.fillStyle = '#000';
    c.fillRect(21, 10, 22, 22);
    c.fillStyle = '#f5cfa8';
    c.fillRect(22, 11, 20, 20);
    c.fillStyle = '#4a3121';
    c.fillRect(21, 9, 22, 7);
    c.fillStyle = '#000';
    c.fillRect(26, 19, 2, 3);
    c.fillRect(35, 19, 2, 3);
    c.fillRect(20, 32, 24, 18);
    c.fillStyle = '#276cb8';
    c.fillRect(21, 33, 22, 16);
    c.fillStyle = '#000';
    c.fillRect(22, 50, 20, 16);
    c.fillStyle = '#1e3a5f';
    c.fillRect(23, 50, 8, 14);
    c.fillRect(33, 50, 8, 14);
  } else {
    // Crisp isometric Habbo crate with 1px black pixel outline
    c.beginPath();
    c.moveTo(32, 20); c.lineTo(56, 32); c.lineTo(32, 44); c.lineTo(8, 32); c.closePath();
    c.fillStyle = '#e0b060'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke();
    c.beginPath();
    c.moveTo(8, 32); c.lineTo(32, 44); c.lineTo(32, 66); c.lineTo(8, 54); c.closePath();
    c.fillStyle = '#b8863b'; c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(56, 32); c.lineTo(32, 44); c.lineTo(32, 66); c.lineTo(56, 54); c.closePath();
    c.fillStyle = '#966927'; c.fill(); c.stroke();
    c.fillStyle = '#000';
    c.font = 'bold 9px monospace';
    c.textAlign = 'center';
    c.fillText(String(label).slice(0, 6), 32, 35);
  }

  const tex = PIXI.Texture.from(cv);
  tex.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST;
  return tex;
}

export async function loadPixiTexture(url, fallbackKind = 'furni', fallbackLabel = '') {
  if (textureCache.has(url)) return textureCache.get(url);
  if (pendingLoads.has(url)) return pendingLoads.get(url);

  const job = (async () => {
    try {
      const resp = await fetch(url, { mode: 'cors' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = objUrl;
      });
      const tex = PIXI.Texture.from(img);
      tex.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST;
      textureCache.set(url, tex);
      return tex;
    } catch {
      const fb = createFallbackTexture(fallbackKind, fallbackLabel);
      textureCache.set(url, fb);
      return fb;
    } finally {
      pendingLoads.delete(url);
    }
  })();

  pendingLoads.set(url, job);
  return job;
}
