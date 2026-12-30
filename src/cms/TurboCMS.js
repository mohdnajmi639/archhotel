// ============================================================================
// Arch Hotel — Peace Hotel V7 (peacehotel.my / AtomCMS / Cosmic) React CMS
// Includes Username/Email Login, Staff Founder Quick-Fill, Standing Avatar
// Leaderboard Podiums, Rare Values, Super VIP, and Staff Housekeeping Button!
// ============================================================================

import React, { useEffect, useState } from 'react';
import htm from 'htm';
import {
  DEFAULT_FIGURE,
  EMULATOR_META,
  HOTEL_COMMANDS,
  HOTEL_META,
  PRESET_OUTFITS,
  STAFF_DIRECTORY
} from '../config/hotelData.js';
import { getAvatarUrl, getBadgeUrl, getFurniRenderUrl } from '../services/imager.js';
import { sound } from '../services/sound.js';
import { hotelService } from '../services/supabaseService.js';

const html = htm.bind(React.createElement);

const NAV_SECTIONS = {
  home: { label: '🏠 Home', subs: [{ id: 'me', label: 'Dashboard' }] },
  community: {
    label: '🌍 Community',
    subs: [
      { id: 'news', label: '📰 News & Updates' },
      { id: 'photos', label: '📸 Camera Photos' },
      { id: 'events', label: '🎉 Events Schedule' },
      { id: 'staff', label: '🛡️ Staff Team' }
    ]
  },
  shop: {
    label: '💎 Shop & Economy',
    subs: [
      { id: 'rares', label: '📈 Rare Values' },
      { id: 'leaderboards', label: '🏆 Leaderboards' },
      { id: 'svip', label: '👑 Super VIP' },
      { id: 'store', label: '🪙 Currency Store' }
    ]
  },
  help: {
    label: '❓ Help',
    subs: [
      { id: 'tickets', label: '🎫 Help Center' },
      { id: 'rules', label: '📜 The Peace Way (Rules)' }
    ]
  }
};

export function TurboCMS({ profile, hasActiveClient, onEnterHotel, onOpenHK, onToast }) {
  const [lightMode, setLightMode] = useState(false);
  const [section, setSection] = useState('home');
  const [subPage, setSubPage] = useState('me');

  const [authMode, setAuthMode] = useState('login');
  const [authErr, setAuthErr] = useState('');
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPresetIdx, setRegPresetIdx] = useState(0);

  const [news, setNews] = useState([]);
  const [activeArticle, setActiveArticle] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [rares, setRares] = useState([]);
  const [rareSearch, setRareSearch] = useState('');
  const [leaders, setLeaders] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [ticket, setTicket] = useState({ category: 'General Support', subject: '', message: '' });

  useEffect(() => {
    refreshPortalData();
  }, [section, subPage, profile?.id]);

  async function refreshPortalData() {
    const [n, r, rv, lb, ph] = await Promise.all([
      hotelService.getNews(),
      hotelService.getRooms(),
      hotelService.getRareValues(),
      hotelService.getLeaderboards(),
      hotelService.getPhotos()
    ]);
    setNews(n);
    if (n.length && !activeArticle) setActiveArticle(n[0]);
    setRooms(r);
    setRares(rv);
    setLeaders(lb);
    setPhotos(ph);
  }

  function switchSection(sec, defaultSub) {
    sound.click();
    setSection(sec);
    setSubPage(defaultSub || NAV_SECTIONS[sec].subs[0].id);
  }

  const isStaff = hotelService.isStaff(profile);

  return html`
    <div className=${`turbo-cms ${lightMode ? 'light' : ''}`}>

      <!-- TOP HERO BANNER -->
      <header className="cms-banner">
        <div className="cms-banner-inner">
          <div className="cms-logo-wrap" style=${{ cursor: 'pointer' }} onClick=${() => switchSection('home', 'me')}>
            <div className="cms-pixel-badge">ARCH</div>
            <div className="cms-brand-text">
              <h1>${HOTEL_META.name}</h1>
              <span>${EMULATOR_META.name} ${EMULATOR_META.version} · Nitro HTML5</span>
            </div>
          </div>

          <div className="cms-top-utils">
            <div className="cms-online-pill">
              <span className="pulse-dot" />
              <span>${Math.max(21, leaders.length + 19)} Peaceans Online</span>
            </div>
            <button className="cms-btn cms-btn-sm" onClick=${() => setLightMode(v => !v)}>
              ${lightMode ? '🌙 Dark' : '☀️ Light'}
            </button>
            <a className="cms-btn cms-btn-purple cms-btn-sm" href=${HOTEL_META.discordUrl} target="_blank" rel="noreferrer">
              💬 Discord
            </a>
            ${isStaff && html`
              <button className="cms-btn cms-btn-sm" style=${{ background: 'linear-gradient(180deg, #ef4444 0%, #991b1b 100%)' }} onClick=${onOpenHK}>
                🛡️ Housekeeping
              </button>
            `}
            <button className="cms-btn cms-btn-green" onClick=${() => {
              if (!profile) hotelService.loginAsGuest();
              onEnterHotel();
            }}>
              🏨 ${hasActiveClient ? 'Return to Hotel' : 'Enter Hotel'}
            </button>
          </div>
        </div>
      </header>

      <!-- PRIMARY NAVIGATION BAR -->
      <nav className="cms-navbar">
        <div className="cms-navbar-inner">
          <div className="cms-nav-links">
            ${Object.entries(NAV_SECTIONS).map(([key, cfg]) => html`
              <button
                key=${key}
                className=${`cms-nav-btn ${section === key ? 'active' : ''}`}
                onClick=${() => switchSection(key)}
              >${cfg.label}</button>
            `)}
            ${isStaff && html`
              <button className="cms-nav-btn" style=${{ color: '#f87171' }} onClick=${onOpenHK}>🛡️ Housekeeping</button>
            `}
          </div>
          ${profile && html`
            <div style=${{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 0' }}>
              <img src=${getAvatarUrl({ figure: profile.figure, headonly: true, size: 's' })} alt="" />
              <span style=${{ fontWeight: 800, fontSize: '13px' }}>${profile.username}</span>
              <button className="cms-btn cms-btn-sm" onClick=${() => hotelService.logout()}>Logout</button>
            </div>
          `}
        </div>
      </nav>

      <!-- SUB-NAVIGATION BAR -->
      ${NAV_SECTIONS[section].subs.length > 1 && html`
        <div className="cms-subnav">
          <div className="cms-subnav-inner">
            ${NAV_SECTIONS[section].subs.map(s => html`
              <button
                key=${s.id}
                className=${`cms-sub-btn ${subPage === s.id ? 'active' : ''}`}
                onClick=${() => setSubPage(s.id)}
              >${s.label}</button>
            `)}
          </div>
        </div>
      `}

      <!-- MAIN CONTENT -->
      <main className="cms-main">

        <!-- ======================= 1. HOME / ME ======================= -->
        ${section === 'home' && html`
          ${profile ? html`
            <div className="me-banner">
              <div style=${{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                <div className="me-pedestal">
                  <img src=${getAvatarUrl({ figure: profile.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'l' })} alt=${profile.username} />
                </div>
                <div>
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style=${{ margin: 0, fontSize: '24px' }}>${profile.username}</h2>
                    <span style=${{ background: isStaff ? '#ef4444' : '#eab308', color: isStaff ? '#fff' : '#111', fontSize: '11px', fontWeight: 900, padding: '2px 8px', borderRadius: '5px' }}>${profile.rank}</span>
                    <code style=${{ fontSize: '10px', color: '#93c5fd', background: 'rgba(0,0,0,0.35)', padding: '2px 6px', borderRadius: '4px' }}>${(profile.auth_ticket || 'SSO-MORNINGSTAR').slice(0, 22)}</code>
                  </div>
                  <p style=${{ margin: '5px 0 10px', color: '#cbd5e1', fontSize: '13px' }}>"${profile.motto}"</p>
                  <div style=${{ display: 'flex', gap: '5px' }}>
                    ${(profile.equipped_badges || []).map(code => html`
                      <img key=${code} src=${getBadgeUrl(code)} alt=${code} title=${code} style=${{ background: 'rgba(0,0,0,0.35)', padding: '3px', borderRadius: '5px' }} />
                    `)}
                  </div>
                </div>
              </div>
              <div style=${{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button className="cms-btn cms-btn-green" style=${{ fontSize: '15px', padding: '13px 24px' }} onClick=${() => onEnterHotel()}>
                  🏨 Check Into Arch Hotel →
                </button>
                ${isStaff ? html`
                  <button className="cms-btn cms-btn-sm" style=${{ background: 'linear-gradient(180deg, #ef4444 0%, #991b1b 100%)' }} onClick=${onOpenHK}>
                    🛡️ Open Staff Housekeeping Panel
                  </button>
                ` : html`
                  <button className="cms-btn cms-btn-gold cms-btn-sm" onClick=${() => switchSection('shop', 'svip')}>
                    👑 Upgrade to Super VIP
                  </button>
                `}
              </div>
            </div>

            <div className="wallet-strip">
              <div className="wallet-box">
                <div><div style=${{ fontSize: '11px', color: 'var(--cms-muted)', fontWeight: 800 }}>CREDITS</div><div style=${{ fontSize: '20px', fontWeight: 900, color: '#facc15' }}>${(profile.credits || 0).toLocaleString()}</div></div>
                <span style=${{ fontSize: '24px' }}>🪙</span>
              </div>
              <div className="wallet-box">
                <div><div style=${{ fontSize: '11px', color: 'var(--cms-muted)', fontWeight: 800 }}>DUCKETS</div><div style=${{ fontSize: '20px', fontWeight: 900, color: '#d8b4fe' }}>${(profile.duckets || 0).toLocaleString()}</div></div>
                <span style=${{ fontSize: '24px' }}>🦆</span>
              </div>
              <div className="wallet-box">
                <div><div style=${{ fontSize: '11px', color: 'var(--cms-muted)', fontWeight: 800 }}>DIAMONDS</div><div style=${{ fontSize: '20px', fontWeight: 900, color: '#38bdf8' }}>${(profile.diamonds || 0).toLocaleString()}</div></div>
                <span style=${{ fontSize: '24px' }}>💎</span>
              </div>
            </div>
          ` : html`
            <div className="grid-2" style=${{ marginBottom: '22px' }}>
              <div className="cms-card" style=${{ background: 'linear-gradient(135deg, #10243d 0%, #1c4673 100%)', color: '#fff', borderColor: '#2d5a88' }}>
                <div className="cms-card-body" style=${{ padding: '26px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                  <div>
                    <span style=${{ background: '#facc15', color: '#111', fontWeight: 900, fontSize: '11px', padding: '3px 10px', borderRadius: '999px' }}>${EMULATOR_META.name.toUpperCase()} · NITRO HTML5</span>
                    <h2 style=${{ fontSize: '27px', margin: '12px 0 10px' }}>Check Into Arch Hotel V7!</h2>
                    <p style=${{ color: '#cfe4f7', lineHeight: 1.6, fontSize: '14px' }}>
                      Experience the authentic Habbo retro stack: <strong>Arcturus Morningstar</strong> ranks, commands &amp; SSO tickets, <strong>Nitro HTML5 + PixiJS WebGL</strong> multi-level rooms, real Habbo avatars &amp; rare furniture, and full <strong>Staff Housekeeping</strong>.
                    </p>
                  </div>
                  <div style=${{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginTop: '16px' }}>
                    <div style=${{ display: 'flex', gap: '6px' }}>
                      ${PRESET_OUTFITS.slice(0, 4).map(p => html`
                        <img key=${p.name} src=${getAvatarUrl({ figure: p.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'm' })} alt=${p.name} />
                      `)}
                    </div>
                    <button className="cms-btn cms-btn-gold" onClick=${() => { hotelService.loginAsGuest(); onEnterHotel(); }}>
                      ⚡ Quick Guest Play →
                    </button>
                  </div>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-head">
                  <div style=${{ display: 'flex', gap: '8px' }}>
                    <button className=${`cms-btn cms-btn-sm ${authMode === 'login' ? 'cms-btn-blue' : ''}`} onClick=${() => { setAuthMode('login'); setAuthErr(''); }}>Citizen Login</button>
                    <button className=${`cms-btn cms-btn-sm ${authMode === 'register' ? 'cms-btn-green' : ''}`} onClick=${() => { setAuthMode('register'); setAuthErr(''); }}>Register Free</button>
                  </div>
                  <span style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>15,000c + 250💎</span>
                </div>
                <div className="cms-card-body">
                  ${authErr && html`<div style=${{ background: '#7f1d1d', color: '#fecaca', padding: '8px 10px', borderRadius: '6px', fontSize: '12px', marginBottom: '10px' }}>${authErr}</div>`}

                  ${authMode === 'login' ? html`
                    <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${async (e) => {
                      e.preventDefault();
                      setAuthErr('');
                      try {
                        const prof = await hotelService.login(loginId, loginPass);
                        onToast?.(`Welcome back, ${prof.username} [${prof.rank}]!`);
                        onEnterHotel();
                      } catch (err) { setAuthErr(err.message); }
                    }}>
                      <input className="cms-input" placeholder="Habbo Username (e.g. Admin) or Email" required value=${loginId} onChange=${e => setLoginId(e.target.value)} />
                      <input className="cms-input" type="password" placeholder="Password" required value=${loginPass} onChange=${e => setLoginPass(e.target.value)} />
                      <button className="cms-btn cms-btn-blue" type="submit">Sign In &amp; Enter Hotel</button>
                      <button
                        className="cms-btn cms-btn-sm"
                        type="button"
                        style=${{ background: 'linear-gradient(180deg, #b91c1c 0%, #7f1d1d 100%)' }}
                        onClick=${() => { setLoginId('Admin'); setLoginPass('ArchStaff2026!'); }}
                      >🛡️ Fill Staff Founder Credentials (Admin)</button>
                    </form>
                  ` : html`
                    <form style=${{ display: 'grid', gap: '9px' }} onSubmit=${async (e) => {
                      e.preventDefault();
                      setAuthErr('');
                      const chosen = PRESET_OUTFITS[regPresetIdx];
                      try {
                        await hotelService.register({
                          username: regName,
                          email: regEmail,
                          password: regPass,
                          figure: chosen.figure,
                          gender: chosen.gender
                        });
                        sound.credits();
                        onToast?.('🎉 Account created! Starter Rares & 15,000c added!');
                        onEnterHotel();
                      } catch (err) { setAuthErr(err.message); }
                    }}>
                      <input className="cms-input" placeholder="Habbo Username" required minLength=${2} maxLength=${18} value=${regName} onChange=${e => setRegName(e.target.value)} />
                      <input className="cms-input" type="email" placeholder="Email address" required value=${regEmail} onChange=${e => setRegEmail(e.target.value)} />
                      <input className="cms-input" type="password" placeholder="Password (min 6 chars)" required minLength=${6} value=${regPass} onChange=${e => setRegPass(e.target.value)} />
                      <div style=${{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                        ${PRESET_OUTFITS.map((p, idx) => html`
                          <button
                            key=${p.name}
                            type="button"
                            onClick=${() => setRegPresetIdx(idx)}
                            style=${{ border: regPresetIdx === idx ? '2px solid #facc15' : '1px solid var(--cms-border)', background: 'var(--cms-card)', borderRadius: '8px', padding: '4px 8px', cursor: 'pointer' }}
                          >
                            <img src=${getAvatarUrl({ figure: p.figure, direction: 2, size: 's' })} alt=${p.name} />
                          </button>
                        `)}
                      </div>
                      <button className="cms-btn cms-btn-green" type="submit">Create My Habbo →</button>
                    </form>
                  `}
                </div>
              </div>
            </div>
          `}

          <div className="grid-2">
            <div className="cms-card">
              <div className="cms-card-head">
                <span>📰 Latest Hotel News &amp; Events</span>
                <button className="cms-btn cms-btn-sm" onClick=${() => switchSection('community', 'news')}>All News</button>
              </div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '12px' }}>
                ${news.map(n => html`
                  <div
                    key=${n.id}
                    style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderLeft: `5px solid ${n.accent || '#38bdf8'}`, borderRadius: '8px', padding: '13px 15px', cursor: 'pointer' }}
                    onClick=${() => { setActiveArticle(n); switchSection('community', 'news'); }}
                  >
                    <div style=${{ fontSize: '11px', fontWeight: 800, color: n.accent || '#38bdf8', textTransform: 'uppercase' }}>${n.tag} · By ${n.author}</div>
                    <h4 style=${{ margin: '4px 0 6px', fontSize: '16px' }}>${n.title}</h4>
                    <p style=${{ margin: 0, fontSize: '13px', color: 'var(--cms-muted)' }}>${n.summary}</p>
                  </div>
                `)}
              </div>
            </div>

            <div className="cms-card">
              <div className="cms-card-head"><span>🔥 Public &amp; Featured Rooms</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '10px' }}>
                ${rooms.slice(0, 6).map(r => html`
                  <div key=${r.id} style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderRadius: '8px', padding: '10px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style=${{ fontWeight: 800, fontSize: '14px' }}>${r.name}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>${r.category} · Owner: ${r.owner_name} · ♥ ${r.likes || 0}</div>
                    </div>
                    <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => {
                      if (!profile) hotelService.loginAsGuest();
                      onEnterHotel(r.id);
                    }}>Enter →</button>
                  </div>
                `)}
              </div>
            </div>
          </div>
        `}

        <!-- ======================= 2. COMMUNITY ======================= -->
        ${section === 'community' && subPage === 'news' && html`
          <div className="grid-2">
            <div className="cms-card">
              <div className="cms-card-head"><span>${activeArticle?.title || 'Hotel News'}</span><span style=${{ fontSize: '12px', color: 'var(--cms-muted)' }}>By ${activeArticle?.author || 'Staff'}</span></div>
              <div className="cms-card-body" style=${{ lineHeight: 1.7, fontSize: '14px' }}>
                <p style=${{ fontWeight: 700, color: 'var(--cms-accent)' }}>${activeArticle?.summary}</p>
                <p>${activeArticle?.body}</p>
              </div>
            </div>
            <div className="cms-card">
              <div className="cms-card-head"><span>All Articles</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${news.map(n => html`
                  <button key=${n.id} className="cms-btn" style=${{ justifyContent: 'flex-start', textAlign: 'left' }} onClick=${() => setActiveArticle(n)}>
                    <span>${n.tag}: ${n.title}</span>
                  </button>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'community' && subPage === 'photos' && html`
          <div className="cms-card">
            <div className="cms-card-head">
              <span>📸 Community Camera Photos</span>
              <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${() => { if (!profile) hotelService.loginAsGuest(); onEnterHotel(); }}>Snap Room Photo</button>
            </div>
            <div className="cms-card-body">
              ${photos.length === 0 ? html`
                <div style=${{ textAlign: 'center', padding: '32px', color: 'var(--cms-muted)' }}>
                  No photos published yet! Enter any room and click <strong>📸 Camera</strong> in the bottom dock to publish your snapshot!
                </div>
              ` : html`
                <div className="grid-4">
                  ${photos.map(ph => html`
                    <div key=${ph.id} className="photo-card">
                      <img className="snap" src=${ph.image_data} alt=${ph.caption} />
                      <div style=${{ padding: '10px 12px' }}>
                        <div style=${{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>${ph.caption}</div>
                        <div style=${{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--cms-muted)' }}>
                          <img src=${getAvatarUrl({ figure: ph.author_figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" style=${{ width: '22px' }} />
                          <span><strong>${ph.author_name}</strong> in ${ph.room_name}</span>
                        </div>
                      </div>
                    </div>
                  `)}
                </div>
              `}
            </div>
          </div>
        `}

        ${section === 'community' && subPage === 'events' && html`
          <div className="grid-3">
            ${[
              { day: 'Daily · Every 2 Hours', title: 'Falling Furni & Fridge Game', host: 'Event Team', prize: '1,500c + FAN Badge', room: '00000000-0000-4000-8000-000000000003' },
              { day: 'Fridays · 9:00 PM MYT', title: 'Trade City Holo-Dice Tournament', host: 'Zack', prize: 'Fire Dragon Lamp + 100 Diamonds', room: '00000000-0000-4000-8000-000000000002' },
              { day: 'Saturdays · 8:00 PM MYT', title: 'Outfit of the Week (OOTW)', host: 'Maya', prize: 'Golden Habbo Award Trophy + Super VIP', room: '00000000-0000-4000-8000-000000000001' },
              { day: 'Sundays · 8:00 PM MYT', title: 'Room of the Week (SOTW)', host: 'Admin & Frank', prize: 'Black Dino Egg LTD + 5,000 Credits', room: '00000000-0000-4000-8000-000000000005' }
            ].map(ev => html`
              <div key=${ev.title} className="cms-card">
                <div className="cms-card-head"><span>${ev.day}</span></div>
                <div className="cms-card-body">
                  <h3 style=${{ margin: '0 0 8px' }}>${ev.title}</h3>
                  <p style=${{ fontSize: '13px', color: 'var(--cms-muted)', margin: '0 0 12px' }}>Hosted by <strong>${ev.host}</strong><br/>Prize: <strong style=${{ color: '#facc15' }}>${ev.prize}</strong></p>
                  <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => { if (!profile) hotelService.loginAsGuest(); onEnterHotel(ev.room); }}>Enter Venue →</button>
                </div>
              </div>
            `)}
          </div>
        `}

        ${section === 'community' && subPage === 'staff' && html`
          <div style=${{ display: 'grid', gap: '18px' }}>
            ${['Management', 'Administration', 'Moderation'].map(group => html`
              <div key=${group} className="cms-card">
                <div className="cms-card-head"><span>🛡️ ${group}</span></div>
                <div className="cms-card-body">
                  <div className="grid-3">
                    ${STAFF_DIRECTORY.filter(s => s.group === group).map(s => html`
                      <div key=${s.username} className="rare-card">
                        <img src=${getAvatarUrl({ figure: s.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'm' })} alt=${s.username} />
                        <div>
                          <div style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <strong style=${{ fontSize: '15px' }}>${s.username}</strong>
                            <span style=${{ width: '8px', height: '8px', borderRadius: '50%', background: s.online ? '#4ade80' : '#64748b' }} />
                          </div>
                          <div style=${{ fontSize: '12px', color: 'var(--cms-accent)', fontWeight: 800 }}>${s.role}</div>
                          <div style=${{ fontSize: '11px', color: 'var(--cms-muted)', margin: '4px 0 8px' }}>${s.motto}</div>
                          <div style=${{ display: 'flex', gap: '4px' }}>
                            ${s.badges.map(b => html`<img key=${b} src=${getBadgeUrl(b)} alt=${b} />`)}
                          </div>
                        </div>
                      </div>
                    `)}
                  </div>
                </div>
              </div>
            `)}
          </div>
        `}

        <!-- ======================= 3. SHOP & ECONOMY ======================= -->
        ${section === 'shop' && subPage === 'rares' && html`
          <div className="cms-card">
            <div className="cms-card-head">
              <span>📈 Official Peace / Arch V7 Rare Values Index</span>
              <input className="cms-input" style=${{ width: '240px', padding: '6px 10px' }} placeholder="Search Throne, Dragon, Dino…" value=${rareSearch} onChange=${e => setRareSearch(e.target.value)} />
            </div>
            <div className="cms-card-body">
              <div className="grid-3">
                ${rares.filter(r => r.name.toLowerCase().includes(rareSearch.toLowerCase())).map(r => html`
                  <div key=${r.furni_key} className="rare-card">
                    <div className="rare-thumb">
                      <img src=${getFurniRenderUrl(r.furni_key, { direction: 2, state: 1, size: 64 })} alt=${r.name} style=${{ maxHeight: '60px' }} />
                    </div>
                    <div style=${{ flex: 1 }}>
                      <div style=${{ fontSize: '10px', fontWeight: 900, color: r.rarity === 'LTD' ? '#f43f5e' : '#38bdf8', textTransform: 'uppercase' }}>${r.rarity}</div>
                      <div style=${{ fontWeight: 900, fontSize: '14px', margin: '2px 0 4px' }}>${r.name}</div>
                      <div style=${{ fontSize: '12px', fontWeight: 800, color: '#facc15' }}>
                        🪙 ${(r.credits_value || 0).toLocaleString()}c
                        <span style=${{ color: 'var(--cms-muted)', fontWeight: 600 }}> (${((r.credits_value || 150) / 150).toFixed(1)} CS)</span>
                      </div>
                      <div style=${{ fontSize: '11px', color: '#38bdf8', fontWeight: 800, marginTop: '2px' }}>
                        💎 ${r.diamonds_value} · ${r.trend === 'up' ? '▲ Rising' : r.trend === 'down' ? '▼ Cooling' : '● Stable'}
                      </div>
                    </div>
                  </div>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'shop' && subPage === 'leaderboards' && html`
          <!-- STANDING HABBO PODIUMS -->
          ${leaders.length > 0 && html`
            <div className="grid-3" style=${{ marginBottom: '18px' }}>
              ${leaders.slice(0, 3).map((u, i) => html`
                <div key=${u.id} className="cms-card" style=${{ textAlign: 'center', borderColor: i === 0 ? '#facc15' : 'var(--cms-border)' }}>
                  <div className="cms-card-body">
                    <div style=${{ fontWeight: 900, color: i === 0 ? '#facc15' : i === 1 ? '#cbd5e1' : '#d97706' }}>${i === 0 ? '🥇 #1 RICHEST' : i === 1 ? '🥈 #2 RUNNER-UP' : '🥉 #3 PODIUM'}</div>
                    <img src=${getAvatarUrl({ figure: u.figure || DEFAULT_FIGURE, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'l' })} alt=${u.username} />
                    <div style=${{ fontWeight: 900, fontSize: '17px' }}>${u.username}</div>
                    <div style=${{ fontSize: '12px', color: 'var(--cms-muted)', marginBottom: '6px' }}>${u.rank}</div>
                    <div style=${{ fontWeight: 900, color: '#facc15' }}>🪙 ${(u.credits || 0).toLocaleString()}c</div>
                  </div>
                </div>
              `)}
            </div>
          `}
          <div className="grid-3">
            ${[
              { title: '🪙 Richest Credits', field: 'credits', suffix: 'c', color: '#facc15' },
              { title: '💎 Top Diamonds', field: 'diamonds', suffix: ' 💎', color: '#38bdf8' },
              { title: '⭐ Achievement Score', field: 'achievement_score', suffix: ' pts', color: '#4ade80' }
            ].map(board => {
              const sorted = [...leaders].sort((a, b) => (b[board.field] || 0) - (a[board.field] || 0));
              return html`
                <div key=${board.title} className="cms-card">
                  <div className="cms-card-head"><span>${board.title}</span></div>
                  <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                    ${sorted.slice(0, 8).map((u, idx) => html`
                      <div key=${u.id || u.username} style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--cms-card)', padding: '7px 10px', borderRadius: '8px' }}>
                        <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style=${{ width: '22px', color: idx === 0 ? '#facc15' : 'var(--cms-muted)' }}>#${idx + 1}</strong>
                          <img src=${getAvatarUrl({ figure: u.figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" />
                          <div>
                            <div style=${{ fontWeight: 800, fontSize: '13px' }}>${u.username}</div>
                            <div style=${{ fontSize: '10px', color: 'var(--cms-muted)' }}>${u.rank}</div>
                          </div>
                        </div>
                        <strong style=${{ color: board.color, fontSize: '12px' }}>${(u[board.field] || 0).toLocaleString()}${board.suffix}</strong>
                      </div>
                    `)}
                  </div>
                </div>
              `;
            })}
          </div>
        `}

        ${section === 'shop' && subPage === 'svip' && html`
          <div className="grid-2">
            <div className="cms-card">
              <div className="cms-card-head"><span>👑 Peace V7 Super VIP Membership</span><span style=${{ color: '#facc15', fontWeight: 900 }}>100 💎 Diamonds</span></div>
              <div className="cms-card-body" style=${{ lineHeight: 1.7, fontSize: '14px' }}>
                <p style=${{ marginTop: 0 }}>Unlock Peace Hotel V7 Super VIP perks on Arcturus Morningstar:</p>
                <ul>
                  <li><strong>2× Double 15-Minute Payday</strong> (600 Credits, 400 Duckets &amp; 20 Diamonds)</li>
                  <li>Exclusive <strong>Z64 Super VIP Crown</strong> &amp; <strong>Gold HC2</strong> badges + 5,000 Bonus Credits</li>
                  <li>SVIP Commands: <code>:alleyesonme</code>, <code>:faceless</code>, <code>:superfastwalk</code>, <code>:superpull</code>, <code>:superpush</code>, <code>:mimic</code>, and <code>:ha</code></li>
                  <li>Custom Chat Bubbles (<code>:bubble 4-6</code>)</li>
                </ul>
                <button className="cms-btn cms-btn-gold" onClick=${async () => {
                  try {
                    if (!profile) hotelService.loginAsGuest();
                    await hotelService.upgradeSuperVIP();
                    sound.credits();
                    onToast?.('👑 Super VIP unlocked!');
                  } catch (err) { onToast?.(err.message); }
                }}>
                  👑 Upgrade to Super VIP (100 💎)
                </button>
              </div>
            </div>

            <div className="cms-card">
              <div className="cms-card-head"><span>⌨️ Arcturus Command Tiers</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '6px', maxHeight: '360px', overflowY: 'auto' }}>
                ${HOTEL_COMMANDS.filter(c => c.tier !== 'All').map(c => html`
                  <div key=${c.cmd} style=${{ background: 'var(--cms-card)', padding: '8px 11px', borderRadius: '7px', fontSize: '12px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <div><code style=${{ color: '#facc15', fontWeight: 800 }}>${c.cmd}</code> — ${c.desc}</div>
                    <strong style=${{ color: c.tier === 'Staff' ? '#f87171' : '#f472b6', whiteSpace: 'nowrap' }}>${c.tier}</strong>
                  </div>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'shop' && subPage === 'store' && html`
          <div className="grid-3">
            ${[
              { name: 'Starter Peace Pack', cr: 10000, dk: 2500, dm: 100, tag: 'Free Launch Grant' },
              { name: 'Casino High-Roller Vault', cr: 50000, dk: 8000, dm: 350, tag: 'Free Economy Grant' },
              { name: 'Founder LTD Treasury', cr: 120000, dk: 15000, dm: 800, tag: 'Free Builder Grant' }
            ].map(pkg => html`
              <div key=${pkg.name} className="cms-card">
                <div className="cms-card-head"><span>${pkg.name}</span><span style=${{ fontSize: '11px', color: '#4ade80' }}>${pkg.tag}</span></div>
                <div className="cms-card-body">
                  <div style=${{ fontSize: '14px', lineHeight: 1.8, marginBottom: '14px' }}>
                    <div>🪙 <strong>+${pkg.cr.toLocaleString()}</strong> Credits</div>
                    <div>🦆 <strong>+${pkg.dk.toLocaleString()}</strong> Duckets</div>
                    <div>💎 <strong>+${pkg.dm}</strong> Diamonds</div>
                  </div>
                  <button className="cms-btn cms-btn-green" style=${{ width: '100%' }} onClick=${async () => {
                    if (!profile) hotelService.loginAsGuest();
                    const p = hotelService.profile;
                    await hotelService.updateProfile({
                      credits: (p.credits || 0) + pkg.cr,
                      duckets: (p.duckets || 0) + pkg.dk,
                      diamonds: (p.diamonds || 0) + pkg.dm
                    });
                    sound.credits();
                    onToast?.(`💎 Claimed ${pkg.name}!`);
                  }}>Claim Bundle</button>
                </div>
              </div>
            `)}
          </div>
        `}

        <!-- ======================= 4. HELP & RULES ======================= -->
        ${section === 'help' && subPage === 'tickets' && html`
          <div className="grid-2">
            <div className="cms-card">
              <div className="cms-card-head"><span>🎫 Submit a Help Center Ticket</span></div>
              <div className="cms-card-body">
                <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  await hotelService.submitTicket(ticket);
                  setTicket({ category: 'General Support', subject: '', message: '' });
                  onToast?.('🎫 Ticket sent to Staff Housekeeping!');
                }}>
                  <select className="cms-input" value=${ticket.category} onChange=${e => setTicket({ ...ticket, category: e.target.value })}>
                    <option>General Support</option>
                    <option>Trade / Scam Report</option>
                    <option>Bug Report</option>
                    <option>Ban Appeal</option>
                  </select>
                  <input className="cms-input" placeholder="Subject" required value=${ticket.subject} onChange=${e => setTicket({ ...ticket, subject: e.target.value })} />
                  <textarea className="cms-input" rows=${4} placeholder="Describe how our Moderation team can help…" required value=${ticket.message} onChange=${e => setTicket({ ...ticket, message: e.target.value })} />
                  <button className="cms-btn cms-btn-blue" type="submit">Submit Ticket</button>
                </form>
              </div>
            </div>
            <div className="cms-card">
              <div className="cms-card-head"><span>💬 In-Game Staff Help Desk</span></div>
              <div className="cms-card-body" style=${{ fontSize: '14px', lineHeight: 1.6 }}>
                <p style=${{ marginTop: 0 }}>Visit our staffed <strong>Staff Help Desk</strong> room inside the hotel or message Moderators directly in Housekeeping.</p>
                <button className="cms-btn cms-btn-green" onClick=${() => { if (!profile) hotelService.loginAsGuest(); onEnterHotel('00000000-0000-4000-8000-000000000004'); }}>
                  Visit Staff Help Desk Room →
                </button>
              </div>
            </div>
          </div>
        `}

        ${section === 'help' && subPage === 'rules' && html`
          <div className="cms-card">
            <div className="cms-card-head"><span>📜 The Peace Way — Official Hotel Rules</span></div>
            <div className="cms-card-body" style=${{ lineHeight: 1.75, fontSize: '14px' }}>
              <ol>
                <li><strong>Respect All Citizens:</strong> Harassment, hate speech, or toxicity in public rooms or Console DMs leads to mute or ban.</li>
                <li><strong>Fair Rare Trading &amp; Casino Play:</strong> Check official <em>Rare Values</em> before big trades. Scamming results in an immediate account ban.</li>
                <li><strong>Account Security:</strong> Never share your password with anyone.</li>
                <li><strong>Report Bugs:</strong> Report any Wired or room glitches via Help Center tickets!</li>
              </ol>
            </div>
          </div>
        `}
      </main>
    </div>
  `;
}
