// ============================================================================
// Arch Hotel — Staff Housekeeping Admin Panel (AtomHK / Cosmic HK Style)
// Live Hotel Administration backed by Supabase Postgres & Arcturus Tables:
// Dashboard & RCON · Users & Ranks · Bans Jail · News Publisher ·
// Rare Values Manager · Rooms Moderation · Support Tickets & Command Audit Logs
// ============================================================================

import React, { useEffect, useState } from 'react';
import htm from 'htm';
import { ARCTURUS_RANKS, FURNI_CATALOG, HABBO_BADGES, EMULATOR_META } from '../config/hotelData.js';
import { getAvatarUrl, getBadgeUrl, getFurniRenderUrl } from '../services/imager.js';
import { sound } from '../services/sound.js';
import { hotelService } from '../services/supabaseService.js';

const html = htm.bind(React.createElement);

export function Housekeeping({ profile, onClose, onEnterHotel, onToast }) {
  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState({ users: 0, rooms: 0, furni: 0, bans: 0, openTickets: 0, uptimeMinutes: 1 });
  const [rconAlert, setRconAlert] = useState('');

  // Users
  const [userSearch, setUserSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [badgeGrantCode, setBadgeGrantCode] = useState('FAN');
  const [banReason, setBanReason] = useState('Violation of The Peace Way');

  // Bans
  const [bans, setBans] = useState([]);

  // News
  const [news, setNews] = useState([]);
  const [newsDraft, setNewsDraft] = useState({ title: '', summary: '', body: '', tag: 'News', author: profile?.username || 'Admin', accent: '#2c9ad6' });

  // Rare Values
  const [rares, setRares] = useState([]);
  const [rareDraft, setRareDraft] = useState({ furni_key: 'throne', name: 'Classic Habbo Throne', credits_value: 4500, diamonds_value: 180, rarity: 'Ultra Rare', trend: 'up' });

  // Rooms
  const [rooms, setRooms] = useState([]);

  // Tickets, Logs & Emulator Settings
  const [tickets, setTickets] = useState([]);
  const [cmdLogs, setCmdLogs] = useState([]);
  const [emuSettings, setEmuSettings] = useState([]);

  useEffect(() => {
    refreshTab(tab);
  }, [tab]);

  async function refreshTab(active = tab) {
    if (active === 'dashboard') {
      const [st, logs] = await Promise.all([hotelService.hkGetDashboardStats(), hotelService.hkGetCommandLogs()]);
      setStats(st);
      setCmdLogs(logs.slice(0, 10));
    } else if (active === 'users') {
      setUsers(await hotelService.hkGetUsers(userSearch));
    } else if (active === 'bans') {
      setBans(await hotelService.hkGetBans());
    } else if (active === 'news') {
      setNews(await hotelService.getNews());
    } else if (active === 'rares') {
      setRares(await hotelService.getRareValues());
    } else if (active === 'rooms') {
      setRooms(await hotelService.getRooms());
    } else if (active === 'tickets') {
      const [tk, lg, es] = await Promise.all([
        hotelService.hkGetTickets(),
        hotelService.hkGetCommandLogs(),
        hotelService.hkGetEmulatorSettings()
      ]);
      setTickets(tk);
      setCmdLogs(lg);
      setEmuSettings(es);
    }
  }

  if (!hotelService.isStaff(profile)) {
    return html`
      <div className="turbo-cms" style=${{ display: 'grid', placeItems: 'center', padding: '40px' }}>
        <div className="cms-card" style=${{ maxWidth: '460px', textAlign: 'center' }}>
          <div className="cms-card-head"><span>🛡️ Access Restricted — Staff Housekeeping</span></div>
          <div className="cms-card-body">
            <p>You must be signed in as a Hotel Staff member (Rank 4+) to access Arcturus Morningstar Housekeeping.</p>
            <p style=${{ fontSize: '12px', color: 'var(--cms-muted)' }}>Sign in with Staff account: <code>Admin</code> / <code>ArchStaff2026!</code></p>
            <button className="cms-btn cms-btn-blue" onClick=${onClose}>← Return to Website</button>
          </div>
        </div>
      </div>
    `;
  }

  return html`
    <div className="turbo-cms">
      <!-- HOUSEKEEPING TOP HEADER -->
      <header style=${{ background: 'linear-gradient(90deg, #111827 0%, #1e293b 60%, #7f1d1d 100%)', borderBottom: '3px solid #ef4444', padding: '14px 24px' }}>
        <div style=${{ maxWidth: '1220px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style=${{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style=${{ background: '#ef4444', color: '#fff', fontWeight: 900, padding: '7px 12px', borderRadius: '7px', border: '2px solid #000' }}>HK</div>
            <div>
              <div style=${{ fontWeight: 900, fontSize: '19px', color: '#fff' }}>Arch Hotel V7 — Staff Housekeeping</div>
              <div style=${{ fontSize: '11px', color: '#fca5a5', fontWeight: 700 }}>${EMULATOR_META.name} ${EMULATOR_META.version} · Logged in as ${profile.username} (${profile.rank})</div>
            </div>
          </div>
          <div style=${{ display: 'flex', gap: '8px' }}>
            <button className="cms-btn cms-btn-sm" onClick=${onClose}>🌐 Back to CMS</button>
            <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => onEnterHotel()}>🏨 Enter Hotel Client</button>
          </div>
        </div>
      </header>

      <!-- HOUSEKEEPING LAYOUT -->
      <div style=${{ maxWidth: '1220px', margin: '20px auto 50px', padding: '0 24px', display: 'grid', gridTemplateColumns: '220px 1fr', gap: '18px' }}>

        <!-- SIDEBAR -->
        <aside className="cms-card" style=${{ alignSelf: 'start' }}>
          <div className="cms-card-head"><span>Management Menu</span></div>
          <div style=${{ padding: '8px', display: 'grid', gap: '4px' }}>
            ${[
              ['dashboard', '📊 Dashboard & RCON'],
              ['users', '👥 Citizens & Ranks'],
              ['bans', '🔨 Bans & Pardons'],
              ['news', '📰 News & Campaigns'],
              ['rares', '💎 Rare Values Editor'],
              ['rooms', '🏨 Room Moderation'],
              ['tickets', '🎫 Tickets, Logs & Emu']
            ].map(([id, label]) => html`
              <button
                key=${id}
                className="cms-btn"
                style=${{
                  justifyContent: 'flex-start',
                  background: tab === id ? 'linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)' : 'transparent',
                  borderColor: tab === id ? '#000' : 'transparent',
                  boxShadow: tab === id ? undefined : 'none'
                }}
                onClick=${() => setTab(id)}
              >${label}</button>
            `)}
          </div>
        </aside>

        <!-- MAIN HK PANEL -->
        <section style=${{ display: 'grid', gap: '16px', alignContent: 'start' }}>

          <!-- 1. DASHBOARD & RCON -->
          ${tab === 'dashboard' && html`
            <div className="grid-3">
              ${[
                ['Registered Citizens', stats.users, '#38bdf8'],
                ['Hotel Rooms', stats.rooms, '#4ade80'],
                ['Placed Furniture', stats.furni, '#facc15'],
                ['Active Account Bans', stats.bans, '#f87171'],
                ['Open Help Tickets', stats.openTickets, '#c084fc'],
                ['Morningstar Uptime', `${stats.uptimeMinutes} mins`, '#34d399']
              ].map(([lbl, val, col]) => html`
                <div key=${lbl} className="cms-card">
                  <div className="cms-card-body">
                    <div style=${{ fontSize: '11px', color: 'var(--cms-muted)', fontWeight: 800, textTransform: 'uppercase' }}>${lbl}</div>
                    <div style=${{ fontSize: '26px', fontWeight: 900, color: col, marginTop: '4px' }}>${val}</div>
                  </div>
                </div>
              `)}
            </div>

            <div className="grid-2">
              <div className="cms-card">
                <div className="cms-card-head"><span>📣 RCON Remote Hotel Alert (:ha)</span><span style=${{ color: '#4ade80', fontSize: '11px' }}>● RCON ONLINE</span></div>
                <div className="cms-card-body">
                  <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${(e) => {
                    e.preventDefault();
                    if (!rconAlert.trim()) return;
                    hotelService.sendHotelAlert(profile.username, rconAlert.trim());
                    setRconAlert('');
                    onToast?.('📣 RCON Hotel Alert broadcast to all active clients!');
                  }}>
                    <input className="cms-input" placeholder="Broadcast an official Frank popup message across the hotel…" value=${rconAlert} onChange=${e => setRconAlert(e.target.value)} />
                    <div style=${{ display: 'flex', gap: '8px' }}>
                      <button className="cms-btn cms-btn-blue" type="submit">Send Hotel Alert</button>
                      <button className="cms-btn cms-btn-gold" type="button" onClick=${async () => {
                        const res = await hotelService.claimPayday();
                        sound.credits();
                        onToast?.(`💰 Triggered Staff Payday (+${res?.addCr || 600}c)!`);
                      }}>Trigger Bonus Payday</button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-head"><span>📜 Recent Staff Command Audit</span></div>
                <div className="cms-card-body" style=${{ display: 'grid', gap: '6px', maxHeight: '190px', overflowY: 'auto', fontSize: '12px' }}>
                  ${cmdLogs.length === 0
                    ? html`<div style=${{ color: 'var(--cms-muted)' }}>No commands logged yet.</div>`
                    : cmdLogs.map(l => html`
                        <div key=${l.id} style=${{ background: 'var(--cms-card)', padding: '6px 10px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}>
                          <span><strong>${l.username}</strong> → <code style=${{ color: '#facc15' }}>${l.command}</code> ${l.params}</span>
                          <span style=${{ color: 'var(--cms-muted)', fontSize: '10px' }}>${new Date(l.created_at).toLocaleTimeString()}</span>
                        </div>
                      `)}
                </div>
              </div>
            </div>
          `}

          <!-- 2. CITIZENS & RANKS -->
          ${tab === 'users' && html`
            <div className="cms-card">
              <div className="cms-card-head">
                <span>👥 Citizen Accounts & Arcturus Rank Permissions</span>
                <form style=${{ display: 'flex', gap: '6px' }} onSubmit=${async (e) => { e.preventDefault(); setUsers(await hotelService.hkGetUsers(userSearch)); }}>
                  <input className="cms-input" style=${{ width: '210px', padding: '6px 10px' }} placeholder="Search username…" value=${userSearch} onChange=${e => setUserSearch(e.target.value)} />
                  <button className="cms-btn cms-btn-blue cms-btn-sm" type="submit">Search</button>
                </form>
              </div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${users.map(u => html`
                  <div key=${u.id} style=${{ background: 'var(--cms-card)', border: '1px solid var(--cms-border)', borderRadius: '8px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style=${{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img src=${getAvatarUrl({ figure: u.figure, direction: 2, size: 's' })} alt="" />
                      <div>
                        <div style=${{ fontWeight: 900, fontSize: '14px' }}>${u.username} <span style=${{ color: '#facc15', fontSize: '11px' }}>[Rank ${u.rank_id || 2}: ${u.rank}]</span></div>
                        <div style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>${u.email || 'no-email'} · 🪙 ${(u.credits || 0).toLocaleString()}c · 🦆 ${(u.duckets || 0).toLocaleString()} · 💎 ${u.diamonds || 0}</div>
                      </div>
                    </div>
                    <div style=${{ display: 'flex', gap: '6px' }}>
                      <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${() => setEditUser({ ...u })}>Edit Citizen</button>
                      ${u.username !== 'Admin' && html`
                        <button className="cms-btn cms-btn-sm" style=${{ background: '#b91c1c' }} onClick=${async () => {
                          await hotelService.hkBanUser({ userId: u.id, username: u.username, reason: banReason });
                          onToast?.(`🔨 Banned ${u.username}.`);
                        }}>Ban</button>
                      `}
                    </div>
                  </div>
                `)}
              </div>
            </div>

            ${editUser && html`
              <div className="cms-card">
                <div className="cms-card-head">
                  <span>✏️ Editing Citizen: ${editUser.username}</span>
                  <button className="cms-btn cms-btn-sm" onClick=${() => setEditUser(null)}>Close</button>
                </div>
                <div className="cms-card-body" style=${{ display: 'grid', gap: '10px' }}>
                  <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Username
                      <input className="cms-input" value=${editUser.username} onChange=${e => setEditUser({ ...editUser, username: e.target.value })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Arcturus Rank
                      <select className="cms-input" value=${editUser.rank_id || 2} onChange=${e => setEditUser({ ...editUser, rank_id: Number(e.target.value) })}>
                        ${ARCTURUS_RANKS.map(r => html`<option key=${r.id} value=${r.id}>Rank ${r.id} — ${r.name}</option>`)}
                      </select>
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Credits
                      <input className="cms-input" type="number" value=${editUser.credits || 0} onChange=${e => setEditUser({ ...editUser, credits: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Duckets
                      <input className="cms-input" type="number" value=${editUser.duckets || 0} onChange=${e => setEditUser({ ...editUser, duckets: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Diamonds
                      <input className="cms-input" type="number" value=${editUser.diamonds || 0} onChange=${e => setEditUser({ ...editUser, diamonds: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 700 }}>Motto
                      <input className="cms-input" value=${editUser.motto || ''} onChange=${e => setEditUser({ ...editUser, motto: e.target.value })} />
                    </label>
                  </div>
                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style=${{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select className="cms-input" style=${{ width: '170px' }} value=${badgeGrantCode} onChange=${e => setBadgeGrantCode(e.target.value)}>
                        ${HABBO_BADGES.map(b => html`<option key=${b.code} value=${b.code}>${b.code} — ${b.title}</option>`)}
                      </select>
                      <button className="cms-btn cms-btn-gold cms-btn-sm" type="button" onClick=${async () => {
                        await hotelService.modGiveBadge(editUser.username, badgeGrantCode);
                        onToast?.(`🛡️ Granted badge ${badgeGrantCode} to ${editUser.username}!`);
                      }}>+ Grant Badge</button>
                    </div>
                    <button className="cms-btn cms-btn-green" onClick=${async () => {
                      try {
                        await hotelService.hkUpdateUser(editUser.id, {
                          username: editUser.username,
                          motto: editUser.motto,
                          rank_id: editUser.rank_id,
                          credits: editUser.credits,
                          duckets: editUser.duckets,
                          diamonds: editUser.diamonds
                        });
                        onToast?.(`✓ Saved changes to ${editUser.username}!`);
                        setEditUser(null);
                        refreshTab('users');
                      } catch (err) { onToast?.(err.message); }
                    }}>Save Citizen Changes</button>
                  </div>
                </div>
              </div>
            `}
          `}

          <!-- 3. BANS & PARDONS -->
          ${tab === 'bans' && html`
            <div className="cms-card">
              <div className="cms-card-head"><span>🔨 Active Arcturus Account Bans (${bans.length})</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${bans.length === 0
                  ? html`<div style=${{ color: 'var(--cms-muted)', fontSize: '13px' }}>No active bans — the hotel is peaceful!</div>`
                  : bans.map(b => html`
                      <div key=${b.id} style=${{ background: 'var(--cms-card)', padding: '10px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>${b.username}</strong> — <span style=${{ color: '#fca5a5' }}>"${b.ban_reason}"</span>
                          <div style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>Banned by ${b.staff_name} · Expires ${new Date(b.ban_expire).toLocaleString()}</div>
                        </div>
                        <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${async () => {
                          await hotelService.hkUnban(b.id);
                          onToast?.(`Pardoned ${b.username}.`);
                          refreshTab('bans');
                        }}>Unban / Pardon</button>
                      </div>
                    `)}
              </div>
            </div>
          `}

          <!-- 4. NEWS & CAMPAIGNS -->
          ${tab === 'news' && html`
            <div className="grid-2">
              <div className="cms-card">
                <div className="cms-card-head"><span>✍️ Publish Hotel News / OOTW / SOTW</span></div>
                <div className="cms-card-body">
                  <form style=${{ display: 'grid', gap: '9px' }} onSubmit=${async (e) => {
                    e.preventDefault();
                    await hotelService.hkSaveNews(newsDraft);
                    setNewsDraft({ title: '', summary: '', body: '', tag: 'News', author: profile.username, accent: '#2c9ad6' });
                    onToast?.('📰 Article published to front page!');
                    refreshTab('news');
                  }}>
                    <input className="cms-input" placeholder="Headline Title" required value=${newsDraft.title} onChange=${e => setNewsDraft({ ...newsDraft, title: e.target.value })} />
                    <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <select className="cms-input" value=${newsDraft.tag} onChange=${e => setNewsDraft({ ...newsDraft, tag: e.target.value })}>
                        <option>News</option>
                        <option>Competition</option>
                        <option>Event</option>
                        <option>Rares</option>
                        <option>Update</option>
                      </select>
                      <input type="color" value=${newsDraft.accent} onChange=${e => setNewsDraft({ ...newsDraft, accent: e.target.value })} style=${{ width: '100%', height: '38px' }} />
                    </div>
                    <input className="cms-input" placeholder="Short summary card text" required value=${newsDraft.summary} onChange=${e => setNewsDraft({ ...newsDraft, summary: e.target.value })} />
                    <textarea className="cms-input" rows=${5} placeholder="Full article content…" required value=${newsDraft.body} onChange=${e => setNewsDraft({ ...newsDraft, body: e.target.value })} />
                    <button className="cms-btn cms-btn-green" type="submit">Publish Article</button>
                  </form>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-head"><span>Published Articles (${news.length})</span></div>
                <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                  ${news.map(n => html`
                    <div key=${n.id} style=${{ background: 'var(--cms-card)', padding: '10px 12px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <div style=${{ fontSize: '10px', fontWeight: 900, color: n.accent }}>${n.tag}</div>
                        <div style=${{ fontWeight: 800, fontSize: '13px' }}>${n.title}</div>
                      </div>
                      <button className="cms-btn cms-btn-sm" style=${{ background: '#b91c1c' }} onClick=${async () => {
                        await hotelService.hkDeleteNews(n.id);
                        refreshTab('news');
                      }}>Delete</button>
                    </div>
                  `)}
                </div>
              </div>
            </div>
          `}

          <!-- 5. RARE VALUES MANAGER -->
          ${tab === 'rares' && html`
            <div className="cms-card">
              <div className="cms-card-head"><span>💎 Add or Update Official Rare Value</span></div>
              <div className="cms-card-body">
                <form style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', alignItems: 'end' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  await hotelService.hkSaveRare(rareDraft);
                  onToast?.(`📈 Updated Rare Value for ${rareDraft.name}!`);
                  refreshTab('rares');
                }}>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Furni Classname
                    <select className="cms-input" value=${rareDraft.furni_key} onChange=${e => {
                      const f = FURNI_CATALOG.find(x => x.key === e.target.value);
                      setRareDraft({ ...rareDraft, furni_key: e.target.value, name: f?.name || rareDraft.name });
                    }}>
                      ${FURNI_CATALOG.map(f => html`<option key=${f.key} value=${f.key}>${f.name} (${f.key})</option>`)}
                    </select>
                  </label>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Display Name
                    <input className="cms-input" value=${rareDraft.name} onChange=${e => setRareDraft({ ...rareDraft, name: e.target.value })} />
                  </label>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Credits Value
                    <input className="cms-input" type="number" value=${rareDraft.credits_value} onChange=${e => setRareDraft({ ...rareDraft, credits_value: Number(e.target.value) })} />
                  </label>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Diamonds Value
                    <input className="cms-input" type="number" value=${rareDraft.diamonds_value} onChange=${e => setRareDraft({ ...rareDraft, diamonds_value: Number(e.target.value) })} />
                  </label>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Rarity Tier
                    <select className="cms-input" value=${rareDraft.rarity} onChange=${e => setRareDraft({ ...rareDraft, rarity: e.target.value })}>
                      <option>Rare</option><option>Super Rare</option><option>Ultra Rare</option><option>LTD</option><option>Club</option>
                    </select>
                  </label>
                  <label style=${{ fontSize: '11px', fontWeight: 700 }}>Trend
                    <select className="cms-input" value=${rareDraft.trend} onChange=${e => setRareDraft({ ...rareDraft, trend: e.target.value })}>
                      <option value="up">▲ Rising</option><option value="stable">● Stable</option><option value="down">▼ Falling</option>
                    </select>
                  </label>
                  <button className="cms-btn cms-btn-green" type="submit">Save Value</button>
                </form>
              </div>
            </div>

            <div className="grid-3">
              ${rares.map(r => html`
                <div key=${r.id || r.furni_key} className="rare-card">
                  <div className="rare-thumb"><img src=${getFurniRenderUrl(r.furni_key, { direction: 2, state: 1, size: 64 })} alt="" style=${{ maxHeight: '56px' }} /></div>
                  <div style=${{ flex: 1 }}>
                    <div style=${{ fontWeight: 800, fontSize: '13px' }}>${r.name}</div>
                    <div style=${{ fontSize: '12px', color: '#facc15' }}>${(r.credits_value || 0).toLocaleString()}c · 💎 ${r.diamonds_value}</div>
                    <div style=${{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${() => setRareDraft({ furni_key: r.furni_key, name: r.name, credits_value: r.credits_value, diamonds_value: r.diamonds_value, rarity: r.rarity, trend: r.trend })}>Edit</button>
                      <button className="cms-btn cms-btn-sm" style=${{ background: '#b91c1c' }} onClick=${async () => { await hotelService.hkDeleteRare(r.id); refreshTab('rares'); }}>×</button>
                    </div>
                  </div>
                </div>
              `)}
            </div>
          `}

          <!-- 6. ROOM MODERATION -->
          ${tab === 'rooms' && html`
            <div className="cms-card">
              <div className="cms-card-head"><span>🏨 All Hotel Rooms (${rooms.length})</span></div>
              <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                ${rooms.map(r => html`
                  <div key=${r.id} style=${{ background: 'var(--cms-card)', padding: '10px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div>
                      <strong>${r.name}</strong> <span style=${{ fontSize: '11px', color: '#38bdf8' }}>[${r.category}]</span>
                      <div style=${{ fontSize: '11px', color: 'var(--cms-muted)' }}>Owner: ${r.owner_name} · Model: ${r.model_name} · Public: ${r.is_public ? 'Yes' : 'No'} · ♥ ${r.likes || 0}</div>
                    </div>
                    <div style=${{ display: 'flex', gap: '6px' }}>
                      <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${() => onEnterHotel(r.id)}>Inspect</button>
                      <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${async () => {
                        await hotelService.hkUpdateRoom(r.id, { is_public: !r.is_public });
                        refreshTab('rooms');
                      }}>${r.is_public ? 'Unfeature' : 'Make Public'}</button>
                      ${!r.is_public && html`
                        <button className="cms-btn cms-btn-sm" style=${{ background: '#b91c1c' }} onClick=${async () => {
                          await hotelService.hkDeleteRoom(r.id);
                          refreshTab('rooms');
                        }}>Delete</button>
                      `}
                    </div>
                  </div>
                `)}
              </div>
            </div>
          `}

          <!-- 7. SUPPORT TICKETS & EMULATOR SETTINGS -->
          ${tab === 'tickets' && html`
            <div className="grid-2">
              <div className="cms-card">
                <div className="cms-card-head"><span>🎫 Help Center Tickets (${tickets.length})</span></div>
                <div className="cms-card-body" style=${{ display: 'grid', gap: '8px' }}>
                  ${tickets.length === 0
                    ? html`<div style=${{ color: 'var(--cms-muted)', fontSize: '13px' }}>No support tickets waiting.</div>`
                    : tickets.map(t => html`
                        <div key=${t.id} style=${{ background: 'var(--cms-card)', padding: '10px 12px', borderRadius: '8px' }}>
                          <div style=${{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                            <strong>[${t.category}] ${t.subject}</strong>
                            <span style=${{ color: t.status === 'open' ? '#facc15' : '#4ade80', fontWeight: 800 }}>${t.status.toUpperCase()}</span>
                          </div>
                          <p style=${{ fontSize: '12px', color: 'var(--cms-muted)', margin: '6px 0' }}>${t.message}</p>
                          <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                            <span>From: <strong>${t.author_name}</strong></span>
                            ${t.status === 'open' && html`
                              <button className="cms-btn cms-btn-green cms-btn-sm" onClick=${async () => {
                                await hotelService.hkUpdateTicketStatus(t.id, 'resolved');
                                refreshTab('tickets');
                              }}>Mark Resolved</button>
                            `}
                          </div>
                        </div>
                      `)}
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-head"><span>⚙️ Arcturus emulator_settings</span></div>
                <div className="cms-card-body" style=${{ display: 'grid', gap: '7px' }}>
                  ${emuSettings.map((s, idx) => html`
                    <div key=${s.key} style=${{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <code style=${{ fontSize: '11px', width: '190px', color: '#38bdf8', flexShrink: 0 }}>${s.key}</code>
                      <input className="cms-input" style=${{ padding: '5px 8px', fontSize: '12px' }} value=${s.value} onChange=${e => {
                        const copy = [...emuSettings];
                        copy[idx] = { ...s, value: e.target.value };
                        setEmuSettings(copy);
                      }} />
                      <button className="cms-btn cms-btn-blue cms-btn-sm" onClick=${async () => {
                        await hotelService.hkSaveEmulatorSetting(s.key, emuSettings[idx].value);
                        onToast?.(`Saved ${s.key}!`);
                      }}>Save</button>
                    </div>
                  `)}
                </div>
              </div>
            </div>
          `}
        </section>
      </div>
    </div>
  `;
}
