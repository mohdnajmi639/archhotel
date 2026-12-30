// ============================================================================
// Arch Hotel — Authentic Pixel-Art Habbo FlashUI Sprites & Clean Admin Icons
// Zero Unicode Emojis — 100% Crisp 1px-Outlined Habbo Pixel Art & Clean SVGs
// ============================================================================

import React from 'react';
import htm from 'htm';

const html = htm.bind(React.createElement);

// ============================================================================
// 1. AUTHENTIC HABBO FLASH-UI PIXEL SPRITES (shape-rendering="crispEdges")
// ============================================================================

export function PxHotelView({ size = 26 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="6" y="3" width="12" height="18" fill="#000"/>
      <rect x="4" y="8" width="16" height="13" fill="#000"/>
      <rect x="7" y="4" width="10" height="16" fill="#e89a25"/>
      <rect x="7" y="4" width="4" height="16" fill="#ffbe4f"/>
      <rect x="5" y="9" width="2" height="11" fill="#d48117"/>
      <rect x="17" y="9" width="2" height="11" fill="#b86b0d"/>
      <rect x="8" y="6" width="2" height="2" fill="#5ec8ff"/>
      <rect x="11" y="6" width="2" height="2" fill="#5ec8ff"/>
      <rect x="14" y="6" width="2" height="2" fill="#3a9ad9"/>
      <rect x="8" y="10" width="2" height="2" fill="#5ec8ff"/>
      <rect x="11" y="10" width="2" height="2" fill="#5ec8ff"/>
      <rect x="14" y="10" width="2" height="2" fill="#3a9ad9"/>
      <rect x="8" y="14" width="2" height="2" fill="#5ec8ff"/>
      <rect x="14" y="14" width="2" height="2" fill="#3a9ad9"/>
      <rect x="10" y="16" width="4" height="4" fill="#000"/>
      <rect x="11" y="17" width="2" height="3" fill="#783f12"/>
      <rect x="3" y="20" width="18" height="2" fill="#3c9e47"/>
      <rect x="3" y="21" width="18" height="1" fill="#000"/>
    </svg>
  `;
}

export function PxNavigator({ size = 26 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="3" y="4" width="18" height="16" fill="#000"/>
      <rect x="4" y="5" width="16" height="3" fill="#3b8db8"/>
      <rect x="4" y="8" width="16" height="11" fill="#e8ebef"/>
      <rect x="5" y="10" width="8" height="3" fill="#46b856"/>
      <rect x="14" y="10" width="5" height="3" fill="#2c759e"/>
      <rect x="5" y="14" width="8" height="3" fill="#e89a25"/>
      <rect x="14" y="14" width="5" height="3" fill="#2c759e"/>
      <rect x="5" y="6" width="3" height="1" fill="#9edfff"/>
    </svg>
  `;
}

export function PxCatalog({ size = 26 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="5" y="3" width="14" height="18" fill="#000"/>
      <rect x="6" y="4" width="12" height="16" fill="#2d7ab3"/>
      <rect x="6" y="4" width="3" height="16" fill="#1c517a"/>
      <rect x="9" y="5" width="8" height="14" fill="#479ad4"/>
      <rect x="4" y="6" width="2" height="2" fill="#d9d9d9"/>
      <rect x="4" y="11" width="2" height="2" fill="#d9d9d9"/>
      <rect x="4" y="16" width="2" height="2" fill="#d9d9d9"/>
      <rect x="10" y="8" width="6" height="6" fill="#000"/>
      <rect x="11" y="9" width="4" height="4" fill="#ffd84d"/>
      <rect x="12" y="10" width="2" height="2" fill="#e09412"/>
    </svg>
  `;
}

export function PxInventory({ size = 26 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="4" y="7" width="16" height="13" fill="#000"/>
      <rect x="5" y="8" width="14" height="4" fill="#dfa960"/>
      <rect x="5" y="12" width="14" height="7" fill="#b87f37"/>
      <rect x="11" y="8" width="2" height="11" fill="#8f5f22"/>
      <rect x="7" y="4" width="10" height="4" fill="#000"/>
      <rect x="8" y="5" width="8" height="3" fill="#52b85e"/>
      <rect x="9" y="5" width="3" height="2" fill="#8ef09a"/>
    </svg>
  `;
}

export function PxCamera({ size = 24 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="3" y="6" width="18" height="13" fill="#000"/>
      <rect x="6" y="4" width="6" height="2" fill="#000"/>
      <rect x="7" y="5" width="4" height="2" fill="#cfd6de"/>
      <rect x="4" y="7" width="16" height="11" fill="#aeb8c4"/>
      <rect x="4" y="10" width="16" height="6" fill="#414a54"/>
      <rect x="9" y="9" width="6" height="7" fill="#000"/>
      <rect x="10" y="10" width="4" height="5" fill="#4ec3ff"/>
      <rect x="10" y="10" width="2" height="2" fill="#c9f0ff"/>
      <rect x="16" y="8" width="3" height="2" fill="#ffe869"/>
    </svg>
  `;
}

export function PxMessenger({ size = 24 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="4" y="4" width="16" height="14" fill="#000"/>
      <rect x="7" y="18" width="3" height="3" fill="#000"/>
      <rect x="5" y="5" width="14" height="12" fill="#ffd83b"/>
      <rect x="5" y="5" width="14" height="2" fill="#fff099"/>
      <rect x="8" y="18" width="1" height="2" fill="#ffd83b"/>
      <rect x="8" y="8" width="2" height="3" fill="#000"/>
      <rect x="14" y="8" width="2" height="3" fill="#000"/>
      <rect x="8" y="13" width="8" height="2" fill="#000"/>
      <rect x="7" y="12" width="1" height="1" fill="#000"/>
      <rect x="16" y="12" width="1" height="1" fill="#000"/>
    </svg>
  `;
}

export function PxFriends({ size = 24 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="5" y="5" width="6" height="6" fill="#000"/>
      <rect x="6" y="6" width="4" height="4" fill="#f5cfa8"/>
      <rect x="4" y="11" width="8" height="8" fill="#000"/>
      <rect x="5" y="12" width="6" height="6" fill="#46b856"/>
      <rect x="13" y="6" width="6" height="6" fill="#000"/>
      <rect x="14" y="7" width="4" height="4" fill="#e8b48a"/>
      <rect x="12" y="12" width="8" height="7" fill="#000"/>
      <rect x="13" y="13" width="6" height="5" fill="#2d8bc4"/>
    </svg>
  `;
}

export function PxModShield({ size = 22 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 20 20" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="4" y="2" width="12" height="11" fill="#000"/>
      <rect x="6" y="13" width="8" height="3" fill="#000"/>
      <rect x="8" y="16" width="4" height="2" fill="#000"/>
      <rect x="5" y="3" width="10" height="9" fill="#d93636"/>
      <rect x="5" y="3" width="5" height="9" fill="#f25252"/>
      <rect x="7" y="12" width="6" height="3" fill="#d93636"/>
      <rect x="9" y="15" width="2" height="2" fill="#d93636"/>
      <rect x="9" y="5" width="2" height="6" fill="#ffe054"/>
      <rect x="7" y="7" width="6" height="2" fill="#ffe054"/>
    </svg>
  `;
}

export function PxChatLog({ size = 22 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 20 20" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="3" y="3" width="14" height="14" fill="#000"/>
      <rect x="4" y="4" width="12" height="12" fill="#f5f3eb"/>
      <rect x="6" y="6" width="8" height="2" fill="#2c759e"/>
      <rect x="6" y="9" width="8" height="2" fill="#6b7480"/>
      <rect x="6" y="12" width="5" height="2" fill="#6b7480"/>
    </svg>
  `;
}

export function PxBubbleStyle({ size = 18 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 16 16" shapeRendering="crispEdges" style=${{ display: 'block' }}>
      <rect x="1" y="2" width="14" height="10" fill="#000"/>
      <rect x="4" y="12" width="3" height="2" fill="#000"/>
      <rect x="2" y="3" width="3" height="8" fill="#4da8e8"/>
      <rect x="5" y="3" width="9" height="8" fill="#ffffff"/>
      <rect x="6" y="6" width="2" height="2" fill="#000"/>
      <rect x="9" y="6" width="2" height="2" fill="#000"/>
      <rect x="12" y="6" width="1" height="2" fill="#000"/>
    </svg>
  `;
}

export function PxCoin({ size = 15 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 15 15" shapeRendering="crispEdges" style=${{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="4" y="1" width="7" height="13" fill="#000"/>
      <rect x="2" y="2" width="11" height="11" fill="#000"/>
      <rect x="1" y="4" width="13" height="7" fill="#000"/>
      <rect x="4" y="2" width="7" height="11" fill="#f5b822"/>
      <rect x="2" y="4" width="11" height="7" fill="#f5b822"/>
      <rect x="3" y="3" width="9" height="9" fill="#f5b822"/>
      <rect x="4" y="3" width="5" height="2" fill="#fff099"/>
      <rect x="3" y="4" width="2" height="4" fill="#fff099"/>
      <rect x="6" y="5" width="3" height="1" fill="#996200"/>
      <rect x="5" y="6" width="1" height="3" fill="#996200"/>
      <rect x="6" y="9" width="3" height="1" fill="#996200"/>
    </svg>
  `;
}

export function PxDucket({ size = 15 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 15 15" shapeRendering="crispEdges" style=${{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="4" y="1" width="7" height="13" fill="#000"/>
      <rect x="2" y="2" width="11" height="11" fill="#000"/>
      <rect x="1" y="4" width="13" height="7" fill="#000"/>
      <rect x="3" y="3" width="9" height="9" fill="#b842e8"/>
      <rect x="4" y="2" width="7" height="11" fill="#b842e8"/>
      <rect x="2" y="4" width="11" height="7" fill="#b842e8"/>
      <rect x="4" y="3" width="4" height="2" fill="#f3b8ff"/>
      <rect x="6" y="5" width="3" height="5" fill="#5e1182"/>
    </svg>
  `;
}

export function PxDiamond({ size = 15 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 15 15" shapeRendering="crispEdges" style=${{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="3" y="2" width="9" height="3" fill="#000"/>
      <rect x="1" y="4" width="13" height="4" fill="#000"/>
      <rect x="3" y="8" width="9" height="3" fill="#000"/>
      <rect x="5" y="11" width="5" height="2" fill="#000"/>
      <rect x="7" y="13" width="1" height="1" fill="#000"/>
      <rect x="4" y="3" width="7" height="2" fill="#b8f8ff"/>
      <rect x="2" y="5" width="11" height="3" fill="#3cd2ff"/>
      <rect x="4" y="8" width="7" height="3" fill="#1798cf"/>
      <rect x="6" y="11" width="3" height="2" fill="#0e6e9c"/>
      <rect x="3" y="5" width="3" height="2" fill="#ffffff"/>
    </svg>
  `;
}

export function PxHcCrown({ size = 15 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 15 15" shapeRendering="crispEdges" style=${{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="1" y="4" width="13" height="9" fill="#000"/>
      <rect x="2" y="5" width="2" height="6" fill="#ffd84d"/>
      <rect x="6" y="4" width="3" height="7" fill="#ffd84d"/>
      <rect x="11" y="5" width="2" height="6" fill="#e6a117"/>
      <rect x="2" y="8" width="11" height="4" fill="#ffd84d"/>
      <rect x="3" y="9" width="2" height="2" fill="#d92b2b"/>
      <rect x="7" y="9" width="1" height="2" fill="#279e43"/>
      <rect x="10" y="9" width="2" height="2" fill="#d92b2b"/>
    </svg>
  `;
}

export function PxPersonCount({ size = 11 }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 10 11" shapeRendering="crispEdges" style=${{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="3" y="1" width="4" height="4" fill="#ffffff"/>
      <rect x="2" y="6" width="6" height="4" fill="#ffffff"/>
    </svg>
  `;
}

// ============================================================================
// 2. CLEAN VECTOR ADMIN & CMS ICONS (Bootstrap / Lucide Style — Zero Emojis!)
// ============================================================================
const VECTOR_PATHS = {
  home: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  news: 'M4 5h16a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1zm4 4h8m-8 4h8m-8 4h5',
  camera: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M3 6h18v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6zm13-3v4M8 3v4M3 10h18',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 6-6',
  trophy: 'M8 21h8m-4-4v4M6 4h12v5a6 6 0 0 1-12 0V4zM6 6H3v2a3 3 0 0 0 3 3m12-5h3v2a3 3 0 0 1-3 3',
  crown: 'M3 18h18l-2-11-5 4-2-6-2 6-5-4-2 11z',
  store: 'M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-6v.01M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5',
  rules: 'M6 3h12a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2zm3 5h6m-6 4h6',
  moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-15v2m0 16v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M2 12h2m16 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
  ban: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.93 4.93l14.14 14.14',
  terminal: 'M4 17l6-5-6-5m8 10h8',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1l-.4-2.6h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6c.07-.33.1-.66.1-1z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2l-4.35-4.35',
  plus: 'M12 5v14m-7-7h14',
  trash: 'M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14',
  edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
  check: 'M20 6L9 17l-5-5',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  door: 'M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5M10 17l5-5-5-5m5 5H3',
  alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4m0 4h.01',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'
};

export function UiIcon({ name, size = 16, color = 'currentColor' }) {
  const d = VECTOR_PATHS[name] || VECTOR_PATHS.home;
  return html`
    <svg
      width=${size}
      height=${size}
      viewBox="0 0 24 24"
      fill="none"
      stroke=${color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style=${{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <path d=${d} />
    </svg>
  `;
}
