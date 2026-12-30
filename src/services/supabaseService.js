// ============================================================================
// Arch Hotel — Arcturus Morningstar on Supabase Service (100% Live Realtime)
// Streams postgres_changes across profiles, rooms, room_items, inventory,
// news, rare_values, bans, wordfilter, support_tickets & emulator_settings!
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import {
  ARCTURUS_RANKS,
  DEFAULT_FIGURE,
  FALLBACK_PUBLIC_ROOMS,
  HOTEL_META,
  PRESET_OUTFITS,
  ROOM_MODELS,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL
} from '../config/hotelData.js';

const LOCAL_KEY = 'archhotel_v7_session';
const BOOT_TS = Date.now();

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); } catch { return {}; }
}
function writeLocal(obj) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(obj)); } catch {}
}

function makeSsoTicket(username = 'HABBO') {
  const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `SSO-MORNINGSTAR-${username.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${rand}`;
}

class HotelService {
  constructor() {
    this.supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      realtime: { params: { eventsPerSecond: 24 } }
    });
    this.user = null;
    this.profile = null;
    this.isGuest = false;
    this.roomChannel = null;
    this.globalChannel = null;
    this.dbSyncChannel = null;
    this.wordfilterCache = [];
    this.bootTime = BOOT_TS;
    this.local = readLocal();
    if (!this.local.guestInventory) {
      this.local.guestInventory = [
        { id: 'gi-1', furni_key: 'club_sofa' },
        { id: 'gi-2', furni_key: 'club_sofa' },
        { id: 'gi-3', furni_key: 'rare_dragonlamp*0' },
        { id: 'gi-4', furni_key: 'edicehc' },
        { id: 'gi-5', furni_key: 'CF_50_goldbar' },
        { id: 'gi-6', furni_key: 'rare_daffodil_rug' }
      ];
    }
    this.listeners = new Set();
    this.dbListeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  // Subscribe to ANY live Postgres table change (profiles, rooms, room_items, news, rare_values, wordfilter, bans, etc.)
  subscribeDb(fn) {
    this.dbListeners.add(fn);
    return () => this.dbListeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.profile);
  }

  _emitDb(table, payload) {
    for (const fn of this.dbListeners) fn(table, payload);
  }

  isStaff(prof = this.profile) {
    if (!prof) return false;
    return (prof.rank_id || 0) >= 4 || ['Event Team', 'Moderator', 'Administrator', 'Admin', 'Owner'].includes(prof.rank);
  }

  hasRoomRights(room, prof = this.profile) {
    if (!room || !prof) return false;
    if ((prof.rank_id || 0) >= 5 || ['Moderator', 'Administrator', 'Admin', 'Owner'].includes(prof.rank)) return true;
    if (room.owner_id && room.owner_id === prof.id) return true;
    if (String(room.id).startsWith('groom-') && room.owner_name === prof.username) return true;
    return false;
  }

  async init() {
    const { data: { session } } = await this.supabase.auth.getSession();
    if (session?.user) {
      this.user = session.user;
      this.isGuest = false;
      await this.fetchOrCreateProfile();
    } else if (this.local.guestProfile) {
      this.profile = this.local.guestProfile;
      this.user = { id: this.profile.id };
      this.isGuest = true;
    }
    await this.refreshWordfilter();
    this.joinGlobalChannel();
    this.startRealtimeDbSync();
    return this.profile;
  }

  startRealtimeDbSync() {
    if (this.dbSyncChannel) return;
    const ch = this.supabase.channel('hotel:postgres-live');

    const tables = [
      'profiles', 'rooms', 'room_items', 'inventory',
      'news', 'rare_values', 'bans', 'support_tickets',
      'wired_rules', 'emulator_settings', 'wordfilter', 'camera_photos', 'messenger_messages', 'friendships'
    ];

    for (const tbl of tables) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table: tbl }, (payload) => {
        // Automatically mirror live Housekeeping edits to our own profile in real time!
        if (tbl === 'profiles' && this.profile && !this.isGuest && payload.new?.id === this.profile.id) {
          this.profile = { ...this.profile, ...payload.new };
          this.notify();
        }
        if (tbl === 'wordfilter') {
          this.refreshWordfilter();
        }
        this._emitDb(tbl, payload);
      });
    }

    ch.subscribe();
    this.dbSyncChannel = ch;
  }

  async refreshWordfilter() {
    const { data } = await this.supabase.from('wordfilter').select('*').order('created_at', { ascending: false });
    this.wordfilterCache = data || [];
    return this.wordfilterCache;
  }

  applyWordfilter(text) {
    let out = text;
    for (const row of this.wordfilterCache) {
      if (!row.word) continue;
      const esc = row.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(esc, 'gi'), row.replacement || 'bobba');
    }
    return out;
  }

  joinGlobalChannel(onHotelAlert, onModAction) {
    if (onHotelAlert) this._onHotelAlert = onHotelAlert;
    if (onModAction) this._onModAction = onModAction;
    if (this.globalChannel) return;

    this.globalChannel = this.supabase.channel('hotel:global', {
      config: { presence: { key: this.profile?.id || ('anon-' + Math.random().toString(36).slice(2, 7)) } }
    });
    this.globalChannel
      .on('broadcast', { event: 'hotel_alert' }, ({ payload }) => this._onHotelAlert?.(payload))
      .on('broadcast', { event: 'mod_action' }, ({ payload }) => this._onModAction?.(payload))
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && this.profile) {
          await this.globalChannel.track({
            id: this.profile.id,
            username: this.profile.username,
            figure: this.profile.figure
          });
        }
      });
  }

  sendHotelAlert(sender, message) {
    const payload = { sender, message, ts: Date.now() };
    this.globalChannel?.send({ type: 'broadcast', event: 'hotel_alert', payload });
    this._onHotelAlert?.(payload);
    this.logStaffCommand(':ha', message);
  }

  broadcastModAction(payload) {
    this.globalChannel?.send({ type: 'broadcast', event: 'mod_action', payload });
    this._onModAction?.(payload);
  }

  // ==========================================================================
  // AUTH
  // ==========================================================================
  async register({ username, email, password, figure = DEFAULT_FIGURE, gender = 'M' }) {
    const cleanName = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) throw new Error('Username must be at least 2 characters.');

    const { data, error } = await this.supabase.auth.signUp({ email: cleanEmail, password });
    if (error) throw error;
    if (!data.user) throw new Error('Account created — verify email if prompted.');

    this.user = data.user;
    this.isGuest = false;
    const sso = makeSsoTicket(cleanName);
    const profileRow = {
      id: data.user.id,
      username: cleanName,
      email: cleanEmail,
      motto: 'New citizen at Arch Hotel V7',
      figure,
      gender,
      credits: 15000,
      duckets: 5000,
      diamonds: 250,
      rank: 'VIP',
      rank_id: 2,
      auth_ticket: sso,
      respects: 5,
      achievement_score: 250,
      badges: ['HC1', 'VIP', 'ACH_RegistrationDuration1', 'ACH_RoomEntry1'],
      equipped_badges: ['HC1', 'VIP'],
      bubble_style: 0,
      is_online: true
    };
    const { error: pErr } = await this.supabase.from('profiles').upsert(profileRow);
    if (pErr) throw pErr;

    await this.supabase.from('inventory').insert([
      { owner_id: data.user.id, furni_key: 'club_sofa' },
      { owner_id: data.user.id, furni_key: 'club_sofa' },
      { owner_id: data.user.id, furni_key: 'rare_dragonlamp*0' },
      { owner_id: data.user.id, furni_key: 'edicehc' },
      { owner_id: data.user.id, furni_key: 'CF_50_goldbar' },
      { owner_id: data.user.id, furni_key: 'rare_daffodil_rug' }
    ]);

    this.profile = profileRow;
    this.notify();
    return profileRow;
  }

  async login(identifier, password) {
    let email = identifier.trim();
    if (!email.includes('@')) {
      if (email.toLowerCase() === 'admin') {
        email = 'admin@archhotel.my';
      } else {
        const { data: lookup } = await this.supabase
          .from('profiles')
          .select('email, username')
          .ilike('username', email)
          .maybeSingle();
        if (lookup?.email) email = lookup.email;
        else throw new Error(`Username "${identifier}" not found.`);
      }
    }

    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user;
    this.isGuest = false;
    await this.fetchOrCreateProfile();

    const { data: activeBan } = await this.supabase
      .from('bans')
      .select('*')
      .eq('user_id', this.user.id)
      .gt('ban_expire', new Date().toISOString())
      .maybeSingle();
    if (activeBan) {
      await this.supabase.auth.signOut();
      this.user = null;
      this.profile = null;
      throw new Error(`Account Banned by ${activeBan.staff_name}: "${activeBan.ban_reason}"`);
    }

    const sso = makeSsoTicket(this.profile?.username || 'USER');
    await this.updateProfile({ is_online: true, auth_ticket: sso, last_seen: new Date().toISOString() });
    this.notify();
    return this.profile;
  }

  loginAsGuest(customName = '') {
    const preset = PRESET_OUTFITS[Math.floor(Math.random() * PRESET_OUTFITS.length)];
    const name = customName.trim() || `Peacean_${Math.floor(100 + Math.random() * 899)}`;
    const guest = {
      id: this.local.guestProfile?.id || ('guest-' + Math.random().toString(36).slice(2, 10)),
      username: name,
      motto: 'Exploring Arch Hotel V7',
      figure: this.local.guestProfile?.figure || preset.figure,
      gender: this.local.guestProfile?.gender || preset.gender,
      credits: this.local.guestProfile?.credits ?? 25000,
      duckets: this.local.guestProfile?.duckets ?? 6000,
      diamonds: this.local.guestProfile?.diamonds ?? 350,
      rank: this.local.guestProfile?.rank || 'Super VIP',
      rank_id: 3,
      auth_ticket: makeSsoTicket(name),
      respects: this.local.guestProfile?.respects ?? 18,
      achievement_score: this.local.guestProfile?.achievement_score ?? 420,
      badges: ['VIP', 'HC1', 'Z64', 'FAN', 'ACH_RegistrationDuration1'],
      equipped_badges: ['Z64', 'HC1', 'VIP'],
      bubble_style: this.local.guestProfile?.bubble_style ?? 0,
      is_online: true
    };
    this.profile = guest;
    this.user = { id: guest.id };
    this.isGuest = true;
    this.local.guestProfile = guest;
    writeLocal(this.local);
    this.notify();
    return guest;
  }

  async logout() {
    if (this.roomChannel) {
      await this.roomChannel.unsubscribe().catch(() => {});
      this.roomChannel = null;
    }
    if (!this.isGuest && this.profile) {
      await this.supabase.from('profiles').update({ is_online: false }).eq('id', this.profile.id);
      await this.supabase.auth.signOut().catch(() => {});
    }
    delete this.local.guestProfile;
    writeLocal(this.local);
    this.user = null;
    this.profile = null;
    this.isGuest = false;
    this.notify();
  }

  async fetchOrCreateProfile() {
    if (!this.user) return null;
    const { data } = await this.supabase.from('profiles').select('*').eq('id', this.user.id).maybeSingle();
    if (data) {
      if (!data.figure) data.figure = DEFAULT_FIGURE;
      if (!data.equipped_badges?.length) data.equipped_badges = ['HC1'];
      this.profile = data;
      return data;
    }
    const created = {
      id: this.user.id,
      username: (this.user.email || 'Habbo').split('@')[0],
      email: this.user.email,
      motto: 'Welcome to Arch Hotel V7',
      figure: DEFAULT_FIGURE,
      gender: 'M',
      credits: 15000,
      duckets: 5000,
      diamonds: 250,
      rank: 'VIP',
      rank_id: 2,
      auth_ticket: makeSsoTicket('HABBO'),
      respects: 0,
      achievement_score: 200,
      badges: ['HC1', 'VIP', 'ACH_RegistrationDuration1'],
      equipped_badges: ['HC1', 'VIP'],
      bubble_style: 0,
      is_online: true
    };
    await this.supabase.from('profiles').insert(created);
    this.profile = created;
    return created;
  }

  async updateProfile(patch) {
    if (!this.profile) return null;
    this.profile = { ...this.profile, ...patch };
    if (!this.isGuest) {
      await this.supabase.from('profiles').update(patch).eq('id', this.profile.id);
    } else {
      this.local.guestProfile = this.profile;
      writeLocal(this.local);
    }
    // Also broadcast live avatar changes to current room immediately!
    if (patch.figure || patch.motto !== undefined || patch.equipped_badges || patch.rank) {
      this.broadcastRoom('avatar', {
        id: this.profile.id,
        patch: {
          figure: this.profile.figure,
          motto: this.profile.motto,
          badges: this.profile.equipped_badges,
          rank: this.profile.rank
        }
      });
    }
    this.notify();
    return this.profile;
  }

  async claimPayday() {
    if (!this.profile) return null;
    const mult = (this.profile.rank_id || 2) >= 3 ? 2 : 1;
    const addCr = HOTEL_META.paydayCredits * mult;
    const addDk = HOTEL_META.paydayDuckets * mult;
    const addDm = 10 * mult;
    await this.updateProfile({
      credits: (this.profile.credits || 0) + addCr,
      duckets: (this.profile.duckets || 0) + addDk,
      diamonds: (this.profile.diamonds || 0) + addDm
    });
    return { addCr, addDk, addDm };
  }

  async upgradeSuperVIP() {
    if (!this.profile) throw new Error('Sign in to upgrade.');
    const cost = 100;
    if ((this.profile.diamonds || 0) < cost) throw new Error('Need 100 Diamonds for Super VIP.');
    const badges = Array.from(new Set([...(this.profile.badges || []), 'Z64', 'VIP', 'HC2']));
    const equipped = Array.from(new Set(['Z64', ...(this.profile.equipped_badges || [])])).slice(0, 4);
    const nextRankId = Math.max(this.profile.rank_id || 2, 3);
    const nextRank = nextRankId > 3 ? this.profile.rank : 'Super VIP';
    return this.updateProfile({
      diamonds: this.profile.diamonds - cost,
      credits: (this.profile.credits || 0) + 5000,
      rank: nextRank,
      rank_id: nextRankId,
      badges,
      equipped_badges: equipped
    });
  }

  // Redeem Habbo Credit Exchange Furniture (e.g. CF_50_goldbar -> +500 Credits!)
  async redeemExchangeFurni(roomId, item, creditAmount = 500) {
    if (!this.isGuest && !String(item.id).startsWith('lri-')) {
      const { error } = await this.supabase.from('room_items').delete().eq('id', item.id);
      if (error) throw error;
    } else if (this.local.guestRoomItems?.[roomId]) {
      this.local.guestRoomItems[roomId] = this.local.guestRoomItems[roomId].filter(x => x.id !== item.id);
      writeLocal(this.local);
    }
    this.broadcastRoom('furni', { action: 'remove', itemId: item.id });
    await this.updateProfile({ credits: (this.profile.credits || 0) + creditAmount });
  }

  // ==========================================================================
  // CMS PORTAL DATA
  // ==========================================================================
  async getNews() {
    const { data } = await this.supabase.from('news').select('*').order('created_at', { ascending: false });
    return data || [];
  }

  async getRareValues() {
    const { data } = await this.supabase.from('rare_values').select('*').order('credits_value', { ascending: false });
    return data || [];
  }

  async getLeaderboards() {
    const { data } = await this.supabase
      .from('profiles')
      .select('id, username, motto, figure, credits, duckets, diamonds, respects, achievement_score, rank, rank_id')
      .order('credits', { ascending: false })
      .limit(20);
    return data || [];
  }

  async getPhotos() {
    const { data } = await this.supabase.from('camera_photos').select('*').order('created_at', { ascending: false }).limit(24);
    return [...(data || []), ...(this.local.photos || [])];
  }

  async publishPhoto({ roomId, roomName, caption, imageData }) {
    if (!this.profile) throw new Error('Log in first');
    const row = {
      author_id: this.isGuest ? null : this.profile.id,
      author_name: this.profile.username,
      author_figure: this.profile.figure,
      room_id: String(roomId).startsWith('groom-') ? null : roomId,
      room_name: roomName,
      caption: caption.trim() || `Live from ${roomName}`,
      image_data: imageData
    };
    if (!this.isGuest) {
      const { data, error } = await this.supabase.from('camera_photos').insert(row).select().single();
      if (error) throw error;
      return data;
    }
    if (!this.local.photos) this.local.photos = [];
    const saved = { ...row, id: 'ph-' + Date.now(), likes: 1, created_at: new Date().toISOString() };
    this.local.photos.unshift(saved);
    writeLocal(this.local);
    return saved;
  }

  async submitTicket({ category, subject, message }) {
    const row = {
      author_id: this.isGuest ? null : this.profile?.id,
      author_name: this.profile?.username || 'Guest',
      category,
      subject,
      message
    };
    if (!this.isGuest && this.profile) {
      const { error } = await this.supabase.from('support_tickets').insert(row);
      if (error) throw error;
    }
    return true;
  }

  // ==========================================================================
  // ROOMS, FURNI, CATALOGUE & INVENTORY
  // ==========================================================================
  async getRooms() {
    const { data } = await this.supabase.from('rooms').select('*').order('likes', { ascending: false });
    const dbRooms = data?.length ? data : FALLBACK_PUBLIC_ROOMS;
    const guestRooms = this.local.guestRooms || [];
    return [...dbRooms, ...guestRooms];
  }

  async createRoom({ name, description, category, modelKey = 'model_a', floorColor = '#989865', wallColor = '#9299a8' }) {
    const tpl = ROOM_MODELS[modelKey] || ROOM_MODELS.model_a;
    const lines = tpl.heightmap.split('\n');
    const row = {
      name: name.trim() || `${this.profile?.username || 'My'}'s Room`,
      description: description.trim() || 'Welcome to my room!',
      category: category || 'Hangout',
      owner_id: this.isGuest ? null : this.profile.id,
      owner_name: this.profile?.username || 'Peacean',
      width: lines[0].length,
      height: lines.length,
      model_name: modelKey,
      heightmap: tpl.heightmap,
      door_x: tpl.doorX,
      door_y: tpl.doorY,
      door_dir: tpl.doorDir,
      floor_color: floorColor,
      floor_alt_color: floorColor,
      wall_color: wallColor,
      allow_walkthrough: false,
      room_state: 'open',
      is_public: false,
      likes: 1
    };
    if (!this.isGuest) {
      const { data, error } = await this.supabase.from('rooms').insert(row).select().single();
      if (error) throw error;
      return data;
    }
    const localRoom = { ...row, id: 'groom-' + Date.now() };
    this.local.guestRooms = [localRoom, ...(this.local.guestRooms || [])];
    writeLocal(this.local);
    return localRoom;
  }

  async updateRoomStyle(roomId, patch) {
    if (!String(roomId).startsWith('groom-') && !this.isGuest) {
      await this.supabase.from('rooms').update(patch).eq('id', roomId);
    } else {
      const r = (this.local.guestRooms || []).find(x => x.id === roomId);
      if (r) Object.assign(r, patch);
      writeLocal(this.local);
    }
    this.broadcastRoom('room_style', patch);
  }

  async likeRoom(room) {
    const next = (room.likes || 0) + 1;
    if (!String(room.id).startsWith('groom-') && !this.isGuest) {
      await this.supabase.from('rooms').update({ likes: next }).eq('id', room.id);
    }
    return next;
  }

  async getRoomItems(roomId) {
    if (String(roomId).startsWith('groom-')) {
      return (this.local.guestRoomItems || {})[roomId] || [];
    }
    const { data } = await this.supabase.from('room_items').select('*').eq('room_id', roomId);
    const localExtras = ((this.local.guestRoomItems || {})[roomId] || []);
    return [...(data || []), ...localExtras];
  }

  async getInventory() {
    if (!this.isGuest && this.profile) {
      const { data } = await this.supabase.from('inventory').select('*').eq('owner_id', this.profile.id).order('created_at', { ascending: false });
      return data || [];
    }
    return this.local.guestInventory || [];
  }

  async buyCatalogItem(furniDef, qty = 1) {
    if (!this.profile) throw new Error('Check in first.');
    const totalCr = (furniDef.credits || 0) * qty;
    const totalDk = (furniDef.duckets || 0) * qty;
    const totalDm = (furniDef.diamonds || 0) * qty;

    if ((this.profile.credits || 0) < totalCr) throw new Error(`Not enough Credits (need ${totalCr.toLocaleString()}c).`);
    if ((this.profile.duckets || 0) < totalDk) throw new Error(`Not enough Duckets (need ${totalDk.toLocaleString()}).`);
    if ((this.profile.diamonds || 0) < totalDm) throw new Error(`Not enough Diamonds (need ${totalDm}).`);

    await this.updateProfile({
      credits: this.profile.credits - totalCr,
      duckets: this.profile.duckets - totalDk,
      diamonds: this.profile.diamonds - totalDm
    });

    if (!this.isGuest) {
      const rows = Array.from({ length: qty }, () => ({ owner_id: this.profile.id, furni_key: furniDef.key }));
      const { data, error } = await this.supabase.from('inventory').insert(rows).select();
      if (error) throw error;
      return data;
    }
    const added = Array.from({ length: qty }, (_, i) => ({
      id: `gi-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      furni_key: furniDef.key
    }));
    this.local.guestInventory = [...added, ...(this.local.guestInventory || [])];
    writeLocal(this.local);
    return added;
  }

  async placeFurni({ roomId, invId, furniKey, x, y, z = 0, rot = 2 }) {
    const row = {
      room_id: roomId,
      owner_id: this.isGuest ? null : this.profile.id,
      furni_key: furniKey,
      x, y, z, rot, state: 0
    };
    if (!this.isGuest && !String(roomId).startsWith('groom-')) {
      await this.supabase.from('inventory').delete().eq('id', invId);
      const { data, error } = await this.supabase.from('room_items').insert(row).select().single();
      if (error) throw error;
      this.broadcastRoom('furni', { action: 'add', item: data });
      return data;
    }
    this.local.guestInventory = (this.local.guestInventory || []).filter(i => i.id !== invId);
    if (!this.local.guestRoomItems) this.local.guestRoomItems = {};
    if (!this.local.guestRoomItems[roomId]) this.local.guestRoomItems[roomId] = [];
    const created = { ...row, id: 'lri-' + Date.now() + Math.random().toString(36).slice(2, 5) };
    this.local.guestRoomItems[roomId].push(created);
    writeLocal(this.local);
    this.broadcastRoom('furni', { action: 'add', item: created });
    return created;
  }

  async moveOrRotateFurni(roomId, item, patch) {
    Object.assign(item, patch);
    if (!this.isGuest && !String(item.id).startsWith('lri-')) {
      await this.supabase.from('room_items').update(patch).eq('id', item.id);
    } else if (this.local.guestRoomItems?.[roomId]) {
      const f = this.local.guestRoomItems[roomId].find(x => x.id === item.id);
      if (f) Object.assign(f, patch);
      writeLocal(this.local);
    }
    this.broadcastRoom('furni', { action: 'update', itemId: item.id, patch });
  }

  async pickupFurni(roomId, item) {
    if (!this.isGuest && !String(item.id).startsWith('lri-')) {
      const { error } = await this.supabase.from('room_items').delete().eq('id', item.id);
      if (error) throw error;
      await this.supabase.from('inventory').insert({ owner_id: this.profile.id, furni_key: item.furni_key });
    } else {
      if (this.local.guestRoomItems?.[roomId]) {
        this.local.guestRoomItems[roomId] = this.local.guestRoomItems[roomId].filter(x => x.id !== item.id);
      }
      this.local.guestInventory = [{ id: 'gi-' + Date.now(), furni_key: item.furni_key }, ...(this.local.guestInventory || [])];
      writeLocal(this.local);
    }
    this.broadcastRoom('furni', { action: 'remove', itemId: item.id });
  }

  // ==========================================================================
  // CHAT, WIRED & REALTIME ROOM PRESENCE
  // ==========================================================================
  isMuted() {
    if (!this.profile?.muted_until) return false;
    return new Date(this.profile.muted_until).getTime() > Date.now();
  }

  async getRoomChat(roomId) {
    if (String(roomId).startsWith('groom-')) return [];
    const { data } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(35);
    return (data || []).reverse();
  }

  async sendRoomChat(roomId, rawMessage, chatType = 'talk') {
    if (this.isMuted()) throw new Error('You are currently muted by a Hotel Moderator.');
    const message = this.applyWordfilter(rawMessage);
    const payload = {
      room_id: roomId,
      user_id: this.isGuest ? null : this.profile.id,
      username: this.profile.username,
      figure: this.profile.figure,
      bubble_style: this.profile.bubble_style || 0,
      message,
      chat_type: chatType
    };
    if (!this.isGuest && !String(roomId).startsWith('groom-')) {
      await this.supabase.from('chat_messages').insert(payload);
    }
    this.broadcastRoom('chat', payload);
    return payload;
  }

  async getWiredRules(roomId) {
    if (String(roomId).startsWith('groom-')) return (this.local.wired || {})[roomId] || [];
    const { data } = await this.supabase.from('wired_rules').select('*').eq('room_id', roomId);
    return data || [];
  }

  async addWiredRule(roomId, rule) {
    if (!this.isGuest && !String(roomId).startsWith('groom-')) {
      const { data, error } = await this.supabase.from('wired_rules').insert({ room_id: roomId, ...rule }).select().single();
      if (error) throw error;
      return data;
    }
    if (!this.local.wired) this.local.wired = {};
    if (!this.local.wired[roomId]) this.local.wired[roomId] = [];
    const r = { id: 'w-' + Date.now(), room_id: roomId, ...rule };
    this.local.wired[roomId].push(r);
    writeLocal(this.local);
    return r;
  }

  async deleteWiredRule(roomId, ruleId) {
    if (!this.isGuest && !String(ruleId).startsWith('w-')) {
      await this.supabase.from('wired_rules').delete().eq('id', ruleId);
    } else if (this.local.wired?.[roomId]) {
      this.local.wired[roomId] = this.local.wired[roomId].filter(x => x.id !== ruleId);
      writeLocal(this.local);
    }
  }

  async joinRoomRealtime(roomId, initialPresence, handlers) {
    if (this.roomChannel) {
      await this.roomChannel.unsubscribe().catch(() => {});
      this.roomChannel = null;
    }
    const ch = this.supabase.channel(`nitro_room:${roomId}`, {
      config: { presence: { key: initialPresence.id } }
    });
    ch
      .on('presence', { event: 'sync' }, () => handlers.onPresence?.(ch.presenceState()))
      .on('broadcast', { event: 'move' }, ({ payload }) => handlers.onMove?.(payload))
      .on('broadcast', { event: 'chat' }, ({ payload }) => handlers.onChat?.(payload))
      .on('broadcast', { event: 'furni' }, ({ payload }) => handlers.onFurni?.(payload))
      .on('broadcast', { event: 'avatar' }, ({ payload }) => handlers.onAvatar?.(payload))
      .on('broadcast', { event: 'room_style' }, ({ payload }) => handlers.onRoomStyle?.(payload));

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await ch.track(initialPresence);
    });
    this.roomChannel = ch;
  }

  trackRoomPresence(state) {
    this.roomChannel?.track(state).catch(() => {});
  }

  broadcastRoom(event, payload) {
    this.roomChannel?.send({ type: 'broadcast', event, payload }).catch(() => {});
  }

  // ==========================================================================
  // MESSENGER CONSOLE
  // ==========================================================================
  async searchHabbos(query) {
    const q = query.trim();
    const req = this.supabase.from('profiles').select('id, username, motto, figure, is_online, rank, rank_id').limit(20);
    const { data } = q ? await req.ilike('username', `%${q}%`) : await req;
    return data || [];
  }

  async getFriends() {
    if (this.isGuest || !this.profile) return [];
    const uid = this.profile.id;
    const { data } = await this.supabase
      .from('friendships')
      .select('*')
      .or(`user_one_id.eq.${uid},user_two_id.eq.${uid}`);
    if (!data?.length) return [];
    const otherIds = data.map(f => f.user_one_id === uid ? f.user_two_id : f.user_one_id);
    const { data: profs } = await this.supabase.from('profiles').select('id, username, motto, figure, is_online, rank').in('id', otherIds);
    const pMap = Object.fromEntries((profs || []).map(p => [p.id, p]));
    return data.map(f => {
      const otherId = f.user_one_id === uid ? f.user_two_id : f.user_one_id;
      return {
        friendshipId: f.id,
        status: f.status,
        isIncoming: f.user_two_id === uid && f.status === 'pending',
        friend: pMap[otherId] || { id: otherId, username: 'Habbo', figure: DEFAULT_FIGURE }
      };
    });
  }

  async requestFriend(targetId) {
    if (this.isGuest) throw new Error('Sign into a registered account to add permanent friends.');
    if (targetId === this.profile.id) throw new Error('Cannot add yourself.');
    const { error } = await this.supabase.from('friendships').insert({
      user_one_id: this.profile.id,
      user_two_id: targetId,
      status: 'pending'
    });
    if (error) throw new Error('Friend request already exists.');
  }

  async acceptFriend(friendshipId) {
    await this.supabase.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
  }

  async getDirectMessages(friendId) {
    if (this.isGuest) return [];
    const uid = this.profile.id;
    const { data } = await this.supabase
      .from('messenger_messages')
      .select('*')
      .or(`and(sender_id.eq.${uid},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${uid})`)
      .order('created_at', { ascending: true })
      .limit(40);
    return data || [];
  }

  async sendDirectMessage(friendId, message) {
    if (this.isGuest) throw new Error('Sign into an account to send Console DMs.');
    const clean = this.applyWordfilter(message);
    const { data, error } = await this.supabase
      .from('messenger_messages')
      .insert({ sender_id: this.profile.id, receiver_id: friendId, message: clean })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  // ==========================================================================
  // STAFF MODERATION & HOUSEKEEPING ADMIN API
  // ==========================================================================
  async logStaffCommand(command, params = '', succes = 'yes') {
    if (this.isGuest || !this.profile) return;
    await this.supabase.from('commandlogs').insert({
      user_id: this.profile.id,
      username: this.profile.username,
      command,
      params,
      succes
    });
  }

  async modMuteUser(username, minutes = 10) {
    const until = new Date(Date.now() + minutes * 60000).toISOString();
    const { data: target } = await this.supabase.from('profiles').select('id, username').ilike('username', username).maybeSingle();
    if (target) await this.supabase.from('profiles').update({ muted_until: until }).eq('id', target.id);
    this.broadcastModAction({ type: 'mute', targetUsername: username, minutes, staff: this.profile?.username });
    await this.logStaffCommand(':mute', `${username} ${minutes}m`);
  }

  async modKickUser(username, reason = 'Kicked by Staff') {
    this.broadcastModAction({ type: 'kick', targetUsername: username, reason, staff: this.profile?.username });
    await this.logStaffCommand(':kick', `${username} (${reason})`);
  }

  async modGiveCurrency(username, currency, amount) {
    const col = currency === 'diamonds' ? 'diamonds' : currency === 'duckets' ? 'duckets' : 'credits';
    const { data: target } = await this.supabase.from('profiles').select('*').ilike('username', username).maybeSingle();
    if (!target) throw new Error(`User "${username}" not found.`);
    const nextVal = Math.max(0, (target[col] || 0) + amount);
    await this.supabase.from('profiles').update({ [col]: nextVal }).eq('id', target.id);
    if (target.id === this.profile?.id) await this.updateProfile({ [col]: nextVal });
    this.broadcastModAction({ type: 'give', targetUsername: target.username, currency: col, amount, staff: this.profile?.username });
    await this.logStaffCommand(':give', `${target.username} ${amount} ${col}`);
    return target.username;
  }

  async modGiveBadge(username, badgeCode) {
    const cleanCode = badgeCode.toUpperCase().trim();
    const { data: target } = await this.supabase.from('profiles').select('*').ilike('username', username).maybeSingle();
    if (!target) throw new Error(`User "${username}" not found.`);
    const badges = Array.from(new Set([...(target.badges || []), cleanCode]));
    await this.supabase.from('profiles').update({ badges }).eq('id', target.id);
    if (target.id === this.profile?.id) await this.updateProfile({ badges });
    await this.logStaffCommand(':badge', `${target.username} ${cleanCode}`);
    return target.username;
  }

  async hkGetDashboardStats() {
    const [uRes, rRes, iRes, bRes, tRes, cRes] = await Promise.all([
      this.supabase.from('profiles').select('id', { count: 'exact', head: true }),
      this.supabase.from('rooms').select('id', { count: 'exact', head: true }),
      this.supabase.from('room_items').select('id', { count: 'exact', head: true }),
      this.supabase.from('bans').select('id', { count: 'exact', head: true }),
      this.supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      this.supabase.from('chat_messages').select('id', { count: 'exact', head: true })
    ]);
    return {
      users: uRes.count || 0,
      rooms: rRes.count || 0,
      furni: iRes.count || 0,
      bans: bRes.count || 0,
      openTickets: tRes.count || 0,
      chats: cRes.count || 0,
      uptimeMinutes: Math.max(1, Math.floor((Date.now() - this.bootTime) / 60000))
    };
  }

  async hkGetUsers(search = '') {
    let q = this.supabase.from('profiles').select('*').order('rank_id', { ascending: false }).limit(60);
    if (search.trim()) q = q.ilike('username', `%${search.trim()}%`);
    const { data } = await q;
    return data || [];
  }

  async hkUpdateUser(userId, patch) {
    if (patch.rank_id) {
      const r = ARCTURUS_RANKS.find(x => x.id === Number(patch.rank_id));
      if (r) patch.rank = r.name;
    }
    const { error } = await this.supabase.from('profiles').update(patch).eq('id', userId);
    if (error) throw error;
    if (userId === this.profile?.id) await this.fetchOrCreateProfile();
    await this.logStaffCommand('HK:edit_user', `${userId} ${JSON.stringify(patch)}`);
  }

  async hkBanUser({ userId, username, reason = 'Violation of Hotel Rules', hours = 168 }) {
    const expire = new Date(Date.now() + hours * 3600000).toISOString();
    const { error } = await this.supabase.from('bans').insert({
      user_id: userId || null,
      username,
      ban_reason: reason,
      ban_expire: expire,
      user_staff_id: this.isGuest ? null : this.profile?.id,
      staff_name: this.profile?.username || 'Admin'
    });
    if (error) throw error;
    this.broadcastModAction({ type: 'ban', targetUsername: username, reason, staff: this.profile?.username });
    await this.logStaffCommand(':ban', `${username} (${reason})`);
  }

  async hkGetBans() {
    const { data } = await this.supabase.from('bans').select('*').order('created_at', { ascending: false });
    return data || [];
  }

  async hkUnban(banId) {
    await this.supabase.from('bans').delete().eq('id', banId);
    await this.logStaffCommand('HK:unban', banId);
  }

  async hkSaveNews(article) {
    if (article.id) {
      const { id, ...rest } = article;
      const { error } = await this.supabase.from('news').update(rest).eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await this.supabase.from('news').insert(article);
      if (error) throw error;
    }
    await this.logStaffCommand('HK:news', article.title);
  }

  async hkDeleteNews(id) {
    await this.supabase.from('news').delete().eq('id', id);
  }

  async hkSaveRare(rare) {
    const { error } = await this.supabase.from('rare_values').upsert(rare, { onConflict: 'furni_key' });
    if (error) throw error;
    await this.logStaffCommand('HK:rare_value', `${rare.furni_key} -> ${rare.credits_value}c`);
  }

  async hkDeleteRare(id) {
    await this.supabase.from('rare_values').delete().eq('id', id);
  }

  async hkUpdateRoom(roomId, patch) {
    const { error } = await this.supabase.from('rooms').update(patch).eq('id', roomId);
    if (error) throw error;
    await this.logStaffCommand('HK:edit_room', roomId);
  }

  async hkDeleteRoom(roomId) {
    const { error } = await this.supabase.from('rooms').delete().eq('id', roomId);
    if (error) throw error;
    await this.logStaffCommand('HK:delete_room', roomId);
  }

  async hkGetTickets() {
    const { data } = await this.supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
    return data || [];
  }

  async hkUpdateTicketStatus(id, status) {
    await this.supabase.from('support_tickets').update({ status }).eq('id', id);
    await this.logStaffCommand('HK:ticket', `${id} -> ${status}`);
  }

  async hkGetCommandLogs() {
    const { data } = await this.supabase.from('commandlogs').select('*').order('created_at', { ascending: false }).limit(80);
    return data || [];
  }

  async hkGetChatlogs() {
    const { data } = await this.supabase.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(80);
    return data || [];
  }

  async hkGetWordfilter() {
    return this.refreshWordfilter();
  }

  async hkAddWordfilter(word, replacement = 'bobba') {
    const { error } = await this.supabase.from('wordfilter').upsert({
      word: word.trim().toLowerCase(),
      replacement: replacement.trim() || 'bobba',
      added_by: this.profile?.username || 'Admin'
    }, { onConflict: 'word' });
    if (error) throw error;
    await this.refreshWordfilter();
  }

  async hkDeleteWordfilter(id) {
    await this.supabase.from('wordfilter').delete().eq('id', id);
    await this.refreshWordfilter();
  }

  async hkGetEmulatorSettings() {
    const { data } = await this.supabase.from('emulator_settings').select('*').order('key');
    return data || [];
  }

  async hkSaveEmulatorSetting(key, value) {
    const { error } = await this.supabase.from('emulator_settings').upsert({ key, value }, { onConflict: 'key' });
    if (error) throw error;
    await this.logStaffCommand('HK:emu_setting', `${key}=${value}`);
  }
}

export const hotelService = new HotelService();
