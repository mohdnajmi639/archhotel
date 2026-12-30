# Arch Hotel V7 — Arcturus Morningstar + Nitro HTML5 + Peace V7 CMS + Staff Housekeeping

A complete, browser-ready Habbo retro hotel modeled after **Peace Hotel V7 (`peacehotel.my`)**, running on **Arcturus Morningstar 3.8.0-NITRO** database/emulator architecture, **Nitro-React (Habbo R63B + Illumina dual-skin UI)**, **PixiJS v7 WebGL**, **AtomHK/Cosmic-style Staff Housekeeping**, and **Supabase**.

---

## Staff Founder Login (Pre-Created & Ready to Use)

You can sign in immediately on the website login box using **Username OR Email**:

- **Username:** `Admin` *(or Email: `admin@archhotel.my`)*
- **Password:** `ArchStaff2026!`
- **Rank:** `Rank 7 — Owner` (`999,999` Credits · `500,000` Duckets · `50,000` Diamonds · Starter Thrones, Dino Egg LTD, Dragon Lamps, Gold Bars, Holo-Dice, `ADM` / `Z64` / `HC2` / `VIP` badges, and full **Housekeeping** access).

*(Tip: On the login card, you can also click **`🛡️ Fill Staff Founder Credentials (Admin)`** for 1-click sign-in.)*

---

## How to Run

```bash
python3 server.py 8080
```

- **Hotel CMS & Nitro Client:** `http://localhost:8080`
- **Staff Housekeeping Panel:** `http://localhost:8080/#hk` *(or click **`🛡️ Housekeeping`** in the top bar / in-game Purse)*

*(If you already have `python3 -m http.server 8080` running, simply hard-refresh `Cmd + Shift + R` — sprites automatically load through the deployed `habbo-imager` Supabase Edge Function.)*

---

## Architecture & Included Components

1. **Arcturus Morningstar 3.8.0-NITRO Emulator & Schema**
   - Integrated local Morningstar daemon & RCON status server ([`server.py`](server.py)) + standard Java/Docker Morningstar configs ([`emulator/arcturus-config/config.ini`](emulator/arcturus-config/config.ini), [`docker-compose.arcturus.yml`](docker-compose.arcturus.yml), [`public/renderer-config.json`](public/renderer-config.json), [`public/ui-config.json`](public/ui-config.json)).
   - 16 RLS-secured Supabase Postgres tables (`profiles`, `permissions`, `bans`, `commandlogs`, `emulator_settings`, `rooms`, `room_items`, `inventory`, `chat_messages`, `friendships`, `messenger_messages`, `camera_photos`, `support_tickets`, `wired_rules`, `news`, `rare_values`) with explicit Data API `anon`/`authenticated` grants.
   - SSO Ticket generation (`SSO-MORNINGSTAR-...`), ban enforcement, mute enforcement, 15-minute Hotel Payday, and `:about` Arcturus Morningstar server dialog.

2. **Nitro HTML5 Client + PixiJS v7 WebGL Room Engine**
   - Classic **Habbo R63B Teal/Warm-Grey** window chrome by default + 1-click **Dark Illumina** mode ([`src/nitro/NitroClient.js`](src/nitro/NitroClient.js), [`styles/nitro-illumina.css`](styles/nitro-illumina.css)).
   - Pure `#000000` room void, Golden-Oak `64×32` isometric floor slabs, multi-height `Z` stages, automatic isometric stairs, cutaway plaster walls + doorway, and crisp white Habbo tile cursor ([`src/nitro/PixiRoomEngine.js`](src/nitro/PixiRoomEngine.js)).
   - Official **Habbo Avatar Imager** figure-string sprites (`std`, `wlk` 4-frame walk, `sit`, `lay` on beds, `wav`, `crr` drinks, head-turning, typing `💬 ...`, `:faceless`) and verified **HabboAssets** isometric furniture sprites & `hof_furni` icons via [`habbo-imager`](https://qltrqtcljiqscjlraxed.supabase.co/functions/v1/habbo-imager).
   - Safe Trade window (`🔄 Trade`), Yellow Habbo Messenger Console, 2-Pane Catalogue, Stacked Inventory + Badge Equipper, Real Figure String Wardrobe, Wired Triggers/Effects, Habbo Camera, and 1-click Staff Moderation (`Kick`, `Mute`, `Ban`, `+5k Cr`) on any citizen's InfoStand.

3. **Staff Housekeeping Panel ([`src/hk/Housekeeping.js`](src/hk/Housekeeping.js))**
   - **Dashboard & RCON**: Live user/room/furni/ban/ticket counts, Morningstar uptime, RCON `:ha` Hotel Alert broadcaster.
   - **Citizens & Ranks**: Search & edit users, change Arcturus Ranks (`1 Member` → `7 Owner`), adjust Credits/Duckets/Diamonds, grant Habbo Badges, or Ban accounts.
   - **Bans & Pardons**: Inspect active bans and unban citizens.
   - **News & Campaigns**: Publish and delete front-page articles.
   - **Rare Values Editor**: Live rare marketplace pricing & trend manager.
   - **Room Moderation**: Feature/unfeature public rooms, inspect or delete rooms.
   - **Support Tickets, Command Audit Logs & `emulator_settings`**: Resolve player tickets, audit staff `:commands`, and edit live emulator settings.
