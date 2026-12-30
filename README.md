# Zombie Chase

A browser-based grid chase game: move your hero through a maze, avoid zombies, and reach the finish before you run out of lives. Play **solo** on one device or **multiplayer** with other heroes on the same map (shared positions over WebSocket). Zombie AI runs **locally in each browser** in both modes—only hero movement and session state are server-backed in multiplayer.

## Features

- **Top-down grid movement** on walkable tiles (arrow keys or WASD)
- **Chase zombies** (`chase_hero` on the default map) with client-side pathing; optional `random` mode in map data
- **Lives & respawn** — default 3 lives, brief invulnerability after respawn at spawn
- **Win / lose** — reach the finish cell to win; game over when lives hit 0
- **Solo mode** — bootstrap-only play; no hero session APIs or gameplay WebSocket
- **Multiplayer** — unique hero name per active match, `PATCH` sync for lives/position/status, WebSocket `join_map` + `hero_move` for other players (name labels on remote heroes)
- **Dev tools** — in-browser map grid editor and map seed JSON (server)

## Tech stack

| Layer | Stack |
|--------|-------|
| **Client** | React 19, TypeScript, Vite 6 |
| **Server** | Python 3, FastAPI, Uvicorn |
| **Realtime** | WebSocket (`/ws`) for multiplayer hero presence & movement |
| **State** | In-memory, thread-safe hero sessions (server); strategy pattern for solo vs multiplayer (client) |

## Repository layout

```text
zombie_chase_game/
├── zombie_chase_web/     # React + Vite frontend
│   └── src/
│       ├── components/   # App shell, mode select, map & entities
│       ├── gameplay/     # solo vs multiplayer strategies
│       ├── api/          # bootstrap, sessions, WebSocket helpers
│       ├── game/         # map helpers, zombie AI strategies
│       └── hooks/        # movement, lives, multiplayer sync
└── zombie_chase_server/  # FastAPI backend
    └── app/
        ├── data/         # map seed JSON (e.g. default_map.json)
        ├── static/maps/  # map background images
        ├── routers/      # HTTP routes
        ├── services/     # bootstrap, sessions, WS event handlers
        ├── store/        # in-memory game state
        └── ws/           # map channel hub (broadcast)
```

## Prerequisites

- **Node.js** 18+ (for the web app)
- **Python** 3.11+ recommended (project uses 3.13 in dev)

## Quick start (development)

Use two terminals. The Vite dev server proxies API and WebSocket traffic to **`http://localhost:8003`** (see `zombie_chase_web/vite.config.ts`). Match the API port when starting Uvicorn.

### 1. Backend

```bash
cd zombie_chase_server
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-dev.txt   # optional: pytest

uvicorn app.main:app --reload --host 0.0.0.0 --port 8003
```

### 2. Frontend

```bash
cd zombie_chase_web
npm install
npm run dev
```

Open **http://localhost:5173**.

To expose the dev server on your LAN (e.g. phone testing):

```bash
npm run dev -- --host 0.0.0.0
```

### Client flow

1. **Loading** — health check, `GET /game/bootstrap`, map image preload (minimum loader time). No gameplay WebSocket on this step.
2. **Mode select** — **Solo** or **Multiplayer**.
3. **Solo** — map transition → play immediately. State from `spawn_templates` in bootstrap. **Play again** resets locally.
4. **Multiplayer** — WebSocket ping, map transition → **hero name** → `POST /api/heroes/session` → play. `join_map` and `hero_move` sync other players. **Play again** re-creates a session (may prompt for name if the previous name is still active).

## How to play

| Input | Action |
|--------|--------|
| **↑ ↓ ← →** or **W A S D** | Move one grid step (held keys repeat at walk speed) |
| **\`** | Toggle walkability debug grid overlay |
| `VITE_DEBUG_GRID=true` | Enable grid overlay by default at build time |

**Goal:** reach the finish flag. **Avoid** sharing a cell with a zombie (while not invulnerable after respawn).

Default map **Training Ground** (`stage-1`): 20×20 logical grid, four chase zombies, finish at the southeast walkable area. Hero defaults: **3 lives**, walk speed **1.0**; zombies walk at **0.5** (server/domain defaults, overridable per map seed).

## Production build (web)

```bash
cd zombie_chase_web
npm run build
npm run preview
```

If the API is not on the same origin as the static app, set **`VITE_API_ORIGIN`** at build time to the public API base URL.

## Server API (summary)

| Method / path | Purpose |
|---------------|---------|
| `GET /health` | Liveness |
| `GET /game/bootstrap` | Map metadata, grid, finish, `spawn_templates` (no session hero) |
| `POST /api/heroes/session` | Create multiplayer session (`heroName`, `mapId`) → **201** or **409** if name in active match |
| `PATCH /api/heroes/{hero_id}` | Update lives, position, status (e.g. `finished`) |
| `GET /static/maps/<file>` | Map images |
| `GET /tools/grid-editor` | Dev: edit walkability grid |
| `GET /tools/map-seed` | Dev: raw default map seed JSON |
| `WS /ws` | `ping`/`pong`; gameplay: `join_map`, `hero_move`, `map_joined`, `hero_move_ack`, `hero_left` |

**Multiplayer notes:**

- `heroId` equals trimmed `heroName`.
- Room state and lives are **process-local** (lost on server restart).
- NPC/zombie positions are **not** synchronized over WebSocket (by design today).
- Disconnect handling for marking sessions abandoned is still evolving (see comments in `ws_events.py`).

Full endpoint and WebSocket event detail: [`zombie_chase_server/README.md`](zombie_chase_server/README.md).

## Adding or changing maps

1. Edit seed JSON under [`zombie_chase_server/app/data/`](zombie_chase_server/app/data/) (`grid`, `finish`, `spawns.hero`, `spawns.npcs[]`, `movement_mode`, appearances).
2. Add images under [`zombie_chase_server/app/static/maps/`](zombie_chase_server/app/static/maps/).
3. Invalid seeds fail at server import. UI spawn uses **`spawns.hero`** position.

Use **http://localhost:8003/tools/grid-editor** (or your chosen API port) while the server is running.

## Tests

Backend integration tests (bootstrap, hero session, WebSocket movement):

```bash
cd zombie_chase_server
source .venv/bin/activate
pytest
```

## Architecture (high level)

```mermaid
flowchart LR
  subgraph browser [Browser]
    UI[React UI]
    Solo[Solo strategy]
    MP[Multiplayer strategy]
    ZAI[Zombie AI local]
    UI --> Solo
    UI --> MP
    UI --> ZAI
  end

  subgraph api [FastAPI server]
    Boot[bootstrap]
    Ses[hero sessions]
    WS[WS map hub]
    Mem[(in-memory store)]
    Boot --> Mem
    Ses --> Mem
    WS --> Mem
  end

  Solo --> Boot
  MP --> Boot
  MP --> Ses
  MP --> WS
```

## Roadmap / known gaps

Planned or stubbed in code/comments (not exhaustive):

- Server-side `hero_caught` / respawn events (client handles death locally today; multiplayer syncs lives via `PATCH` when configured)
- Possible **server-authoritative zombie movement** (see `.cursor/plans/server_zombie_movement_sync.plan.md`)
- **Hero victory broadcast** to other multiplayer clients (see `.cursor/plans/hero_victory_broadcast.plan.md`)

## License

Add your license here (none specified in-repo).
