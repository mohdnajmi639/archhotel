// ============================================================================
// Arch Hotel — Nitro-React FlashUI Client (100% Authentic Habbo R63B Layout,
// Zero Emojis, Pixel-Art Toolbar & Currency Sprites, Full Realtime DB Sync,
// Flood Protection, Auto-Idle, Gold Bar Redeem, Door Exit & Room Rights!)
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
import { getAvatarUrl, getBadgeUrl, getCatalogIconUrl, getFurniIconUrl, getFurniRenderUrl } from '../services/imager.js';
import { sound } from '../services/sound.js';
import { hotelService } from '../services/supabaseService.js';
import {
  PxBubbleStyle,
  PxCamera,
  PxCatalog,
  PxChatLog,
  PxCoin,
  PxDiamond,
  PxDucket,
  PxFriends,
  PxHcCrown,
  PxHotelView,
  PxInventory,
  PxMessenger,
  PxModShield,
  PxNavigator,
  PxPersonCount
} from '../ui/HabboIcons.js';
import { PixiRoomEngine } from './PixiRoomEngine.js';

const html = htm.bind(React.createElement);

function HabboWindow({ title, width = 460, initialX = 80, initialY = 62, zIndex = 45, onFocus, onClose, headerBg, children }) {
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
        y: Math.max(4, Math.min(window.innerHeight - 92, ev.clientY - dragRef.current.startY))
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
  const [illuminaDark, setIlluminaDark] = useState(false);
  const [inHotelView, setInHotelView] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [meMenuOpen, setMeMenuOpen] = useState(false);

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
  const [floodUntil, setFloodUntil] = useState(0);
  const recentMsgTimes = useRef([]);
  const lastActivityRef = useRef(Date.now());
  const [hotelAlert, setHotelAlert] = useState(null);
  const [paydaySec, setPaydaySec] = useState(900);

  const [tradePartner, setTradePartner] = useState(null);
  const [tradeOffer, setTradeOffer] = useState([]);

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
    setMeMenuOpen(false);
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
        setTimeout(() => setBootReady(true), 150);
      } else {
        setBootProgress(p);
      }
    }, 80);
    return () => clearInterval(iv);
  }, [visible, bootReady]);

  // Global Hotel Alerts & Moderation Receiver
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
          setHotelAlert({ sender: mod.staff || 'Moderator', message: `You were removed from the room: ${mod.reason}` });
        } else if (mod.type === 'ban') {
          sound.alert();
          onToast?.(`Banned by ${mod.staff}: ${mod.reason}`);
          hotelService.logout();
        } else if (mod.type === 'mute') {
          sound.alert();
          onToast?.(`Muted for ${mod.minutes} minutes by ${mod.staff}.`);
          hotelService.fetchOrCreateProfile();
        } else if (mod.type === 'give') {
          sound.credits();
          onToast?.(`Staff ${mod.staff} granted you +${mod.amount} ${mod.currency}.`);
          hotelService.fetchOrCreateProfile();
        }
      }
    );
  }, []);

  // ==========================================================================
  // 100% LIVE POSTGRES_CHANGES REALTIME SYNC INSIDE CLIENT!
  // Any save in Housekeeping, CMS, or another player's session updates live!
  // ==========================================================================
  const currentRoomRef = useRef(null);
  useEffect(() => { currentRoomRef.current = currentRoom; }, [currentRoom]);

  useEffect(() => {
    const unsub = hotelService.subscribeDb(async (table, payload) => {
      const eng = engineRef.current;
      const room = currentRoomRef.current;

      if (table === 'room_items' && room && eng) {
        if (payload.eventType === 'INSERT' && payload.new?.room_id === room.id) {
          eng.upsertItem(payload.new);
        } else if (payload.eventType === 'UPDATE' && payload.new?.room_id === room.id) {
          eng.upsertItem(payload.new);
          setSelectedFurni(f => (f?.id === payload.new.id ? { ...f, ...payload.new } : f));
        } else if (payload.eventType === 'DELETE' && payload.old?.id) {
          eng.removeItem(payload.old.id);
          setSelectedFurni(f => (f?.id === payload.old.id ? null : f));
        }
      }

      if (table === 'rooms') {
        const freshRooms = await hotelService.getRooms();
        setRooms(freshRooms);
        if (room && payload.new?.id === room.id) {
          setCurrentRoom(prev => ({ ...prev, ...payload.new }));
          if (eng) {
            eng.room = { ...eng.room, ...payload.new };
            eng.rebuildArchitecture();
          }
        }
      }

      if (table === 'profiles' && payload.new && eng) {
        const av = eng.avatars.get(payload.new.id);
        if (av) {
          eng.upsertAvatar({
            id: payload.new.id,
            username: payload.new.username,
            motto: payload.new.motto,
            figure: payload.new.figure,
            rank: payload.new.rank,
            badges: payload.new.equipped_badges
          });
          setSelectedAvatar(s => (s?.id === payload.new.id ? { ...s, ...payload.new, badges: payload.new.equipped_badges } : s));
        }
      }

      if (table === 'inventory' && hotelService.profile && !hotelService.isGuest) {
        if (payload.new?.owner_id === hotelService.profile.id || payload.old?.owner_id === hotelService.profile.id) {
          setInventory(await hotelService.getInventory());
        }
      }

      if (table === 'wired_rules' && room) {
        const w = await hotelService.getWiredRules(room.id);
        setWiredRules(w);
        wiredRef.current = w;
      }

      if (table === 'messenger_messages' && activeFriend) {
        if (payload.new?.sender_id === activeFriend.id || payload.new?.receiver_id === activeFriend.id) {
          setDmList(await hotelService.getDirectMessages(activeFriend.id));
          if (payload.new?.sender_id === activeFriend.id) sound.messenger();
        }
      }

      if (table === 'friendships') {
        setFriends(await hotelService.getFriends());
      }
    });
    return unsub;
  }, [activeFriend?.id]);

  // 15-minute Payday + 5-minute Auto-Idle AFK Timer (fundamental Habbo rule!)
  useEffect(() => {
    if (!profile) return;
    const iv = setInterval(() => {
      setPaydaySec(s => {
        if (s <= 1) {
          hotelService.claimPayday().then(res => {
            if (res) {
              sound.credits();
              onToast?.(`Hotel Payday: +${res.addCr} Credits, +${res.addDk} Duckets, +${res.addDm} Diamonds`);
            }
          });
          return 900;
        }
        return s - 1;
      });

      // Auto-Idle after 5 minutes without walking or chatting
      if (Date.now() - lastActivityRef.current > 300000 && engineRef.current) {
        const me = engineRef.current.avatars.get(profile.id);
        if (me && !me.idle) {
          engineRef.current.upsertAvatar({ id: profile.id, idle: true });
          hotelService.broadcastRoom('avatar', { id: profile.id, patch: { idle: true } });
        }
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [profile]);

  // Rising Habbo Chat Bubbles ticker
  useEffect(() => {
    const iv = setInterval(() => {
      const now = Date.now();
      setBubbles(prev =>
        prev
          .filter(b => now - b.createdAt < 11500)
          .map(b => ({ ...b, y: Math.max(40, b.y - 24) }))
      );
    }, 1500);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!bootReady || !stageRef.current || engineRef.current) return;

    const eng = new PixiRoomEngine(stageRef.current, {
      onWalk: (gx, gy, dir) => {
        lastActivityRef.current = Date.now();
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
      onDoorExit: () => {
        setInHotelView(true);
        onToast?.('Left room to Hotel View.');
      },
      onBlockedPlacement: (reason) => {
        onToast?.(reason);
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
        const room = currentRoomRef.current;
        if (!room) return;
        if (room.is_public && !hotelService.hasRoomRights(room)) {
          onToast?.('You need room rights to place furniture in an official public room. Create your own room in Navigator!');
          eng.placementMode = null;
          setPlacementBanner(null);
          return;
        }
        try {
          const placed = await hotelService.placeFurni({
            roomId: room.id,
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
        const room = currentRoomRef.current;
        if (!room || !hotelService.hasRoomRights(room)) {
          onToast?.('You do not have room rights to move furniture here.');
          return;
        }
        await hotelService.moveOrRotateFurni(room.id, item, { x, y, z, rot });
        eng.upsertItem({ ...item, x, y, z, rot });
        setPlacementBanner(null);
        sound.place();
      }
    });

    engineRef.current = eng;

    (async () => {
      const [allRooms, inv, fr] = await Promise.all([
        hotelService.getRooms(),
        hotelService.getInventory(),
        hotelService.getFriends()
      ]);
      setRooms(allRooms);
      setInventory(inv);
      setFriends(fr);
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
  }, [profile?.figure, profile?.motto, profile?.equipped_badges, profile?.rank]);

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

    // Step 1 tile out of doorway spawn so doorway isn't blocked for incoming Habbos!
    setTimeout(() => {
      if (eng.isTileWalkable(sx + 1, sy, true, me.id)) eng.walkMeTo(sx + 1, sy);
    }, 260);

    runWired('user_enters', '');

    const bots = ROOM_BOTS[room.id] || [];
    bots.forEach(b => eng.upsertAvatar({ ...b, isBot: true }));
    clearInterval(botTimerRef.current);
    if (bots.length) {
      botTimerRef.current = setInterval(() => {
        const b = bots[Math.floor(Math.random() * bots.length)];
        const line = b.lines[Math.floor(Math.random() * b.lines.length)];
        pushBubble({ username: b.username, figure: b.figure, message: line, chatType: 'talk', bubbleStyle: 2 });
      }, 16000);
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
          if (p.diceRoll) eng.triggerDiceSpin(p.itemId, p.patch?.state);
          const found = eng.items.find(i => i.id === p.itemId);
          if (found) eng.upsertItem({ ...found, ...p.patch });
        } else if (p.action === 'remove') eng.removeItem(p.itemId);
      },
      onAvatar: (p) => {
        if (p.action === 'alleyesonme') { eng.turnAllHeadsToward(p.x, p.y); return; }
        if (p.id === hotelService.profile.id && !p.allowSelf) return;
        eng.upsertAvatar({ id: p.id, ...p.patch });
      },
      onRoomStyle: (patch) => {
        setCurrentRoom(r => r ? { ...r, ...patch } : r);
        if (eng && eng.room) {
          eng.room = { ...eng.room, ...patch };
          eng.rebuildArchitecture();
        }
      }
    });
  }

  function pushBubble({ username, figure, message, chatType = 'talk', bubbleStyle = 0 }) {
    const eng = engineRef.current;
    const pos = eng ? eng.getAvatarScreenPos(username) : { x: window.innerWidth / 2, y: 180, figure };
    if (eng) {
      eng.markAvatarSpeaking(username, 2.3);
      const spk = Array.from(eng.avatars.values()).find(a => a.username === username);
      if (spk) eng.turnAllHeadsToward(spk.x, spk.y);
    }
    sound.chat();
    setBubbles(prev => {
      const bumped = prev.map(b => ({ ...b, y: Math.max(40, b.y - 28) }));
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
          y: Math.max(72, Math.min(window.innerHeight - 155, pos.y)),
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
    const room = currentRoomRef.current;
    if (!eng || !room) return;
    const def = FURNI_BY_KEY[item.furni_key];
    runWired('furni_clicked', item.furni_key);

    // 1. Credit Exchange Gold Bar Redeem (+500c into Purse!)
    if (item.furni_key === 'CF_50_goldbar' && hotelService.hasRoomRights(room)) {
      await hotelService.redeemExchangeFurni(room.id, item, 500);
      eng.removeItem(item.id);
      setSelectedFurni(null);
      sound.credits();
      onToast?.('Redeemed 50c Gold Bullion Bar (+500 Credits added to Purse).');
      return;
    }

    // 2. Drink Dispenser (Russian Samovar)
    if (def?.givesHanditem) {
      eng.upsertAvatar({ id: hotelService.profile.id, handitem: def.givesHanditem });
      hotelService.broadcastRoom('avatar', { id: hotelService.profile.id, patch: { handitem: def.givesHanditem } });
      onToast?.(`Dispensed tea from ${def.name}.`);
    }

    // 3. Holo-Dice 1-second Casino Spin Animation -> Server Roll 1..6!
    if (def?.isDice) {
      sound.dice();
      const rolled = 1 + Math.floor(Math.random() * 6);
      eng.triggerDiceSpin(item.id, rolled);
      hotelService.broadcastRoom('furni', { action: 'update', itemId: item.id, diceRoll: true, patch: { state: rolled } });
      setTimeout(async () => {
        await hotelService.moveOrRotateFurni(room.id, item, { state: rolled });
        eng.upsertItem({ ...item, state: rolled });
        setSelectedFurni(f => (f?.id === item.id ? { ...item, state: rolled } : f));
      }, 950);
      return;
    }

    // 4. Lamps / Fountain / Parasols — require Room Rights (or Staff) to switch lights in a room!
    if (def?.canToggle) {
      if (!hotelService.hasRoomRights(room)) {
        onToast?.('Only the room owner or players with room rights can switch room furniture.');
        return;
      }
      sound.click();
      const nextState = ((item.state || 0) + 1) % ((def.maxState || 1) + 1);
      await hotelService.moveOrRotateFurni(room.id, item, { state: nextState });
      eng.upsertItem({ ...item, state: nextState });
      setSelectedFurni(f => (f?.id === item.id ? { ...item, state: nextState } : f));
    }
  }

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
        onToast?.(`Tile Coords — X: ${Math.round(me.x)}, Y: ${Math.round(me.y)}, Z: ${Number(me.z).toFixed(1)}, Dir: ${me.dir}`);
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
        onToast?.(`Moonwalk ${!me.moonwalk ? 'ON' : 'OFF'}`);
        return true;
      case ':fastwalk':
        syncPatch({ speedMult: me.speedMult === 1.8 ? 1 : 1.8 });
        onToast?.(`Fastwalk ${me.speedMult === 1.8 ? 'OFF' : 'ON'}`);
        return true;
      case ':superfastwalk':
        if (!isSvip) { onToast?.('Super VIP required for :superfastwalk.'); return true; }
        syncPatch({ speedMult: me.speedMult === 3 ? 1 : 3 });
        onToast?.(`SuperFastWalk ${me.speedMult === 3 ? 'OFF' : 'ON'}`);
        return true;
      case ':faceless':
        if (!isSvip) { onToast?.('Super VIP required for :faceless.'); return true; }
        syncPatch({ faceless: !me.faceless });
        return true;
      case ':bubble': {
        const bid = Math.max(0, Math.min(6, Number(arg) || 0));
        const st = BUBBLE_STYLES[bid];
        if (st?.svip && !isSvip) { onToast?.('Super VIP required for that chat bubble style.'); return true; }
        hotelService.updateProfile({ bubble_style: bid });
        onToast?.(`Chat bubble changed to ${st.name}`);
        return true;
      }
      case ':alleyesonme':
        if (!isSvip) { onToast?.('Super VIP required for :alleyesonme.'); return true; }
        eng.turnAllHeadsToward(me.x, me.y);
        hotelService.broadcastRoom('avatar', { action: 'alleyesonme', x: me.x, y: me.y });
        onToast?.('All eyes in the room turned toward you.');
        return true;
      case ':pull':
      case ':superpull':
      case ':summon': {
        if (cmd === ':summon' && !isStaff) { onToast?.('Staff required for :summon.'); return true; }
        if (cmd === ':superpull' && !isSvip) { onToast?.('Super VIP required for :superpull.'); return true; }
        const maxDist = cmd === ':pull' ? 2.5 : 50;
        const target = Array.from(eng.avatars.values()).find(a => a.id !== me.id && a.username.toLowerCase() === arg.toLowerCase());
        if (!target) { onToast?.(`User "${arg}" not found in room.`); return true; }
        if (Math.hypot(target.x - me.x, target.y - me.y) > maxDist) { onToast?.('Target is out of range.'); return true; }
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
        if (!isSvip) { onToast?.('Super VIP required for :mimic.'); return true; }
        const target = Array.from(eng.avatars.values()).find(a => a.username.toLowerCase() === arg.toLowerCase());
        if (!target) { onToast?.(`User "${arg}" not found.`); return true; }
        hotelService.updateProfile({ figure: target.figure });
        syncPatch({ figure: target.figure });
        onToast?.(`Copied ${target.username}'s outfit.`);
        return true;
      }
      case ':pickall': {
        if (!currentRoom || !hotelService.hasRoomRights(currentRoom)) {
          onToast?.('Only the room owner can run :pickall.');
          return true;
        }
        const mine = [...eng.items];
        Promise.all(mine.map(it => hotelService.pickupFurni(currentRoom.id, it))).then(async () => {
          mine.forEach(it => eng.removeItem(it.id));
          setInventory(await hotelService.getInventory());
          onToast?.(`Picked up ${mine.length} furniture items.`);
        });
        return true;
      }
      case ':ha':
      case ':hotelalert':
        if (!isSvip) { onToast?.('Staff / SVIP required for :ha.'); return true; }
        if (arg) hotelService.sendHotelAlert(profile.username, arg);
        return true;
      case ':kick': {
        if (!isStaff) { onToast?.('Moderator rank required for :kick.'); return true; }
        const [u, ...r] = tokens.slice(1);
        if (u) { hotelService.modKickUser(u, r.join(' ') || 'Removed by Moderator'); onToast?.(`Kicked ${u}.`); }
        return true;
      }
      case ':mute': {
        if (!isStaff) { onToast?.('Moderator rank required for :mute.'); return true; }
        const [u, m] = tokens.slice(1);
        if (u) { hotelService.modMuteUser(u, Number(m) || 10); onToast?.(`Muted ${u} for ${Number(m) || 10}m.`); }
        return true;
      }
      case ':ban': {
        if (!isStaff) { onToast?.('Moderator rank required for :ban.'); return true; }
        const [u, ...r] = tokens.slice(1);
        if (u) { hotelService.hkBanUser({ username: u, reason: r.join(' ') || 'Banned by Staff' }); onToast?.(`Banned ${u}.`); }
        return true;
      }
      case ':give': {
        if (!isStaff) { onToast?.('Admin rank required for :give.'); return true; }
        const [u, cur, amt] = tokens.slice(1);
        if (u && cur && amt) {
          hotelService.modGiveCurrency(u, cur.toLowerCase(), Number(amt) || 1000)
            .then(name => onToast?.(`Sent ${amt} ${cur} to ${name}.`))
            .catch(err => onToast?.(err.message));
        }
        return true;
      }
      case ':badge': {
        if (!isStaff) { onToast?.('Admin rank required for :badge.'); return true; }
        const [u, code] = tokens.slice(1);
        if (u && code) {
          hotelService.modGiveBadge(u, code)
            .then(name => onToast?.(`Granted badge ${code.toUpperCase()} to ${name}.`))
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
    lastActivityRef.current = Date.now();
    const msg = chatText.trim();
    if (!msg || !profile || !currentRoom) return;

    const now = Date.now();
    if (now < floodUntil) {
      onToast?.(`Flood control: wait ${Math.ceil((floodUntil - now) / 1000)}s before chatting.`);
      return;
    }

    setChatText('');
    engineRef.current?.upsertAvatar({ id: profile.id, typing: false, idle: false });
    hotelService.broadcastRoom('avatar', { id: profile.id, patch: { typing: false, idle: false } });

    if ((msg.startsWith(':') || msg.toLowerCase() === 'o/') && executeCommand(msg)) return;
    if (hotelService.isMuted()) {
      onToast?.('You are currently muted by a Hotel Moderator.');
      return;
    }

    // Arcturus Chat Flood Detection (3 messages within 2.2s for non-staff)
    if (!hotelService.isStaff(profile)) {
      recentMsgTimes.current = [...recentMsgTimes.current.filter(t => now - t < 2200), now];
      if (recentMsgTimes.current.length >= 4) {
        setFloodUntil(now + 3500);
        onToast?.('Flood protection triggered (3s cooldown).');
        return;
      }
    }

    const isShout = forceShout || (e?.nativeEvent?.shiftKey);
    const chatType = isShout ? 'shout' : 'talk';
    const filtered = hotelService.applyWordfilter(isShout ? msg.toUpperCase() : msg);

    pushBubble({
      username: profile.username,
      figure: profile.figure,
      message: filtered,
      chatType,
      bubbleStyle: profile.bubble_style || 0
    });
    const entry = { username: profile.username, figure: profile.figure, message: filtered, chat_type: chatType };
    setChatHistory(h => [...h.slice(-45), entry]);
    hotelService.sendRoomChat(currentRoom.id, filtered, chatType).catch(err => onToast?.(err.message));
    runWired('user_says', filtered);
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

  if (!profile) return null;

  const mins = String(Math.floor(paydaySec / 60)).padStart(2, '0');
  const secs = String(paydaySec % 60).padStart(2, '0');
  const isStaff = hotelService.isStaff(profile);
  const canEditRoom = hotelService.hasRoomRights(currentRoom);

  return html`
    <div className=${`nitro-root ${illuminaDark ? 'illumina-dark' : ''}`} style=${{ display: visible ? 'block' : 'none' }}>

      <!-- NITRO BOOT SPLASH -->
      ${!bootReady && html`
        <div className="nitro-splash">
          <div className="nitro-logo-box">ARCH HOTEL</div>
          <div style=${{ fontSize: '12px', color: '#b7c7d9', fontWeight: 700 }}>
            ${bootProgress < 40 ? 'Verifying SSO Ticket with Arcturus Morningstar...' : bootProgress < 80 ? 'Preloading Habbo FigureData & Furniture Assets...' : 'Initializing PixiJS Room Renderer...'}
          </div>
          <div className="nitro-bar-shell">
            <div className="nitro-bar-fill" style=${{ width: `${bootProgress}%` }} />
          </div>
          <div style=${{ fontSize: '11px', color: '#6b7e94' }}>${EMULATOR_META.name} ${EMULATOR_META.version} · ${bootProgress}%</div>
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
              <div style=${{ fontWeight: 800, fontSize: '16px' }}>${profile.username}</div>
              <div style=${{ fontSize: '11px', color: '#aebecf', margin: '4px 0 10px' }}>${profile.motto}</div>
              <div style=${{ display: 'flex', justifyContent: 'center', gap: '4px', marginBottom: '12px' }}>
                ${(profile.equipped_badges || []).map(code => html`
                  <div key=${code} className="badge-slot"><img src=${getBadgeUrl(code)} alt=${code} /></div>
                `)}
              </div>
              <button className="il-btn il-btn-green" style=${{ width: '100%', padding: '8px' }} onClick=${() => setInHotelView(false)}>
                Return to ${currentRoom?.name || 'Welcome Lounge'}
              </button>
            </div>

            <div className="hv-promos">
              <div className="hv-promo-card">
                <div style=${{ fontSize: '10px', color: '#8f5d06', fontWeight: 800, textTransform: 'uppercase' }}>${EMULATOR_META.name} · Reception</div>
                <h3 style=${{ margin: '4px 0 6px', fontSize: '18px' }}>Next Hotel Payday in ${mins}:${secs}</h3>
                <p style=${{ margin: '0 0 12px', fontSize: '12px', color: '#4c5359', lineHeight: 1.5 }}>
                  Online citizens receive automatic Credits, Duckets, and Diamonds every 15 minutes. Super VIP and Staff accounts earn <strong>2x Double Payday</strong> rewards.
                </p>
                <div style=${{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button className="il-btn il-btn-blue" onClick=${() => { setInHotelView(false); toggleWin('navigator', true); }}>Public Navigator</button>
                  <button className="il-btn il-btn-gold" onClick=${() => { setInHotelView(false); toggleWin('catalog', true); }}>Catalogue</button>
                  <button className="il-btn" onClick=${onOpenWeb}>Web Portal</button>
                  ${isStaff && html`<button className="il-btn il-btn-red" onClick=${onOpenHK}>Housekeeping</button>`}
                </div>
              </div>

              <div className="hv-promo-card">
                <div style=${{ fontSize: '10px', color: '#1e6e2e', fontWeight: 800, textTransform: 'uppercase' }}>Official Public Lounges</div>
                <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '6px', marginTop: '8px' }}>
                  ${rooms.slice(0, 4).map(r => html`
                    <button key=${r.id} className="il-btn" style=${{ justifyContent: 'space-between', padding: '7px 10px' }} onClick=${() => enterRoom(r)}>
                      <span>${r.name}</span>
                      <span>Go</span>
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

      <!-- TOP-RIGHT CLASSIC FLASH-UI PURSE -->
      <div className="flash-purse">
        <div className="purse-top-actions">
          <button className="purse-mini-btn web-gold" onClick=${onOpenWeb} title="Open Web Portal">Web</button>
          ${isStaff && html`<button className="purse-mini-btn hk-red" onClick=${onOpenHK} title="Staff Housekeeping">HK</button>`}
          <button className="purse-mini-btn" onClick=${() => setIlluminaDark(v => !v)}>${illuminaDark ? 'R63B' : 'Dark'}</button>
          <button className="purse-mini-btn" onClick=${() => { sound.enabled = !sound.enabled; onToast?.(`Audio ${sound.enabled ? 'Enabled' : 'Muted'}`); }}>${sound.enabled ? 'SFX' : 'Mute'}</button>
          <button className="purse-mini-btn" onClick=${() => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
            else document.exitFullscreen?.();
          }}>Full</button>
        </div>
        <div className="purse-rows">
          <div className="purse-row">
            <span style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}><${PxCoin} /> Credits</span>
            <span className="purse-val-cr">${(profile.credits || 0).toLocaleString()}</span>
          </div>
          <div className="purse-row">
            <span style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}><${PxDucket} /> Duckets</span>
            <span className="purse-val-dk">${(profile.duckets || 0).toLocaleString()}</span>
          </div>
          <div className="purse-row">
            <span style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}><${PxDiamond} /> Diamonds</span>
            <span className="purse-val-dm">${(profile.diamonds || 0).toLocaleString()}</span>
          </div>
        </div>
        <div className="purse-club-bar">
          <span style=${{ display: 'flex', alignItems: 'center', gap: '5px' }}><${PxHcCrown} /> ${profile.rank}</span>
          <span>${mins}:${secs}</span>
        </div>
      </div>

      <!-- BOTTOM-LEFT COLLAPSIBLE FLASH-UI ROOM INFO DRAWER -->
      ${!inHotelView && currentRoom && html`
        <div className="flash-room-drawer">
          ${drawerOpen && html`
            <div className="room-drawer-body">
              <h4>${currentRoom.name}</h4>
              <div className="owner-line">by <strong>${currentRoom.owner_name}</strong> · Score: ${currentRoom.likes || 0}</div>
              <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <button className="purse-mini-btn" onClick=${() => toggleWin('roomtools')}>Settings</button>
                <button className="purse-mini-btn" onClick=${async () => {
                  const likes = await hotelService.likeRoom(currentRoom);
                  setCurrentRoom({ ...currentRoom, likes });
                }}>Like (${currentRoom.likes || 0})</button>
                <button className="purse-mini-btn" onClick=${() => engineRef.current?.setZoom(engineRef.current.zoom + 0.25)}>Zoom +</button>
                <button className="purse-mini-btn" onClick=${() => engineRef.current?.setZoom(engineRef.current.zoom - 0.25)}>Zoom -</button>
                <button className="purse-mini-btn" onClick=${() => { engineRef.current?.setZoom(1); engineRef.current?.centerCamera(); }}>Center</button>
                <button className="purse-mini-btn" onClick=${() => toggleWin('about')}>:about</button>
              </div>
            </div>
          `}
          <button className="room-drawer-handle" onClick=${() => setDrawerOpen(v => !v)} title="Toggle Room Panel">
            ${drawerOpen ? '‹' : '›'}
          </button>
        </div>
      `}

      <!-- PLACEMENT MODE BANNER -->
      ${placementBanner && html`
        <div className="mode-banner">
          <span>${placementBanner}</span>
          <button className="il-btn il-btn-red il-btn-xs" onClick=${() => {
            if (engineRef.current) {
              engineRef.current.placementMode = null;
              engineRef.current.movingFurni = null;
            }
            setPlacementBanner(null);
          }}>Cancel</button>
        </div>
      `}

      <!-- BOTTOM-RIGHT AVATAR INFOSTAND -->
      ${!inHotelView && selectedAvatar && html`
        <div className="infostand">
          <div className="infostand-head">
            <span>${selectedAvatar.username} <small style=${{ color: '#ffd84d' }}>[${selectedAvatar.rank || 'Habbo'}]</small></span>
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
          <div className="infostand-motto">${selectedAvatar.motto || ''}</div>
          <div className="infostand-actions">
            <button className="purse-mini-btn" onClick=${() => executeCommand(':wave')}>Wave</button>
            <button className="purse-mini-btn" onClick=${() => executeCommand(':dance')}>Dance</button>
            <button className="purse-mini-btn" onClick=${() => executeCommand(':sit')}>Sit</button>
            ${!selectedAvatar.isMe && html`
              <button className="purse-mini-btn" onClick=${() => {
                if (respectsLeft <= 0) { onToast?.('No daily respects remaining.'); return; }
                setRespectsLeft(r => r - 1);
                sound.credits();
                const msg = `* gives respect to ${selectedAvatar.username} (${respectsLeft - 1} left) *`;
                pushBubble({ username: profile.username, figure: profile.figure, message: msg, chatType: 'talk', bubbleStyle: 5 });
                hotelService.sendRoomChat(currentRoom.id, msg, 'talk');
              }}>Respect (${respectsLeft})</button>
              <button className="purse-mini-btn web-gold" onClick=${() => {
                setTradePartner(selectedAvatar);
                setTradeOffer([]);
                toggleWin('trade', true);
              }}>Trade</button>
              ${!selectedAvatar.isBot && html`
                <button className="purse-mini-btn" onClick=${async () => {
                  try { await hotelService.requestFriend(selectedAvatar.id); onToast?.(`Friend request sent to ${selectedAvatar.username}.`); }
                  catch (err) { onToast?.(err.message); }
                }}>Add Friend</button>
              `}
            `}
          </div>
          ${isStaff && !selectedAvatar.isMe && !selectedAvatar.isBot && html`
            <div style=${{ borderTop: '1px solid #3a3a35', marginTop: '6px', paddingTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              <button className="purse-mini-btn web-gold" onClick=${() => executeCommand(`:give ${selectedAvatar.username} credits 5000`)}>+5k Cr</button>
              <button className="purse-mini-btn" onClick=${() => executeCommand(`:mute ${selectedAvatar.username} 10`)}>Mute</button>
              <button className="purse-mini-btn hk-red" onClick=${() => executeCommand(`:kick ${selectedAvatar.username}`)}>Kick</button>
              <button className="purse-mini-btn hk-red" onClick=${() => executeCommand(`:ban ${selectedAvatar.username}`)}>Ban</button>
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
            <div className="infostand-avatar-box" style=${{ width: '82px', height: '82px' }}>
              <img src=${getFurniRenderUrl(selectedFurni.furni_key, { direction: selectedFurni.rot || 2, state: selectedFurni.state || 0, size: 64 })} alt="" />
            </div>
            <div style=${{ fontSize: '11px', color: '#cfd3d6', lineHeight: 1.4 }}>
              ${FURNI_BY_KEY[selectedFurni.furni_key]?.desc || 'Habbo Furniture'}
              <div style=${{ marginTop: '4px', color: '#ffd84d' }}>Tile (${selectedFurni.x}, ${selectedFurni.y}) · Z:${selectedFurni.z || 0}</div>
            </div>
          </div>
          <div className="infostand-actions">
            ${canEditRoom && html`
              <button className="purse-mini-btn" onClick=${async () => {
                const dirs = FURNI_BY_KEY[selectedFurni.furni_key]?.dirs || [0, 2, 4, 6];
                const nextRot = dirs[(dirs.indexOf(selectedFurni.rot) + 1) % dirs.length];
                await hotelService.moveOrRotateFurni(currentRoom.id, selectedFurni, { rot: nextRot });
                engineRef.current?.upsertItem({ ...selectedFurni, rot: nextRot });
                setSelectedFurni({ ...selectedFurni, rot: nextRot });
              }}>Rotate</button>
              <button className="purse-mini-btn" onClick=${() => {
                if (!engineRef.current) return;
                engineRef.current.movingFurni = { ...selectedFurni };
                setPlacementBanner(`Moving ${FURNI_BY_KEY[selectedFurni.furni_key]?.name} — Click valid floor tile (R to rotate)`);
              }}>Move</button>
            `}
            <button className="purse-mini-btn web-gold" onClick=${() => engineRef.current?._handleFurniDoubleClick(selectedFurni)}>
              ${selectedFurni.furni_key === 'CF_50_goldbar' ? 'Redeem +500c' : FURNI_BY_KEY[selectedFurni.furni_key]?.isDice ? 'Roll Dice' : 'Use'}
            </button>
            ${FURNI_BY_KEY[selectedFurni.furni_key]?.isDice && selectedFurni.state > 0 && html`
              <button className="purse-mini-btn" onClick=${async () => {
                await hotelService.moveOrRotateFurni(currentRoom.id, selectedFurni, { state: 0 });
                engineRef.current?.upsertItem({ ...selectedFurni, state: 0 });
                setSelectedFurni({ ...selectedFurni, state: 0 });
              }}>Close Dice</button>
            `}
            ${canEditRoom && html`
              <button className="purse-mini-btn hk-red" onClick=${async () => {
                try {
                  await hotelService.pickupFurni(currentRoom.id, selectedFurni);
                  engineRef.current?.removeItem(selectedFurni.id);
                  setSelectedFurni(null);
                  setInventory(await hotelService.getInventory());
                  sound.place();
                } catch { onToast?.('Cannot pick up this item.'); }
              }}>Pick up</button>
            `}
          </div>
        </div>
      `}

      <!-- ==================== DRAGGABLE HABBO WINDOWS ==================== -->

      <!-- ARCTURUS MORNINGSTAR :ABOUT -->
      ${windows.about && html`
        <${HabboWindow}
          title="Arcturus Morningstar Server"
          width=${400}
          initialX=${260}
          initialY=${92}
          zIndex=${winZ.about || 65}
          onFocus=${() => focusWin('about')}
          onClose=${() => toggleWin('about', false)}
        >
          <div style=${{ display: 'flex', gap: '12px', alignItems: 'center', padding: '4px' }}>
            <img src=${getBadgeUrl('ADM')} alt="Arcturus" style=${{ width: '42px', height: '42px' }} />
            <div>
              <div style=${{ fontWeight: 800, fontSize: '14px' }}>${EMULATOR_META.name} ${EMULATOR_META.version}</div>
              <div style=${{ fontSize: '11px', color: 'var(--hb-muted)' }}>${EMULATOR_META.build}</div>
              <div style=${{ fontSize: '11px', color: 'var(--hb-muted)' }}>${EMULATOR_META.client}</div>
            </div>
          </div>
          <div style=${{ background: 'var(--hb-win-card)', border: '1px solid #9c998e', borderRadius: '4px', padding: '10px', marginTop: '8px', fontSize: '12px', lineHeight: 1.65 }}>
            <div><strong>SSO Ticket:</strong> <code>${(profile.auth_ticket || 'SSO-MORNINGSTAR').slice(0, 26)}</code></div>
            <div><strong>Users in Room:</strong> ${onlinePeers + (ROOM_BOTS[currentRoom?.id]?.length || 0)}</div>
            <div><strong>Active Rooms:</strong> ${rooms.length}</div>
            <div><strong>Catalogue Definitions:</strong> ${FURNI_CATALOG.length}</div>
            <div style=${{ fontSize: '11px', color: 'var(--hb-muted)', marginTop: '6px' }}>Contributors: ${EMULATOR_META.authors}</div>
          </div>
        <//>
      `}

      <!-- SAFE TRADE -->
      ${windows.trade && tradePartner && html`
        <${HabboWindow}
          title=${`Safe Trading — ${tradePartner.username}`}
          width=${440}
          initialX=${200}
          initialY=${90}
          zIndex=${winZ.trade || 62}
          onFocus=${() => focusWin('trade')}
          onClose=${() => toggleWin('trade', false)}
        >
          <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
            <div style=${{ background: 'var(--hb-win-card)', border: '1px solid #9c998e', borderRadius: '4px', padding: '8px' }}>
              <div style=${{ fontWeight: 700, fontSize: '11px', marginBottom: '6px' }}>Your Offer (${tradeOffer.length}/6)</div>
              <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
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
            <div style=${{ background: 'var(--hb-win-card)', border: '1px solid #9c998e', borderRadius: '4px', padding: '8px' }}>
              <div style=${{ fontWeight: 700, fontSize: '11px', marginBottom: '6px' }}>${tradePartner.username}'s Offer</div>
              <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                ${Array.from({ length: 6 }).map((_, idx) => html`
                  <div key=${idx} className="icon-cell" style=${{ height: '42px' }}>
                    ${idx === 0 && tradePartner.isBot ? html`<img src=${getFurniIconUrl('CF_50_goldbar')} alt="" />` : null}
                  </div>
                `)}
              </div>
            </div>
          </div>
          <div style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Select items from your Inventory:</div>
          <div className="icon-grid" style=${{ maxHeight: '105px' }}>
            ${inventory.slice(0, 18).map(it => html`
              <div key=${it.id} className="icon-cell" style=${{ height: '42px' }} onClick=${() => {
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
              onToast?.(`Trade completed with ${tradePartner.username}.`);
              toggleWin('trade', false);
            }}>Accept Trade</button>
          </div>
        <//>
      `}

      <!-- 1. NAVIGATOR -->
      ${windows.navigator && html`
        <${HabboWindow}
          title="Navigator"
          width=${420}
          initialX=${72}
          initialY=${58}
          zIndex=${winZ.navigator || 45}
          onFocus=${() => focusWin('navigator')}
          onClose=${() => toggleWin('navigator', false)}
        >
          <div className="il-tabs">
            ${['All', 'Public', 'Trading', 'Games', 'VIP', 'My World', 'Create Room'].map(t => html`
              <button key=${t} className=${`il-tab ${navTab === t ? 'active' : ''}`} onClick=${() => setNavTab(t)}>${t}</button>
            `)}
          </div>
          ${navTab === 'Create Room' ? html`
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
              onToast?.(`Room "${created.name}" created.`);
            }}>
              <input className="il-input" placeholder="Room name" required value=${newRoom.name} onChange=${e => setNewRoom({ ...newRoom, name: e.target.value })} />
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
                <label>Floor Tone <input type="color" value=${newRoom.floor} onChange=${e => setNewRoom({ ...newRoom, floor: e.target.value })} style=${{ width: '100%', height: '26px' }} /></label>
                <label>Wall Paint <input type="color" value=${newRoom.wall} onChange=${e => setNewRoom({ ...newRoom, wall: e.target.value })} style=${{ width: '100%', height: '26px' }} /></label>
              </div>
              <button className="il-btn il-btn-green" type="submit">Create Room</button>
            </form>
          ` : html`
            <input className="il-input" placeholder="Search room name or owner..." value=${navSearch} onChange=${e => setNavSearch(e.target.value)} style=${{ marginBottom: '8px' }} />
            <div style=${{ display: 'grid', gap: '4px', maxHeight: '310px', overflowY: 'auto' }}>
              ${rooms
                .filter(r => {
                  if (navTab === 'My World') return r.owner_name === profile.username || r.owner_id === profile.id;
                  return (navTab === 'All' || r.category === navTab);
                })
                .filter(r => (`${r.name} ${r.owner_name}`).toLowerCase().includes(navSearch.toLowerCase()))
                .map(r => {
                  const occ = currentRoom?.id === r.id ? onlinePeers + (ROOM_BOTS[r.id]?.length || 0) : (ROOM_BOTS[r.id]?.length || 0);
                  return html`
                    <div key=${r.id} className="nav-room-item" onClick=${() => { enterRoom(r); toggleWin('navigator', false); }}>
                      <div>
                        <div style=${{ fontWeight: 700, fontSize: '12px' }}>${r.name}</div>
                        <div style=${{ fontSize: '10px', color: 'var(--hb-muted)' }}>${r.category} · Owner: ${r.owner_name}</div>
                      </div>
                      <span className=${`pop-pill ${occ === 0 ? 'empty' : occ >= 3 ? 'hot' : ''}`}>
                        <${PxPersonCount} /> ${occ}
                      </span>
                    </div>
                  `;
                })}
            </div>
            <div style=${{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button className="il-btn il-btn-green" onClick=${() => setNavTab('Create Room')}>Create Room</button>
            </div>
          `}
        <//>
      `}

      <!-- 2. CATALOGUE (Real c_images/catalogue/icon_*.png Tree Icons!) -->
      ${windows.catalog && html`
        <${HabboWindow}
          title="Shop"
          width=${575}
          initialX=${120}
          initialY=${52}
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
                  <img src=${getCatalogIconUrl(c.iconId)} alt="" style=${{ width: '20px', height: '20px', objectFit: 'contain' }} />
                  <span>${c.name}</span>
                </button>
              `)}
            </div>

            <div>
              ${catPage === 'frontpage' ? html`
                <div style=${{ padding: '14px', background: 'var(--hb-win-card)', borderRadius: '4px', border: '1px solid #9c998e' }}>
                  <h3 style=${{ margin: '0 0 8px', fontSize: '15px' }}>Arch Hotel Catalogue</h3>
                  <p style=${{ fontSize: '12px', lineHeight: 1.55, color: 'var(--hb-muted)' }}>
                    Purchase official Habbo Rares, Exchange Gold Bars, Casino Holo-Dice, and Habbo Club furniture. All purchases appear immediately in your Inventory.
                  </p>
                  <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                    <button className="il-btn il-btn-gold" onClick=${() => { setCatPage('rares'); setSelectedCatItem(FURNI_CATALOG[0]); }}>Browse Classic Rares</button>
                    <button className="il-btn il-btn-blue" onClick=${() => { setCatPage('casino'); setSelectedCatItem(FURNI_CATALOG.find(f => f.page === 'casino')); }}>Casino &amp; Holo-Dice</button>
                  </div>
                </div>
              ` : html`
                ${selectedCatItem && html`
                  <div className="cat-preview-stage">
                    <div style=${{ flex: 1 }}>
                      <div style=${{ fontWeight: 800, fontSize: '14px' }}>${selectedCatItem.name}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--hb-muted)', margin: '4px 0 8px' }}>${selectedCatItem.desc}</div>
                      <div style=${{ display: 'flex', gap: '10px', fontSize: '12px', fontWeight: 800, alignItems: 'center' }}>
                        ${selectedCatItem.credits > 0 && html`<span style=${{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><${PxCoin} /> ${(selectedCatItem.credits * buyQty).toLocaleString()}</span>`}
                        ${selectedCatItem.duckets > 0 && html`<span style=${{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><${PxDucket} /> ${(selectedCatItem.duckets * buyQty).toLocaleString()}</span>`}
                        ${selectedCatItem.diamonds > 0 && html`<span style=${{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><${PxDiamond} /> ${selectedCatItem.diamonds * buyQty}</span>`}
                      </div>
                    </div>
                    <div style=${{ textAlign: 'center' }}>
                      <img src=${getFurniRenderUrl(selectedCatItem.key, { direction: catPreviewDir, state: 1, size: 64 })} alt=${selectedCatItem.name} style=${{ maxHeight: '86px' }} />
                      <div><button className="il-btn il-btn-xs" onClick=${() => setCatPreviewDir(d => (d + 2) % 8)}>Rotate</button></div>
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
                        <button key=${q} className=${`il-btn il-btn-xs ${buyQty === q ? 'il-btn-blue' : ''}`} onClick=${() => setBuyQty(q)}>x${q}</button>
                      `)}
                    </div>
                    <button className="il-btn il-btn-green" onClick=${async () => {
                      try {
                        await hotelService.buyCatalogItem(selectedCatItem, buyQty);
                        sound.credits();
                        setInventory(await hotelService.getInventory());
                        onToast?.(`Purchased ${buyQty}x ${selectedCatItem.name}.`);
                      } catch (err) { onToast?.(err.message); }
                    }}>Buy</button>
                  </div>
                `}
              `}
            </div>
          </div>
        <//>
      `}

      <!-- 3. INVENTORY & BADGES -->
      ${windows.inventory && html`
        <${HabboWindow}
          title="Inventory"
          width=${465}
          initialX=${160}
          initialY=${70}
          zIndex=${winZ.inventory || 47}
          onFocus=${() => focusWin('inventory')}
          onClose=${() => toggleWin('inventory', false)}
        >
          <div className="il-tabs">
            <button className=${`il-tab ${invTab === 'furni' ? 'active' : ''}`} onClick=${() => setInvTab('furni')}>Furni (${inventory.length})</button>
            <button className=${`il-tab ${invTab === 'badges' ? 'active' : ''}`} onClick=${() => setInvTab('badges')}>Badges (${(profile.badges || []).length})</button>
          </div>

          ${invTab === 'furni' ? html`
            ${groupedInventory.length === 0 ? html`
              <div style=${{ padding: '24px', textAlign: 'center', color: 'var(--hb-muted)', fontSize: '12px' }}>
                Your Furni inventory is empty. Open the Shop to buy furniture.
              </div>
            ` : html`
              ${(selectedInvGroup || groupedInventory[0]) && (() => {
                const grp = groupedInventory.find(g => g.furniKey === selectedInvGroup?.furniKey) || groupedInventory[0];
                return html`
                  <div className="cat-preview-stage">
                    <div>
                      <div style=${{ fontWeight: 800, fontSize: '14px' }}>${grp.def?.name || grp.furniKey}</div>
                      <div style=${{ fontSize: '11px', color: 'var(--hb-muted)', margin: '4px 0 10px' }}>Quantity: <strong>${grp.ids.length}</strong></div>
                      <button className="il-btn il-btn-green" onClick=${() => {
                        if (!engineRef.current) return;
                        if (currentRoom?.is_public && !canEditRoom) {
                          onToast?.('Create or enter your own room in Navigator to place furniture.');
                          return;
                        }
                        setInHotelView(false);
                        const dirs = grp.def?.dirs || [0, 2, 4, 6];
                        engineRef.current.placementMode = { invId: grp.ids[0], furniKey: grp.furniKey, rot: dirs[0] };
                        setPlacementBanner(`Placing ${grp.def?.name || grp.furniKey} — Click green tile (R to rotate)`);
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
                    ${g.ids.length > 1 && html`<span className="stack-count">${g.ids.length}</span>`}
                  </div>
                `)}
              </div>
            `}
          ` : html`
            <div style=${{ fontSize: '11px', color: 'var(--hb-muted)', marginBottom: '8px' }}>
              Click a badge to wear or remove it (maximum 4 active badges):
            </div>
            <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: '5px' }}>
              ${HABBO_BADGES.filter(b => (profile.badges || []).includes(b.code) || ['HC1', 'VIP', 'ACH_RegistrationDuration1'].includes(b.code)).map(b => {
                const active = (profile.equipped_badges || []).includes(b.code);
                return html`
                  <div
                    key=${b.code}
                    className="nav-room-item"
                    style=${active ? { borderColor: '#000', background: '#fff' } : undefined}
                    onClick=${async () => {
                      const cur = profile.equipped_badges || [];
                      const next = active ? cur.filter(x => x !== b.code) : [...cur, b.code].slice(-4);
                      await hotelService.updateProfile({ equipped_badges: next });
                    }}
                  >
                    <div style=${{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <img src=${getBadgeUrl(b.code)} alt=${b.code} />
                      <div>
                        <div style=${{ fontWeight: 700, fontSize: '11px' }}>${b.title}</div>
                        <div style=${{ fontSize: '10px', color: 'var(--hb-muted)' }}>${b.code}</div>
                      </div>
                    </div>
                    <span style=${{ fontSize: '10px', fontWeight: 800, color: active ? '#257d32' : 'var(--hb-muted)' }}>${active ? 'WORN' : 'WEAR'}</span>
                  </div>
                `;
              })}
            </div>
          `}
        <//>
      `}

      <!-- 4. AVATAR EDITOR -->
      ${windows.wardrobe && html`
        <${HabboWindow}
          title="Avatar Editor"
          width=${560}
          initialX=${130}
          initialY=${50}
          zIndex=${winZ.wardrobe || 48}
          onFocus=${() => focusWin('wardrobe')}
          onClose=${() => toggleWin('wardrobe', false)}
        >
          <div className="il-tabs">
            ${[
              ['hr', 'Hair'], ['hd', 'Body'], ['ch', 'Tops'], ['cc', 'Jackets'],
              ['lg', 'Trousers'], ['sh', 'Shoes'], ['ha', 'Hats'], ['ea', 'Glasses'],
              ['fa', 'Accessories'], ['presets', 'Looks']
            ].map(([k, label]) => html`
              <button key=${k} className=${`il-tab ${wPart === k ? 'active' : ''}`} onClick=${() => setWPart(k)}>${label}</button>
            `)}
          </div>

          <div className="wardrobe-layout">
            <div className="wardrobe-stage">
              <div style=${{ display: 'flex', gap: '5px' }}>
                <button className=${`il-btn il-btn-xs ${wGender === 'M' ? 'il-btn-blue' : ''}`} onClick=${() => { setWGender('M'); setWFigureMap(parseFigure(PRESET_OUTFITS[0].figure)); }}>Boy</button>
                <button className=${`il-btn il-btn-xs ${wGender === 'F' ? 'il-btn-blue' : ''}`} onClick=${() => { setWGender('F'); setWFigureMap(parseFigure(PRESET_OUTFITS[3].figure)); }}>Girl</button>
              </div>
              <img src=${getAvatarUrl({ figure: draftFigureStr, direction: wDir, headDirection: wDir, gesture: 'sml', size: 'l' })} alt="Preview" />
              <div style=${{ display: 'flex', gap: '5px' }}>
                <button className="il-btn il-btn-xs" onClick=${() => setWDir(d => (d + 7) % 8)}>‹ Rotate</button>
                <button className="il-btn il-btn-xs" onClick=${() => setWDir(d => (d + 1) % 8)}>Rotate ›</button>
              </div>
            </div>

            <div>
              ${wPart === 'presets' ? html`
                <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                  ${PRESET_OUTFITS.map(p => html`
                    <div key=${p.name} className="nav-room-item" onClick=${() => { setWGender(p.gender); setWFigureMap(parseFigure(p.figure)); }}>
                      <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img src=${getAvatarUrl({ figure: p.figure, headonly: true, size: 's' })} alt="" />
                        <span style=${{ fontWeight: 700, fontSize: '12px' }}>${p.name}</span>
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
                            ? html`<span style=${{ fontSize: '10px', fontWeight: 700, color: 'var(--hb-muted)' }}>None</span>`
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
                <input className="il-input" placeholder="Motto..." value=${wMotto} onChange=${e => setWMotto(e.target.value)} maxLength=${56} />
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <code style=${{ fontSize: '10px', color: 'var(--hb-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${draftFigureStr}</code>
                  <button className="il-btn il-btn-green" onClick=${async () => {
                    await hotelService.updateProfile({ figure: draftFigureStr, gender: wGender, motto: wMotto });
                    sound.credits();
                    onToast?.('Saved look and motto.');
                  }}>Save Changes</button>
                </div>
              </div>
            </div>
          </div>
        <//>
      `}

      <!-- 5. MESSENGER CONSOLE -->
      ${windows.messenger && html`
        <${HabboWindow}
          title="Console & Friends"
          width=${410}
          initialX=${220}
          initialY=${70}
          zIndex=${winZ.messenger || 49}
          headerBg="#c78d12"
          onFocus=${() => focusWin('messenger')}
          onClose=${() => toggleWin('messenger', false)}
        >
          <div className="il-tabs">
            <button className=${`il-tab ${msgTab === 'friends' ? 'active' : ''}`} onClick=${async () => { setMsgTab('friends'); setFriends(await hotelService.getFriends()); }}>Friends (${friends.length})</button>
            <button className=${`il-tab ${msgTab === 'search' ? 'active' : ''}`} onClick=${() => setMsgTab('search')}>Search</button>
            ${activeFriend && html`<button className=${`il-tab ${msgTab === 'chat' ? 'active' : ''}`} onClick=${() => setMsgTab('chat')}>Chat: ${activeFriend.username}</button>`}
          </div>

          ${msgTab === 'friends' && html`
            <div style=${{ display: 'grid', gap: '5px' }}>
              ${friends.length === 0 ? html`
                <div style=${{ padding: '16px', fontSize: '12px', color: 'var(--hb-muted)', textAlign: 'center' }}>
                  ${hotelService.isGuest
                    ? 'Sign in with a registered account to save Friends and Console chats.'
                    : 'Your friends list is empty. Use Search or click a Habbo in the room.'}
                </div>
              ` : friends.map(f => html`
                <div key=${f.friendshipId} className="nav-room-item">
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src=${getAvatarUrl({ figure: f.friend.figure, headonly: true, size: 's' })} alt="" />
                    <div>
                      <div style=${{ fontWeight: 700, fontSize: '12px' }}>${f.friend.username}</div>
                      <div style=${{ fontSize: '10px', color: 'var(--hb-muted)' }}>${f.status === 'pending' ? (f.isIncoming ? 'Friend Request' : 'Pending') : (f.friend.motto || 'Online')}</div>
                    </div>
                  </div>
                  ${f.isIncoming ? html`
                    <button className="il-btn il-btn-green il-btn-xs" onClick=${async () => { await hotelService.acceptFriend(f.friendshipId); setFriends(await hotelService.getFriends()); }}>Accept</button>
                  ` : f.status === 'accepted' ? html`
                    <button className="il-btn il-btn-blue il-btn-xs" onClick=${async () => {
                      setActiveFriend(f.friend);
                      setDmList(await hotelService.getDirectMessages(f.friend.id));
                      setMsgTab('chat');
                    }}>Message</button>
                  ` : null}
                </div>
              `)}
            </div>
          `}

          ${msgTab === 'search' && html`
            <form style=${{ display: 'flex', gap: '5px', marginBottom: '8px' }} onSubmit=${async (e) => {
              e.preventDefault();
              setSearchResults(await hotelService.searchHabbos(searchQuery));
            }}>
              <input className="il-input" placeholder="Search Habbo name..." value=${searchQuery} onChange=${e => setSearchQuery(e.target.value)} />
              <button className="il-btn il-btn-blue" type="submit">Find</button>
            </form>
            <div style=${{ display: 'grid', gap: '5px', maxHeight: '245px', overflowY: 'auto' }}>
              ${searchResults.map(u => html`
                <div key=${u.id} className="nav-room-item">
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src=${getAvatarUrl({ figure: u.figure, headonly: true, size: 's' })} alt="" />
                    <div>
                      <div style=${{ fontWeight: 700, fontSize: '12px' }}>${u.username}</div>
                      <div style=${{ fontSize: '10px', color: 'var(--hb-muted)' }}>${u.rank} · ${u.motto}</div>
                    </div>
                  </div>
                  <button className="il-btn il-btn-gold il-btn-xs" onClick=${async () => {
                    try { await hotelService.requestFriend(u.id); onToast?.(`Friend request sent to ${u.username}.`); }
                    catch (err) { onToast?.(err.message); }
                  }}>Add</button>
                </div>
              `)}
            </div>
          `}

          ${msgTab === 'chat' && activeFriend && html`
            <div style=${{ display: 'grid', gap: '8px' }}>
              <div style=${{ height: '195px', overflowY: 'auto', background: 'var(--hb-win-card)', border: '1px solid #9c998e', padding: '8px', borderRadius: '4px', display: 'grid', gap: '5px', alignContent: 'start' }}>
                ${dmList.map(m => html`
                  <div key=${m.id} style=${{ fontSize: '12px' }}>
                    <strong>${m.sender_id === profile.id ? 'You' : activeFriend.username}: </strong>
                    <span>${m.message}</span>
                  </div>
                `)}
              </div>
              <form style=${{ display: 'flex', gap: '5px' }} onSubmit=${async (e) => {
                e.preventDefault();
                if (!dmInput.trim()) return;
                try {
                  const sent = await hotelService.sendDirectMessage(activeFriend.id, dmInput.trim());
                  setDmList(prev => [...prev, sent]);
                  setDmInput('');
                  sound.messenger();
                } catch (err) { onToast?.(err.message); }
              }}>
                <input className="il-input" placeholder=${`Write to ${activeFriend.username}...`} value=${dmInput} onChange=${e => setDmInput(e.target.value)} />
                <button className="il-btn il-btn-gold" type="submit">Send</button>
              </form>
            </div>
          `}
        <//>
      `}

      <!-- 6. ROOM SETTINGS, WALKTHROUGH & WIRED -->
      ${windows.roomtools && currentRoom && html`
        <${HabboWindow}
          title="Room Settings & Wired"
          width=${430}
          initialX=${105}
          initialY=${80}
          zIndex=${winZ.roomtools || 50}
          onFocus=${() => focusWin('roomtools')}
          onClose=${() => toggleWin('roomtools', false)}
        >
          ${!canEditRoom ? html`
            <div style=${{ padding: '12px', fontSize: '12px', color: 'var(--hb-muted)' }}>
              <div><strong>Room:</strong> ${currentRoom.name}</div>
              <div><strong>Owner:</strong> ${currentRoom.owner_name}</div>
              <div><strong>Walkthrough:</strong> ${currentRoom.allow_walkthrough ? 'Allowed' : 'Blocked'}</div>
              <p style=${{ marginBottom: 0 }}>Only the room owner or Staff can modify room settings and Wired stacks.</p>
            </div>
          ` : html`
            <div style=${{ display: 'grid', gap: '10px' }}>
              <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px', fontWeight: 700 }}>
                <label>Floor Color
                  <input type="color" value=${currentRoom.floor_color || '#989865'} style=${{ width: '100%', height: '28px' }} onChange=${async (e) => {
                    const col = e.target.value;
                    const next = { ...currentRoom, floor_color: col, floor_alt_color: col };
                    setCurrentRoom(next);
                    if (engineRef.current) { engineRef.current.room = next; engineRef.current.rebuildArchitecture(); }
                    await hotelService.updateRoomStyle(currentRoom.id, { floor_color: col, floor_alt_color: col });
                  }} />
                </label>
                <label>Wall Color
                  <input type="color" value=${currentRoom.wall_color || '#9299a8'} style=${{ width: '100%', height: '28px' }} onChange=${async (e) => {
                    const col = e.target.value;
                    const next = { ...currentRoom, wall_color: col };
                    setCurrentRoom(next);
                    if (engineRef.current) { engineRef.current.room = next; engineRef.current.rebuildArchitecture(); }
                    await hotelService.updateRoomStyle(currentRoom.id, { wall_color: col });
                  }} />
                </label>
              </div>

              <label style=${{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked=${!!currentRoom.allow_walkthrough}
                  onChange=${async (e) => {
                    const val = e.target.checked;
                    const next = { ...currentRoom, allow_walkthrough: val };
                    setCurrentRoom(next);
                    if (engineRef.current) engineRef.current.room = next;
                    await hotelService.updateRoomStyle(currentRoom.id, { allow_walkthrough: val });
                  }}
                />
                Allow users to walk through each other
              </label>

              <div style=${{ borderTop: '1px solid #9c998e', paddingTop: '8px' }}>
                <div style=${{ fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>Wired Triggers &amp; Effects (${wiredRules.length})</div>
                <form style=${{ display: 'grid', gap: '6px' }} onSubmit=${async (e) => {
                  e.preventDefault();
                  const saved = await hotelService.addWiredRule(currentRoom.id, newWired);
                  const next = [...wiredRules, saved];
                  setWiredRules(next);
                  wiredRef.current = next;
                  onToast?.('Wired rule saved.');
                }}>
                  <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <select className="il-select" value=${newWired.trigger_type} onChange=${e => setNewWired({ ...newWired, trigger_type: e.target.value })}>
                      <option value="user_says">Trigger: User Says</option>
                      <option value="user_enters">Trigger: Enters Room</option>
                      <option value="furni_clicked">Trigger: Furni Used</option>
                    </select>
                    <input className="il-input" placeholder="Keyword / furni" value=${newWired.trigger_param} onChange=${e => setNewWired({ ...newWired, trigger_param: e.target.value })} />
                  </div>
                  <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <select className="il-select" value=${newWired.effect_type} onChange=${e => setNewWired({ ...newWired, effect_type: e.target.value })}>
                      <option value="show_message">Effect: Whisper</option>
                      <option value="teleport_to">Effect: Teleport X,Y</option>
                      <option value="give_handitem">Effect: Handitem (1-6)</option>
                    </select>
                    <input className="il-input" placeholder="Value" value=${newWired.effect_param} onChange=${e => setNewWired({ ...newWired, effect_param: e.target.value })} />
                  </div>
                  <button className="il-btn il-btn-blue" type="submit">Add Wired Rule</button>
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
          `}
        <//>
      `}

      <!-- 7. HABBO CAMERA -->
      ${windows.camera && html`
        <${HabboWindow}
          title="Habbo Camera"
          width=${355}
          initialX=${240}
          initialY=${60}
          zIndex=${winZ.camera || 51}
          onFocus=${() => focusWin('camera')}
          onClose=${() => toggleWin('camera', false)}
        >
          <div style=${{ display: 'grid', gap: '8px', textAlign: 'center' }}>
            <div style=${{ background: '#000', borderRadius: '4px', padding: '5px', border: '1px solid #000' }}>
              ${camDataUrl
                ? html`<img src=${camDataUrl} alt="Snapshot" style=${{ width: '100%', display: 'block' }} />`
                : html`<div style=${{ height: '215px', display: 'grid', placeItems: 'center', color: '#8a949e', fontSize: '12px' }}>Press Capture to take a photo</div>`}
            </div>
            <div style=${{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
              ${['none', 'vivid', 'sepia', 'night'].map(f => html`
                <button key=${f} className=${`il-btn il-btn-xs ${camFilter === f ? 'il-btn-blue' : ''}`} onClick=${() => {
                  setCamFilter(f);
                  if (engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(f));
                }}>${f.toUpperCase()}</button>
              `)}
            </div>
            <input className="il-input" placeholder="Photo caption..." value=${camCaption} onChange=${e => setCamCaption(e.target.value)} />
            <div style=${{ display: 'flex', gap: '6px' }}>
              <button className="il-btn il-btn-blue" style=${{ flex: 1 }} onClick=${() => {
                sound.click();
                if (engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(camFilter));
              }}>Capture</button>
              <button className="il-btn il-btn-green" style=${{ flex: 1 }} disabled=${!camDataUrl} onClick=${async () => {
                if (!camDataUrl || !currentRoom) return;
                await hotelService.publishPhoto({ roomId: currentRoom.id, roomName: currentRoom.name, caption: camCaption, imageData: camDataUrl });
                sound.credits();
                onToast?.('Photo published to Community Photos.');
                toggleWin('camera', false);
              }}>Publish</button>
            </div>
          </div>
        <//>
      `}

      <!-- 8. CHAT HISTORY -->
      ${windows.chatlog && html`
        <${HabboWindow}
          title="Room Chat History"
          width=${365}
          initialX=${95}
          initialY=${88}
          zIndex=${winZ.chatlog || 52}
          onFocus=${() => focusWin('chatlog')}
          onClose=${() => toggleWin('chatlog', false)}
        >
          <div style=${{ maxHeight: '295px', overflowY: 'auto', display: 'grid', gap: '4px', fontSize: '12px' }}>
            ${chatHistory.length === 0
              ? html`<div style=${{ color: 'var(--hb-muted)' }}>No messages recorded in this session.</div>`
              : chatHistory.map((c, i) => html`
                  <div key=${i} style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <img src=${getAvatarUrl({ figure: c.figure || DEFAULT_FIGURE, headonly: true, size: 's' })} alt="" style=${{ width: '22px' }} />
                    <div><strong>${c.username}: </strong><span>${c.message}</span></div>
                  </div>
                `)}
          </div>
        <//>
      `}

      <!-- 9. COMMANDS & BUBBLE SKINS -->
      ${windows.commands && html`
        <${HabboWindow}
          title="Commands & Chat Styles"
          width=${470}
          initialX=${180}
          initialY=${62}
          zIndex=${winZ.commands || 53}
          onFocus=${() => focusWin('commands')}
          onClose=${() => toggleWin('commands', false)}
        >
          <div style=${{ marginBottom: '10px' }}>
            <div style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '5px' }}>Chat Bubble Style:</div>
            <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              ${BUBBLE_STYLES.map(b => html`
                <button
                  key=${b.id}
                  className="il-btn il-btn-xs"
                  style=${{ background: b.strip, color: b.text, borderColor: b.border }}
                  onClick=${() => executeCommand(`:bubble ${b.id}`)}
                >${b.name}${b.svip ? ' (SVIP)' : ''}</button>
              `)}
            </div>
          </div>
          <div style=${{ maxHeight: '275px', overflowY: 'auto', display: 'grid', gap: '4px' }}>
            ${HOTEL_COMMANDS.map(c => html`
              <div key=${c.cmd} className="nav-room-item" style=${{ padding: '5px 8px', fontSize: '11px' }}>
                <div><code style=${{ fontWeight: 800 }}>${c.cmd}</code> — ${c.desc}</div>
                <span style=${{ fontSize: '10px', fontWeight: 800, color: c.tier === 'Staff' ? '#b91c1c' : '#245770' }}>${c.tier}</span>
              </div>
            `)}
          </div>
        <//>
      `}

      <!-- 10. MOD TOOLS -->
      ${windows.modtools && html`
        <${HabboWindow}
          title="Mod Tools"
          width=${355}
          initialX=${260}
          initialY=${104}
          zIndex=${winZ.modtools || 54}
          headerBg="#9c2424"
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
              <div style=${{ fontSize: '12px', color: 'var(--hb-muted)' }}>Broadcast a Hotel Alert (:ha) across all active rooms:</div>
              <input className="il-input" placeholder="Event starting now in Starlight Club!" value=${modAlertMsg} onChange=${e => setModAlertMsg(e.target.value)} />
              <button className="il-btn il-btn-red" type="submit">Send Hotel Alert</button>
            </form>
            ${isStaff && html`<button className="il-btn il-btn-gold" onClick=${onOpenHK}>Open Staff Housekeeping</button>`}
          </div>
        <//>
      `}

      <!-- FRANK HOTEL ALERT -->
      ${hotelAlert && html`
        <div className="frank-alert">
          <div className="il-titlebar" style=${{ background: '#a62626' }}>
            <span>Message from Hotel Staff</span>
            <button className="il-close" onClick=${() => setHotelAlert(null)}>×</button>
          </div>
          <div style=${{ padding: '14px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <img src=${getAvatarUrl({ figure: 'hr-100-61.hd-180-1.ch-255-110.lg-285-62.sh-305-62', direction: 2, action: 'wav', size: 'm' })} alt="Frank" />
            <div style=${{ flex: 1 }}>
              <div style=${{ fontWeight: 800, fontSize: '13px', marginBottom: '4px' }}>Hotel Alert</div>
              <div style=${{ fontSize: '12px', lineHeight: 1.45, marginBottom: '8px' }}>${hotelAlert.message}</div>
              <div style=${{ fontSize: '11px', color: '#5b6166' }}>— ${hotelAlert.sender}</div>
            </div>
          </div>
        </div>
      `}

      <!-- CLASSIC HABBO ME POPUP MENU -->
      ${meMenuOpen && html`
        <div className="me-popup-menu">
          <button className="purse-mini-btn" onClick=${() => toggleWin('wardrobe')}>Change Looks</button>
          <button className="purse-mini-btn" onClick=${() => { executeCommand(':dance'); setMeMenuOpen(false); }}>Dance</button>
          <button className="purse-mini-btn" onClick=${() => { executeCommand(':wave'); setMeMenuOpen(false); }}>Wave</button>
          <button className="purse-mini-btn" onClick=${() => { executeCommand(':sit'); setMeMenuOpen(false); }}>Sit</button>
          <button className="purse-mini-btn" onClick=${() => { setInvTab('badges'); toggleWin('inventory', true); }}>Badges</button>
        </div>
      `}

      <!-- ==================== PERSISTENT CLASSIC FLASH-UI TOOLBAR ==================== -->
      <div className="illumina-toolbar">
        <div className="tb-group">
          <button className=${`tb-icon-btn ${inHotelView ? 'active' : ''}`} onClick=${() => setInHotelView(v => !v)} title="Hotel View / Room">
            <${PxHotelView} />
          </button>
          <button className=${`tb-icon-btn ${windows.navigator ? 'active' : ''}`} onClick=${() => toggleWin('navigator')} title="Navigator">
            <${PxNavigator} />
          </button>
          <button className=${`tb-icon-btn ${windows.catalog ? 'active' : ''}`} onClick=${() => toggleWin('catalog')} title="Shop Catalogue">
            <${PxCatalog} />
          </button>
          <button className=${`tb-icon-btn ${windows.inventory ? 'active' : ''}`} onClick=${() => toggleWin('inventory')} title="Inventory">
            <${PxInventory} />
          </button>
          <div className="tb-divider" />
          <button className=${`tb-icon-btn ${meMenuOpen || windows.wardrobe ? 'active' : ''}`} onClick=${() => setMeMenuOpen(v => !v)} title="Me & Looks">
            <img className="tb-me-avatar" src=${getAvatarUrl({ figure: profile.figure, headonly: true, size: 's' })} alt="" />
          </button>
          <button className=${`tb-icon-btn ${windows.camera ? 'active' : ''}`} onClick=${() => {
            toggleWin('camera');
            if (!windows.camera && engineRef.current) setCamDataUrl(engineRef.current.capturePhoto(camFilter));
          }} title="Habbo Camera">
            <${PxCamera} />
          </button>
        </div>

        <form className="tb-chat-wrap" onSubmit=${(e) => handleSendChat(e, false)}>
          <button type="button" style=${{ border: 0, background: 'transparent', cursor: 'pointer', padding: '2px 4px', display: 'flex' }} title="Chat Bubbles & Commands" onClick=${() => toggleWin('commands')}>
            <${PxBubbleStyle} />
          </button>
          <input
            className="tb-chat-input"
            placeholder="Click here to chat..."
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
          <button type="submit" className="il-btn il-btn-xs">Say</button>
        </form>

        <div className="tb-group">
          <button className=${`tb-icon-btn ${windows.messenger ? 'active' : ''}`} onClick=${() => { setMsgTab('friends'); toggleWin('messenger'); }} title="Console Messenger">
            <${PxMessenger} />
          </button>
          <button className=${`tb-icon-btn ${windows.messenger && msgTab === 'search' ? 'active' : ''}`} onClick=${() => { setMsgTab('search'); toggleWin('messenger', true); }} title="Find Friends">
            <${PxFriends} />
          </button>
          ${[0, 1, 2].map(slotIdx => {
            const f = friends.filter(x => x.status === 'accepted')[slotIdx];
            return html`
              <div
                key=${slotIdx}
                className="friend-slot"
                title=${f ? f.friend.username : 'Empty Friend Slot'}
                onClick=${() => {
                  if (f) { setActiveFriend(f.friend); setMsgTab('chat'); toggleWin('messenger', true); }
                  else { setMsgTab('search'); toggleWin('messenger', true); }
                }}
              >
                ${f ? html`<img src=${getAvatarUrl({ figure: f.friend.figure, headonly: true, size: 's' })} alt="" />` : null}
              </div>
            `;
          })}
          <div className="tb-divider" />
          <button className=${`tb-icon-btn ${windows.chatlog ? 'active' : ''}`} onClick=${() => toggleWin('chatlog')} title="Chat History">
            <${PxChatLog} />
          </button>
          ${isStaff && html`
            <button className=${`tb-icon-btn ${windows.modtools ? 'active' : ''}`} onClick=${() => toggleWin('modtools')} title="Staff Mod Tools">
              <${PxModShield} />
            </button>
          `}
        </div>
      </div>
    </div>
  `;
}
