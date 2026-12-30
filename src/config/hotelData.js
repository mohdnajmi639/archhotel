// ============================================================================
// Arch Hotel (Peace V7 + Arcturus Morningstar 3.8.0-NITRO)
// Authentic Habbo FigureData, Verified 200-OK Furniture Classnames,
// Arcturus Permissions (1..7), Room Heightmaps, Badges & Commands
// ============================================================================

export const SUPABASE_URL = 'https://qltrqtcljiqscjlraxed.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_1sTzHu51J_RjXkwcaK6-Pg_kqCgfebr';
export const EDGE_IMAGER_URL = `${SUPABASE_URL}/functions/v1/habbo-imager`;

export const EMULATOR_META = {
  name: 'Arcturus Morningstar',
  version: '3.8.0-NITRO',
  build: 'Morningstar-Extended WebSocket Edition',
  authors: 'TheGeneral (Wesley), Billsonnn, Krews.org',
  client: 'Nitro HTML5 v1.6.4 (PixiJS WebGL)'
};

export const HOTEL_META = {
  name: 'Arch Hotel',
  shortName: 'Arch',
  version: 'Peace V7 · Arcturus Morningstar',
  discordUrl: 'https://discord.com',
  paydayIntervalMs: 15 * 60 * 1000,
  paydayCredits: 300,
  paydayDuckets: 200
};

export const ROOM_GEOMETRY = {
  tileWidth: 64,
  tileHeight: 32,
  elevationStep: 32,
  floorThickness: 8,
  wallHeight: 118,
  wallThickness: 8
};

export const ARCTURUS_RANKS = [
  { id: 1, name: 'Member', badge: 'HC1', staff: false },
  { id: 2, name: 'VIP', badge: 'VIP', staff: false },
  { id: 3, name: 'Super VIP', badge: 'Z64', staff: false },
  { id: 4, name: 'Event Team', badge: 'FAN', staff: true },
  { id: 5, name: 'Moderator', badge: 'MOD', staff: true },
  { id: 6, name: 'Administrator', badge: 'ADM', staff: true },
  { id: 7, name: 'Owner', badge: 'ADM', staff: true }
];

// ============================================================================
// AUTHENTIC HABBO FIGURE STRING DATA (figuredata.xml sets & palette IDs)
// ============================================================================
export const DEFAULT_FIGURE = 'hr-115-42.hd-180-1.ch-215-66.lg-285-82.sh-305-62';

export const FIGURE_PALETTES = {
  skin: [
    { id: 1, hex: '#f5cfa8', name: 'Light' },
    { id: 2, hex: '#e8b48a', name: 'Warm' },
    { id: 7, hex: '#ffdcc2', name: 'Porcelain' },
    { id: 3, hex: '#d49a6a', name: 'Tan' },
    { id: 4, hex: '#b07448', name: 'Bronze' },
    { id: 5, hex: '#82502e', name: 'Deep' },
    { id: 10, hex: '#59351c', name: 'Espresso' }
  ],
  hair: [
    { id: 61, hex: '#26211e', name: 'Jet Black' },
    { id: 45, hex: '#4a3121', name: 'Chestnut' },
    { id: 42, hex: '#785032', name: 'Warm Brown' },
    { id: 34, hex: '#d9a441', name: 'Golden Blonde' },
    { id: 31, hex: '#f2d98d', name: 'Platinum Blonde' },
    { id: 40, hex: '#a83228', name: 'Crimson Ginger' },
    { id: 54, hex: '#2a5885', name: 'Cobalt Blue' },
    { id: 49, hex: '#873878', name: 'Violet' },
    { id: 58, hex: '#2e7d5b', name: 'Emerald' },
    { id: 39, hex: '#e0e4e8', name: 'Silver White' }
  ],
  clothes: [
    { id: 62, hex: '#22252a', name: 'Onyx Black' },
    { id: 64, hex: '#ffffff', name: 'Crisp White' },
    { id: 63, hex: '#8b939c', name: 'Slate Grey' },
    { id: 66, hex: '#276cb8', name: 'Habbo Blue' },
    { id: 82, hex: '#1e3a5f', name: 'Denim Navy' },
    { id: 110, hex: '#b82828', name: 'Royal Red' },
    { id: 72, hex: '#d94862', name: 'Coral Rose' },
    { id: 76, hex: '#e07d22', name: 'Retro Orange' },
    { id: 78, hex: '#e8c438', name: 'Gold Yellow' },
    { id: 84, hex: '#2e8540', name: 'HC Emerald' },
    { id: 88, hex: '#1ba39c', name: 'Teal Cyan' },
    { id: 92, hex: '#6c3896', name: 'VIP Purple' },
    { id: 96, hex: '#f08cb4', name: 'Bubblegum Pink' },
    { id: 80, hex: '#6e4e35', name: 'Mocha Brown' }
  ]
};

export const FIGURE_SETS = {
  hd: { M: [180, 185, 190, 195, 200], F: [600, 605, 615, 620, 625] },
  hr: { M: [100, 115, 125, 155, 165, 802, 828, 831, 893, 3163], F: [500, 515, 540, 545, 800, 829, 830, 890, 3090, 3162] },
  ch: { M: [210, 215, 220, 235, 245, 255, 804, 806, 3030, 3059], F: [630, 635, 645, 660, 665, 685, 805, 809, 3032, 3112] },
  lg: { M: [270, 275, 280, 281, 285, 3023, 3058, 3078], F: [695, 700, 705, 710, 715, 720, 3024, 3079] },
  sh: { M: [290, 295, 300, 305, 905, 906, 3016, 3089], F: [725, 730, 735, 740, 905, 907, 3016, 3068] },
  ha: [0, 1002, 1003, 1004, 1006, 1012, 1013, 1015, 1020, 1026, 3026, 3117],
  ea: [0, 1401, 1402, 1403, 1404, 1406, 3107],
  fa: [0, 1201, 1202, 1204, 1205, 1211],
  cc: [0, 260, 807, 3007, 3039]
};

export const PRESET_OUTFITS = [
  { name: 'Classic HC Gent', gender: 'M', figure: 'hr-115-42.hd-180-1.ch-215-84.lg-285-62.sh-305-62.ha-1015-62' },
  { name: 'Peace V7 Streetwear', gender: 'M', figure: 'hr-828-61.hd-180-2.ch-3030-62.lg-280-82.sh-3016-64.ea-1404-62' },
  { name: 'Casino Dealer VIP', gender: 'M', figure: 'hr-893-45.hd-180-1.ch-255-110.lg-285-62.sh-305-62.ha-1012-110.ea-1401-62' },
  { name: 'Starlight Queen', gender: 'F', figure: 'hr-830-34.hd-600-1.ch-665-72.lg-700-64.sh-735-72.ha-1013-64' },
  { name: 'Tokyo Retro Girl', gender: 'F', figure: 'hr-3162-61.hd-600-7.ch-3032-92.lg-715-62.sh-907-64.ea-1404-62' },
  { name: 'Golden Founder', gender: 'M', figure: 'hr-831-34.hd-180-1.ch-3059-78.lg-285-62.sh-305-78.ha-1015-78.ea-1401-78' }
];

export function parseFigure(figureStr = DEFAULT_FIGURE) {
  const map = {};
  (figureStr || DEFAULT_FIGURE).split('.').forEach(seg => {
    const [type, setId, c1, c2] = seg.split('-');
    if (type && setId) {
      map[type] = { setId: Number(setId), color1: Number(c1 || 61), color2: c2 ? Number(c2) : undefined };
    }
  });
  return map;
}

export function serializeFigure(map) {
  const order = ['hr', 'hd', 'ch', 'lg', 'sh', 'ha', 'ea', 'fa', 'cc'];
  const parts = [];
  for (const key of order) {
    const entry = map[key];
    if (!entry || !entry.setId || entry.setId === 0) continue;
    let s = `${key}-${entry.setId}-${entry.color1 || 1}`;
    if (entry.color2) s += `-${entry.color2}`;
    parts.push(s);
  }
  return parts.join('.') || DEFAULT_FIGURE;
}

// ============================================================================
// VERIFIED HABBO FURNITURE CATALOGUE (100% 200-OK HabboAssets Classnames)
// ============================================================================
export const CATALOG_CATEGORIES = [
  { id: 'frontpage', name: 'Front Page', icon: '🏨', desc: 'Official Peace / Arch V7 Catalogue running on Arcturus Morningstar.' },
  { id: 'rares', name: 'Classic Rares', icon: '👑', desc: 'Iconic Habbo Rares — Thrones, Dragon Lamps, Petal Patches, Parasols & Fountains.' },
  { id: 'ltd', name: 'Diamond & LTDs', icon: '💎', desc: 'Ultra-rare LTDs, Credit Exchange Gold Bars & Award Trophies.' },
  { id: 'club', name: 'Habbo Club & Beds', icon: '🛋️', desc: 'HC Club Sofas, Majestics, Polyfon Seating & Double Beds.' },
  { id: 'casino', name: 'Casino & Trade', icon: '🎲', desc: 'Holo-Dice, Mode/Polyfon Booth Bars, Side Tables & Russian Samovars.' },
  { id: 'decor', name: 'Pillars & Plants', icon: '🌴', desc: 'Roman Doric Pillars, Area Bookcases & Pineapple Plants.' }
];

export const FURNI_CATALOG = [
  // Classic Rares
  { key: 'throne', name: 'Throne', page: 'rares', credits: 4500, duckets: 0, diamonds: 180, walkable: false, sittable: true, stackHeight: 1.2, canToggle: false, dirs: [2, 4], desc: 'The legendary crimson & gold Habbo Throne.' },
  { key: 'rare_dragonlamp*0', name: 'Fire Dragon Lamp', page: 'rares', credits: 1650, duckets: 0, diamonds: 75, walkable: false, sittable: false, stackHeight: 1.0, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Double-click to ignite flickering dragon fire!' },
  { key: 'rare_dragonlamp*1', name: 'Sky Dragon Lamp', page: 'rares', credits: 1800, duckets: 0, diamonds: 85, walkable: false, sittable: false, stackHeight: 1.0, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Sapphire blue Dragon Lamp from the Super Rare vault.' },
  { key: 'rare_dragonlamp*2', name: 'Silver Dragon Lamp', page: 'rares', credits: 2100, duckets: 0, diamonds: 95, walkable: false, sittable: false, stackHeight: 1.0, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Polished chrome Silver Dragon Lamp.' },
  { key: 'rare_dragonlamp*3', name: 'Jade Dragon Lamp', page: 'rares', credits: 1950, duckets: 0, diamonds: 90, walkable: false, sittable: false, stackHeight: 1.0, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Emerald green Dragon Lamp.' },
  { key: 'rare_daffodil_rug', name: 'Petal Patch', page: 'rares', credits: 950, duckets: 0, diamonds: 40, walkable: true, sittable: false, stackHeight: 0.1, canToggle: false, dirs: [0], desc: 'Lush spring daisy lawn you can walk across.' },
  { key: 'rare_fountain_niko', name: 'Grey Granite Fountain', page: 'rares', credits: 1250, duckets: 0, diamonds: 55, walkable: false, sittable: false, stackHeight: 1.5, canToggle: true, maxState: 1, dirs: [0], desc: 'Classic stone fountain — double-click to toggle water.' },
  { key: 'rare_parasol*1', name: 'Yellow Rare Parasol', page: 'rares', credits: 850, duckets: 0, diamonds: 38, walkable: false, sittable: false, stackHeight: 1.2, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Double-click to open or fold the parasol.' },
  { key: 'rare_parasol*0', name: 'Green Rare Parasol', page: 'rares', credits: 880, duckets: 0, diamonds: 40, walkable: false, sittable: false, stackHeight: 1.2, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Emerald summer parasol.' },
  { key: 'rare_parasol*3', name: 'Violet Rare Parasol', page: 'rares', credits: 920, duckets: 0, diamonds: 42, walkable: false, sittable: false, stackHeight: 1.2, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Rare purple parasol variant.' },

  // LTD & Diamond Shop
  { key: 'black_dino_egg', name: 'Black Dino Egg (LTD)', page: 'ltd', credits: 3800, duckets: 0, diamonds: 150, walkable: false, sittable: false, stackHeight: 1.2, canToggle: true, maxState: 1, dirs: [2, 4], desc: 'Ultra-rare Obsidian Dino Egg LTD.' },
  { key: 'CF_50_goldbar', name: '50c Gold Bullion Bar', page: 'ltd', credits: 500, duckets: 0, diamonds: 10, walkable: false, sittable: false, stackHeight: 0.35, canToggle: false, canStackOn: true, dirs: [2, 4], desc: 'Habbo Credit Exchange Gold Bar — stackable!' },
  { key: 'prizetrophy_2011_w', name: 'Golden Habbo Award Trophy', page: 'ltd', credits: 3200, duckets: 0, diamonds: 130, walkable: false, sittable: false, stackHeight: 1.1, canToggle: false, dirs: [2, 4], desc: 'Official Golden Award Trophy for OOTW & SOTW.' },

  // Habbo Club & Beds
  { key: 'club_sofa', name: 'HC Club Sofa', page: 'club', credits: 150, duckets: 50, diamonds: 0, walkable: false, sittable: true, stackHeight: 1.0, canToggle: false, dirs: [2, 4], desc: 'The iconic green & gold Habbo Club Sofa (1 CS).' },
  { key: 'hc_chr', name: 'Majestic Chair', page: 'club', credits: 780, duckets: 0, diamonds: 35, walkable: false, sittable: true, stackHeight: 1.1, canToggle: false, dirs: [0, 2, 4, 6], desc: 'Velvet green & carved wood Habbo Club throne chair.' },
  { key: 'chair_nt_polyfon', name: 'Polyfon Lounge Chair', page: 'club', credits: 55, duckets: 40, diamonds: 0, walkable: false, sittable: true, stackHeight: 1.0, canToggle: false, dirs: [0, 2, 4, 6], desc: 'Classic retro single armchair.' },
  { key: 'bed_polyfon', name: 'Polyfon Bed', page: 'club', credits: 180, duckets: 90, diamonds: 0, walkable: false, sittable: false, layable: true, stackHeight: 0.9, canToggle: false, dirs: [2, 4], desc: 'Walk onto this bed to lay down and rest!' },

  // Casino & Trade
  { key: 'edicehc', name: 'Holo-Dice', page: 'casino', credits: 550, duckets: 0, diamonds: 25, walkable: false, sittable: false, stackHeight: 0.9, canToggle: true, isDice: true, dirs: [2, 4], desc: 'Double-click to roll 1–6 (Arcturus server RNG)!' },
  { key: 'bar_polyfon', name: 'Polyfon Booth Bar', page: 'casino', credits: 65, duckets: 30, diamonds: 0, walkable: false, sittable: false, stackHeight: 1.0, canToggle: false, canStackOn: true, dirs: [2, 4], desc: 'Stack Holo-Dice or Gold Bars right on top.' },
  { key: 'table_polyfon_small', name: 'Polyfon Side Table', page: 'casino', credits: 45, duckets: 25, diamonds: 0, walkable: false, sittable: false, stackHeight: 0.8, canToggle: false, canStackOn: true, dirs: [0, 2], desc: 'Compact stacking side table.' },
  { key: 'samovar', name: 'Russian Samovar', page: 'casino', credits: 1100, duckets: 0, diamonds: 48, walkable: false, sittable: false, stackHeight: 1.0, canToggle: true, givesHanditem: 6, maxState: 1, dirs: [2, 4], desc: 'Double-click to dispense a steaming cup of tea!' },

  // Pillars & Plants
  { key: 'pillar', name: 'Classic Doric Pillar', page: 'decor', credits: 220, duckets: 80, diamonds: 0, walkable: false, sittable: false, stackHeight: 2.2, canToggle: false, dirs: [0], desc: 'Grand marble Roman column.' },
  { key: 'area_bookcase', name: 'Area Wooden Bookcase', page: 'decor', credits: 95, duckets: 60, diamonds: 0, walkable: false, sittable: false, stackHeight: 1.8, canToggle: false, dirs: [2, 4], desc: 'Classic Habbo wooden library shelf.' },
  { key: 'plant_pineapple', name: 'Pineapple Plant', page: 'decor', credits: 40, duckets: 30, diamonds: 0, walkable: false, sittable: false, stackHeight: 1.1, canToggle: false, dirs: [0], desc: 'Lush potted pineapple plant.' }
];

export const FURNI_BY_KEY = Object.fromEntries(FURNI_CATALOG.map(f => [f.key, f]));

// ============================================================================
// ROOM HEIGHTMAP MODELS & BULLETPROOF FALLBACK ROOMS
// ============================================================================
export const ROOM_MODELS = {
  model_a: {
    name: 'Model A — Classic 10×12',
    doorX: 0, doorY: 5, doorDir: 2,
    heightmap: [
      'xxxxxxxxxxxx',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      '00000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'xxxxxxxxxxxx'
    ].join('\n')
  },
  model_lounge: {
    name: 'Model B — Elevated VIP Corner',
    doorX: 0, doorY: 5, doorDir: 2,
    heightmap: [
      'xxxxxxxxxxxx',
      'x1111000000x',
      'x1111000000x',
      'x1111000000x',
      'x0000000000x',
      '00000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'xxxxxxxxxxxx'
    ].join('\n')
  },
  model_club: {
    name: 'Model C — Two-Tier Stage & Stairs',
    doorX: 0, doorY: 6, doorDir: 2,
    heightmap: [
      'xxxxxxxxxxxx',
      'x2222222222x',
      'x2222222222x',
      'x1111111111x',
      'x0000000000x',
      'x0000000000x',
      '00000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'xxxxxxxxxxxx'
    ].join('\n')
  },
  model_trade: {
    name: 'Model D — Dual Casino Booths',
    doorX: 0, doorY: 5, doorDir: 2,
    heightmap: [
      'xxxxxxxxxxxx',
      'x1110000111x',
      'x1110000111x',
      'x0000000000x',
      'x0000000000x',
      '00000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'x0000000000x',
      'xxxxxxxxxxxx'
    ].join('\n')
  }
};

export const FALLBACK_PUBLIC_ROOMS = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Welcome Lounge', description: 'Official Arch Hotel V7 Reception Lounge', category: 'Public', owner_name: 'Admin', model_name: 'model_lounge', heightmap: ROOM_MODELS.model_lounge.heightmap, door_x: 0, door_y: 5, door_dir: 2, floor_color: '#989865', wall_color: '#9299a8', is_public: true, likes: 148 },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Arch Trade City & Casino', description: 'Trade Thrones, roll Holo-Dice & check live Rare Values', category: 'Trading', owner_name: 'Admin', model_name: 'model_trade', heightmap: ROOM_MODELS.model_trade.heightmap, door_x: 0, door_y: 5, door_dir: 2, floor_color: '#989865', wall_color: '#7d8c9e', is_public: true, likes: 96 },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Starlight Club', description: '2-tier stage, events & late-night hangout', category: 'Games', owner_name: 'Admin', model_name: 'model_club', heightmap: ROOM_MODELS.model_club.heightmap, door_x: 0, door_y: 6, door_dir: 2, floor_color: '#7a7291', wall_color: '#524b69', is_public: true, likes: 112 },
  { id: '00000000-0000-4000-8000-000000000004', name: 'Staff Help Desk', description: '24/7 Moderation & Citizen Assistance', category: 'Help Desk', owner_name: 'Admin', model_name: 'model_a', heightmap: ROOM_MODELS.model_a.heightmap, door_x: 0, door_y: 5, door_dir: 2, floor_color: '#989865', wall_color: '#7d9e8f', is_public: true, likes: 64 },
  { id: '00000000-0000-4000-8000-000000000005', name: 'Super VIP Penthouse', description: 'Exclusive Sky Lounge for VIP & Super VIP', category: 'VIP', owner_name: 'Admin', model_name: 'model_lounge', heightmap: ROOM_MODELS.model_lounge.heightmap, door_x: 0, door_y: 5, door_dir: 2, floor_color: '#8f7d6a', wall_color: '#826778', is_public: true, likes: 88 }
];

// ============================================================================
// BADGES, BUBBLES, ARCTURUS COMMANDS & STAFF
// ============================================================================
export const HABBO_BADGES = [
  { code: 'ADM', title: 'Habbo Staff Administrator', desc: 'Official Hotel Management & Arcturus Staff badge.' },
  { code: 'MOD', title: 'Hotel Moderator', desc: 'Keeps The Peace Way safe across all rooms.' },
  { code: 'VIP', title: 'VIP Club Member', desc: 'Exclusive VIP Lounge & commands member.' },
  { code: 'HC1', title: 'Habbo Club', desc: 'Classic Habbo Club Sofa society badge.' },
  { code: 'HC2', title: 'Gold Habbo Club', desc: 'Veteran Habbo Club distinction.' },
  { code: 'Z64', title: 'Super VIP Crown', desc: 'Peace V7 Super VIP tier crown.' },
  { code: 'FAN', title: 'Event Team & Winner', desc: 'Official OOTW & SOTW competition badge.' },
  { code: 'ACH_RegistrationDuration1', title: 'True Habbo OG', desc: 'Early registered citizen of Arch Hotel.' },
  { code: 'ACH_RespectEarned1', title: 'Respected Citizen', desc: 'Earned respects from fellow Habbos.' },
  { code: 'ACH_RoomEntry1', title: 'Room Explorer', desc: 'Visited public and guest rooms across the hotel.' }
];

export const BUBBLE_STYLES = [
  { id: 0, name: 'Classic Habbo White', bg: '#ffffff', border: '#000000', strip: '#d6d6d6', text: '#000000', svip: false },
  { id: 1, name: 'Staff Alert Red', bg: '#ffe3e3', border: '#751212', strip: '#e05252', text: '#3b0707', svip: false },
  { id: 2, name: 'Bot Sky Blue', bg: '#e3f4ff', border: '#175480', strip: '#4da8e8', text: '#08273d', svip: false },
  { id: 3, name: 'Emerald HC', bg: '#e4fae8', border: '#1b662c', strip: '#45b85e', text: '#0a2e12', svip: false },
  { id: 4, name: 'Super VIP Pink', bg: '#ffe6f7', border: '#8f1d6b', strip: '#f062c0', text: '#3d082c', svip: true },
  { id: 5, name: 'Founder Gold', bg: '#fff8db', border: '#8a6508', strip: '#f5c238', text: '#382800', svip: true },
  { id: 6, name: 'Midnight Dark', bg: '#1e232b', border: '#000000', strip: '#3b4554', text: '#f0f4f8', svip: true }
];

export const HOTEL_COMMANDS = [
  { cmd: ':about', tier: 'All', desc: 'Display Arcturus Morningstar 3.8.0-NITRO server build & live stats.' },
  { cmd: ':commands / :help', tier: 'All', desc: 'Open full Arcturus Morningstar command reference.' },
  { cmd: ':coords', tier: 'All', desc: 'Show your exact current room (X, Y, Z, Rot) coordinates.' },
  { cmd: ':sit / :stand / :lay', tier: 'All', desc: 'Sit, stand back up, or lay down on your current tile.' },
  { cmd: ':wave / o/', tier: 'All', desc: 'Wave hello to everyone in the room.' },
  { cmd: ':dance', tier: 'All', desc: 'Toggle classic Habbo club dancing.' },
  { cmd: ':idle', tier: 'All', desc: 'Toggle AFK sleeping Zzz status.' },
  { cmd: ':handitem <1-6> / :drop', tier: 'All', desc: 'Hold a drink (tea, cola, coffee, champagne) or drop it.' },
  { cmd: ':moonwalk / :fastwalk', tier: 'VIP', desc: 'Walk backwards or double movement speed.' },
  { cmd: ':pull <user> / :push <user>', tier: 'VIP', desc: 'Pull or push an adjacent Habbo.' },
  { cmd: ':bubble <0-6>', tier: 'Super VIP', desc: 'Switch your Nitro chat bubble skin.' },
  { cmd: ':faceless', tier: 'Super VIP', desc: 'Toggle retro faceless avatar effect.' },
  { cmd: ':superfastwalk', tier: 'Super VIP', desc: 'Triple movement speed across rooms.' },
  { cmd: ':superpull <user>', tier: 'Super VIP', desc: 'Long-range pull any user in the room.' },
  { cmd: ':alleyesonme', tier: 'Super VIP', desc: 'Turn every avatar in the room to look at you.' },
  { cmd: ':mimic <user>', tier: 'Super VIP', desc: 'Copy another citizen’s exact Habbo figure string.' },
  { cmd: ':pickall', tier: 'Room Owner', desc: 'Pick up all your placed furniture in the room.' },
  { cmd: ':ha <message>', tier: 'Staff', desc: 'Broadcast a Frank Hotel Alert across the entire hotel.' },
  { cmd: ':summon <user>', tier: 'Staff', desc: 'Summon a room user directly in front of you.' },
  { cmd: ':kick <user> [reason]', tier: 'Staff', desc: 'Kick a user from the room to Hotel View.' },
  { cmd: ':mute <user> [mins]', tier: 'Staff', desc: 'Mute a user from chatting (logged in commandlogs).' },
  { cmd: ':ban <user> [reason]', tier: 'Staff', desc: 'Ban a user account in Arcturus bans table.' },
  { cmd: ':give <user> <credits|diamonds> <amt>', tier: 'Staff', desc: 'Grant live currency to a citizen.' },
  { cmd: ':badge <user> <code>', tier: 'Staff', desc: 'Grant an official Habbo badge code (e.g. FAN, Z64).' }
];

export const STAFF_DIRECTORY = [
  { username: 'Admin', role: 'Hotel Founder & System Architect', group: 'Management', online: true, motto: 'Hotel Founder & Arcturus Morningstar Administrator ⚡', figure: 'hr-831-34.hd-180-1.ch-3059-78.lg-285-62.sh-305-78.ha-1015-78.ea-1401-78', badges: ['ADM', 'Z64', 'HC2', 'VIP'] },
  { username: 'Frank', role: 'Hotel Manager', group: 'Management', online: true, motto: 'Welcome to the Lounge — behave & have fun!', figure: 'hr-100-61.hd-180-1.ch-255-110.lg-285-62.sh-305-62', badges: ['ADM', 'HC1'] },
  { username: 'Maya', role: 'Community & Events Lead', group: 'Administration', online: true, motto: 'Hosting OOTW & SOTW every weekend!', figure: 'hr-830-40.hd-600-1.ch-665-72.lg-700-64.sh-735-72.ha-1013-64', badges: ['MOD', 'FAN', 'VIP'] },
  { username: 'Zack', role: 'Head Economy & Rare Values', group: 'Moderation', online: true, motto: 'Tracking Throne & Dino Egg values in Trade City 📈', figure: 'hr-828-34.hd-180-2.ch-3030-92.lg-280-62.sh-3016-64.ea-1404-62', badges: ['MOD', 'Z64'] }
];

export const ROOM_BOTS = {
  '00000000-0000-4000-8000-000000000001': [
    { id: 'bot-frank', username: 'Frank', motto: '[BOT] Official Hotel Manager', rank: 'Admin', x: 5, y: 2, dir: 2, figure: 'hr-100-61.hd-180-1.ch-255-110.lg-285-62.sh-305-62', badges: ['ADM', 'HC1'], lines: ['Welcome to Arch Hotel V7 running on Arcturus Morningstar!', 'Type :about in chat to view live emulator server info!', 'Staff can open Housekeeping from the top bar to manage the hotel!'] },
    { id: 'bot-maya', username: 'Maya', motto: '[BOT] OOTW & Events Host', rank: 'Moderator', x: 3, y: 6, dir: 2, figure: 'hr-830-40.hd-600-1.ch-665-72.lg-700-64.sh-735-72.ha-1013-64', badges: ['MOD', 'FAN'], lines: ['Double-click the Fire Dragon Lamp or Granite Fountain to toggle them!', 'Walk up onto the VIP stage to sit on the Classic Thrones!'] }
  ],
  '00000000-0000-4000-8000-000000000002': [
    { id: 'bot-zack', username: 'Zack', motto: '[BOT] Casino & Rare Values Broker', rank: 'Super VIP', x: 5, y: 4, dir: 4, figure: 'hr-828-34.hd-180-2.ch-3030-92.lg-280-62.sh-3016-64.ea-1404-62', badges: ['MOD', 'Z64'], lines: ['Double-click any Holo-Dice on the booths to roll 1-6!', 'Black Dino Egg LTD and Thrones are rising on Rare Values!'] }
  ],
  '00000000-0000-4000-8000-000000000003': [
    { id: 'bot-pulse', username: 'DJ_Pulse', motto: '[BOT] Starlight Club DJ', rank: 'VIP', x: 6, y: 2, dir: 2, figure: 'hr-893-61.hd-180-4.ch-215-88.lg-285-62.sh-305-64.ha-1026-62', badges: ['VIP', 'FAN'], lines: ['Type :dance on the floor! Starlight Club never sleeps!', 'Climb the two-tier stairs up to the DJ Throne!'] }
  ],
  '00000000-0000-4000-8000-000000000004': [
    { id: 'bot-guide', username: 'PeaceBot', motto: '[BOT] 24/7 Help Desk Assistant', rank: 'Moderator', x: 3, y: 2, dir: 2, figure: 'hr-115-45.hd-180-1.ch-215-84.lg-285-62.sh-305-62.ea-1401-62', badges: ['MOD', 'HC1'], lines: ['Double-click the Russian Samovar for a hot cup of Habbo tea!', 'Need staff assistance? Submit a ticket in Help Center!'] }
  ]
};
