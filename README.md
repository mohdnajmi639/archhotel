# Pixel63 — Authentic Habbo R63B Hotel Stack (TiDB Cloud Edition)

Built from the genuine **Pixel63 (`Hotel-main`)** Habbo R63B monorepo, configured and patched for **macOS Apple Silicon (`arm64`)** and **TiDB Cloud Serverless / Dedicated MySQL** over TLS 1.2+.

---

## System Architecture

1. **`packages/events` (`@pixel63/events`)** — Binary **Protocol Buffers (`ts-proto` / `protoc 25.3`)** network packets shared between the R63B client, Game Server, and Dedicated Room Servers.
2. **`packages/shared` (`@pixel63/shared`)** — Shared Figure configuration helpers, Floorplan heightmap parser, Permissions map, and WebSocket framing.
3. **`packages/game` (`@pixel63/game`)** — Authentic **Habbo R63B Client** powered by **PixiJS v8 + React 19** and **75,243 lossless SWF-extracted assets** (`assets/` — 7,951 furniture items, 24,588 badges, figure parts, pets, groups, reception, sounds, and built-in **In-Game Administration**).
4. **`packages/web`** — Classic **Habbo R63B Web CMS** (`/`, `/me`, `/community`, `/article`, `/staff`, `/settings`) + **Staff Web Housekeeping (`/housekeeping`)** running on Express 5 + Sequelize 6 (`http://localhost:8080`, serving the game at `http://localhost:8080/game`).
5. **`packages/server`** — **Global Game Server (`ws://localhost:8081`)** + **Dedicated Room Server (`ws://localhost:8082`)** handling shop/catalogue, navigator, messenger, wired triggers/effects/antennas, bots, pets, crackables, achievements, and Habbo Club, backed by **TiDB Cloud (MySQL)**.

*(Note: A self-contained Node.js v20.19.0 LTS `arm64` runtime is bundled in `.runtime/node` and `protoc 25.3` in `bin/protoc`, so no global Homebrew/Node installation is required.)*

---

## Quick Start with TiDB Cloud

### 1. Configure & Seed TiDB Cloud
Copy `.env.example` to `.env` with your TiDB Cloud credentials (or simply run `./setup-tidb.sh` interactively):

```bash
./setup-tidb.sh
```

This script automatically:
- Connects to your **TiDB Cloud** cluster over **TLS 1.2+** (port `4000`).
- Creates your database (`hotel`), normalizes collations (`utf8mb4`), imports all **38 R63B SQL schema dumps** (`packages/server/schema/*.sql`), reconciles all 51 Sequelize models, and executes pending migrations.
- Writes `packages/server/config.json` and `packages/web/config.json`.
- Creates the **Staff Founder** account with full `developer` permissions & `ADM` badge:
  - **Username:** `Admin`
  - **Password:** `ArchStaff2026!`

### 2. Start the Hotel (Game Server + Room Server + Web CMS)

```bash
./start.sh
```

- **Habbo R63B Web CMS:** `http://localhost:8080`
- **Habbo R63B Game Client:** `http://localhost:8080/game`
- **Staff Web Housekeeping:** `http://localhost:8080/housekeeping` *(plus the built-in **Administration** icon inside the R63B client toolbar)*
