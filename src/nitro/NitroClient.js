// ============================================================================
// Arch Hotel — Nitro-React Client (Habbo R63B / Illumina Dual-Skin + Arcturus
// Morningstar 3.8.0-NITRO Commands, Safe Trade & Staff Moderation)
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import htm from 'htm';
import {
  BUBBLE_STYLES,
  CATALOG_CATEGORIES,
  DEFAULT_FIGURE,
  EMULATOR_META,
  FIGURE_PALETTES,
  FIGURE_SETS,
  FURNI_BY_KEY,
  FURNI_CATALOG,
  HABBO_BADGES,
  HOTEL_COMMANDS,
  PRESET_OUTFITS,
  ROOM_BOTS,
  ROOM_MODELS,
  parseFigure,
  serializeFigure
} from '../config/hotelData.js';
import { getAvatarUrl, getBadgeUrl, getFurniIconUrl, getFurniRenderUrl } from '../services/imager.js';
import { sound } from '../services/sound.js';
import { hotelService } from '../services/supabaseService.js';
import { PixiRoomEngine } from './PixiRoomEngine.js';

const html = htm.bind(React.createElement);

function IlluminaWindow({ title, width = 460, initialX = 80, initialY = 66, zIndex = 45, onFocus, onClose, headerBg, children }) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const dragRef = useRef(null);

  const onPointerDown = (e) => {
    onFocus?.();
    if (e.target.closest('button')) return;
    dragRef.current = { startX: e.clientX - pos.x, startY: e.clientY - pos.y };
    const onMove = (ev) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 120, ev.clientX - dragRef.current.startX)),
        y: Math.max(4, Math.min(window.innerHeight - 96, ev.clientY - dragRef.current.startY))
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return html`
    <div
      className="il-window"
      style=${{ width: `${width}px`, left: `${pos.x}px`, top: `${pos.y}px`, zIndex }}
      onPointerDown=${() => onFocus?.()}
    >
      <div className="il-titlebar" style=${headerBg ? { background: headerBg } : undefined} onPointerDown=${onPointerDown}>
        <span>${title}</span>
        <button className="il-close" onClick=${onClose} title="Close">×</button>
      </div>
      <div className="il-body">${children}</div>
    </div>
  `;
}

export function NitroClient({ profile, visible, onOpenWeb, onOpenHK, targetRoomId, onToast }) {
  const stageRef = useRef(null);
  const engineRef = useRef(null);

  const [bootProgress, setBootProgress] = useState(0);
  const [bootReady, setBootReady] = useState(false);
  const [illuminaDark, setIlluminaDark] = useState(false); // Default Classic Habbo R63B!
  const [inHotelView, setInHotelView] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [onlinePeers, setOnlinePeers] = useState(1);
  const [inventory, setInventory] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [bubbles, setBubbles] = useState([]);
  const [wiredRules, setWiredRules] = useState([]);

  const [windows, setWindows] = useState({
    navigator: false,
    catalog: false,
    inventory: false,
    wardrobe: false,
    messenger: false,
    roomtools: false,
    camera: false,
    commands: false,
    chatlog: false,
    modtools: false,
    about: false,
    trade: false
  });
  const [winZ, setWinZ] = useState({});
  const topZ = useRef(50);

  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [selectedFurni, setSelectedFurni] = useState(null);
  const [placementBanner, setPlacementBanner] = useState(null);
  const [respectsLeft, setRespectsLeft] = useState(3);
  const [chatText, setChatText] = useState('');
  const [hotelAlert, setHotelAlert] = useState(null);
  const [paydaySec, setPaydaySec] = useState(900);

  // Trade window state
  const [tradePartner, setTradePartner] = useState(null);
  const [tradeOffer, setTradeOffer] = useState([]);

  // Sub-window UI state
  const [navTab, setNavTab] = useState('All');
  const [navSearch, setNavSearch] = useState('');
  const [newRoom, setNewRoom] = useState({ name: '', desc: '', cat: 'Hangout', model: 'model_lounge', floor: '#989865', wall: '#9299a8' });

  const [catPage, setCatPage] = useState('rares');
  const [selectedCatItem, setSelectedCatItem] = useState(FURNI_CATALOG[0]);
  const [catPreviewDir, setCatPreviewDir] = useState(2);
  const [buyQty, setBuyQty] = useState(1);

  const [invTab, setInvTab] = useState('furni');
  const [selectedInvGroup, setSelectedInvGroup] = useState(null);

  const [wGender, setWGender] = useState(profile?.gender || 'M');
  const [wPart, setWPart] = useState('hr');
  const [wDir, setWDir] = useState(2);
  const [wFigureMap, setWFigureMap] = useState(() => parseFigure(profile?.figure || DEFAULT_FIGURE));
  const [wMotto, setWMotto] = useState(profile?.motto || '');

  const [msgTab, setMsgTab] = useState('friends');
  const [friends, setFriends] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [activeFriend, setActiveFriend] = useState(null);
  const [dmList, setDmList] = useState([]);
  const [dmInput, setDmInput] = useState('');

  const [camFilter, setCamFilter] = useState('none');
  const [camDataUrl, setCamDataUrl] = useState('');
  const [camCaption, setCamCaption] = useState('');

  const [newWired, setNewWired] = useState({ trigger_type: 'user_says', trigger_param: 'vip', effect_type: 'show_message', effect_param: 'Welcome to the VIP Lounge!' });
  const [modAlertMsg, setModAlertMsg] = useState('');

  const toggleWin = (key, forceOpen = null) => {
    sound.click();
    setWindows(prev => {
      const nextOpen = forceOpen !== null ? forceOpen : !prev[key];
      if (nextOpen) {
        topZ.current += 1;
        setWinZ(z => ({ ...z, [key]: topZ.current }));
      }
      return { ...prev, [key]: nextOpen };
    });
  };

  const focusWin = (key) => {
    topZ.current += 1;
    setWinZ(z => ({ ...z, [key]: topZ.current }));
  };

  useEffect(() => {
    if (!visible || bootReady) return;
    let p = 0;
    const iv = setInterval(() => {
      p += 25;
      if (p >= 100) {
        setBootProgress(100);
        clearInterval(iv);
        setTimeout(() => setBootReady(true), 180);
      } else {
        setBootProgress(p);
      }
    }, 85);
    return () => clearInterval(iv);
  }, [visible, bootReady]);

  // Listen for Hotel Alerts & Arcturus Staff Moderation Actions
  useEffect(() => {
    hotelService.joinGlobalChannel(
      (alertPayload) => {
        sound.alert();
        setHotelAlert(alertPayload);
      },
      (mod) => {
        if (!hotelService.profile) return;
        const myName = hotelService.profile.username.toLowerCase();
        if (mod.targetUsername?.toLowerCase() !== myName) return;
        if (mod.type === 'kick') {
          sound.alert();
          setInHotelView(true);
          setHotelAlert({ sender: mod.staff || 'Moderator', message: `You were kicked from the room: ${mod.reason}` });
        } else if (mod.type === 'ban') {
          sound.alert();
          onToast?.(`🔨 Banned by ${mod.staff}: ${mod.reason}`);
          hotelService.logout();
        } else if (mod.type === 'mute') {
          sound.alert();
          onToast?.(`🔇 Muted for ${mod.minutes} minutes by ${mod.staff}.`);
          hotelService.fetchOrCreateProfile();
        } else if (mod.type === 'give') {
          sound.credits();
          onToast?.(`🎁 Staff ${mod.staff} sent you +${mod.amount} ${mod.currency}!`);
          hotelService.fetchOrCreateProfile();
        }
      }
    );
  }, []);

  useEffect(() => {
    if (!profile) return;
    const iv = setInterval(() => {
      setPaydaySec(s => {
        if (s <= 1) {
          hotelService.claimPayday().then(res => {
            if (res) {
              sound.credits();
              onToast?.(`💰 Arcturus Payday! +${res.addCr}c, +${res.addDk} Duckets, +${res.addDm}💎!`);
            }
          });
          return 900;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [profile]);

  useEffect(() => {
    const iv = setInterval(() => {
      const now = Date.now();
      setBubbles(prev =>
        prev
          .filter(b => now - b.createdAt < 11500)
          .map(b => ({ ...b, y: Math.max(44, b.y - 24) }))
      );
    }, 1600);
    return () => clearInterval(iv);
  }, []);

  const currentRoomRef = useRef(null);
  useEffect(() => { currentRoomRef.current = currentRoom; }, [currentRoom]);

  useEffect(() => {
    if (!bootReady || !stageRef.current || engineRef.current) return;

    const eng = new PixiRoomEngine(stageRef.current, {
      onWalk: (gx, gy, dir) => {
        if (!hotelService.profile) return;
        hotelService.broadcastRoom('move', { id: hotelService.profile.id, x: gx, y: gy, dir });
        hotelService.trackRoomPresence({
          id: hotelService.profile.id,
          username: hotelService.profile.username,
          motto: hotelService.profile.motto,
          figure: hotelService.profile.figure,
          rank: hotelService.profile.rank,
          badges: hotelService.profile.equipped_badges,
          x: gx, y: gy, dir
        });
      },
      onSelectAvatar: (av) => {
        setSelectedFurni(null);
        setSelectedAvatar(av ? { ...av } : null);
      },
      onSelectFurni: (it) => {
        setSelectedAvatar(null);
        setSelectedFurni({ ...it });
      },
      onDoubleClickFurni: (it) => handleInteractFurni(it),
      onPlaceFurni: async (placement, x, y, z) => {
        if (!currentRoomRef.current) return;
        try {
          const placed = await hotelService.placeFurni({
            roomId: currentRoomRef.current.id,
            invId: placement.invId,
            furniKey: placement.furniKey,
            x, y, z,
            rot: placement.rot
          });
          eng.upsertItem(placed);
          eng.placementMode = null;
          setPlacementBanner(null);
          sound.place();
          setInventory(await hotelService.getInventory());
        } catch (err) { onToast?.(err.message); }
      },
      onMoveFurni: async (item, x, y, z, rot) => {
        if (!currentRoomRef.current) return;
        await hotelService.moveOrRotateFurni(currentRoomRef.current.id, item, { x, y, z, rot });
        eng.upsertItem({ ...item, x, y, z, rot });
        setPlacementBanner(null);
        sound.place();
      }
    });

    engineRef.current = eng;

    (async () => {
      const [allRooms, inv] = await Promise.all([hotelService.getRooms(), hotelService.getInventory()]);
      setRooms(allRooms);
      setInventory(inv);
      const startRoom = allRooms.find(r => r.id === targetRoomId) || allRooms[0];
      if (startRoom) await enterRoom(startRoom);
    })();

    return () => {
      eng.destroy();
      engineRef.current = null;
    };
  }, [bootReady]);

  useEffect(() => {
    if (!bootReady || !targetRoomId || !rooms.length) return;
    const found = rooms.find(r => r.id === targetRoomId);
    if (found && found.id !== currentRoom?.id) {
      setInHotelView(false);
      enterRoom(found);
    }
  }, [targetRoomId, bootReady]);

  useEffect(() => {
    if (!profile || !engineRef.current) return;
    setWGender(profile.gender || 'M');
    setWFigureMap(parseFigure(profile.figure || DEFAULT_FIGURE));
    setWMotto(profile.motto || '');
    const me = engineRef.current.avatars.get(profile.id);
    if (me) {
      engineRef.current.upsertAvatar({
        id: profile.id,
        username: profile.username,
        motto: profile.motto,
        figure: profile.figure,
        rank: profile.rank,
        badges: profile.equipped_badges
      });
    }
  }, [profile?.figure, profile?.motto, profile?.equipped_badges]);

  const botTimerRef = useRef(null);
  const wiredRef = useRef([]);

  async function enterRoom(room) {
    const eng = engineRef.current;
    if (!eng || !hotelService.profile) return;
    setInHotelView(false);
    setCurrentRoom(room);
    setSelectedAvatar(null);
    setSelectedFurni(null);
    setBubbles([]);
    sound.door();

    const [items, chats, wired] = await Promise.all([
      hotelService.getRoomItems(room.id),
      hotelService.getRoomChat(room.id),
      hotelService.getWiredRules(room.id)
    ]);

    setChatHistory(chats);
    setWiredRules(wired);
    wiredRef.current = wired;

    eng.clearAvatars();
    eng.myId = hotelService.profile.id;
    eng.setRoom(room, items);

    const sx = room.door_x ?? 0;
    const sy = room.door_y ?? 5;
    const me = eng.upsertAvatar({
      id: hotelService.profile.id,
      username: hotelService.profile.username,
      motto: hotelService.profile.motto,
      figure: hotelService.profile.figure,
      rank: hotelService.profile.rank,
      badges: hotelService.profile.equipped_badges || ['HC1'],
      x: sx, y: sy,
      dir: room.door_dir ?? 2,
      isMe: true
    });

    setTimeout(() => {
      if (eng.isTileWalkable(sx + 1, sy, true)) eng.walkMeTo(sx + 1, sy);
    }, 320);

    runWired('user_enters', '');

    const bots = ROOM_BOTS[room.id] || [];
    bots.forEach(b => eng.upsertAvatar({ ...b, isBot: true }));
    clearInterval(botTimerRef.current);
    if (bots.length) {
      botTimerRef.current = setInterval(() => {
        const b = bots[Math.floor(Math.random() * bots.length)];
        const line = b.lines[Math.floor(Math.random() * b.lines.length)];
        pushBubble({ username: b.username, figure: b.figure, message: line, chatType: 'talk', bubbleStyle: 2 });
      }, 15000);
    }

    await hotelService.joinRoomRealtime(room.id, {
      id: me.id,
      username: me.username,
      motto: me.motto,
      figure: me.figure,
      rank: me.rank,
      badges: me.badges,
      x: sx, y: sy, dir: 2
    }, {
      onPresence: (state) => {
        const seen = new Set();
        Object.values(state).forEach(arr => {
          arr.forEach(p => {
            if (p.id === hotelService.profile.id) return;
            seen.add(p.id);
            eng.upsertAvatar({ ...p, isMe: false });
          });
        });
        for (const [id, av] of eng.avatars.entries()) {
          if (!av.isMe && !av.isBot && !seen.has(id)) eng.removeAvatar(id);
        }
        setOnlinePeers(seen.size + 1);
      },
      onMove: (p) => { if (p.id !== hotelService.profile.id) eng.upsertAvatar(p); },
      onChat: (p) => {
        if (p.username === hotelService.profile.username) return;
        pushBubble({ username: p.username, figure: p.figure, message: p.message, chatType: p.chat_type, bubbleStyle: p.bubble_style || 0 });
        setChatHistory(h => [...h.slice(-45), p]);
      },
      onFurni: (p) => {
        if (p.action === 'add' && p.item) eng.upsertItem(p.item);
        else if (p.action === 'update') {
          const found = eng.items.find(i => i.id === p.itemId);
          if (found) eng.upsertItem({ ...found, ...p.patch });
        } else if (p.action === 'remove') eng.removeItem(p.itemId);
      },
      onAvatar: (p) => {
        if (p.action === 'alleyesonme') { eng.turnAllHeadsToward(p.x, p.y); return; }
        if (p.id === hotelService.profile.id && !p.allowSelf) return;
        eng.upsertAvatar({ id: p.id, ...p.patch });
      }
    });
  }

  function pushBubble({ username, figure, message, chatType = 'talk', bubbleStyle = 0 }) {
    const eng = engineRef.current;
    const pos = eng ? eng.getAvatarScreenPos(username) : { x: window.innerWidth / 2, y: 180, figure };
    if (eng) {
      const spk = Array.from(eng.avatars.values()).find(a => a.username === username);
      if (spk) eng.turnAllHeadsToward(spk.x, spk.y);
    }
    sound.chat();
    setBubbles(prev => {
      const bumped = prev.map(b => ({ ...b, y: Math.max(44, b.y - 29) }));
      return [
        ...bumped.slice(-8),
        {
          id: Math.random().toString(36).slice(2),
          username,
          figure: figure || pos.figure || DEFAULT_FIGURE,
          message,
          chatType,
          bubbleStyle,
          x: Math.max(150, Math.min(window.innerWidth - 150, pos.x)),
          y: Math.max(75, Math.min(window.innerHeight - 160, pos.y)),
          createdAt: Date.now()
        }
      ];
    });
  }

  function runWired(triggerType, param = '') {
    const rules = wiredRef.current || [];
    const eng = engineRef.current;
    for (const r of rules) {
      if (r.trigger_type !== triggerType) continue;
      if (triggerType === 'user_says' && !param.toLowerCase().includes((r.trigger_param || '').toLowerCase())) continue;
      if (triggerType === 'furni_clicked' && r.trigger_param && r.trigger_param !== param) continue;

      if (r.effect_type === 'show_message') {
        pushBubble({ username: 'Wired', figure: DEFAULT_FIGURE, message: r.effect_param || 'Wired triggered!', chatType: 'talk', bubbleStyle: 3 });
      } else if (r.effect_type === 'teleport_to' && eng) {
        const [tx, ty] = (r.effect_param || '2,2').split(',').map(Number);
        if (!Number.isNaN(tx) && !Number.isNaN(ty) && eng.getTileZ(tx, ty) !== null) {
          eng.upsertAvatar({ id: hotelService.profile.id, x: tx, y: ty, teleport: true });
          hotelService.broadcastRoom('avatar', { id: hotelService.profile.id, patch: { x: tx, y: ty, teleport: true } });
        }
      } else if (r.effect_type === 'give_handitem' && eng) {
        eng.upsertAvatar({ id: hotelService.profile.id, handitem: Number(r.effect_param) || 6 });
      }
    }
  }

  async function handleInteractFurni(item) {
    const eng = engineRef.current;
    if (!eng || !currentRoomRef.current) return;
    const def = FURNI_BY_KEY[item.furni_key];
    runWired('furni_clicked', item.furni_key);

    if (def?.givesHanditem) {
      eng.upsertAvatar({ id: hotelService.profile.id, handitem: def.givesHanditem });
      hotelService.broadcastRoom('avatar', { id: hotelService.profile.id, patch: { handitem: def.givesHanditem } });
      onToast?.(`☕ Poured a drink from ${def.name}!`);
    }

    if (def?.isDice) {
      sound.dice();
      const rolled = 1 + Math.floor(Math.random() * 6);
      await hotelService.moveOrRotateFurni(currentRoomRef.current.id, item, { state: rolled });
      eng.upsertItem({ ...item, state: rolled });
      setSelectedFurni(f => (f?.id === item.id ? { ...item, state: rolled } : f));
      pushBubble({ username: hotelService.profile.username, figure: hotelService.profile.figure, message: `* rolls Holo-Dice: ${rolled} *`, chatType: 'whisper', bubbleStyle: 3 });
      return;
    }

    if (def?.canToggle) {
      sound.click();
      const nextState = ((item.state || 0) + 1) % ((def.maxState || 1) + 1);
      await hotelService.moveOrRotateFurni(currentRoomRef.current.id, item, { state: nextState });
      eng.upsertItem({ ...item, state: nextState });
      setSelectedFurni(f => (f?.id === item.id ? { ...item, state: nextState } : f));
    }
  }

  // ==========================================================================
  // ARCTURUS MORNINGSTAR COMMAND PROCESSOR (Player, SVIP & Staff Commands)
  // ==========================================================================
  function executeCommand(raw) {
    const eng = engineRef.current;
    const me = eng?.avatars.get(profile.id);
    if (!eng || !me) return false;

    const tokens = raw.trim().split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const arg = tokens.slice(1).join(' ');
    const isStaff = hotelService.isStaff(profile);
    const isSvip = isStaff || (profile.rank_id || 2) >= 3 || profile.rank === 'Super VIP';

    const syncPatch = (patch) => {
      eng.upsertAvatar({ id: profile.id, ...patch });
      hotelService.broadcastRoom('avatar', { id: profile.id, patch });
    };

    switch (cmd) {
      case ':about':
      case ':info':
        toggleWin('about', true);
        return true;
      case ':coords':
        onToast?.(`📍 Coords — X: ${Math.round(me.x)}, Y: ${Math.round(me.y)}, Z: ${me.z}, Rot: ${me.dir}`);
        return true;
      case ':commands':
      case ':help':
        toggleWin('commands', true);
        return true;
      case ':sit':
        syncPatch({ sitting: true, laying: false });
        return true;
      case ':stand':
        syncPatch({ sitting: false, laying: false });
        return true;
      case ':lay':
        syncPatch({ laying: true, sitting: false });
        return true;
      case ':wave':
      case 'o/':
        syncPatch({ waving: true });
        return true;
      case ':dance':
        syncPatch({ dancing: !me.dancing });
        return true;
      case ':idle':
        syncPatch({ idle: !me.idle });
        return true;
      case ':handitem':
        syncPatch({ handitem: Math.max(1, Math.min(6, Number(arg) || 6)) });
        return true;
      case ':drop':
        syncPatch({ handitem: 0 });
        return true;
      case ':moonwalk':
        syncPatch({ moonwalk: !me.moonwalk });
        onToast?.(`🕺 Moonwalk ${!me.moonwalk ? 'ON' : 'OFF'}`);
        return true;
      case ':fastwalk':
        syncPatch({ speedMult: me.speedMult === 1.8 ? 1 : 1.8 });
        onToast?.(`⚡ Fastwalk ${me.speedMult === 1.8 ? 'OFF' : 'ON'}`);
        return true;
      case ':superfastwalk':
        if (!isSvip) { onToast?.('👑 Super VIP required for :superfastwalk!'); return true; }
        syncPatch({ speedMult: me.speedMult === 3 ? 1 : 3 });
        onToast?.(`🚀 SuperFastWalk ${me.speedMult === 3 ? 'OFF' : 'ON'}`);
        return true;
      case ':faceless':
        if (!isSvip) { onToast?.('👑 Super VIP required for :faceless!'); return true; }
        syncPatch({ faceless: !me.faceless });
        return true;
      case ':bubble': {
        const bid = Math.max(0, Math.min(6, Number(arg) || 0));
        const st = BUBBLE_STYLES[bid];
        if (st?.svip && !isSvip) { onToast?.('👑 Super VIP required for this bubble skin!'); return true; }
        hotelService.updateProfile({ bubble_style: bid });
        onToast?.(`💬 Chat bubble set to ${st.name}`);
        return true;
      }
      case ':alleyesonme':
        if (!isSvip) { onToast?.('👑 Super VIP required for :alleyesonme!'); return true; }
        eng.turnAllHeadsToward(me.x, me.y);
        hotelService.broadcastRoom('avatar', { action: 'alleyesonme', x: me.x, y: me.y });
        onToast?.('👀 All eyes turned toward you!');
        return true;
      case ':pull':
      case ':superpull':
      case ':summon': {
        if (cmd === ':summon' && !isStaff) { onToast?.('🛡️ Staff required for :summon!'); return true; }
        if (cmd === ':superpull' && !isSvip) { onToast?.('👑 Super VIP required for :superpull!'); return true; }
        const maxDist = cmd === ':pull' ? 2.5 : 50;
        const target = Array.from(eng.avatars.values()).find(a => a.id !== me.id && a.username.toLowerCase() === arg.toLowerCase());
        if (!target) { onToast?.(`User "${arg}" not found in room.`); return true; }
        if (Math.hypot(target.x - me.x, target.y - me.y) > maxDist) { onToast?.('Too far away!'); return true; }
        const frontX = Math.round(me.x) + (me.dir === 2 ? 1 : me.dir === 6 ? -1 : 0);
        const frontY = Math.round(me.y) + (me.dir === 4 ? 1 : me.dir === 0 ? -1 : 1);
        if (eng.getTileZ(frontX, frontY) !== null) {
          eng.upsertAvatar({ id: target.id, x: frontX, y: frontY, teleport: true });
          hotelService.broadcastRoom('avatar', { id: target.id, allowSelf: true, patch: { x: frontX, y: frontY, teleport: true } });
          pushBubble({ username: profile.username, figure: profile.figure, message: `* ${cmd === ':summon' ? 'summons' : 'pulls'} ${target.username} *`, chatType: 'whisper', bubbleStyle: 5 });
        }
        return true;
      }
      case ':push':
      case ':superpush': {
        const target = Array.from(eng.avatars.values()).find(a => a.id !== me.id && a.username.toLowerCase() === arg.toLowerCase());
        if (!target) { onToast?.(`User "${arg}" not found.`); return true; }
        const dx = Math.sign(Math.round(target.x) - Math.round(me.x)) || 1;
        const dy = Math.sign(Math.round(target.y) - Math.round(me.y));
        const step = cmd === ':superpush' && isSvip ? 3 : 1;
        const nx = Math.round(target.x) + dx * step;
        const ny = Math.round(target.y) + dy * step;
        if (eng.getTileZ(nx, ny) !== null) {
          eng.upsertAvatar({ id: target.id, x: nx, y: ny, teleport: true });
          hotelService.broadcastRoom('avatar', { id: target.id, allowSelf: true, patch: { x: nx, y: ny, teleport: true } });
        }
        return true;
      }
      case ':mimic': {
        if (!isSvip) { onToast?.('👑 Super VIP required for :mimic!'); return true; }
        const target = Array.from(eng.avatars.values()).find(a => a.username.toLowerCase() === arg.toLowerCase());
        if (!target) { onToast?.(`User "${arg}" not found.`); return true; }
        hotelService.updateProfile({ figure: target.figure });
        syncPatch({ figure: target.figure });
        onToast?.(`✨ Copied ${target.username}'s outfit!`);
        return true;
      }
      case ':pickall': {
        if (!currentRoom) return true;
        const mine = eng.items.filter(it => !currentRoom.is_public || isStaff || it.owner_id === profile.id || String(it.id).startsWith('lri-'));
        Promise.all(mine.map(it => hotelService.pickupFurni(currentRoom.id, it))).then(async () => {
          mine.forEach(it => eng.removeItem(it.id));
          setInventory(await hotelService.getInventory());
          onToast?.(`📦 Picked up ${mine.length} items.`);
        });
        return true;
      }
      case ':ha':
      case ':hotelalert':
        if (!isSvip) { onToast?.('🛡️ Staff / SVIP required for :ha!'); return true; }
        if (arg) hotelService.sendHotelAlert(profile.username, arg);
        return true;
      case ':kick': {
        if (!isStaff) { onToast?.('🛡️ Staff Moderator required for :kick!'); return true; }
        const [u, ...r] = tokens.slice(1);
        if (u) {
          hotelService.modKickUser(u, r.join(' ') || 'Kicked by Moderator');
          onToast?.(`👢 Kicked ${u}.`);
        }
        return true;
      }
      case ':mute': {
        if (!isStaff) { onToast?.('🛡️ Staff Moderator required for :mute!'); return true; }
        const [u, mins] = tokens.slice(1);
        if (u) {
          hotelService.modMuteUser(u, Number(mins) || 10);
          onToast?.(`🔇 Muted ${u} for ${Number(mins) || 10}m.`);
        }
        return true;
      }
      case ':ban': {
        if (!isStaff) { onToast?.('🛡️ Staff Moderator required for :ban!'); return true; }
        const [u, ...r] = tokens.slice(1);
        if (u) {
          hotelService.hkBanUser({ username: u, reason: r.join(' ') || 'Banned by Staff' });
          onToast?.(`🔨 Banned ${u}.`);
        }
        return true;
      }
      case ':give': {
        if (!isStaff) { onToast?.('🛡️ Staff Admin required for :give!'); return true; }
        const [u, cur, amt] = tokens.slice(1);
        if (u && cur && amt) {
          hotelService.modGiveCurrency(u, cur.toLowerCase(), Number(amt) || 1000)
            .then(name => onToast?.(`🎁 Sent ${amt} ${cur} to ${name}!`))
            .catch(err => onToast?.(err.message));
        }
        return true;
      }
      case ':badge': {
        if (!isStaff) { onToast?.('🛡️ Staff Admin required for :badge!'); return true; }
        const [u, code] = tokens.slice(1);
        if (u && code) {
          hotelService.modGiveBadge(u, code)
            .then(name => onToast?.(`🛡️ Granted badge ${code.toUpperCase()} to ${name}!`))
            .catch(err => onToast?.(err.message));
        }
        return true;
      }
      default:
        return false;
    }
  }

  async function handleSendChat(e, forceShout = false) {
    e?.preventDefault();
    const msg = chatText.trim();
    if (!msg || !profile || !currentRoom) return;
    setChatText('');
    engineRef.current?.upsertAvatar({ id: profile.id, typing: false });
    hotelService.broadcastRoom('avatar', { id: profile.id, patch: { typing: false } });

    if ((msg.startsWith(':') || msg.toLowerCase() === 'o/') && executeCommand(msg)) return;
    if (hotelService.isMuted()) {
      onToast?.('🔇 You are currently muted by a Hotel Moderator.');
      return;
    }

    const isShout = forceShout || (e?.nativeEvent?.shiftKey);
    const chatType = isShout ? 'shout' : 'talk';
    const shown = isShout ? msg.toUpperCase() : msg;

    pushBubble({
      username: profile.username,
      figure: profile.figure,
      message: shown,
      chatType,
      bubbleStyle: profile.bubble_style || 0
    });
    const entry = { username: profile.username, figure: profile.figure, message: shown, chat_type: chatType };
    setChatHistory(h => [...h.slice(-45), entry]);
    hotelService.sendRoomChat(currentRoom.id, shown, chatType).catch(err => onToast?.(err.message));
    runWired('user_says', shown);
  }

  const groupedInventory = useMemo(() => {
    const map = new Map();
    for (const row of inventory) {
      if (!map.has(row.furni_key)) {
        map.set(row.furni_key, { furniKey: row.furni_key, ids: [row.id], def: FURNI_BY_KEY[row.furni_key] });
      } else {
        map.get(row.furni_key).ids.push(row.id);
      }
    }
    return Array.from(map.values());
  }, [inventory]);

  const draftFigureStr = useMemo(() => serializeFigure(wFigureMap), [wFigureMap]);

  function selectWardrobeSet(part, setId) {
    setWFigureMap(prev => ({
      ...prev,
      [part]: { setId, color1: prev[part]?.color1 || (part === 'hd' ? 1 : part === 'hr' ? 42 : 66) }
    }));
  }

  function selectWardrobeColor(part, colorId) {
    setWFigureMap(prev => ({
      ...prev,
      [part]: { setId: prev[part]?.setId || (FIGURE_SETS[part]?.[wGender]?.[0] ?? FIGURE_SETS[part]?.[1] ?? 180), color1: colorId }
    }));
  }

  async function refreshFriends() { setFriends(await hotelService.getFriends()); }
  useEffect(() => { if (windows.messenger) refreshFriends(); }, [windows.messenger]);
  useEffect(() => { if (activeFriend) hotelService.getDirectMessages(activeFriend.id).then(setDmList); }, [activeFriend]);

  if (!profile) return null;

  const mins = String(Math.floor(paydaySec / 60)).padStart(2, '0');
  const secs = String(paydaySec % 60).padStart(2, '0');
  const isStaff = hotelService.isStaff(profile);

  return html`
    <div className=${`nitro-root ${illuminaDark ? 'illumina-dark' : ''}`} style=${{ display: visible ? 'block' : 'none' }}>

      <!-- NITRO BOOT SPLASH -->
      ${!bootReady && html`
        <div className="nitro-splash">
          <div className="nitro-logo-box">ARCH HOTEL V7</div>
          <div style=${{ fontSize: '13px', color: '#b0c4de', fontWeight: 700 }}>
            ${bootProgress < 40 ? 'Authenticating SSO Ticket with Arcturus Morningstar…' : bootProgress < 80 ? 'Loading Habbo FigureData & Furniture Sprites…' : 'Starting PixiJS WebGL Isometric Room Engine…'}
          </div>
          <div className="nitro-bar-shell">
            <div className="nitro-bar-fill" style=${{ width: `${bootProgress}%` }} />
          </div>
          <div style=${{ fontSize: '11px', color: '#69829e' }}>${EMULATOR_META.name} ${EMULATOR_META.version} · ${bootProgress}%</div>
        </div>
      `}

      <!-- PIXI ISOMETRIC ROOM STAGE -->
      <div ref=${stageRef} className="nitro-stage" />

      <!-- HOTEL VIEW (RECEPTION) -->
      ${inHotelView && html`
        <div className="nitro-hotelview">
          <div className="hv-skyline" />
          <div className="hv-container">
            <div className="hv-drapery">
              <div className="hv-stage">
                <img className="pixelated" src=${getAvatarUrl({ figure: profile.figure, direction: 2, headDirection: 3, action: 'wav', gesture: 'sml', size: 'l' })} alt=${profile.username} />
              </div>
              <div style=${{ fontWeight: 900, fontSize: '17px' }}>${profile.username}</div>
              <div style=${{ fontSize: '12px', color: '#a9bfd6', margin: '4px 0 12px' }}>${profile.motto}</div>
              <div style=${{ display: 'flex', justifyContent: 'center', gap: '4px', marginBottom: '14px' }}>
                ${(profile.equipped_badges || []).map(code => html`
                  <div key=${code} className="badge-slot"><img src=${getBadgeUrl(code)} alt=${code} /></div>
                `)}
              </div>
              <button className="il-btn il-btn-green" style=${{ width: '100%', padding: '10px' }} onClick=${() => setInHotelView(false)}>
                Return to ${currentRoom?.name || 'Welcome Lounge'} →
              </button>
            </div>

            <div className="hv-promos">
              <div className="hv-promo-card">
                <div style=${{ fontSize: '11px', color: '#b87409', fontWeight: 900, textTransform: 'uppercase' }}>${EMULATOR_META.name} · Hotel Reception</div>
                <h3 style=${{ margin: '4px 0 8px', fontSize: '20px' }}>Next Hotel Payday in ${mins}:${secs}</h3>
                <p style=${{ margin: '0 0 12px', fontSize: '13px', color: '#47525e', lineHeight: 1.5 }}>
                  Active citizens receive automatic Credits, Duckets, and Diamonds every 15 minutes! Super VIP &amp; Staff earn <strong>2× Double Payday</strong> bonuses.
                </p>
                <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="il-btn il-btn-blue" onClick=${() => { setInHotelView(false); toggleWin('navigator', true); }}>🧭 Public Navigator</button>
                  <button className="il-btn il-btn-gold" onClick=${() => { setInHotelView(false); toggleWin('catalog', true); }}>🛍️ Rare Catalogue</button>
                  <button className="il-btn" onClick=${onOpenWeb}>🌐 Peace V7 Web CMS</button>
                  ${isStaff && html`<button className="il-btn il-btn-red" onClick=${onOpenHK}>🛡️ Staff Housekeeping</button>`}
                </div>
              </div>

              <div className="hv-promo-card">
                <div style=${{ fontSize: '11px', color: '#1f7a34', fontWeight: 900, textTransform: 'uppercase' }}>Featured Public Rooms</div>
                <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px', marginTop: '8px' }}>
                  ${rooms.slice(0, 4).map(r => html`
                    <button key=${r.id} className="il-btn" style=${{ justifyContent: 'space-between', padding: '9px 11px' }} onClick=${() => enterRoom(r)}>
                      <span>${r.name}</span>
                      <span style=${{ color: '#ffd84d' }}>→</span>
                    </button>
                  `)}
                </div>
              </div>
            </div>
          </div>
        </div>
      `}

      <!-- RISING HABBO CHAT BUBBLES -->
      ${!inHotelView && html`
        <div className="bubble-layer">
          ${bubbles.map(b => {
            const st = BUBBLE_STYLES[b.bubbleStyle] || BUBBLE_STYLES[0];
            return html`
              <div
                key=${b.id}
                className=${`habbo-bubble ${b.chatType === 'shout' ? 'shout' : ''} ${b.chatType === 'whisper' ? 'whisper' : ''}`}
                style=${{ left: `${b.x}px`, top: `${b.y}px`, background: st.bg, borderColor: st.border, color: st.text }}
              >
                <div className="habbo-bubble-strip" style=${{ background: st.strip }}>
                  <img src=${getAvatarUrl({ figure: b.figure, direction: 2, headDirection: 2, headonly: true, size: 's' })} alt="" />
                </div>
                <div className="habbo-bubble-content">
                  <strong>${b.username}: </strong>
                  <span>${b.message}</span>
                </div>
              </div>
            `;
          })}
        </div>
      `}

      <!-- TOP-LEFT ROOM INFO PILL -->
      ${!inHotelView && currentRoom && html`
        <div className="room-overlay-pill">
          <h4>${currentRoom.name}</h4>
          <small>Owner: <strong>${currentRoom.owner_name}</strong> · 👥 ${onlinePeers + (ROOM_BOTS[currentRoom.id]?.length || 0)} · ♥ ${currentRoom.likes || 0}</small>
        </div>
      `}

      <!-- LEFT VERTICAL HABBO R63B ROOM RAIL -->
      ${!inHotelView && html`
        <div className="left-room-rail">
          <div className="rail-box">
            <button className="il-btn il-btn-xs" title="Room Settings & Wired" onClick=${() => toggleWin('roomtools')}>⚙️ Settings</button>
            <button className="il-btn il-btn-xs" title="Zoom In" onClick=${() => engineRef.current?.setZoom(engineRef.current.zoom + 0.25)}>🔍 +</button>
            <button className="il-btn il-btn-xs" title="Zoom Out" onClick=${() => engineRef.current?.setZoom(engineRef.current.zoom - 0.25)}>🔍 −</button>
            <button className="il-btn il-btn-xs" title="Center Room" onClick=${() => { engineRef.current?.setZoom(1); engineRef.current?.centerCamera(); }}>🎯 1:1</button>
            <button className="il-btn il-btn-xs" title="Like Room" onClick=${async () => {
              if (!currentRoom) return;
              const likes = await hotelService.likeRoom(currentRoom);
              setCurrentRoom({ ...currentRoom, likes });
              onToast?.('♥ Liked this room!');
            }}>♥ Like</button>
            <button className="il-btn il-btn-xs il-btn-gold" title="Arcturus Morningstar Server Info (:about)" onClick=${() => toggleWin('about')}>⭐ :about</button>
          </div>
        </div>
      `}

      <!-- PLACEMENT BANNER -->
      ${placementBanner && html`
        <div className="mode-banner">
          <span>${placementBanner}</span>
          <button className="il-btn il-btn-red il-btn-xs" onClick=${() => {
            if (engineRef.current) {
              engineRef.current.placementMode = null;
              engineRef.current.movingFurni = null;
            }
            setPlacementBanner(null);
          }}>Cancel (Esc)</button>
        </div>
      `}

      <!-- TOP-RIGHT HABBO PURSE & HOUSEKEEPING SHORTCUT -->
      <div className="illumina-purse">
        <div className="purse-bar">
          <span className="currency-tag" title="Credits"><span className="coin-dot coin-cr" /> ${(profile.credits || 0).toLocaleString()}</span>
          <span className="currency-tag" title="Duckets"><span className="coin-dot coin-dk" /> ${(profile.duckets || 0).toLocaleString()}</span>
          <span className="currency-tag" title="Diamonds"><span className="coin-dot coin-dm" /> ${(profile.diamonds || 0).toLocaleString()}</span>
          <span style=${{ fontSize: '11px', color: '#ffe05c', borderLeft: '1px solid #444', paddingLeft: '8px' }}>⏱ ${mins}:${secs}</span>
        </div>
        <div style=${{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          ${isStaff && html`
            <button className="il-btn il-btn-red il-btn-xs" onClick=${onOpenHK} title="Open Arcturus Staff Housekeeping">🛡️ Housekeeping</button>
          `}
          <button className="il-btn il-btn-gold il-btn-xs" onClick=${onOpenWeb}>🌐 Web CMS</button>
          <button className="il-btn il-btn-xs" onClick=${() => setIlluminaDark(v => !v)}>${illuminaDark ? '☀️ Classic R63B' : '🌙 Dark UI'}</button>
          <button className="il-btn il-btn-xs" onClick=${() => { sound.enabled = !sound.enabled; onToast?.(`Sound ${sound.enabled ? 'ON' : 'MUTED'}`); }}>🔊</button>
          <button className="il-btn il-btn-xs" onClick=${() => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
            else document.exitFullscreen?.();
          }}>⛶</button>
        </div>
      </div>

      <!-- BOTTOM-RIGHT AVATAR INFOSTAND (With Trade & Staff Mod Controls!) -->
      ${!inHotelView && selectedAvatar && html`
        <div className="infostand">
          <div className="infostand-head">
            <span>${selectedAvatar.username} <small style=${{ color: '#ffe05c' }}>[${selectedAvatar.rank || 'Habbo'}]</small></span>
            <button className="il-close" onClick=${() => setSelectedAvatar(null)}>×</button>
          </div>
          <div className="infostand-body">
            <div className="infostand-avatar-box">
              <img src=${getAvatarUrl({ figure: selectedAvatar.figure, direction: 4, headDirection: 3, gesture: 'sml', size: 'm' })} alt=${selectedAvatar.username} />
            </div>
            <div className="infostand-badges">
              ${Array.from({ length: 4 }).map((_, idx) => {
                const code = (selectedAvatar.badges || [])[idx];
                return html`<div key=${idx} className="badge-slot">${code ? html`<img src=${getBadgeUrl(code)} alt=${code} title=${code} />` : null}</div>`;
              })}
            </div>
          </div>
          <div className="infostand-motto">${selectedAvatar.motto || 'Peace & pixels!'}</div>
          <div className="infostand-actions">
            <button className="il-btn il-btn-xs il-btn-blue" onClick=${() => executeCommand(':wave')}>👋 Wave</button>
            <button className="il-btn il-btn-xs" onClick=${() => executeCommand(':dance')}>💃 Dance</button>
            <button className="il-btn il-btn-xs" onClick=${() => executeCommand(':sit')}>🪑 Sit</button>
            ${!selectedAvatar.isMe && html`
              <button className="il-btn il-btn-xs il-btn-green" onClick=${() => {
                if (respectsLeft <= 0) { onToast?.('No daily respects left!'); return; }
                setRespectsLeft(r => r - 1);
                sound.credits();
                const msg = `* gives respect to ${selectedAvatar.username}! (${respectsLeft - 1} left) *`;
                pushBubble({ username: profile.username, figure: profile.figure, message: msg, chatType: 'talk', bubbleStyle: 5 });
                hotelService.sendRoomChat(currentRoom.id, msg, 'talk');
              }}>★ Respect (${respectsLeft})</button>
              <button className="il-btn il-btn-xs il-btn-gold" onClick=${() => {
                setTradePartner(selectedAvatar);
                setTradeOffer([]);
                toggleWin('trade', true);
              }}>🔄 Trade</button>
              ${!selectedAvatar.isBot && html`
                <button className="il-btn il-btn-xs" onClick=${async () => {
                  try { await hotelService.requestFriend(selectedAvatar.id); onToast?.(`Friend request sent to ${selectedAvatar.username}!`); }
                  catch (err) { onToast?.(err.message); }
                }}>+ Friend</button>
              `}
            `}
          </div>
          ${isStaff && !selectedAvatar.isMe && !selectedAvatar.isBot && html`
            <div style=${{ borderTop: '1px solid rgba(255,255,255,0.14)', marginTop: '7px', paddingTop: '7px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              <button className="il-btn il-btn-xs il-btn-gold" onClick=${() => executeCommand(`:give ${selectedAvatar.username} credits 5000`)}>+5k Cr</button>
              <button className="il-btn il-btn-xs" onClick=${() => executeCommand(`:mute ${selectedAvatar.username} 10`)}>🔇 Mute</button>
              <button className="il-btn il-btn-xs il-btn-red" onClick=${() => executeCommand(`:kick ${selectedAvatar.username}`)}>👢 Kick</button>
              <button className="il-btn il-btn-xs il-btn-red" onClick=${() => executeCommand(`:ban ${selectedAvatar.username}`)}>🔨 Ban</button>
            </div>
          `}
        </div>
      `}

      <!-- BOTTOM-RIGHT FURNITURE INFOSTAND -->
      ${!inHotelView && selectedFurni && html`
        <div className="infostand">
          <div className="infostand-head">
            <span>${FURNI_BY_KEY[selectedFurni.furni_key]?.name || selectedFurni.furni_key}</span>
            <button className="il-close" onClick=${() => setSelectedFurni(null)}>×</button>
          </div>
          <div style=${{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div className="infostand-avatar-box" style=${{ width: '84px', height: '84px' }}>
              <img src=${getFurniRenderUrl(selectedFurni.furni_key, { direction: selectedFurni.rot || 2, state: selectedFurni.state || 0, size: 64 })} alt="" />
            </div>
            <div style=${{ fontSize: '11px', color: '#cfd8e3', lineHeight: 1.4 }}>
              ${FURNI_BY_KEY[selectedFurni.furni_key]?.desc || 'Authentic Habbo furniture.'}
              <div style=${{ marginTop: '4px', color: '#ffe05c' }}>Tile (${selectedFurni.x}, ${selectedFurni.y}) · Z:${selectedFurni.z || 0}</div>
            </div>
          </div>
          <div className="infostand-actions">
            <button className="il-btn il-btn-xs il-btn-blue" onClick=${async () => {
              const dirs = FURNI_BY_KEY[selectedFurni.furni_key]?.dirs || [0, 2, 4, 6];
              const nextRot = dirs[(dirs.indexOf(selectedFurni.rot) + 1) % dirs.length];
              await hotelService.moveOrRotateFurni(currentRoom.id, selectedFurni, { rot: nextRot });
              engineRef.current?.upsertItem({ ...selectedFurni, rot: nextRot });
              setSelectedFurni({ ...selectedFurni, rot: nextRot });
            }}>↻ Rotate</button>
            <button className="il-btn il-btn-xs" onClick=${() => {
              if (!engineRef.current) return;
              engineRef.current.movingFurni = { ...selectedFurni };
              setPlacementBanner(`Moving ${FURNI_BY_KEY[selectedFurni.furni_key]?.name} — Click new tile · Press R to rotate`);
            }}>✥ Move</button>
            <button className="il-btn il-btn-xs il-btn-green" onClick=${() => handleInteractFurni(selectedFurni)}>⚡ Use</button>
            <button className="il-btn il-btn-xs il-btn-red" onClick=${async () => {
              try {
                await hotelService.pickupFurni(currentRoom.id, selectedFurni);
                engineRef.current?.removeItem(selectedFurni.id);
                setSelectedFurni(null);
                setInventory(await hotelService.getInventory());
                sound.place();
              } catch { onToast?.('Only the owner or Staff can pick up that furniture.'); }
            }}>📦 Pick up</button>
          </div>
        </div>
      `}

      <!-- ==================== DRAGGABLE HABBO WINDOWS ==================== -->

      <!-- ARCTURUS MORNINGSTAR :ABOUT POPUP -->
      ${windows.about && html`
        <${IlluminaWindow}
          title="⭐ Arcturus Morningstar Emulator"
          width=${410}
          initialX=${260}
          initialY=${92}
          zIndex=${winZ.about || 65}
          onFocus=${() => focusWin('about')}
          onClose=${() => toggleWin('about', false)}
        >
          <div style=${{ display: 'flex', gap: '14px', alignItems: 'center', padding: '6px' }}>
            <img src=${getBadgeUrl('ADM')} alt="Arcturus" style=${{ width: '44px', height: '44px' }} />
            <div>
              <div style=${{ fontWeight: 900, fontSize: '15px' }}>${EMULATOR_META.name} ${EMULATOR_META.version}</div>
              <div style=${{ fontSize: '11px', color: 'var(--il-muted)' }}>${EMULATOR_META.build}</div>
              <div style=${{ fontSize: '11px', color: 'var(--il-muted)', marginTop: '2px' }}>Client: ${EMULATOR_META.client}</div>
            </div>
          </div>
          <div style=${{ background: 'var(--il-win-card)', border: '1px solid var(--il-input-border)', borderRadius: '6px', padding: '10px', marginTop: '8px', fontSize: '12px', lineHeight: 1.65 }}>
            <div><strong>Active SSO Ticket:</strong> <code>${(profile.auth_ticket || 'SSO-MORNINGSTAR-ACTIVE').slice(0, 28)}</code></div>
            <div><strong>Citizens in Room:</strong> ${onlinePeers + (ROOM_BOTS[currentRoom?.id]?.length || 0)}</div>
            <div><strong>Loaded Public &amp; Guest Rooms:</strong> ${rooms.length}</div>
            <div><strong>Catalogue Items Loaded:</strong> ${FURNI_CATALOG.length} verified classnames</div>
            <div style=${{ fontSize: '11px', color: 'var(--il-muted)', marginTop: '6px' }}>Credits: ${EMULATOR_META.authors}</div>
          </div>
        <//>
      `}

      <!-- SAFE TRADE WINDOW -->
      ${windows.trade && tradePartner && html`
        <${IlluminaWindow}
          title=${`🔄 Safe Trade with ${tradePartner.username}`}
          width=${450}
          initialX=${200}
          initialY=${90}
          zIndex=${winZ.trade || 62}
          onFocus=${() => focusWin('trade')}
          onClose=${() => toggleWin('trade', false)}
        >
          <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div style=${{ background: 'var(--il-win-card)', border: '1px solid var(--il-input-border)', borderRadius: '6px', padding: '8px' }}>
              <div style=${{ fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>Your Offer (${tradeOffer.length}/6)</div>
              <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', minHeight: '88px' }}>
                ${Array.from({ length: 6 }).map((_, idx) => {
                  const it = tradeOffer[idx];
                  return html`
                    <div key=${idx} className="icon-cell" style=${{ height: '42px' }} onClick=${() => it && setTradeOffer(o => o.filter((_, j) => j !== idx))}>
                      ${it ? html`<img src=${getFurniIconUrl(it.furni_key)} alt="" />` : null}
                    </div>
                  `;
                })}
              </div>
            </div>
            <div style=${{ background: 'var(--il-win-card)', border: '1px solid var(--il-input-border)', borderRadius: '6px', padding: '8px' }}>
              <div style=${{ fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>${tradePartner.username}'s Box</div>
              <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', minHeight: '88px' }}>
                ${Array.from({ length: 6 }).map((_, idx) => html`
                  <div key=${idx} className="icon-cell" style=${{ height: '42px' }}>
                    ${idx === 0 && tradePartner.isBot ? html`<img src=${getFurniIconUrl('CF_50_goldbar')} alt="" title="50c Gold Bar" />` : null}
                  </div>
                `)}
              </div>
            </div>
          </div>
          <div style=${{ fontSize: '11px', fontWeight: 800, marginBottom: '4px' }}>Click your inventory items below to add to offer:</div>
          <div className="icon-grid" style=${{ maxHeight: '110px' }}>
            ${inventory.slice(0, 18).map(it => html`
              <div key=${it.id} className="icon-cell" style=${{ height: '44px' }} onClick=${() => {
                if (tradeOffer.length < 6 && !tradeOffer.find(x => x.id === it.id)) setTradeOffer([...tradeOffer, it]);
              }}>
                <img src=${getFurniIconUrl(it.furni_key)} alt="" />
              </div>
            `)}
          </div>
          <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '8px' }}>
            <button className="il-btn" onClick=${() => toggleWin('trade', false)}>Cancel</button>
            <button className="il-btn il-btn-green" onClick=${() => {
              sound.credits();
              onToast?.(`🤝 Trade offer confirmed with ${tradePartner.username}!`);
              toggleWin('trade', false);
            }}>Confirm Trade</button>
          </div>
        <//>
      `}

      <!-- 1. NAVIGATOR -->
      ${windows.navigator && html`
        <${IlluminaWindow}
          title="🧭 Room Navigator"
          width=${440}
          initialX=${72}
          initialY=${62}
          zIndex=${winZ.navigator || 45}
          onFocus=${() => focusWin('navigator')}
          onClose=${() => toggleWin('navigator', false)}
        >
          <div className="il-tabs">
            ${['All', 'Public', 'Trading', 'Games', 'VIP', '+ Create Room'].map(t => html`
              <button key=${t} className=${`il-tab ${navTab === t ? 'active' : ''}`} onClick=${() => setNavTab(t)}>${t}</button>
            `)}
          </div>
          ${navTab === '+ Create Room' ? html`
            <form style=${{ display: 'grid', gap: '8px' }} onSubmit=${async (e) => {
              e.preventDefault();
              const created = await hotelService.createRoom({
                name: newRoom.name,
                description: newRoom.desc,
                category: newRoom.cat,
                modelKey: newRoom.model,
                floorColor: newRoom.floor,
                wallColor: newRoom.wall
              });
              setRooms(prev => [created, ...prev]);
              await enterRoom(created);
              toggleWin('navigator', false);
              onToast?.(`🏨 Created "${created.name}"!`);
            }}>
              <input className="il-input" placeholder="Room name (e.g. Royal Trade Palace)" required value=${newRoom.name} onChange=${e => setNewRoom({ ...newRoom, name: e.target.value })} />
              <input className="il-input" placeholder="Room description" value=${newRoom.desc} onChange=${e => setNewRoom({ ...newRoom, desc: e.target.value })} />
              <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <select className="il-select" value=${newRoom.cat} onChange=${e => setNewRoom({ ...newRoom, cat: e.target.value })}>
                  <option value="Hangout">Hangout</option>
                  <option value="Trading">Trading &amp; Casino</option>
                  <option value="Games">Events &amp; Games</option>
                  <option value="VIP">VIP Lounge</option>
                </select>
                <select className="il-select" value=${newRoom.model} onChange=${e => setNewRoom({ ...newRoom, model: e.target.value })}>
                  ${Object.entries(ROOM_MODELS).map(([k, m]) => html`<option key=${k} value=${k}>${m.name}</option>`)}
                </select>
              </div>
              <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px', fontWeight: 700 }}>
                <label>Floor Tone <input type="color" value=${newRoom.floor} onChange=${e => setNewRoom({ ...newRoom, floor: e.target.value })} style=${{ width: '100%', height: '28px' }} /></label>
                <label>Wall Paint <input type="color" value=${newRoom.wall} onChange=${e => setNewRoom({ ...newRoom, wall: e.target.value })} style=${{ width: '100%', height: '28px' }} /></label>
              </div>
              <button className="il-btn il-btn-green" type="submit">Create &amp; Enter Room</button>
            </form>
          ` : html`
            <input className="il-input" placeholder="Search rooms by name or owner…" value=${navSearch} onChange=${e => setNavSearch(e.target.value)} style=${{ marginBottom: '8px' }} />
            <div style=${{ display: 'grid', gap: '6px', maxHeight: '320px', overflowY: 'auto' }}>
              ${rooms
                .filter(r => (navTab === 'All' || r.category === navTab) && (`${r.name} ${r.owner_name}`).toLowerCase().includes(navSearch.toLowerCase()))
                .map(r => {
                  const occ = currentRoom?.id === r.id ? onlinePeers + (ROOM_BOTS[r.id]?.length || 0) : (ROOM_BOTS[r.id]?.length || 0);
                  return html`
                    <div key=${r.id} className="nav-room-item" onClick=${() => { enterRoom(r); toggleWin('navigator', false); }}>
                      <div>
                        <div style=${{ fontWeight: 800, fontSize: '13px' }}>${r.name}</div>
                        <div style=${{ fontSize: '11px', color: 'var(--il-muted)' }}>${r.category} · Owner: ${r.owner_name} · ♥ ${r.likes || 0}</div>
                      </div>
                      <span className=${`pop-pill ${occ === 0 ? 'empty' : occ >= 3 ? 'hot' : ''}`}>👥 ${occ}</span>
                    </div>
                  `;
                })}
            </div>
          `}
        <//>
      `}

      <!-- 2. CATALOGUE -->
      ${windows.catalog && html`
        <${IlluminaWindow}
          title="🛍️ Habbo Catalogue"
          width=${590}
          initialX=${120}
          initialY=${54}
          zIndex=${winZ.catalog || 46}
          onFocus=${() => focusWin('catalog')}
          onClose=${() => toggleWin('catalog', false)}
        >
          <div className="cat-split">
            <div className="cat-nav">
              ${CATALOG_CATEGORIES.map(c => html`
                <button
                  key=${c.id}
                  className=${`cat-nav-item ${catPage === c.id ? 'active' : ''}`}
                  onClick=${() => {
                    setCatPage(c.id);
                    const first = FURNI_CATALOG.find(f => f.page === c.id);
                    if (first) setSelectedCatItem(first);
                  }}
                >
                  <span>${c.icon}</span>
                  <span>${c.name}</span>
                </button>
              `)}
            </div>

            <div>
              ${catPage === 'frontpage' ? html`
                <div style=${{ padding: '14px', background: 'var(--il-win-card)', borderRadius: '6px', border: '1px solid var(--il-input-border)' }}>
                  <h3 style=${{ margin: '0 0 8px' }}>Peace / Arch V7 Rare Shop</h3>
                  <p style=${{ fontSize: '12px', lineHeight: 1.55, color: 'var(--il-muted)' }}>
                    Browse authentic isometric Habbo furniture powered by Arcturus Morningstar. Stack Gold Bars &amp; Holo-Dice on Polyfon Booths, furnish VIP stages with Classic Thrones, or collect LTD Dino Eggs!
                  </p>
                  <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                    <button className="il-btn il-btn-gold" onClick=${() => { setCatPage('rares'); setSelectedCatItem(FURNI_CATALOG[0]); }}>👑 Classic Rares</button>
                    <button className="il-btn il-btn-blue" onClick=${() => { setCatPage('casino'); setSelectedCatItem(FURNI_CATALOG.find(f => f.page === 'casino')); }}>🎲 Casino &amp; Holo-Dice</button>
                  </div>
                </div>
              ` : html`
                ${selectedCatItem && html`
                  <div className="cat-preview-stage">
                    <div style=${{ flex: 1 }}>
                      <div style=${{ fontWeight: 900, fontSize: '14px' }}>${selectedCatItem.name}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--il-muted)', margin: '4px 0 8px' }}>${selectedCatItem.desc}</div>
                      <div style=${{ display: 'flex', gap: '8px', fontSize: '12px', fontWeight: 800 }}>
                        ${selectedCatItem.credits > 0 && html`<span style=${{ color: '#c48200' }}>🪙 ${(selectedCatItem.credits * buyQty).toLocaleString()}c</span>`}
                        ${selectedCatItem.duckets > 0 && html`<span style=${{ color: '#8e24aa' }}>🦆 ${(selectedCatItem.duckets * buyQty).toLocaleString()}</span>`}
                        ${selectedCatItem.diamonds > 0 && html`<span style=${{ color: '#0284c7' }}>💎 ${selectedCatItem.diamonds * buyQty}</span>`}
                      </div>
                    </div>
                    <div style=${{ textAlign: 'center' }}>
                      <img src=${getFurniRenderUrl(selectedCatItem.key, { direction: catPreviewDir, state: 1, size: 64 })} alt=${selectedCatItem.name} style=${{ maxHeight: '88px' }} />
                      <div><button className="il-btn il-btn-xs" onClick=${() => setCatPreviewDir(d => (d + 2) % 8)}>↻</button></div>
                    </div>
                  </div>
                `}

                <div className="icon-grid">
                  ${FURNI_CATALOG.filter(f => f.page === catPage).map(f => html`
                    <div
                      key=${f.key}
                      className=${`icon-cell ${selectedCatItem?.key === f.key ? 'selected' : ''}`}
                      onClick=${() => setSelectedCatItem(f)}
                      title=${f.name}
                    >
                      <img src=${getFurniIconUrl(f.key)} alt=${f.name} />
                    </div>
                  `)}
                </div>

                ${selectedCatItem && html`
                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '8px' }}>
                    <div style=${{ display: 'flex', gap: '4px' }}>
                      ${[1, 5, 10].map(q => html`
                        <button key=${q} className=${`il-btn il-btn-xs ${buyQty === q ? 'il-btn-blue' : ''}`} onClick=${() => setBuyQty(q)}>×${q}</button>
                      `)}
                    </div>
                    <button className="il-btn il-btn-green" onClick=${async () => {
                      try {
                        await hotelService.buyCatalogItem(selectedCatItem, buyQty);
                        sound.credits();
                        setInventory(await hotelService.getInventory());
                        onToast?.(`🛍️ Purchased ${buyQty}× ${selectedCatItem.name}!`);
                      } catch (err) { onToast?.(err.message); }
                    }}>Buy Now</button>
                  </div>
                `}
              `}
            </div>
          </div>
        <//>
      `}

      <!-- 3. INVENTORY & BADGES -->
      ${windows.inventory && html`
        <${IlluminaWindow}
          title="🎒 Inventory"
          width=${470}
          initialX=${160}
          initialY=${74}
          zIndex=${winZ.inventory || 47}
          onFocus=${() => focusWin('inventory')}
          onClose=${() => toggleWin('inventory', false)}
        >
          <div className="il-tabs">
            <button className=${`il-tab ${invTab === 'furni' ? 'active' : ''}`} onClick=${() => setInvTab('furni')}>🪑 Furni (${inventory.length})</button>
            <button className=${`il-tab ${invTab === 'badges' ? 'active' : ''}`} onClick=${() => setInvTab('badges')}>🛡️ Badges (${(profile.badges || []).length})</button>
          </div>

          ${invTab === 'furni' ? html`
            ${groupedInventory.length === 0 ? html`
              <div style=${{ padding: '24px', textAlign: 'center', color: 'var(--il-muted)', fontSize: '12px' }}>
                Your inventory is empty — open the Catalogue to buy Rares &amp; Club Sofas!
              </div>
            ` : html`
              ${(selectedInvGroup || groupedInventory[0]) && (() => {
                const grp = groupedInventory.find(g => g.furniKey === selectedInvGroup?.furniKey) || groupedInventory[0];
                return html`
                  <div className="cat-preview-stage">
                    <div>
                      <div style=${{ fontWeight: 900, fontSize: '14px' }}>${grp.def?.name || grp.furniKey}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--il-muted)', margin: '4px 0 10px' }}>In stack: <strong>×${grp.ids.length}</strong></div>
                      <button className="il-btn il-btn-green" onClick=${() => {
                        if (!engineRef.current) return;
                        setInHotelView(false);
                        const dirs = grp.def?.dirs || [0, 2, 4, 6];
                        engineRef.current.placementMode = { invId: grp.ids[0], furniKey: grp.furniKey, rot: dirs[0] };
                        setPlacementBanner(`Placing ${grp.def?.name || grp.furniKey} — Click floor tile · Press R to rotate`);
                        toggleWin('inventory', false);
                      }}>Place in room</button>
                    </div>
                    <img src=${getFurniRenderUrl(grp.furniKey, { direction: 2, state: 0, size: 64 })} alt="" style=${{ maxHeight: '86px' }} />
                  </div>
                `;
              })()}
              <div className="icon-grid">
                ${groupedInventory.map(g => html`
                  <div
                    key=${g.furniKey}
                    className=${`icon-cell ${(selectedInvGroup?.furniKey || groupedInventory[0]?.furniKey) === g.furniKey ? 'selected' : ''}`}
                    onClick=${() => setSelectedInvGroup(g)}
                  >
                    <img src=${getFurniIconUrl(g.furniKey)} alt=${g.furniKey} />
                    ${g.ids.length > 1 && html`<span className="stack-count">×${g.ids.length}</span>`}
                  </div>
                `)}
              </div>
            `}
          ` : html`
            <div style=${{ fontSize: '11px', color: 'var(--il-muted)', marginBottom: '8px' }}>
              Click any owned badge to wear or remove (up to 4 equipped slots):
            </div>
            <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: '6px' }}>
              ${HABBO_BADGES.filter(b => (profile.badges || []).includes(b.code) || ['HC1', 'VIP', 'ACH_RegistrationDuration1'].includes(b.code)).map(b => {
                const active = (profile.equipped_badges || []).includes(b.code);
                return html`
                  <div
                    key=${b.code}
                    className="nav-room-item"
                    style=${active ? { borderColor: '#e09812' } : undefined}
                    onClick=${async () => {
                      const cur = profile.equipped_badges || [];
                      const next = active ? cur.filter(x => x !== b.code) : [...cur, b.code].slice(-4);
                      await hotelService.updateProfile({ equipped_badges: next });
                      hotelService.broadcastRoom('avatar', { id: profile.id, patch: { badges: next } });
                    }}
                  >
                    <div style=${{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <img src=${getBadgeUrl(b.code)} alt=${b.code} />
                      <div>
                        <div style=${{ fontWeight: 800, fontSize: '12px' }}>${b.title}</div>
                        <div style=${{ fontSize: '10px', color: 'var(--il-muted)' }}>${b.code}</div>
                      </div>
                    </div>
                    <span style=${{ fontSize: '11px', fontWeight: 900, color: active ? '#d9820b' : 'var(--il-muted)' }}>${active ? 'WORN' : 'WEAR'}</span>
                  </div>
                `;
              })}
            </div>
          `}
        <//>
      `}

      <!-- 4. AVATAR WARDROBE -->
      ${windows.wardrobe && html`
        <${IlluminaWindow}
          title="👕 Avatar Wardrobe & Figure Editor"
          width=${570}
          initialX=${130}
          initialY=${52}
          zIndex=${winZ.wardrobe || 48}
          onFocus=${() => focusWin('wardrobe')}
          onClose=${() => toggleWin('wardrobe', false)}
        >
          <div className="il-tabs">
            ${[
              ['hr', '💇 Hair'], ['hd', '🙂 Body/Skin'], ['ch', '👕 Tops'], ['cc', '🧥 Jackets'],
              ['lg', '👖 Bottoms'], ['sh', '👟 Shoes'], ['ha', '🎩 Hats'], ['ea', '🕶️ Eyewear'],
              ['fa', '🧔 Masks'], ['presets', '⭐ Presets']
            ].map(([k, label]) => html`
              <button key=${k} className=${`il-tab ${wPart === k ? 'active' : ''}`} onClick=${() => setWPart(k)}>${label}</button>
            `)}
          </div>

          <div className="wardrobe-layout">
            <div className="wardrobe-stage">
              <div style=${{ display: 'flex', gap: '6px' }}>
                <button className=${`il-btn il-btn-xs ${wGender === 'M' ? 'il-btn-blue' : ''}`} onClick=${() => { setWGender('M'); setWFigureMap(parseFigure(PRESET_OUTFITS[0].figure)); }}>♂ Boy</button>
                <button className=${`il-btn il-btn-xs ${wGender === 'F' ? 'il-btn-blue' : ''}`} onClick=${() => { setWGender('F'); setWFigureMap(parseFigure(PRESET_OUTFITS[3].figure)); }}>♀ Girl</button>
              </div>
              <img src=${getAvatarUrl({ figure: draftFigureStr, direction: wDir, headDirection: wDir, gesture: 'sml', size: 'l' })} alt="Preview" />
              <div style=${{ display: 'flex', gap: '6px' }}>
                <button className="il-btn il-btn-xs" onClick=${() => setWDir(d => (d + 7) % 8)}>◀ Rotate</button>
                <button className="il-btn il-btn-xs" onClick=${() => setWDir(d => (d + 1) % 8)}>Rotate ▶</button>
              </div>
            </div>

            <div>
              ${wPart === 'presets' ? html`
                <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  ${PRESET_OUTFITS.map(p => html`
                    <div key=${p.name} className="nav-room-item" onClick=${() => { setWGender(p.gender); setWFigureMap(parseFigure(p.figure)); }}>
                      <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img src=${getAvatarUrl({ figure: p.figure, headonly: true, size: 's' })} alt="" />
                        <span style=${{ fontWeight: 800, fontSize: '12px' }}>${p.name}</span>
                      </div>
                    </div>
                  `)}
                </div>
              ` : html`
                <div className="set-grid">
                  ${(() => {
                    const list = Array.isArray(FIGURE_SETS[wPart]) ? FIGURE_SETS[wPart] : (FIGURE_SETS[wPart]?.[wGender] || []);
                    return list.map(setId => {
                      const tempMap = { ...wFigureMap, [wPart]: { setId, color1: wFigureMap[wPart]?.color1 || (wPart === 'hd' ? 1 : 66) } };
                      const thumbFig = serializeFigure(tempMap);
                      const headFocus = ['hr', 'hd', 'ha', 'ea', 'fa'].includes(wPart);
                      return html`
                        <div
                          key=${setId}
                          className=${`set-thumb ${(wFigureMap[wPart]?.setId || 0) === setId ? 'active' : ''}`}
                          onClick=${() => selectWardrobeSet(wPart, setId)}
                        >
                          ${setId === 0
                            ? html`<span style=${{ fontSize: '11px', fontWeight: 800, color: 'var(--il-muted)' }}>None</span>`
                            : html`<img src=${getAvatarUrl({ figure: thumbFig, direction: 2, headDirection: 2, headonly: headFocus, size: 's' })} alt=${setId} />`}
                        </div>
                      `;
                    });
                  })()}
                </div>

                <div className="palette-bar">
                  ${(wPart === 'hd' ? FIGURE_PALETTES.skin : wPart === 'hr' ? FIGURE_PALETTES.hair : FIGURE_PALETTES.clothes).map(c => html`
                    <button
                      key=${c.id}
                      type="button"
                      className=${`color-chip ${wFigureMap[wPart]?.color1 === c.id ? 'active' : ''}`}
                      style=${{ background: c.hex }}
                      title=${c.name}
                      onClick=${() => selectWardrobeColor(wPart, c.id)}
                    />
                  `)}
                </div>
              `}

              <div style=${{ marginTop: '10px', display: 'grid', gap: '6px' }}>
                <input className="il-input" placeholder="Your Habbo Motto…" value=${wMotto} onChange=${e => setWMotto(e.target.value)} maxLength=${56} />
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <code style=${{ fontSize: '10px', color: 'var(--il-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${draftFigureStr}</code>
                  <button className="il-btn il-btn-green" onClick=${async () => {
                    await hotelService.updateProfile({ figure: draftFigureStr, gender: wGender, motto: wMotto });
                    hotelService.broadcastRoom('avatar', { id: profile.id, patch: { figure: draftFigureStr, motto: wMotto } });
                    sound.credits();
                    onToast?.('👕 Saved your Habbo figure & motto!');
                  }}>Save Look</button>
                </div>
              </div>
            </div>
          </div>
        <//>
      `}

      <!-- 5. MESSENGER CONSOLE -->
      ${windows.messenger && html`
        <${IlluminaWindow}
          title="💛 Habbo Console & Messenger"
          width=${420}
          initialX=${220}
          initialY=${74}
          zIndex=${winZ.messenger || 49}
          headerBg="linear-gradient(180deg, #e0a81b 0%, #a87508 100%)"
          onFocus=${() => focusWin('messenger')}
          onClose=${() => toggleWin('messenger', false)}
        >
          <div className="il-tabs">
            <button className=${`il-tab ${msgTab === 'friends' ? 'active' : ''}`} onClick=${() => { setMsgTab('friends'); refreshFriends(); }}>👥 Friends (${friends.length})</button>
            <button className=${`il-tab ${msgTab === 'search' ? 'active' : ''}`} onClick=${() => setMsgTab('search')}>🔍 Search Citizens</button>
            ${activeFriend && html`<button className=${`il-tab ${msgTab === 'chat' ? 'active' : ''}`} onClick=${() => setMsgTab('chat')}>💬 ${activeFriend.username}</button>`}
          </div>

          ${msgTab === 'friends' && html`
            <div style=${{ display: 'grid', gap: '6px' }}>
              ${friends.length === 0 ? html`
                <div style=${{ padding: '16px', fontSize: '12px', color: 'var(--il-muted)', textAlign: 'center' }}>
                  ${hotelService.isGuest
                    ? 'Sign in with a registered account (or Staff Admin) to save permanent Friends & Console DMs!'
                    : 'No friends yet — use Search Citizens or click a Habbo in the room!'}
                </div>
              ` : friends.map(f => html`
                <div key=${f.friendshipId} className="nav-room-item">
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src=${getAvatarUrl({ figure: f.friend.figure, headonly: true, size: 's' })} alt="" />
                    <div>
                      <div style=${{ fontWeight: 800, fontSize: '12px' }}>${f.friend.username}</div>
                      <div style=${{ fontSize: '10px', color: 'var(--il-muted)' }}>${f.status === 'pending' ? (f.isIncoming ? 'Incoming Request' : 'Request Sent') : (f.friend.motto || 'Online')}</div>
                    </div>
                  </div>
                  ${f.isIncoming ? html`
                    <button className="il-btn il-btn-green il-btn-xs" onClick=${async () => { await hotelService.acceptFriend(f.friendshipId); refreshFriends(); }}>Accept</button>
                  ` : f.status === 'accepted' ? html`
                    <button className="il-btn il-btn-blue il-btn-xs" onClick=${() => { setActiveFriend(f.friend); setMsgTab('chat'); }}>Chat</button>
                  ` : null}
                </div>
              `)}
            </div>
          `}

          ${msgTab === 'search' && html`
            <form style=${{ display: 'flex', gap: '6px', marginBottom: '8px' }} onSubmit=${async (e) => {
              e.preventDefault();
              setSearchResults(await hotelService.searchHabbos(searchQuery));
            }}>
              <input className="il-input" placeholder="Search citizen username…" value=${searchQuery} onChange=${e => setSearchQuery(e.target.value)} />
              <button className="il-btn il-btn-blue" type="submit">Search</button>
            </form>
            <div style=${{ display: 'grid', gap: '6px', maxHeight: '250px', overflowY: 'auto' }}>
              ${searchResults.map(u => html`
                <div key=${u.id} className="nav-room-item">
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src=${getAvatarUrl({ figure: u.figure, headonly: true, size: 's' })} alt="" />
                    <div>
                      <div style=${{ fontWeight: 800, fontSize: '12px' }}>${u.username}</div>
                      <div style=${{ fontSize: '10px', color: 'var(--il-muted)' }}>${u.rank} · ${u.motto}</div>
                    </div>
                  </div>
                  <button className="il-btn il-btn-gold il-btn-xs" onClick=${async () => {
                    try { await hotelService.requestFriend(u.id); onToast?.(`Friend request sent to ${u.username}!`); }
                    catch (err) { onToast?.(err.message); }
                  }}>+ Add</button>
                </div>
              `)}
            </div>
          `}

          ${msgTab === 'chat' && activeFriend && html`
            <div style=${{ display: 'grid', gap: '8px' }}>
              <div style=${{ height: '200px', overflowY: 'auto', background: 'var(--il-win-card)', padding: '8px', borderRadius: '6px', display: 'grid', gap: '5px', alignContent: 'start' }}>
                ${dmList.map(m => html`
                  <div key=${m.id} style=${{ fontSize: '12px' }}>
                    <strong style=${{ color: m.sender_id === profile.id ? '#b87409' : '#1c6ca6' }}>${m.sender_id === profile.id ? 'You' : activeFriend.username}: </strong>
                    <span>${m.message}</span>
                  </div>
                `)}
              </div>
              <form style=${{ display: 'flex', gap: '6px' }} onSubmit=${async (e) => {
                e.preventDefault();
                if (!dmInput.trim()) return;
                try {
                  const sent = await hotelService.sendDirectMessage(activeFriend.id, dmInput.trim());
                  setDmList(prev => [...prev, sent]);
                  setDmInput('');
                  sound.messenger();
                } catch (err) { onToast?.(err.message); }
              }}>
                <input className="il-input" placeholder=${`Message ${activeFriend.username}…`} value=${dmInput} onChange=${e => setDmInput(e.target.value)} />
                <button className="il-btn il-btn-gold" type="submit">Send</button>
              </form>
            </div>
          `}
        <//>
      `}

      <!-- 6. ROOM SETTINGS & WIRED -->
      ${windows.roomtools && currentRoom && html`
        <${IlluminaWindow}
          title="⚙️ Room Paint & Wired Triggers"
          width=${440}
          initialX=${105}
          initialY=${82}
          zIndex=${winZ.roomtools || 50}
          onFocus=${() => focusWin('roomtools')}
          onClose=${() => toggleWin('roomtools', false)}
        >
          <div style=${{ display: 'grid', gap: '10px' }}>
            <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px', fontWeight: 700 }}>
              <label>Floor Color
                <input type="color" value=${currentRoom.floor_color || '#989865'} style=${{ width: '100%', height: '30px' }} onChange=${async (e) => {
                  const col = e.target.value;
                  const next = { ...currentRoom, floor_color: col, floor_alt_color: col };
                  setCurrentRoom(next);
                  if (engineRef.current) { engineRef.current.room = next; engineRef.current.rebuildArchitecture(); }
                  await hotelService.updateRoomStyle(currentRoom.id, { floor_color: col, floor_alt_color: col });
                }} />
              </label>
              <label>Wall Paint
                <input type="color" value=${currentRoom.wall_color || '#9299a8'} style=${{ width: '100%', height: '30px' }} onChange=${async (e) => {
                  const col = e.target.value;
                  const next = { ...currentRoom, wall_color: col };
                  setCurrentRoom(next);
                  if (engineRef.current) { engineRef.current.room = next; engineRef.current.rebuildArchitecture(); }
                  await hotelService.updateRoomStyle(currentRoom.id, { wall_color: col });
                }} />
              </label>
            </div>

            <div style=${{ borderTop: '1px solid var(--il-input-border)', paddingTop: '8px' }}>
              <div style=${{ fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>⚡ Wired Triggers &amp; Effects (${wiredRules.length})</div>
              <form style=${{ display: 'grid', gap: '6px' }} onSubmit=${async (e) => {
                e.preventDefault();
                try {
                  const saved = await hotelService.addWiredRule(currentRoom.id, newWired);
                  const next = [...wiredRules, saved];
                  setWiredRules(next);
                  wiredRef.current = next;
                  onToast?.('⚡ Wired stack saved!');
                } catch { onToast?.('Only room owners or Staff can save Wired rules.'); }
              }}>
                <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <select className="il-select" value=${newWired.trigger_type} onChange=${e => setNewWired({ ...newWired, trigger_type: e.target.value })}>
                    <option value="user_says">Trigger: User Says</option>
                    <option value="user_enters">Trigger: User Enters</option>
                    <option value="furni_clicked">Trigger: Furni Used</option>
                  </select>
                  <input className="il-input" placeholder="Keyword / furni key" value=${newWired.trigger_param} onChange=${e => setNewWired({ ...newWired, trigger_param: e.target.value })} />
                </div>
                <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <select className="il-select" value=${newWired.effect_type} onChange=${e => setNewWired({ ...newWired, effect_type: e.target.value })}>
                    <option value="show_message">Effect: Bot Whisper</option>
                    <option value="teleport_to">Effect: Teleport X,Y</option>
                    <option value="give_handitem">Effect: Handitem (1-6)</option>
                  </select>
                  <input className="il-input" placeholder="Effect parameter" value=${newWired.effect_param} onChange=${e => setNewWired({ ...newWired, effect_param: e.target.value })} />
                </div>
                <button className="il-btn il-btn-blue" type="submit">+ Add Wired Stack</button>
              </form>
              <div style=${{ display: 'grid', gap: '4px', marginTop: '8px' }}>
                ${wiredRules.map(w => html`
                  <div key=${w.id} className="nav-room-item" style=${{ fontSize: '11px' }}>
                    <span><strong>${w.trigger_type}</strong>(${w.trigger_param}) → <strong>${w.effect_type}</strong>(${w.effect_param})</span>
                    <button className="il-btn il-btn-red il-btn-xs" onClick=${async () => {
                      await hotelService.deleteWiredRule(currentRoom.id, w.id);
                      const next = wiredRules.filter(x => x.id !== w.id);
                      setWiredRules(next);
                      wiredRef.current = next;
                    }}>×</button>
                  </div>
                `)}
              </div>
            </div>
          </div>
        <//>
      `}

      <!-- 7. CAMERA -->
      ${windows.camera && html`
        <${IlluminaWindow}
          title="📸 Habbo Camera"
          width=${360}
          initialX=${240}
          initialY=${62}
          zIndex=${winZ.camera || 51}
          onFocus=${() => focusWin('camera')}
          onClose=${() => toggleWin('camera', false)}
        >
          <div style=${{ display: 'grid', gap: '8px', textAlign: 'center' }}>
            <div style=${{ background: '#000', borderRadius: '6px', padding: '6px', border: '1px solid var(--il-input-border)' }}>
              ${camDataUrl
                ? html`<img src=${camDataUrl} alt="Snapshot" style=${{ width: '100%', borderRadius: '4px' }} />`
                : html`<div style=${{ height: '220px', display: 'grid', placeItems: 'center', color: '#7b8a9c', fontSize: '12px' }}>Click Snap Frame!</div>`}
            </div>
            <div style=${{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
              ${['none', 'vivid', 'sepia', 'night'].map(f => html`
                <button key=${f} className=${`il-btn il-btn-xs ${camFilter === f ? 'il-btn-blue' : ''}`} onClick=${() => {
                  setCamFilter(f);
                  if (engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(f));
                }}>${f.toUpperCase()}</button>
              `)}
            </div>
            <input className="il-input" placeholder="Caption for Community Photos…" value=${camCaption} onChange=${e => setCamCaption(e.target.value)} />
            <div style=${{ display: 'flex', gap: '6px' }}>
              <button className="il-btn il-btn-blue" style=${{ flex: 1 }} onClick=${() => {
                sound.click();
                if (engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(camFilter));
              }}>📷 Snap Frame</button>
              <button className="il-btn il-btn-green" style=${{ flex: 1 }} disabled=${!camDataUrl} onClick=${async () => {
                if (!camDataUrl || !currentRoom) return;
                await hotelService.publishPhoto({ roomId: currentRoom.id, roomName: currentRoom.name, caption: camCaption, imageData: camDataUrl });
                sound.credits();
                onToast?.('📸 Published to Peace V7 Community Photos!');
                toggleWin('camera', false);
              }}>Publish</button>
            </div>
          </div>
        <//>
      `}

      <!-- 8. CHAT LOG -->
      ${windows.chatlog && html`
        <${IlluminaWindow}
          title="📜 Room Chat History"
          width=${370}
          initialX=${95}
          initialY=${90}
          zIndex=${winZ.chatlog || 52}
          onFocus=${() => focusWin('chatlog')}
          onClose=${() => toggleWin('chatlog', false)}
        >
          <div style=${{ maxHeight: '300px', overflowY: 'auto', display: 'grid', gap: '5px', fontSize: '12px' }}>
            ${chatHistory.length === 0
              ? html`<div style=${{ color: 'var(--il-muted)' }}>No messages recorded yet.</div>`
              : chatHistory.map((c, i) => html`
                  <div key=${i} style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <img src=${getAvatarUrl({ figure: c.figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" style=${{ width: '22px' }} />
                    <div><strong>${c.username}: </strong><span>${c.message}</span></div>
                  </div>
                `)}
          </div>
        <//>
      `}

      <!-- 9. COMMANDS & BUBBLE PICKER -->
      ${windows.commands && html`
        <${IlluminaWindow}
          title="⌨️ Arcturus Morningstar Commands & Chat Bubbles"
          width=${480}
          initialX=${180}
          initialY=${64}
          zIndex=${winZ.commands || 53}
          onFocus=${() => focusWin('commands')}
          onClose=${() => toggleWin('commands', false)}
        >
          <div style=${{ marginBottom: '10px' }}>
            <div style=${{ fontSize: '11px', fontWeight: 800, marginBottom: '5px' }}>Chat Bubble Skin:</div>
            <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              ${BUBBLE_STYLES.map(b => html`
                <button
                  key=${b.id}
                  className="il-btn il-btn-xs"
                  style=${{ background: b.strip, color: b.text, borderColor: b.border }}
                  onClick=${() => executeCommand(`:bubble ${b.id}`)}
                >${b.name} ${b.svip ? '👑' : ''}</button>
              `)}
            </div>
          </div>
          <div style=${{ maxHeight: '280px', overflowY: 'auto', display: 'grid', gap: '4px' }}>
            ${HOTEL_COMMANDS.map(c => html`
              <div key=${c.cmd} className="nav-room-item" style=${{ padding: '5px 8px', fontSize: '11px' }}>
                <div><code style=${{ fontWeight: 900, color: '#b87409' }}>${c.cmd}</code> — ${c.desc}</div>
                <span style=${{ fontSize: '10px', fontWeight: 900, color: c.tier === 'Staff' ? '#c92a2a' : c.tier === 'Super VIP' ? '#a61e4d' : '#1c6ca6' }}>${c.tier}</span>
              </div>
            `)}
          </div>
        <//>
      `}

      <!-- 10. MOD TOOLS -->
      ${windows.modtools && html`
        <${IlluminaWindow}
          title="🛡️ Staff Mod Tools & Hotel Alert"
          width=${370}
          initialX=${260}
          initialY=${104}
          zIndex=${winZ.modtools || 54}
          headerBg="linear-gradient(180deg, #b82828 0%, #781515 100%)"
          onFocus=${() => focusWin('modtools')}
          onClose=${() => toggleWin('modtools', false)}
        >
          <div style=${{ display: 'grid', gap: '8px' }}>
            <form style=${{ display: 'grid', gap: '8px' }} onSubmit=${(e) => {
              e.preventDefault();
              if (!modAlertMsg.trim()) return;
              executeCommand(`:ha ${modAlertMsg.trim()}`);
              setModAlertMsg('');
              toggleWin('modtools', false);
            }}>
              <div style=${{ fontSize: '12px', color: 'var(--il-muted)' }}>Broadcast a Frank Hotel Alert (:ha) to all active Habbos:</div>
              <input className="il-input" placeholder="Event starting in Starlight Club!" value=${modAlertMsg} onChange=${e => setModAlertMsg(e.target.value)} />
              <button className="il-btn il-btn-red" type="submit">📣 Send Hotel Alert</button>
            </form>
            ${isStaff && html`
              <button className="il-btn il-btn-gold" onClick=${onOpenHK}>🛡️ Open Full Staff Housekeeping Panel →</button>
            `}
          </div>
        <//>
      `}

      <!-- FRANK HOTEL ALERT POPUP -->
      ${hotelAlert && html`
        <div className="frank-alert">
          <div className="il-titlebar" style=${{ background: 'linear-gradient(180deg, #c93434 0%, #871c1c 100%)' }}>
            <span>📣 Message from Hotel Staff</span>
            <button className="il-close" onClick=${() => setHotelAlert(null)}>×</button>
          </div>
          <div style=${{ padding: '14px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <img src=${getAvatarUrl({ figure: 'hr-100-61.hd-180-1.ch-255-110.lg-285-62.sh-305-62', direction: 2, action: 'wav', size: 'm' })} alt="Frank" />
            <div style=${{ flex: 1 }}>
              <div style=${{ fontWeight: 900, fontSize: '14px', marginBottom: '4px' }}>Hotel Alert!</div>
              <div style=${{ fontSize: '13px', lineHeight: 1.45, marginBottom: '8px' }}>${hotelAlert.message}</div>
              <div style=${{ fontSize: '11px', color: '#616a73' }}>— <strong>${hotelAlert.sender}</strong></div>
            </div>
          </div>
        </div>
      `}

      <!-- ==================== PERSISTENT HABBO BOTTOM DOCK ==================== -->
      <div className="illumina-toolbar">
        <div className="tb-group">
          <button className=${`tb-icon-btn ${inHotelView ? 'active' : ''}`} onClick=${() => setInHotelView(v => !v)} title="Hotel View / Room">
            🏨 <span className="tb-label">${inHotelView ? 'Room' : 'View'}</span>
          </button>
          <button className=${`tb-icon-btn ${windows.navigator ? 'active' : ''}`} onClick=${() => toggleWin('navigator')}>
            🧭 <span className="tb-label">Rooms</span>
          </button>
          <button className=${`tb-icon-btn ${windows.catalog ? 'active' : ''}`} onClick=${() => toggleWin('catalog')}>
            🛍️ <span className="tb-label">Shop</span>
          </button>
          <button className=${`tb-icon-btn ${windows.inventory ? 'active' : ''}`} onClick=${() => toggleWin('inventory')}>
            🎒 <span className="tb-label">Builders</span>
          </button>
          <button className=${`tb-icon-btn ${windows.wardrobe ? 'active' : ''}`} onClick=${() => toggleWin('wardrobe')} title="Avatar Looks">
            <img className="tb-me-avatar" src=${getAvatarUrl({ figure: profile.figure, headonly: true, size: 's' })} alt="" />
            <span className="tb-label">Looks</span>
          </button>
          <button className=${`tb-icon-btn ${windows.camera ? 'active' : ''}`} onClick=${() => {
            toggleWin('camera');
            if (!windows.camera && engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(camFilter));
          }} title="Habbo Camera">📸</button>
        </div>

        <form className="tb-chat-wrap" onSubmit=${(e) => handleSendChat(e, false)}>
          <button type="button" className="il-btn il-btn-xs" style=${{ padding: '3px 7px' }} title="Chat Bubbles & Arcturus Commands" onClick=${() => toggleWin('commands')}>💬</button>
          <input
            className="tb-chat-input"
            placeholder="Click here to chat or type :commands / :about…"
            maxLength=${130}
            value=${chatText}
            onChange=${(e) => {
              const v = e.target.value;
              setChatText(v);
              const typing = v.length > 0;
              engineRef.current?.upsertAvatar({ id: profile.id, typing });
              hotelService.broadcastRoom('avatar', { id: profile.id, patch: { typing } });
            }}
          />
          <button type="submit" className="il-btn il-btn-blue il-btn-xs">Say</button>
          <button type="button" className="il-btn il-btn-gold il-btn-xs" onClick=${(e) => handleSendChat(e, true)}>Shout</button>
        </form>

        <div className="tb-group">
          <button className=${`tb-icon-btn console-yellow ${windows.messenger ? 'active' : ''}`} onClick=${() => toggleWin('messenger')} title="Habbo Console Messenger">
            💬 <span className="tb-label">Friends</span>
          </button>
          <button className=${`tb-icon-btn ${windows.chatlog ? 'active' : ''}`} onClick=${() => toggleWin('chatlog')} title="Chat History">📜</button>
          <button className=${`tb-icon-btn ${windows.modtools ? 'active' : ''}`} onClick=${() => toggleWin('modtools')} title="Mod Tools">🛡️</button>
        </div>
      </div>
    </div>
  `;
}
