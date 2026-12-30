// ============================================================================
// Arch Hotel — Peace Hotel V7 / AtomCMS Dusk Authentic Web Portal
// - Zero Unicode Emojis (100% Pixel Currency Sprites & Clean Vector Icons)
// - Live Auto-Cycling News Slider + /me Balcony Card + Inline Motto Save
// - 100% Live Realtime Sync (subscribeDb) across Rooms, News, Rares & Users!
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
import { PxCoin, PxDiamond, PxDucket, PxPersonCount, UiIcon } from '../ui/HabboIcons.js';

const html = htm.bind(React.createElement);

const NAV_SECTIONS = {
  home: { label: 'Home', icon: 'home', subs: [{ id: 'me', label: 'Dashboard' }] },
  community: {
    label: 'Community',
    icon: 'users',
    subs: [
      { id: 'news', label: 'News Articles', icon: 'news' },
      { id: 'photos', label: 'Camera Photos', icon: 'camera' },
      { id: 'events', label: 'Events Schedule', icon: 'calendar' },
      { id: 'staff', label: 'Staff Team', icon: 'shield' }
    ]
  },
  shop: {
    label: 'Shop & Economy',
    icon: 'store',
    subs: [
      { id: 'rares', label: 'Rare Values', icon: 'chart' },
      { id: 'leaderboards', label: 'Leaderboards', icon: 'trophy' },
      { id: 'svip', label: 'Super VIP', icon: 'crown' },
      { id: 'store', label: 'Currency Store', icon: 'store' }
    ]
  },
  help: {
    label: 'Help',
    icon: 'help',
    subs: [
      { id: 'tickets', label: 'Help Center', icon: 'help' },
      { id: 'rules', label: 'Hotel Rules', icon: 'rules' }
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
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeArticle, setActiveArticle] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [rares, setRares] = useState([]);
  const [rareSearch, setRareSearch] = useState('');
  const [leaders, setLeaders] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [mottoDraft, setMottoDraft] = useState(profile?.motto || '');
  const [maintenance, setMaintenance] = useState(false);
  const [ticket, setTicket] = useState({ category: 'General Support', subject: '', message: '' });

  useEffect(() => {
    setMottoDraft(profile?.motto || '');
  }, [profile?.motto]);

  useEffect(() => {
    refreshPortalData();
    const unsub = hotelService.subscribeDb((tbl) => {
      if (['news', 'rooms', 'rare_values', 'profiles', 'camera_photos', 'emulator_settings'].includes(tbl)) {
        refreshPortalData();
      }
    });
    return unsub;
  }, []);

  // Auto-cycle News Slider every 6 seconds
  useEffect(() => {
    if (news.length <= 1) return;
    const iv = setInterval(() => {
      setSlideIdx(i => (i + 1) % news.length);
    }, 6000);
    return () => clearInterval(iv);
  }, [news.length]);

  async function refreshPortalData() {
    const [n, r, rv, lb, ph, es] = await Promise.all([
      hotelService.getNews(),
      hotelService.getRooms(),
      hotelService.getRareValues(),
      hotelService.getLeaderboards(),
      hotelService.getPhotos(),
      hotelService.hkGetEmulatorSettings()
    ]);
    setNews(n);
    if (n.length && !activeArticle) setActiveArticle(n[0]);
    setRooms(r);
    setRares(rv);
    setLeaders(lb);
    setPhotos(ph);
    const maint = es.find(x => x.key === 'hotel.maintenance');
    setMaintenance(maint?.value === '1');
  }

  function switchSection(sec, defaultSub) {
    sound.click();
    setSection(sec);
    setSubPage(defaultSub || NAV_SECTIONS[sec].subs[0].id);
  }

  const isStaff = hotelService.isStaff(profile);
  const currentSlide = news[slideIdx] || news[0];

  function handleLaunchHotel(roomId = null) {
    if (maintenance && !isStaff) {
      onToast?.('Maintenance Break: Only Hotel Staff can enter the client right now.');
      return;
    }
    if (!profile) hotelService.loginAsGuest();
    onEnterHotel(roomId);
  }

  return html`
    <div className=${`turbo-cms ${lightMode ? 'light' : ''}`}>

      <!-- PANORAMIC HABBO SKYLINE HEADER -->
      <header className="cms-sky-header">
        <div className="cms-sky-buildings" />
        <div className="cms-sky-inner">
          <div className="cms-hotel-sign" onClick=${() => switchSection('home', 'me')}>
            <div className="cms-habbo-plaque">ARCH</div>
            <div className="cms-sign-meta">
              <h1>${HOTEL_META.name}</h1>
              <span>${EMULATOR_META.name} ${EMULATOR_META.version}</span>
            </div>
          </div>

          <div className="cms-header-right">
            <div className="cms-online-box">
              <span className="cms-led" />
              <span>${Math.max(21, leaders.length + 19)} Peaceans Online</span>
            </div>
            <button className="cms-btn cms-btn-sm" onClick=${() => setLightMode(v => !v)}>
              <${UiIcon} name=${lightMode ? 'moon' : 'sun'} size=${14} />
              <span>${lightMode ? 'Dark' : 'Light'}</span>
            </button>
            ${isStaff && html`
              <button className="cms-btn cms-btn-red cms-btn-sm" onClick=${onOpenHK}>
                <${UiIcon} name="shield" size=${14} />
                <span>Housekeeping</span>
              </button>
            `}
            <button className="cms-btn cms-btn-green" onClick=${() => handleLaunchHotel()}>
              <${UiIcon} name="door" size=${15} />
              <span>${hasActiveClient ? 'Return to Hotel' : 'Enter Hotel'}</span>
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
              >
                <${UiIcon} name=${cfg.icon} size=${15} />
                <span>${cfg.label}</span>
              </button>
            `)}
            <a className="cms-nav-btn" href=${HOTEL_META.discordUrl} target="_blank" rel="noreferrer" style=${{ textDecoration: 'none' }}>
              <${UiIcon} name="chat" size=${15} />
              <span>Discord</span>
            </a>
          </div>
          ${profile && html`
            <div style=${{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 0' }}>
              <img src=${getAvatarUrl({ figure: profile.figure, headonly: true, size: 's' })} alt="" />
              <span style=${{ fontWeight: 800, fontSize: '13px' }}>${profile.username}</span>
              <button className="cms-btn cms-btn-sm" onClick=${() => hotelService.logout()}>Sign Out</button>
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
              >
                ${s.icon && html`<${UiIcon} name=${s.icon} size=${13} />`}
                <span>${s.label}</span>
              </button>
            `)}
          </div>
        </div>
      `}

      <main className="cms-main">

        ${maintenance && html`
          <div className="cms-card" style=${{ borderColor: '#dc2626', marginBottom: '16px' }}>
            <div className="cms-card-body" style=${{ display: 'flex', alignItems: 'center', gap: '14px', background: 'rgba(185, 28, 28, 0.14)' }}>
              <img src=${getAvatarUrl({ figure: 'hr-100-61.hd-180-1.ch-255-110.lg-285-62.sh-305-62', direction: 2, size: 's' })} alt="Frank" />
              <div>
                <div style=${{ fontWeight: 800, color: '#f87171' }}>Maintenance Break Active</div>
                <div style=${{ fontSize: '12px', color: 'var(--cms-muted)' }}>Hotel Staff enabled maintenance mode in Housekeeping. Staff accounts can still enter the hotel.</div>
              </div>
            </div>
          </div>
        `}

        <!-- ======================= 1. HOME (/ME + NEWS SLIDER) ======================= -->
        ${section === 'home' && html`
          ${profile ? html`
            <div className="me-top-grid">
              <!-- /ME BALCONY USER CARD -->
              <div className="me-user-card">
                <div className="me-balcony">
                  <div className="me-avatar-tile">
                    <img src=${getAvatarUrl({ figure: profile.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'l' })} alt=${profile.username} />
                  </div>
                  <div style=${{ flex: 1, minWidth: 0 }}>
                    <div style=${{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style=${{ fontSize: '19px' }}>${profile.username}</strong>
                      <span style=${{ background: isStaff ? '#c73030' : '#ebad1c', color: isStaff ? '#fff' : '#111', fontSize: '10px', fontWeight: 900, padding: '2px 7px', borderRadius: '3px', border: '1px solid #000' }}>${profile.rank}</span>
                    </div>
                    <div style=${{ display: 'flex', gap: '4px', margin: '8px 0' }}>
                      ${(profile.equipped_badges || []).map(code => html`
                        <img key=${code} src=${getBadgeUrl(code)} alt=${code} title=${code} style=${{ background: 'rgba(0,0,0,0.3)', padding: '2px', borderRadius: '3px' }} />
                      `)}
                    </div>
                    <button className="cms-btn cms-btn-green" style=${{ width: '100%' }} onClick=${() => handleLaunchHotel()}>
                      Enter Arch Hotel
                    </button>
                  </div>
                </div>

                <div className="me-currencies">
                  <div className="me-cur-cell">
                    <div style=${{ fontSize: '10px', color: 'var(--cms-muted)', fontWeight: 800 }}>CREDITS</div>
                    <div style=${{ fontWeight: 800, fontSize: '13px', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                      <${PxCoin} /> ${(profile.credits || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="me-cur-cell">
                    <div style=${{ fontSize: '10px', color: 'var(--cms-muted)', fontWeight: 800 }}>DUCKETS</div>
                    <div style=${{ fontWeight: 800, fontSize: '13px', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                      <${PxDucket} /> ${(profile.duckets || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="me-cur-cell">
                    <div style=${{ fontSize: '10px', color: 'var(--cms-muted)', fontWeight: 800 }}>DIAMONDS</div>
                    <div style=${{ fontWeight: 800, fontSize: '13px', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                      <${PxDiamond} /> ${(profile.diamonds || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                <form style=${{ padding: '10px 12px', display: 'flex', gap: '6px' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  await hotelService.updateProfile({ motto: mottoDraft });
                  onToast?.('Motto updated in real time.');
                }}>
                  <input className="cms-input" style=${{ padding: '6px 9px', fontSize: '12px' }} placeholder="Your motto..." value=${mottoDraft} onChange=${e => setMottoDraft(e.target.value)} maxLength=${56} />
                  <button className="cms-btn cms-btn-blue cms-btn-sm" type="submit">Save</button>
                </form>
              </div>

              <!-- ATOMCMS / PEACE V7 AUTO-CYCLING NEWS SLIDER -->
              <div className="news-slider">
                <div style=${{ position: 'relative', zIndex: 2, maxWidth: '470px' }}>
                  <span style=${{ background: currentSlide?.accent || '#2c9ad6', border: '1px solid #000', padding: '2px 8px', borderRadius: '3px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }}>
                    ${currentSlide?.tag || 'News'} · ${currentSlide?.author || 'Staff'}
                  </span>
                  <h2 style=${{ margin: '10px 0 8px', fontSize: '23px', textShadow: '0 2px 0 rgba(0,0,0,0.45)' }}>
                    ${currentSlide?.title || 'Welcome to Arch Hotel V7'}
                  </h2>
                  <p style=${{ margin: 0, fontSize: '13px', color: '#d5e6f7', lineHeight: 1.55 }}>
                    ${currentSlide?.summary || 'Check into the hotel to meet friends, collect rares, and build rooms.'}
                  </p>
                </div>

                <div className="news-slider-scene">
                  <img src=${getFurniRenderUrl('throne', { direction: 4, size: 64 })} alt="" />
                  <img src=${getAvatarUrl({ figure: profile.figure, direction: 4, headDirection: 3, action: 'sit', gesture: 'sml', size: 'm' })} alt="" style=${{ marginLeft: '-44px', marginBottom: '8px' }} />
                  <img src=${getFurniRenderUrl('rare_dragonlamp*0', { direction: 4, state: 1, size: 64 })} alt="" />
                </div>

                <div style=${{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px' }}>
                  <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${() => {
                    if (currentSlide) setActiveArticle(currentSlide);
                    switchSection('community', 'news');
                  }}>Read Full Story</button>

                  <div className="slider-dots">
                    ${news.map((n, idx) => html`
                      <button key=${n.id} type="button" className=${`slider-dot ${idx === slideIdx ? 'active' : ''}`} onClick=${() => setSlideIdx(idx)} />
                    `)}
                  </div>
                </div>
              </div>
            </div>
          ` : html`
            <!-- LOGGED OUT: NEWS SLIDER + CITIZEN LOGIN / REGISTER -->
            <div className="grid-2" style=${{ marginBottom: '18px' }}>
              <div className="news-slider" style=${{ minHeight: '290px' }}>
                <div style=${{ position: 'relative', zIndex: 2, maxWidth: '430px' }}>
                  <span style=${{ background: '#ebad1c', color: '#111', border: '1px solid #000', fontWeight: 900, fontSize: '10px', padding: '2px 8px', borderRadius: '3px' }}>
                    PEACE V7 · ARCTURUS MORNINGSTAR
                  </span>
                  <h2 style=${{ fontSize: '25px', margin: '12px 0 8px' }}>
                    ${currentSlide?.title || 'Welcome to Arch Hotel V7'}
                  </h2>
                  <p style=${{ color: '#d5e6f7', lineHeight: 1.55, fontSize: '13px' }}>
                    ${currentSlide?.summary || 'Create your Habbo avatar, build custom rooms, trade Classic Rares, and join live community events directly in your browser.'}
                  </p>
                </div>

                <div style=${{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', position: 'relative', zIndex: 2 }}>
                  <div style=${{ display: 'flex', gap: '4px' }}>
                    ${PRESET_OUTFITS.slice(0, 4).map(p => html`
                      <img key=${p.name} src=${getAvatarUrl({ figure: p.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'm' })} alt=${p.name} />
                    `)}
                  </div>
                  <button className="cms-btn cms-btn-gold" onClick=${() => handleLaunchHotel()}>
                    Quick Guest Check-In
                  </button>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-head">
                  <div style=${{ display: 'flex', gap: '6px' }}>
                    <button className=${`cms-btn cms-btn-sm ${authMode === 'login' ? 'cms-btn-blue' : ''}`} onClick=${() => { setAuthMode('login'); setAuthErr(''); }}>Sign In</button>
                    <button className=${`cms-btn cms-btn-sm ${authMode === 'register' ? 'cms-btn-green' : ''}`} onClick=${() => { setAuthMode('register'); setAuthErr(''); }}>Register</button>
                  </div>
                  <span style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>Starter 15,000c</span>
                </div>
                <div className="cms-card-body">
                  ${authErr && html`<div style=${{ background: '#7f1d1d', color: '#fecaca', padding: '8px 10px', borderRadius: '5px', fontSize: '12px', marginBottom: '10px' }}>${authErr}</div>`}

                  ${authMode === 'login' ? html`
                    <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${async (e) => {
                      e.preventDefault();
                      setAuthErr('');
                      try {
                        const prof = await hotelService.login(loginId, loginPass);
                        onToast?.(`Signed in as ${prof.username} (${prof.rank}).`);
                        onEnterHotel();
                      } catch (err) { setAuthErr(err.message); }
                    }}>
                      <input className="cms-input" placeholder="Habbo Username (e.g. Admin) or Email" required value=${loginId} onChange=${e => setLoginId(e.target.value)} />
                      <input className="cms-input" type="password" placeholder="Password" required value=${loginPass} onChange=${e => setLoginPass(e.target.value)} />
                      <button className="cms-btn cms-btn-green" type="submit">Sign In &amp; Enter Hotel</button>
                      <button
                        className="cms-btn cms-btn-red cms-btn-sm"
                        type="button"
                        onClick=${() => { setLoginId('Admin'); setLoginPass('ArchStaff2026!'); }}
                      >Fill Staff Founder Account (Admin)</button>
                    </form>
                  ` : html`
                    <form style=${{ display: 'grid', gap: '8px' }} onSubmit=${async (e) => {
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
                        onToast?.('Account created with 15,000 Credits and starter furniture.');
                        onEnterHotel();
                      } catch (err) { setAuthErr(err.message); }
                    }}>
                      <input className="cms-input" placeholder="Choose Habbo Username" required minLength=${2} maxLength=${18} value=${regName} onChange=${e => setRegName(e.target.value)} />
                      <input className="cms-input" type="email" placeholder="Email address" required value=${regEmail} onChange=${e => setRegEmail(e.target.value)} />
                      <input className="cms-input" type="password" placeholder="Password (min 6 chars)" required minLength=${6} value=${regPass} onChange=${e => setRegPass(e.target.value)} />
                      <div style=${{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px' }}>
                        ${PRESET_OUTFITS.map((p, idx) => html`
                          <button
                            key=${p.name}
                            type="button"
                            onClick=${() => setRegPresetIdx(idx)}
                            style=${{ border: regPresetIdx === idx ? '2px solid #ebad1c' : '1px solid var(--cms-border)', background: 'var(--cms-card)', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer' }}
                          >
                            <img src=${getAvatarUrl({ figure: p.figure, direction: 2, size: 's' })} alt=${p.name} />
                          </button>
                        `)}
                      </div>
                      <button className="cms-btn cms-btn-green" type="submit">Create Habbo</button>
                    </form>
                  `}
                </div>
              </div>
            </div>
          `}

          <!-- 3-WIDGET COMMUNITY GRID (POPULAR ROOMS, LATEST NEWS LIST, RECENT PHOTOS) -->
          <div className="grid-3">
            <div className="cms-card">
              <div className="cms-card-head"><span>Public &amp; Featured Rooms</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${rooms.slice(0, 5).map(r => html`
                  <div key=${r.id} style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderRadius: '5px', padding: '8px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style=${{ fontWeight: 800, fontSize: '13px' }}>${r.name}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>${r.category} · by ${r.owner_name}</div>
                    </div>
                    <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => handleLaunchHotel(r.id)}>Enter</button>
                  </div>
                `)}
              </div>
            </div>

            <div className="cms-card">
              <div className="cms-card-head">
                <span>Recent News</span>
                <button className="cms-btn cms-btn-sm" onClick=${() => switchSection('community', 'news')}>Archive</button>
              </div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${news.slice(0, 4).map(n => html`
                  <div
                    key=${n.id}
                    style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderLeft: `4px solid ${n.accent || '#2c9ad6'}`, borderRadius: '5px', padding: '9px 11px', cursor: 'pointer' }}
                    onClick=${() => { setActiveArticle(n); switchSection('community', 'news'); }}
                  >
                    <div style=${{ fontSize: '10px', fontWeight: 800, color: n.accent || '#2c9ad6', textTransform: 'uppercase' }}>${n.tag}</div>
                    <div style=${{ fontWeight: 800, fontSize: '13px', marginTop: '2px' }}>${n.title}</div>
                  </div>
                `)}
              </div>
            </div>

            <div className="cms-card">
              <div className="cms-card-head">
                <span>Top Citizens</span>
                <button className="cms-btn cms-btn-sm" onClick=${() => switchSection('shop', 'leaderboards')}>Rankings</button>
              </div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${leaders.slice(0, 5).map((u, idx) => html`
                  <div key=${u.id || u.username} style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderRadius: '5px', padding: '6px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style=${{ fontSize: '12px', color: 'var(--cms-muted)' }}>#${idx + 1}</strong>
                      <img src=${getAvatarUrl({ figure: u.figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" />
                      <span style=${{ fontWeight: 700, fontSize: '12px' }}>${u.username}</span>
                    </div>
                    <span style=${{ fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <${PxCoin} /> ${(u.credits || 0).toLocaleString()}
                    </span>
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
              <div className="cms-card-head"><span>${activeArticle?.title || 'Hotel News'}</span><span style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>Published by ${activeArticle?.author || 'Staff'}</span></div>
              <div className="cms-card-body" style=${{ lineHeight: 1.7, fontSize: '14px' }}>
                <p style=${{ fontWeight: 700, color: 'var(--cms-accent)' }}>${activeArticle?.summary}</p>
                <p>${activeArticle?.body}</p>
              </div>
            </div>
            <div className="cms-card">
              <div className="cms-card-head"><span>All Articles</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '7px' }}>
                ${news.map(n => html`
                  <button key=${n.id} className="cms-btn" style=${{ justifyContent: 'flex-start', textAlign: 'left' }} onClick=${() => setActiveArticle(n)}>
                    <span>[${n.tag}] ${n.title}</span>
                  </button>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'community' && subPage === 'photos' && html`
          <div className="cms-card">
            <div className="cms-card-head">
              <span>Community Camera Photos</span>
              <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${() => handleLaunchHotel()}>Take Photo in Hotel</button>
            </div>
            <div className="cms-card-body">
              ${photos.length === 0 ? html`
                <div style=${{ textAlign: 'center', padding: '30px', color: 'var(--cms-muted)', fontSize: '13px' }}>
                  No camera photos published yet. Enter a room and click the Camera icon on the bottom bar to publish one.
                </div>
              ` : html`
                <div className="grid-4">
                  ${photos.map(ph => html`
                    <div key=${ph.id} className="photo-card">
                      <img className="snap" src=${ph.image_data} alt=${ph.caption} />
                      <div style=${{ padding: '10px 12px' }}>
                        <div style=${{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>${ph.caption}</div>
                        <div style=${{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--cms-muted)' }}>
                          <img src=${getAvatarUrl({ figure: ph.author_figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" style=${{ width: '22px' }} />
                          <span><strong>${ph.author_name}</strong> · ${ph.room_name}</span>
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
              { day: 'Daily · Every 2 Hours', title: 'Falling Furni & Fridge Game', host: 'Event Team', prize: '1,500 Credits + FAN Badge', room: '00000000-0000-4000-8000-000000000003' },
              { day: 'Fridays · 9:00 PM MYT', title: 'Trade City Holo-Dice Tournament', host: 'Zack', prize: 'Fire Dragon Lamp + 100 Diamonds', room: '00000000-0000-4000-8000-000000000002' },
              { day: 'Saturdays · 8:00 PM MYT', title: 'Outfit of the Week (OOTW)', host: 'Maya', prize: 'Golden Habbo Trophy + Super VIP', room: '00000000-0000-4000-8000-000000000001' },
              { day: 'Sundays · 8:00 PM MYT', title: 'Room of the Week (SOTW)', host: 'Admin & Frank', prize: 'Black Dino Egg LTD + 5,000 Credits', room: '00000000-0000-4000-8000-000000000005' }
            ].map(ev => html`
              <div key=${ev.title} className="cms-card">
                <div className="cms-card-head"><span>${ev.day}</span></div>
                <div className="cms-card-body">
                  <h3 style=${{ margin: '0 0 8px', fontSize: '16px' }}>${ev.title}</h3>
                  <p style=${{ fontSize: '12px', color: 'var(--cms-muted)', margin: '0 0 12px' }}>Host: <strong>${ev.host}</strong><br/>Prize: <strong>${ev.prize}</strong></p>
                  <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => handleLaunchHotel(ev.room)}>Enter Event Room</button>
                </div>
              </div>
            `)}
          </div>
        `}

        ${section === 'community' && subPage === 'staff' && html`
          <div style=${{ display: 'grid', gap: '16px' }}>
            ${['Management', 'Administration', 'Moderation'].map(group => html`
              <div key=${group} className="cms-card">
                <div className="cms-card-head"><span>${group}</span></div>
                <div className="cms-card-body">
                  <div className="grid-3">
                    ${STAFF_DIRECTORY.filter(s => s.group === group).map(s => html`
                      <div key=${s.username} className="rare-card">
                        <img src=${getAvatarUrl({ figure: s.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'm' })} alt=${s.username} />
                        <div>
                          <div style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <strong style=${{ fontSize: '15px' }}>${s.username}</strong>
                            <span style=${{ width: '8px', height: '8px', borderRadius: '50%', background: s.online ? '#2ebd48' : '#64748b' }} />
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
              <span>Official Rare Values Index</span>
              <input className="cms-input" style=${{ width: '230px', padding: '6px 10px' }} placeholder="Filter rares..." value=${rareSearch} onChange=${e => setRareSearch(e.target.value)} />
            </div>
            <div className="cms-card-body">
              <div className="grid-3">
                ${rares.filter(r => r.name.toLowerCase().includes(rareSearch.toLowerCase())).map(r => html`
                  <div key=${r.furni_key} className="rare-card">
                    <div className="rare-thumb">
                      <img src=${getFurniRenderUrl(r.furni_key, { direction: 2, state: 1, size: 64 })} alt=${r.name} style=${{ maxHeight: '58px' }} />
                    </div>
                    <div style=${{ flex: 1 }}>
                      <div style=${{ fontSize: '10px', fontWeight: 800, color: r.rarity === 'LTD' ? '#e11d48' : 'var(--cms-accent)', textTransform: 'uppercase' }}>${r.rarity}</div>
                      <div style=${{ fontWeight: 800, fontSize: '14px', margin: '2px 0 4px' }}>${r.name}</div>
                      <div style=${{ fontSize: '12px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <${PxCoin} /> ${(r.credits_value || 0).toLocaleString()}c
                        <span style=${{ color: 'var(--cms-muted)', fontWeight: 600 }}> (${((r.credits_value || 150) / 150).toFixed(1)} CS)</span>
                      </div>
                      <div style=${{ fontSize: '11px', fontWeight: 800, marginTop: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <${PxDiamond} /> ${r.diamonds_value} · ${r.trend === 'up' ? 'Rising' : r.trend === 'down' ? 'Falling' : 'Stable'}
                      </div>
                    </div>
                  </div>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'shop' && subPage === 'leaderboards' && html`
          ${leaders.length > 0 && html`
            <div className="grid-3" style=${{ marginBottom: '16px' }}>
              ${leaders.slice(0, 3).map((u, i) => html`
                <div key=${u.id} className="cms-card" style=${{ textAlign: 'center', borderColor: i === 0 ? '#ebad1c' : 'var(--cms-border)' }}>
                  <div className="cms-card-body">
                    <div style=${{ fontWeight: 900, fontSize: '11px', color: i === 0 ? '#ebad1c' : 'var(--cms-muted)' }}>RANK #${i + 1}</div>
                    <img src=${getAvatarUrl({ figure: u.figure || DEFAULT_FIGURE, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'l' })} alt=${u.username} />
                    <div style=${{ fontWeight: 800, fontSize: '16px' }}>${u.username}</div>
                    <div style=${{ fontSize: '11px', color: 'var(--cms-muted)', marginBottom: '6px' }}>${u.rank}</div>
                    <div style=${{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}><${PxCoin} /> ${(u.credits || 0).toLocaleString()}</div>
                  </div>
                </div>
              `)}
            </div>
          `}
          <div className="grid-3">
            ${[
              { title: 'Top Credits', field: 'credits', icon: html`<${PxCoin} />` },
              { title: 'Top Diamonds', field: 'diamonds', icon: html`<${PxDiamond} />` },
              { title: 'Top Duckets', field: 'duckets', icon: html`<${PxDucket} />` }
            ].map(board => {
              const sorted = [...leaders].sort((a, b) => (b[board.field] || 0) - (a[board.field] || 0));
              return html`
                <div key=${board.title} className="cms-card">
                  <div className="cms-card-head"><span>${board.title}</span></div>
                  <div className="cms-card-body" style=${{ display: 'grid', gap: '7px' }}>
                    ${sorted.slice(0, 8).map((u, idx) => html`
                      <div key=${u.id || u.username} style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--cms-card)', padding: '6px 10px', borderRadius: '5px' }}>
                        <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style=${{ width: '22px', color: 'var(--cms-muted)', fontSize: '12px' }}>#${idx + 1}</strong>
                          <img src=${getAvatarUrl({ figure: u.figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" />
                          <div>
                            <div style=${{ fontWeight: 700, fontSize: '12px' }}>${u.username}</div>
                            <div style=${{ fontSize: '10px', color: 'var(--cms-muted)' }}>${u.rank}</div>
                          </div>
                        </div>
                        <strong style=${{ fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>${board.icon} ${(u[board.field] || 0).toLocaleString()}</strong>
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
              <div className="cms-card-head"><span>Super VIP Membership</span><span>100 Diamonds</span></div>
              <div className="cms-card-body" style=${{ lineHeight: 1.7, fontSize: '13px' }}>
                <p style=${{ marginTop: 0 }}>Super VIP unlocks exclusive Arcturus Morningstar commands, badges, and double 15-minute paydays:</p>
                <ul>
                  <li><strong>2x Double Hotel Payday</strong> (600 Credits, 400 Duckets, 20 Diamonds every 15m)</li>
                  <li><strong>Z64 Super VIP Crown</strong> and <strong>Gold HC2</strong> badges + 5,000 Bonus Credits</li>
                  <li>Commands: <code>:alleyesonme</code>, <code>:faceless</code>, <code>:superfastwalk</code>, <code>:superpull</code>, <code>:superpush</code>, <code>:mimic</code>, <code>:ha</code></li>
                  <li>Exclusive Chat Bubble Styles (<code>:bubble 4-6</code>)</li>
                </ul>
                <button className="cms-btn cms-btn-gold" onClick=${async () => {
                  try {
                    if (!profile) hotelService.loginAsGuest();
                    await hotelService.upgradeSuperVIP();
                    sound.credits();
                    onToast?.('Super VIP activated.');
                  } catch (err) { onToast?.(err.message); }
                }}>Activate Super VIP (100 Diamonds)</button>
              </div>
            </div>

            <div className="cms-card">
              <div className="cms-card-head"><span>VIP &amp; Staff Command List</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '6px', maxHeight: '350px', overflowY: 'auto' }}>
                ${HOTEL_COMMANDS.filter(c => c.tier !== 'All').map(c => html`
                  <div key=${c.cmd} style=${{ background: 'var(--cms-card)', padding: '7px 10px', borderRadius: '5px', fontSize: '12px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <div><code style=${{ fontWeight: 800 }}>${c.cmd}</code> — ${c.desc}</div>
                    <strong style=${{ whiteSpace: 'nowrap', color: 'var(--cms-accent)' }}>${c.tier}</strong>
                  </div>
                `)}
              </div>
            </div>
          </div>
        `}

        ${section === 'shop' && subPage === 'store' && html`
          <div className="grid-3">
            ${[
              { name: 'Starter Peace Grant', cr: 10000, dk: 2500, dm: 100 },
              { name: 'Trade City High-Roller Pack', cr: 50000, dk: 8000, dm: 350 },
              { name: 'Architect Builder Vault', cr: 120000, dk: 15000, dm: 800 }
            ].map(pkg => html`
              <div key=${pkg.name} className="cms-card">
                <div className="cms-card-head"><span>${pkg.name}</span></div>
                <div className="cms-card-body">
                  <div style=${{ fontSize: '13px', lineHeight: 1.9, marginBottom: '14px' }}>
                    <div><${PxCoin} /> <strong>+${pkg.cr.toLocaleString()}</strong> Credits</div>
                    <div><${PxDucket} /> <strong>+${pkg.dk.toLocaleString()}</strong> Duckets</div>
                    <div><${PxDiamond} /> <strong>+${pkg.dm}</strong> Diamonds</div>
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
                    onToast?.(`Added ${pkg.name} to your Purse.`);
                  }}>Claim Package</button>
                </div>
              </div>
            `)}
          </div>
        `}

        <!-- ======================= 4. HELP & RULES ======================= -->
        ${section === 'help' && subPage === 'tickets' && html`
          <div className="grid-2">
            <div className="cms-card">
              <div className="cms-card-head"><span>Submit a Support Ticket</span></div>
              <div className="cms-card-body">
                <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  await hotelService.submitTicket(ticket);
                  setTicket({ category: 'General Support', subject: '', message: '' });
                  onToast?.('Support ticket sent to Housekeeping.');
                }}>
                  <select className="cms-input" value=${ticket.category} onChange=${e => setTicket({ ...ticket, category: e.target.value })}>
                    <option>General Support</option>
                    <option>Trade / Scam Report</option>
                    <option>Bug Report</option>
                    <option>Ban Appeal</option>
                  </select>
                  <input className="cms-input" placeholder="Subject" required value=${ticket.subject} onChange=${e => setTicket({ ...ticket, subject: e.target.value })} />
                  <textarea className="cms-input" rows=${4} placeholder="Explain your issue..." required value=${ticket.message} onChange=${e => setTicket({ ...ticket, message: e.target.value })} />
                  <button className="cms-btn cms-btn-blue" type="submit">Submit Ticket</button>
                </form>
              </div>
            </div>
            <div className="cms-card">
              <div className="cms-card-head"><span>Staff Help Desk Room</span></div>
              <div className="cms-card-body" style=${{ fontSize: '13px', lineHeight: 1.6 }}>
                <p style=${{ marginTop: 0 }}>Speak directly with on-duty Moderators inside the official Staff Help Desk lounge.</p>
                <button className="cms-btn cms-btn-green" onClick=${() => handleLaunchHotel('00000000-0000-4000-8000-000000000004')}>
                  Enter Staff Help Desk
                </button>
              </div>
            </div>
          </div>
        `}

        ${section === 'help' && subPage === 'rules' && html`
          <div className="cms-card">
            <div className="cms-card-head"><span>The Peace Way — Official Hotel Rules</span></div>
            <div className="cms-card-body" style=${{ lineHeight: 1.75, fontSize: '13px' }}>
              <ol>
                <li><strong>Respect Fellow Citizens:</strong> Harassment, hate speech, or disruptive flooding leads to an account mute or ban.</li>
                <li><strong>Fair Trading &amp; Casino Rules:</strong> Check official Rare Values before trading. Scamming during trades or dice games results in an account ban.</li>
                <li><strong>Account Safety:</strong> Never share your password with anyone.</li>
                <li><strong>No Exploiting:</strong> Report room or Wired bugs via Help Center tickets.</li>
              </ol>
            </div>
          </div>
        `}
      </main>
    </div>
  `;
}
