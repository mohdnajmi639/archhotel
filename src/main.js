// ============================================================================
// Arch Hotel V7 — React 18 Root Mounting TurboCMS + Persistent NitroClient +
// Arcturus Morningstar Staff Housekeeping (#hk)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import htm from 'htm';
import { TurboCMS } from './cms/TurboCMS.js';
import { Housekeeping } from './hk/Housekeeping.js';
import { NitroClient } from './nitro/NitroClient.js';
import { detectLocalImager } from './services/imager.js';
import { hotelService } from './services/supabaseService.js';

const html = htm.bind(React.createElement);

function App() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [viewMode, setViewMode] = useState(() => window.location.hash === '#hk' ? 'hk' : 'cms'); // 'cms' | 'hotel' | 'hk'
  const [clientMounted, setClientMounted] = useState(false);
  const [targetRoomId, setTargetRoomId] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToast(''), 3800);
  };

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#hk') setViewMode('hk');
    };
    window.addEventListener('hashchange', onHash);

    const unsub = hotelService.subscribe(p => {
      setProfile(p ? { ...p } : null);
      if (!p) {
        setViewMode('cms');
        setClientMounted(false);
      }
    });

    (async () => {
      await detectLocalImager();
      const prof = await hotelService.init();
      setProfile(prof ? { ...prof } : null);
      setReady(true);
    })();

    return () => {
      window.removeEventListener('hashchange', onHash);
      unsub();
    };
  }, []);

  if (!ready) {
    return html`
      <div className="nitro-splash">
        <div className="nitro-logo-box">ARCH HOTEL V7</div>
        <div style=${{ color: '#9ab0c9', fontSize: '13px', fontWeight: 700 }}>Connecting to Arcturus Morningstar &amp; Supabase…</div>
      </div>
    `;
  }

  return html`
    <${React.Fragment}>
      ${clientMounted && profile && html`
        <${NitroClient}
          profile=${profile}
          visible=${viewMode === 'hotel'}
          targetRoomId=${targetRoomId}
          onOpenWeb=${() => { window.location.hash = ''; setViewMode('cms'); }}
          onOpenHK=${() => { window.location.hash = '#hk'; setViewMode('hk'); }}
          onToast=${showToast}
        />
      `}

      ${viewMode === 'cms' && html`
        <${TurboCMS}
          profile=${profile}
          hasActiveClient=${clientMounted}
          onOpenHK=${() => { window.location.hash = '#hk'; setViewMode('hk'); }}
          onEnterHotel=${(roomId = null) => {
            window.location.hash = '';
            if (roomId) setTargetRoomId(roomId);
            setClientMounted(true);
            setViewMode('hotel');
          }}
          onToast=${showToast}
        />
      `}

      ${viewMode === 'hk' && html`
        <${Housekeeping}
          profile=${profile}
          onClose=${() => { window.location.hash = ''; setViewMode('cms'); }}
          onEnterHotel=${(roomId = null) => {
            window.location.hash = '';
            if (roomId) setTargetRoomId(roomId);
            setClientMounted(true);
            setViewMode('hotel');
          }}
          onToast=${showToast}
        />
      `}

      ${toast && html`<div className="cms-toast">${toast}</div>`}
    <//>
  `;
}

createRoot(document.getElementById('root')).render(html`<${App} />`);
