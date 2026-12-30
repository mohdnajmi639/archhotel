// ============================================================================
// Arch Hotel — Official Habbo Sprite Imager & Zero-Stutter Frame Preloader
// ============================================================================

import * as PIXI from 'pixi.js';
import { DEFAULT_FIGURE, EDGE_IMAGER_URL, SUPABASE_PUBLISHABLE_KEY } from '../config/hotelData.js';

if (PIXI?.BaseTexture) {
  PIXI.BaseTexture.defaultOptions.scaleMode = PIXI.SCALE_MODES.NEAREST;
}

let useLocalProxy = null;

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

export function getFurniRenderUrl(classname, { direction = 2, state = 0, size = 64 } = {}) {
  return buildImagerUrl({
    type: 'furni',
    classname,
    direction,
    state,
    size
  });
}

export function getFurniIconUrl(classname) {
  return buildImagerUrl({
    type: 'icon',
    classname
  });
}

export function getCatalogIconUrl(iconId = 1) {
  return buildImagerUrl({
    type: 'caticon',
    id: iconId
  });
}

export function getBadgeUrl(code) {
  return buildImagerUrl({
    type: 'badge',
    code
  });
}

// ============================================================================
// PIXI TEXTURE CACHE + SYNCHRONOUS LOOKUP + BACKGROUND WALK FRAME PRELOADER
// ============================================================================
const textureCache = new Map();
const pendingLoads = new Map();
const preloadedFigures = new Set();

export function getCachedTexture(url) {
  return textureCache.get(url) || null;
}

function createFallbackTexture(kind = 'furni', label = '') {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 76;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;

  if (kind === 'avatar') {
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
    c.beginPath();
    c.moveTo(32, 20); c.lineTo(56, 32); c.lineTo(32, 44); c.lineTo(8, 32); c.closePath();
    c.fillStyle = '#d4b26a'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke();
    c.beginPath();
    c.moveTo(8, 32); c.lineTo(32, 44); c.lineTo(32, 64); c.lineTo(8, 52); c.closePath();
    c.fillStyle = '#ab8943'; c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(56, 32); c.lineTo(32, 44); c.lineTo(32, 64); c.lineTo(56, 52); c.closePath();
    c.fillStyle = '#8a6c2f'; c.fill(); c.stroke();
    if (label) {
      c.fillStyle = '#000';
      c.font = 'bold 8px monospace';
      c.textAlign = 'center';
      c.fillText(String(label).slice(0, 6), 32, 35);
    }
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

// Pre-warm walking, standing, sitting & speaking frames so avatar animation never stutters!
export function preloadAvatarFrames(figure = DEFAULT_FIGURE) {
  if (!figure || preloadedFigures.has(figure)) return;
  preloadedFigures.add(figure);

  const urls = [];
  // Primary cardinal/diagonal directions first
  for (const dir of [2, 4, 0, 6, 3, 1, 5, 7]) {
    urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'std', gesture: 'sml', size: 'm' }));
    for (let f = 0; f < 4; f++) {
      urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'wlk', gesture: 'sml', size: 'm', frame: f }));
    }
  }
  for (const dir of [2, 4, 0, 6]) {
    urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'sit', gesture: 'sml', size: 'm' }));
    urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'std', gesture: 'spk', size: 'm' }));
    urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'std,wav', gesture: 'sml', size: 'm', frame: 0 }));
    urls.push(getAvatarUrl({ figure, direction: dir, headDirection: dir, action: 'std,wav', gesture: 'sml', size: 'm', frame: 1 }));
  }

  // Trickle preload in small batches so main room textures load first
  let idx = 0;
  const pump = () => {
    const slice = urls.slice(idx, idx + 4);
    idx += 4;
    if (!slice.length) return;
    Promise.all(slice.map(u => loadPixiTexture(u, 'avatar'))).finally(() => {
      if (idx < urls.length) setTimeout(pump, 60);
    });
  };
  setTimeout(pump, 150);
}
