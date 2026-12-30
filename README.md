# Arch Hotel V7 — Arcturus Morningstar + Nitro FlashUI + Peace V7 CMS + AtomHK

A genuine Habbo retro hotel modeled after **Peace Hotel V7 (`peacehotel.my`)**, built on the **Arcturus Morningstar 3.8.0-NITRO** database/emulator architecture, **Nitro FlashUI / R63B (`nitro-react-flashUI`)**, **PixiJS v7 WebGL**, **Peace V7 / AtomCMS Dusk Web Portal**, **AtomHK Enterprise Staff Housekeeping**, and **Supabase Realtime**.

---

## Staff Founder Login (Pre-Created & Verified)

Sign in on the web portal login card using **Username OR Email**:

- **Username:** `Admin` *(or Email: `admin@archhotel.my`)*
- **Password:** `ArchStaff2026!`
- **Rank:** `Rank 7 — Owner` (`999,999` Credits · `500,000` Duckets · `50,000` Diamonds · Starter Thrones, Black Dino Egg LTD, Dragon Lamps, Gold Bars, Holo-Dice, `ADM` / `Z64` / `HC2` / `VIP` badges, and full **AtomHK Housekeeping** access).

---

## How to Run

```bash
python3 server.py 8080
```

- **Peace V7 Web Portal & Nitro FlashUI Client:** `http://localhost:8080`
- **AtomHK Staff Housekeeping Panel:** `http://localhost:8080/#hk` *(or click **Housekeeping** in the top navigation bar or in-game top-right Purse)*

*(If you already have a static server running on port `8080`, hard-refresh with `Cmd + Shift + R` — sprites automatically load through the deployed `habbo-imager` v3 Supabase Edge Function.)*

---

## Key Features & Habbo Mechanics

1. **100% Live Bidirectional Realtime Sync (`postgres_changes` + Room Broadcast)**
   - Every save in **Housekeeping** (user Credits/Duckets/Diamonds/Rank/Motto/Badges, Rare Values, News articles, Wordfilter, Bans, `emulator_settings`), **CMS** (Motto editor, Help Tickets, Camera Likes), or **In-Game** (furniture place/move/rotate/pickup/toggle/dice/gold-bar redeem, room paint, `allow_walkthrough`) updates live across all open tabs and active players without page reloads.

2. **Authentic Nitro FlashUI / R63B Client & Smooth 60 FPS PixiJS v7 Engine**
   - Zero emoji icons — crisp 1px-outlined Habbo FlashUI pixel sprites (`src/ui/HabboIcons.js`) and official `c_images/catalogue/icon_*.png` catalog tree icons (`habbo-imager` v3).
   - Pre-warmed 4-frame avatar walk cycles (`preloadAvatarFrames`), continuous stair `Z` elevation interpolation, speaking mouth (`gesture=spk`), natural eye blink, 2-frame wave, pixel typing bubble `[...]`, floating `Zzz` idle particles, flickering Dragon Lamp fire, Granite Fountain water droplets, 1s Holo-Dice tumble roll before landing on `1–6`, Samovar rising steam, and Gold Bar glint.
   - Core Habbo room rules: doorway spawn & entry landing tile placement protection (red tile cursor), avatar-occupied tile placement block, non-stackable furniture rejection, avatar tile collision with `allow_walkthrough` room toggle, Room Rights enforcement, walk-to-adjacent-tile proximity interaction (`Roll` & `Close Dice`, Samovar tea), Credit Furni redemption (`CF_50_goldbar` -> `+500c`), doorway exit to Hotel View, flood cooldown, and live `bobba` Wordfilter.

3. **Peace V7 / AtomCMS Dusk Web Portal & AtomHK Enterprise Housekeeping**
   - **Peace V7 CMS** (`src/cms/TurboCMS.js`, `styles/turbo-cms.css`): Isometric hotel skyline banner, `/me` avatar balcony card with inline motto editor, auto-cycling News Slider, Staff Directory, Rare Values ticker, Leaderboards, Camera Gallery, and Help Center.
   - **AtomHK Back-Office** (`src/hk/Housekeeping.js`, `styles/housekeeping.css`): Clean Laravel Filament-style enterprise admin suite with Dashboard & RCON `:ha` Alerts, Users & Ranks, Live Chatlogs & Command Audit, Wordfilter (`bobba`), Bans & Pardons, News Articles, Rare Values, Rooms Manager, Support Tickets, and `emulator_settings`.
