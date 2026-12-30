-- ============================================================================
-- Arch Hotel V7 (Peace Hotel / Nitro HTML5 + Arcturus Schema for Supabase)
-- Already applied live to project: qltrqtcljiqscjlraxed
-- ============================================================================

-- 1. PROFILES (Real Habbo figure strings, gender, currencies, SVIP rank, equipped badges, bubble style)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  motto text not null default 'Welcome to Arch Hotel V7!',
  figure text not null default 'hr-115-42.hd-180-1.ch-215-66.lg-285-82.sh-305-62',
  gender text not null default 'M',
  look jsonb not null default '{}'::jsonb,
  credits integer not null default 15000,
  duckets integer not null default 5000,
  diamonds integer not null default 250,
  rank text not null default 'VIP', -- Member, VIP, Super VIP, Moderator, Admin, Owner
  respects integer not null default 0,
  achievement_score integer not null default 200,
  badges text[] not null default array['HC1', 'VIP', 'Z64', 'ACH_RegistrationDuration1'],
  equipped_badges text[] not null default array['HC1', 'VIP'],
  bubble_style integer not null default 0,
  home_room_id uuid,
  last_room_id uuid,
  is_online boolean not null default false,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 2. ROOMS (Multi-elevation Habbo heightmaps, doorway coordinates, wall/floor paint)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default 'Public',
  owner_id uuid references public.profiles(id) on delete set null,
  owner_name text not null default 'ArchHotel',
  width integer not null default 12,
  height integer not null default 12,
  model_name text not null default 'model_a',
  heightmap text not null default '',
  door_x integer not null default 0,
  door_y integer not null default 5,
  door_dir integer not null default 2,
  floor_color text not null default '#989865',
  floor_alt_color text not null default '#989865',
  wall_color text not null default '#93a5b8',
  wallpaper text not null default 'default',
  floor_pattern text not null default 'default',
  max_users integer not null default 25,
  is_public boolean not null default false,
  likes integer not null default 0,
  score integer not null default 0,
  tags text[] not null default array['peace', 'hangout'],
  created_at timestamptz not null default now()
);

-- 3. ROOM ITEMS (Official Habbo classnames, numeric Z-stacking, 8-dir rotation & state)
create table if not exists public.room_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,
  furni_key text not null,
  x integer not null,
  y integer not null,
  z numeric(6,2) not null default 0,
  rot integer not null default 2,
  state integer not null default 0,
  extra_data text not null default '0',
  created_at timestamptz not null default now()
);

-- 4. INVENTORY
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  furni_key text not null,
  created_at timestamptz not null default now()
);

-- 5. CHAT MESSAGES
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  username text not null,
  figure text not null default 'hr-115-42.hd-180-1.ch-215-66.lg-285-82.sh-305-62',
  bubble_style integer not null default 0,
  look jsonb not null default '{}'::jsonb,
  message text not null,
  chat_type text not null default 'talk',
  created_at timestamptz not null default now()
);

-- 6. FRIENDSHIPS & MESSENGER CONSOLE
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_one_id uuid not null references public.profiles(id) on delete cascade,
  user_two_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique(user_one_id, user_two_id)
);

create table if not exists public.messenger_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. CAMERA PHOTOS (SOTW & Community Snapshots)
create table if not exists public.camera_photos (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  author_figure text not null default 'hr-115-42.hd-180-1.ch-215-66.lg-285-82.sh-305-62',
  room_id uuid references public.rooms(id) on delete set null,
  room_name text not null default 'Welcome Lounge',
  caption text not null default '',
  image_data text not null,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

-- 8. SUPPORT TICKETS (Help Center)
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  category text not null default 'General Help',
  subject text not null,
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- 9. WIRED RULES
create table if not exists public.wired_rules (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  trigger_type text not null,
  trigger_param text not null default '',
  effect_type text not null,
  effect_param text not null default '',
  created_at timestamptz not null default now()
);

-- 10. NEWS & RARE VALUES
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  body text not null,
  tag text not null default 'News',
  author text not null default 'Hotel Staff',
  accent text not null default '#2c9ad6',
  created_at timestamptz not null default now()
);

create table if not exists public.rare_values (
  id uuid primary key default gen_random_uuid(),
  furni_key text unique not null,
  name text not null,
  credits_value integer not null default 500,
  diamonds_value integer not null default 25,
  trend text not null default 'stable',
  rarity text not null default 'Rare',
  updated_at timestamptz not null default now()
);

-- Covering foreign key indexes
create index if not exists idx_rooms_owner_id on public.rooms(owner_id);
create index if not exists idx_room_items_room_id on public.room_items(room_id);
create index if not exists idx_room_items_owner_id on public.room_items(owner_id);
create index if not exists idx_inventory_owner_id on public.inventory(owner_id);
create index if not exists idx_chat_messages_room_id on public.chat_messages(room_id);
create index if not exists idx_chat_messages_user_id on public.chat_messages(user_id);
create index if not exists idx_friendships_u1 on public.friendships(user_one_id);
create index if not exists idx_friendships_u2 on public.friendships(user_two_id);
create index if not exists idx_messenger_sender on public.messenger_messages(sender_id);
create index if not exists idx_messenger_receiver on public.messenger_messages(receiver_id);
create index if not exists idx_camera_photos_author on public.camera_photos(author_id);
create index if not exists idx_camera_photos_room on public.camera_photos(room_id);
create index if not exists idx_support_tickets_author on public.support_tickets(author_id);
create index if not exists idx_wired_rules_room on public.wired_rules(room_id);
