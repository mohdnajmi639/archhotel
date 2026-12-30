// ============================================================================
// Arch Hotel — AtomHK / Filament Enterprise Staff Housekeeping Panel
// Clean Bootstrap 5 / Filament Slate Back-Office — Zero Emojis, 100% Live
// Realtime Sync across Users, Bans, Wordfilter, Chatlogs, Commandlogs,
// Rooms, Rare Values, News Articles, Support Tickets & emulator_settings!
// ============================================================================

import React, { useEffect, useState } from 'react';
import htm from 'htm';
import { ARCTURUS_RANKS, EMULATOR_META, FURNI_CATALOG, HABBO_BADGES } from '../config/hotelData.js';
import { getAvatarUrl, getBadgeUrl, getFurniIconUrl } from '../services/imager.js';
import { sound } from '../services/sound.js';
import { hotelService } from '../services/supabaseService.js';
import { UiIcon } from '../ui/HabboIcons.js';

const html = htm.bind(React.createElement);

const HK_NAV = [
  { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard & RCON', icon: 'chart' }] },
  {
    group: 'Moderation',
    items: [
      { id: 'users', label: 'Users & Permissions', icon: 'users' },
      { id: 'bans', label: 'Account Bans', icon: 'ban' },
      { id: 'wordfilter', label: 'Wordfilter', icon: 'filter' },
      { id: 'logs', label: 'Chat & Command Logs', icon: 'terminal' }
    ]
  },
  {
    group: 'Hotel & Economy',
    items: [
      { id: 'rooms', label: 'Room Management', icon: 'home' },
      { id: 'rares', label: 'Rare Values', icon: 'store' }
    ]
  },
  {
    group: 'Website & System',
    items: [
      { id: 'news', label: 'News Articles', icon: 'news' },
      { id: 'tickets', label: 'Support Tickets', icon: 'help' },
      { id: 'emulator', label: 'Emulator Settings', icon: 'settings' }
    ]
  }
];

export function Housekeeping({ profile, onClose, onEnterHotel, onToast }) {
  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState({ users: 0, rooms: 0, furni: 0, bans: 0, openTickets: 0, chats: 0, uptimeMinutes: 1 });
  const [rconAlert, setRconAlert] = useState('');

  const [userSearch, setUserSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [badgeGrantCode, setBadgeGrantCode] = useState('FAN');

  const [bans, setBans] = useState([]);
  const [words, setWords] = useState([]);
  const [newWord, setNewWord] = useState({ word: '', replacement: 'bobba' });

  const [cmdLogs, setCmdLogs] = useState([]);
  const [chatLogs, setChatLogs] = useState([]);

  const [rooms, setRooms] = useState([]);
  const [rares, setRares] = useState([]);
  const [rareDraft, setRareDraft] = useState({ furni_key: 'throne', name: 'Classic Habbo Throne', credits_value: 4500, diamonds_value: 180, rarity: 'Ultra Rare', trend: 'up' });

  const [news, setNews] = useState([]);
  const [newsDraft, setNewsDraft] = useState({ title: '', summary: '', body: '', tag: 'News', author: profile?.username || 'Admin', accent: '#2563eb' });

  const [tickets, setTickets] = useState([]);
  const [emuSettings, setEmuSettings] = useState([]);

  useEffect(() => {
    refreshTab(tab);
    // Live Realtime updates whenever ANY table changes in-game!
    const unsub = hotelService.subscribeDb(() => {
      refreshTab(tab);
    });
    return unsub;
  }, [tab]);

  async function refreshTab(active = tab) {
    if (active === 'dashboard') {
      const [st, cl] = await Promise.all([hotelService.hkGetDashboardStats(), hotelService.hkGetCommandLogs()]);
      setStats(st);
      setCmdLogs(cl.slice(0, 12));
    } else if (active === 'users') {
      setUsers(await hotelService.hkGetUsers(userSearch));
    } else if (active === 'bans') {
      setBans(await hotelService.hkGetBans());
    } else if (active === 'wordfilter') {
      setWords(await hotelService.hkGetWordfilter());
    } else if (active === 'logs') {
      const [cl, ch] = await Promise.all([hotelService.hkGetCommandLogs(), hotelService.hkGetChatlogs()]);
      setCmdLogs(cl);
      setChatLogs(ch);
    } else if (active === 'rooms') {
      setRooms(await hotelService.getRooms());
    } else if (active === 'rares') {
      setRares(await hotelService.getRareValues());
    } else if (active === 'news') {
      setNews(await hotelService.getNews());
    } else if (active === 'tickets') {
      setTickets(await hotelService.hkGetTickets());
    } else if (active === 'emulator') {
      setEmuSettings(await hotelService.hkGetEmulatorSettings());
    }
  }

  if (!hotelService.isStaff(profile)) {
    return html`
      <div className="hk-shell" style=${{ gridTemplateColumns: '1fr', placeItems: 'center' }}>
        <div className="hk-card" style=${{ maxWidth: '420px' }}>
          <div className="hk-card-header"><h3 className="hk-card-title">403 — Staff Authorization Required</h3></div>
          <div className="hk-card-body">
            <p style=${{ marginTop: 0 }}>Housekeeping requires Arcturus Rank 4 or higher.</p>
            <p style=${{ fontSize: '12px', color: '#64748b' }}>Sign in with <code>Admin</code> / <code>ArchStaff2026!</code> on the website.</p>
            <button className="hk-btn hk-btn-primary" onClick=${onClose}>Return to Website</button>
          </div>
        </div>
      </div>
    `;
  }

  const activeLabel = HK_NAV.flatMap(g => g.items).find(i => i.id === tab)?.label || 'Dashboard';

  return html`
    <div className="hk-shell">

      <!-- ATOMHK SLATE-900 SIDEBAR -->
      <aside className="hk-sidebar">
        <div className="hk-brand">
          <div className="hk-brand-mark">HK</div>
          <div>
            <div className="hk-brand-title">AtomHK Panel</div>
            <div className="hk-brand-sub">${EMULATOR_META.name}</div>
          </div>
        </div>

        ${HK_NAV.map(section => html`
          <div key=${section.group}>
            <div className="hk-nav-section">${section.group}</div>
            <div className="hk-nav-list">
              ${section.items.map(it => html`
                <button
                  key=${it.id}
                  className=${`hk-nav-link ${tab === it.id ? 'active' : ''}`}
                  onClick=${() => setTab(it.id)}
                >
                  <${UiIcon} name=${it.icon} size=${15} />
                  <span>${it.label}</span>
                </button>
              `)}
            </div>
          </div>
        `)}
      </aside>

      <!-- FLUID RIGHT WORKSPACE -->
      <div className="hk-workspace">
        <header className="hk-topbar">
          <div className="hk-breadcrumb">
            Housekeeping / <strong>${activeLabel}</strong>
            <span className="hk-badge hk-badge-green" style=${{ marginLeft: '10px' }}>Realtime Connected</span>
          </div>

          <div style=${{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style=${{ display: 'flex', alignItems: 'center', gap: '7px', paddingRight: '10px', borderRight: '1px solid #e2e8f0' }}>
              <img src=${getAvatarUrl({ figure: profile.figure, headonly: true, size: 's' })} alt="" />
              <div style=${{ lineHeight: 1.15 }}>
                <div style=${{ fontWeight: 700, fontSize: '12px' }}>${profile.username}</div>
                <div style=${{ fontSize: '11px', color: '#64748b' }}>${profile.rank} (Rank ${profile.rank_id})</div>
              </div>
            </div>
            <button className="hk-btn" onClick=${onClose}>Web Portal</button>
            <button className="hk-btn hk-btn-success" onClick=${() => onEnterHotel()}>Hotel Client</button>
          </div>
        </header>

        <div className="hk-content">

          <!-- 1. DASHBOARD & RCON -->
          ${tab === 'dashboard' && html`
            <div className="hk-stat-grid">
              <div className="hk-stat-card"><div className="hk-stat-label">Registered Users</div><div className="hk-stat-val">${stats.users}</div></div>
              <div className="hk-stat-card"><div className="hk-stat-label">Total Rooms</div><div className="hk-stat-val">${stats.rooms}</div></div>
              <div className="hk-stat-card"><div className="hk-stat-label">Placed Furniture</div><div className="hk-stat-val">${stats.furni}</div></div>
              <div className="hk-stat-card"><div className="hk-stat-label">Room Chat Messages</div><div className="hk-stat-val">${stats.chats}</div></div>
              <div className="hk-stat-card"><div className="hk-stat-label">Active Bans</div><div className="hk-stat-val">${stats.bans}</div></div>
              <div className="hk-stat-card"><div className="hk-stat-label">Open Support Tickets</div><div className="hk-stat-val">${stats.openTickets}</div></div>
            </div>

            <div className="hk-grid-2">
              <div className="hk-card">
                <div className="hk-card-header">
                  <h3 className="hk-card-title">Arcturus Morningstar RCON Console</h3>
                  <span className="hk-badge hk-badge-green">${EMULATOR_META.version}</span>
                </div>
                <div className="hk-card-body">
                  <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${(e) => {
                    e.preventDefault();
                    if (!rconAlert.trim()) return;
                    hotelService.sendHotelAlert(profile.username, rconAlert.trim());
                    setRconAlert('');
                    onToast?.('RCON Hotel Alert broadcast to all active rooms.');
                  }}>
                    <label style=${{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Broadcast Remote Hotel Alert (:ha)</label>
                    <input className="hk-input" placeholder="Enter hotel-wide announcement..." value=${rconAlert} onChange=${e => setRconAlert(e.target.value)} />
                    <div style=${{ display: 'flex', gap: '8px' }}>
                      <button className="hk-btn hk-btn-primary" type="submit">Execute RCON Alert</button>
                      <button className="hk-btn" type="button" onClick=${async () => {
                        const res = await hotelService.claimPayday();
                        sound.credits();
                        onToast?.(`Dispatched bonus payday (+${res?.addCr || 600}c).`);
                      }}>Dispatch Payday</button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="hk-card">
                <div className="hk-card-header"><h3 className="hk-card-title">Latest Staff Audit Trail</h3></div>
                <div className="hk-table-wrap">
                  <table className="hk-table">
                    <thead><tr><th>Staff</th><th>Command</th><th>Parameters</th><th>Time</th></tr></thead>
                    <tbody>
                      ${cmdLogs.length === 0
                        ? html`<tr><td colSpan="4" style=${{ color: '#64748b' }}>No staff commands recorded yet.</td></tr>`
                        : cmdLogs.map(l => html`
                            <tr key=${l.id}>
                              <td><strong>${l.username}</strong></td>
                              <td><span className="hk-badge hk-badge-blue">${l.command}</span></td>
                              <td>${l.params}</td>
                              <td style=${{ color: '#64748b', fontSize: '12px' }}>${new Date(l.created_at).toLocaleTimeString()}</td>
                            </tr>
                          `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `}

          <!-- 2. USERS & PERMISSIONS -->
          ${tab === 'users' && html`
            ${editUser && html`
              <div className="hk-card" style=${{ borderColor: '#2563eb' }}>
                <div className="hk-card-header">
                  <h3 className="hk-card-title">Edit User Account — ${editUser.username} (Changes apply live in-game)</h3>
                  <button className="hk-btn hk-btn-sm" onClick=${() => setEditUser(null)}>Close</button>
                </div>
                <div className="hk-card-body" style=${{ display: 'grid', gap: '12px' }}>
                  <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Username
                      <input className="hk-input" value=${editUser.username} onChange=${e => setEditUser({ ...editUser, username: e.target.value })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Permission Rank
                      <select className="hk-select" value=${editUser.rank_id || 2} onChange=${e => setEditUser({ ...editUser, rank_id: Number(e.target.value) })}>
                        ${ARCTURUS_RANKS.map(r => html`<option key=${r.id} value=${r.id}>Rank ${r.id} — ${r.name}</option>`)}
                      </select>
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Credits
                      <input className="hk-input" type="number" value=${editUser.credits || 0} onChange=${e => setEditUser({ ...editUser, credits: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Duckets
                      <input className="hk-input" type="number" value=${editUser.duckets || 0} onChange=${e => setEditUser({ ...editUser, duckets: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Diamonds
                      <input className="hk-input" type="number" value=${editUser.diamonds || 0} onChange=${e => setEditUser({ ...editUser, diamonds: Number(e.target.value) })} />
                    </label>
                    <label style=${{ fontSize: '12px', fontWeight: 600 }}>Motto
                      <input className="hk-input" value=${editUser.motto || ''} onChange=${e => setEditUser({ ...editUser, motto: e.target.value })} />
                    </label>
                  </div>

                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style=${{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select className="hk-select" style=${{ width: '210px' }} value=${badgeGrantCode} onChange=${e => setBadgeGrantCode(e.target.value)}>
                        ${HABBO_BADGES.map(b => html`<option key=${b.code} value=${b.code}>${b.code} — ${b.title}</option>`)}
                      </select>
                      <button className="hk-btn" type="button" onClick=${async () => {
                        await hotelService.modGiveBadge(editUser.username, badgeGrantCode);
                        onToast?.(`Granted badge ${badgeGrantCode} to ${editUser.username}.`);
                      }}>Grant Badge</button>
                    </div>
                    <button className="hk-btn hk-btn-primary" onClick=${async () => {
                      try {
                        await hotelService.hkUpdateUser(editUser.id, {
                          username: editUser.username,
                          motto: editUser.motto,
                          rank_id: editUser.rank_id,
                          credits: editUser.credits,
                          duckets: editUser.duckets,
                          diamonds: editUser.diamonds
                        });
                        onToast?.(`Saved ${editUser.username} — synced live to client.`);
                        setEditUser(null);
                        refreshTab('users');
                      } catch (err) { onToast?.(err.message); }
                    }}>Save User Account</button>
                  </div>
                </div>
              </div>
            `}

            <div className="hk-card">
              <div className="hk-card-header">
                <h3 className="hk-card-title">Registered Users (${users.length})</h3>
                <form style=${{ display: 'flex', gap: '6px' }} onSubmit=${async (e) => { e.preventDefault(); setUsers(await hotelService.hkGetUsers(userSearch)); }}>
                  <input className="hk-input" style=${{ width: '220px' }} placeholder="Filter by username..." value=${userSearch} onChange=${e => setUserSearch(e.target.value)} />
                  <button className="hk-btn hk-btn-primary" type="submit">Filter</button>
                </form>
              </div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>User</th><th>Email</th><th>Rank</th><th>Credits</th><th>Diamonds</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${users.map(u => html`
                      <tr key=${u.id}>
                        <td>
                          <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img src=${getAvatarUrl({ figure: u.figure, headonly: true, size: 's' })} alt="" />
                            <div>
                              <div style=${{ fontWeight: 700 }}>${u.username}</div>
                              <div style=${{ fontSize: '11px', color: '#64748b' }}>${u.motto}</div>
                            </div>
                          </div>
                        </td>
                        <td style=${{ color: '#64748b' }}>${u.email || '—'}</td>
                        <td><span className=${`hk-badge ${(u.rank_id || 2) >= 5 ? 'hk-badge-red' : 'hk-badge-blue'}`}>${u.rank} (${u.rank_id || 2})</span></td>
                        <td>${(u.credits || 0).toLocaleString()}</td>
                        <td>${(u.diamonds || 0).toLocaleString()}</td>
                        <td><span className=${`hk-badge ${u.is_online ? 'hk-badge-green' : 'hk-badge-slate'}`}>${u.is_online ? 'Online' : 'Offline'}</span></td>
                        <td>
                          <div style=${{ display: 'flex', gap: '5px' }}>
                            <button className="hk-btn hk-btn-sm" onClick=${() => setEditUser({ ...u })}>Edit</button>
                            ${u.username !== 'Admin' && html`
                              <button className="hk-btn hk-btn-danger hk-btn-sm" onClick=${async () => {
                                await hotelService.hkBanUser({ userId: u.id, username: u.username, reason: 'Banned via Housekeeping' });
                                onToast?.(`Banned ${u.username}.`);
                              }}>Ban</button>
                            `}
                          </div>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 3. ACCOUNT BANS -->
          ${tab === 'bans' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Active Account Bans (${bans.length})</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Username</th><th>Reason</th><th>Issued By</th><th>Expires</th><th>Action</th></tr></thead>
                  <tbody>
                    ${bans.length === 0
                      ? html`<tr><td colSpan="5" style=${{ color: '#64748b' }}>No active bans in database.</td></tr>`
                      : bans.map(b => html`
                          <tr key=${b.id}>
                            <td><strong>${b.username}</strong></td>
                            <td>${b.ban_reason}</td>
                            <td>${b.staff_name}</td>
                            <td>${new Date(b.ban_expire).toLocaleString()}</td>
                            <td>
                              <button className="hk-btn hk-btn-success hk-btn-sm" onClick=${async () => {
                                await hotelService.hkUnban(b.id);
                                onToast?.(`Unbanned ${b.username}.`);
                                refreshTab('bans');
                              }}>Revoke Ban</button>
                            </td>
                          </tr>
                        `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 4. WORDFILTER -->
          ${tab === 'wordfilter' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Add Wordfilter Rule (Applies live to in-game chat)</h3></div>
              <div className="hk-card-body">
                <form style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  if (!newWord.word.trim()) return;
                  await hotelService.hkAddWordfilter(newWord.word, newWord.replacement);
                  setNewWord({ word: '', replacement: 'bobba' });
                  onToast?.('Wordfilter rule saved and synced live.');
                  refreshTab('wordfilter');
                }}>
                  <input className="hk-input" placeholder="Filtered word..." required value=${newWord.word} onChange=${e => setNewWord({ ...newWord, word: e.target.value })} />
                  <input className="hk-input" placeholder="Replacement (default: bobba)" value=${newWord.replacement} onChange=${e => setNewWord({ ...newWord, replacement: e.target.value })} />
                  <button className="hk-btn hk-btn-primary" type="submit">Add Filter</button>
                </form>
              </div>
            </div>

            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Active Wordfilter Dictionary (${words.length})</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Word</th><th>Replacement</th><th>Added By</th><th>Action</th></tr></thead>
                  <tbody>
                    ${words.map(w => html`
                      <tr key=${w.id}>
                        <td><code>${w.word}</code></td>
                        <td><span className="hk-badge hk-badge-amber">${w.replacement}</span></td>
                        <td>${w.added_by}</td>
                        <td><button className="hk-btn hk-btn-danger hk-btn-sm" onClick=${async () => { await hotelService.hkDeleteWordfilter(w.id); refreshTab('wordfilter'); }}>Delete</button></td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 5. CHAT & COMMAND LOGS -->
          ${tab === 'logs' && html`
            <div className="hk-grid-2">
              <div className="hk-card">
                <div className="hk-card-header"><h3 className="hk-card-title">Live Room Chatlogs</h3></div>
                <div className="hk-table-wrap">
                  <table className="hk-table">
                    <thead><tr><th>User</th><th>Message</th><th>Type</th><th>Time</th></tr></thead>
                    <tbody>
                      ${chatLogs.length === 0
                        ? html`<tr><td colSpan="4" style=${{ color: '#64748b' }}>No chat messages logged yet.</td></tr>`
                        : chatLogs.map(c => html`
                            <tr key=${c.id}>
                              <td><strong>${c.username}</strong></td>
                              <td>${c.message}</td>
                              <td><span className="hk-badge hk-badge-slate">${c.chat_type}</span></td>
                              <td style=${{ fontSize: '11px', color: '#64748b' }}>${new Date(c.created_at).toLocaleTimeString()}</td>
                            </tr>
                          `)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="hk-card">
                <div className="hk-card-header"><h3 className="hk-card-title">Staff Command Audit Logs</h3></div>
                <div className="hk-table-wrap">
                  <table className="hk-table">
                    <thead><tr><th>Staff</th><th>Command</th><th>Arguments</th><th>Time</th></tr></thead>
                    <tbody>
                      ${cmdLogs.map(l => html`
                        <tr key=${l.id}>
                          <td><strong>${l.username}</strong></td>
                          <td><span className="hk-badge hk-badge-blue">${l.command}</span></td>
                          <td>${l.params}</td>
                          <td style=${{ fontSize: '11px', color: '#64748b' }}>${new Date(l.created_at).toLocaleTimeString()}</td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `}

          <!-- 6. ROOM MANAGEMENT -->
          ${tab === 'rooms' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Hotel Rooms (${rooms.length})</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Room Name</th><th>Owner</th><th>Category</th><th>Model</th><th>Type</th><th>Walkthrough</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${rooms.map(r => html`
                      <tr key=${r.id}>
                        <td><strong>${r.name}</strong></td>
                        <td>${r.owner_name}</td>
                        <td>${r.category}</td>
                        <td><code>${r.model_name}</code></td>
                        <td><span className=${`hk-badge ${r.is_public ? 'hk-badge-green' : 'hk-badge-slate'}`}>${r.is_public ? 'Official Public' : 'Guest Room'}</span></td>
                        <td>${r.allow_walkthrough ? 'Yes' : 'No'}</td>
                        <td>
                          <div style=${{ display: 'flex', gap: '5px' }}>
                            <button className="hk-btn hk-btn-sm" onClick=${() => onEnterHotel(r.id)}>Enter</button>
                            <button className="hk-btn hk-btn-sm" onClick=${async () => {
                              await hotelService.hkUpdateRoom(r.id, { is_public: !r.is_public });
                              refreshTab('rooms');
                            }}>${r.is_public ? 'Set Guest' : 'Set Public'}</button>
                            ${!r.is_public && html`
                              <button className="hk-btn hk-btn-danger hk-btn-sm" onClick=${async () => {
                                await hotelService.hkDeleteRoom(r.id);
                                refreshTab('rooms');
                              }}>Delete</button>
                            `}
                          </div>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 7. RARE VALUES -->
          ${tab === 'rares' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Upsert Rare Value Entry</h3></div>
              <div className="hk-card-body">
                <form style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  await hotelService.hkSaveRare(rareDraft);
                  onToast?.(`Saved Rare Value for ${rareDraft.name}.`);
                  refreshTab('rares');
                }}>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Furniture Item
                    <select className="hk-select" value=${rareDraft.furni_key} onChange=${e => {
                      const f = FURNI_CATALOG.find(x => x.key === e.target.value);
                      setRareDraft({ ...rareDraft, furni_key: e.target.value, name: f?.name || rareDraft.name });
                    }}>
                      ${FURNI_CATALOG.map(f => html`<option key=${f.key} value=${f.key}>${f.name} (${f.key})</option>`)}
                    </select>
                  </label>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Display Label
                    <input className="hk-input" value=${rareDraft.name} onChange=${e => setRareDraft({ ...rareDraft, name: e.target.value })} />
                  </label>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Credits Value
                    <input className="hk-input" type="number" value=${rareDraft.credits_value} onChange=${e => setRareDraft({ ...rareDraft, credits_value: Number(e.target.value) })} />
                  </label>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Diamonds Value
                    <input className="hk-input" type="number" value=${rareDraft.diamonds_value} onChange=${e => setRareDraft({ ...rareDraft, diamonds_value: Number(e.target.value) })} />
                  </label>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Tier
                    <select className="hk-select" value=${rareDraft.rarity} onChange=${e => setRareDraft({ ...rareDraft, rarity: e.target.value })}>
                      <option>Rare</option><option>Super Rare</option><option>Ultra Rare</option><option>LTD</option><option>Club</option>
                    </select>
                  </label>
                  <label style=${{ fontSize: '12px', fontWeight: 600 }}>Trend
                    <select className="hk-select" value=${rareDraft.trend} onChange=${e => setRareDraft({ ...rareDraft, trend: e.target.value })}>
                      <option value="up">Rising</option><option value="stable">Stable</option><option value="down">Falling</option>
                    </select>
                  </label>
                  <button className="hk-btn hk-btn-primary" type="submit">Save Value</button>
                </form>
              </div>
            </div>

            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Rare Values Table (${rares.length})</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Icon</th><th>Name</th><th>Classname</th><th>Tier</th><th>Credits</th><th>Diamonds</th><th>Trend</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${rares.map(r => html`
                      <tr key=${r.id || r.furni_key}>
                        <td><img src=${getFurniIconUrl(r.furni_key)} alt="" /></td>
                        <td><strong>${r.name}</strong></td>
                        <td><code>${r.furni_key}</code></td>
                        <td><span className="hk-badge hk-badge-blue">${r.rarity}</span></td>
                        <td>${(r.credits_value || 0).toLocaleString()}c</td>
                        <td>${r.diamonds_value}</td>
                        <td><span className=${`hk-badge ${r.trend === 'up' ? 'hk-badge-green' : r.trend === 'down' ? 'hk-badge-red' : 'hk-badge-slate'}`}>${r.trend}</span></td>
                        <td>
                          <div style=${{ display: 'flex', gap: '5px' }}>
                            <button className="hk-btn hk-btn-sm" onClick=${() => setRareDraft({ furni_key: r.furni_key, name: r.name, credits_value: r.credits_value, diamonds_value: r.diamonds_value, rarity: r.rarity, trend: r.trend })}>Edit</button>
                            <button className="hk-btn hk-btn-danger hk-btn-sm" onClick=${async () => { await hotelService.hkDeleteRare(r.id); refreshTab('rares'); }}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 8. NEWS ARTICLES -->
          ${tab === 'news' && html`
            <div className="hk-grid-2">
              <div className="hk-card">
                <div className="hk-card-header"><h3 className="hk-card-title">Compose News Article</h3></div>
                <div className="hk-card-body">
                  <form style=${{ display: 'grid', gap: '10px' }} onSubmit=${async (e) => {
                    e.preventDefault();
                    await hotelService.hkSaveNews(newsDraft);
                    setNewsDraft({ title: '', summary: '', body: '', tag: 'News', author: profile.username, accent: '#2563eb' });
                    onToast?.('News article published live to portal.');
                    refreshTab('news');
                  }}>
                    <input className="hk-input" placeholder="Article Title" required value=${newsDraft.title} onChange=${e => setNewsDraft({ ...newsDraft, title: e.target.value })} />
                    <div style=${{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '8px' }}>
                      <select className="hk-select" value=${newsDraft.tag} onChange=${e => setNewsDraft({ ...newsDraft, tag: e.target.value })}>
                        <option>News</option><option>Competition</option><option>Event</option><option>Rares</option><option>Update</option>
                      </select>
                      <input type="color" value=${newsDraft.accent} onChange=${e => setNewsDraft({ ...newsDraft, accent: e.target.value })} style=${{ width: '100%', height: '36px', border: '1px solid #cbd5e1', borderRadius: '6px' }} />
                    </div>
                    <input className="hk-input" placeholder="Short teaser summary" required value=${newsDraft.summary} onChange=${e => setNewsDraft({ ...newsDraft, summary: e.target.value })} />
                    <textarea className="hk-textarea" rows=${5} placeholder="Full article body..." required value=${newsDraft.body} onChange=${e => setNewsDraft({ ...newsDraft, body: e.target.value })} />
                    <button className="hk-btn hk-btn-primary" type="submit">Publish Article</button>
                  </form>
                </div>
              </div>

              <div className="hk-card">
                <div className="hk-card-header"><h3 className="hk-card-title">Published News (${news.length})</h3></div>
                <div className="hk-table-wrap">
                  <table className="hk-table">
                    <thead><tr><th>Category</th><th>Headline</th><th>Author</th><th>Action</th></tr></thead>
                    <tbody>
                      ${news.map(n => html`
                        <tr key=${n.id}>
                          <td><span className="hk-badge hk-badge-blue">${n.tag}</span></td>
                          <td><strong>${n.title}</strong></td>
                          <td>${n.author}</td>
                          <td><button className="hk-btn hk-btn-danger hk-btn-sm" onClick=${async () => { await hotelService.hkDeleteNews(n.id); refreshTab('news'); }}>Delete</button></td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `}

          <!-- 9. SUPPORT TICKETS -->
          ${tab === 'tickets' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Help Center Support Tickets (${tickets.length})</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Citizen</th><th>Category</th><th>Subject</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    ${tickets.length === 0
                      ? html`<tr><td colSpan="6" style=${{ color: '#64748b' }}>No tickets submitted yet.</td></tr>`
                      : tickets.map(t => html`
                          <tr key=${t.id}>
                            <td><strong>${t.author_name}</strong></td>
                            <td>${t.category}</td>
                            <td><strong>${t.subject}</strong></td>
                            <td>${t.message}</td>
                            <td><span className=${`hk-badge ${t.status === 'open' ? 'hk-badge-amber' : 'hk-badge-green'}`}>${t.status}</span></td>
                            <td>
                              ${t.status === 'open' && html`
                                <button className="hk-btn hk-btn-success hk-btn-sm" onClick=${async () => {
                                  await hotelService.hkUpdateTicketStatus(t.id, 'resolved');
                                  refreshTab('tickets');
                                }}>Resolve</button>
                              `}
                            </td>
                          </tr>
                        `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}

          <!-- 10. EMULATOR SETTINGS -->
          ${tab === 'emulator' && html`
            <div className="hk-card">
              <div className="hk-card-header"><h3 className="hk-card-title">Arcturus Morningstar Configuration (public.emulator_settings)</h3></div>
              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead><tr><th>Setting Key</th><th>Value</th><th>Action</th></tr></thead>
                  <tbody>
                    ${emuSettings.map((s, idx) => html`
                      <tr key=${s.key}>
                        <td><code>${s.key}</code></td>
                        <td>
                          <input className="hk-input" value=${s.value} onChange=${e => {
                            const copy = [...emuSettings];
                            copy[idx] = { ...s, value: e.target.value };
                            setEmuSettings(copy);
                          }} />
                        </td>
                        <td>
                          <button className="hk-btn hk-btn-primary hk-btn-sm" onClick=${async () => {
                            await hotelService.hkSaveEmulatorSetting(s.key, emuSettings[idx].value);
                            onToast?.(`Updated ${s.key}.`);
                          }}>Save</button>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}
