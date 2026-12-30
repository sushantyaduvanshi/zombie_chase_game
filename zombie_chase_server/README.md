# Zombie Chase Server

FastAPI backend for Zombie Chase.

## Setup

```bash
cd zombie_chase_server
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-dev.txt   # optional: pytest
```

## Run

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Returns `{"status": "ok"}` |
| `GET /game/bootstrap` | Static map + spawn templates (no session hero) |
| `POST /api/heroes/session` | Create hero session (`heroName`, `mapId`) → **201** or **409** |
| `PATCH /api/heroes/{hero_id}` | Update lives / position / status |
| `GET /static/maps/<file>` | Map images referenced by `image_url` in bootstrap |
| `GET /tools/grid-editor` | Dev: map grid editor UI |
| `GET /tools/map-seed` | Dev: raw default map seed JSON |
| `WS /ws` | `ping`/`pong` (loader); `join_map` + `hero_move` broadcast (gameplay) |

### `GET /game/bootstrap`

Returns **static** configuration:

- **map**: `id`, `name`, `image_url`, `width`, `height`, `grid`, `finish`, `rendering`
- **spawn_templates**:
  - **hero** — `walk_speed`, `max_lives`, `position`, `appearance` (no `lives`, no session `id`)
  - **npcs** — seed NPCs (`hero` \| `zombie`) with default positions

### `POST /api/heroes/session`

Body (JSON): `heroName`, `mapId`.

- **`heroId` equals `heroName`** (trimmed).
- **409** if the name is already in an **active** match.
- **201** with playable hero, `lives`, and session `npcs` (in-memory room snapshot from seed templates).

Room state and hero lives are stored **in memory** (process-local, thread-safe).

### `WS /ws` (gameplay)

| Event | Direction | Notes |
|-------|-----------|--------|
| `ping` / `pong` | C↔S | Loader health check |
| `join_map` | C→S | `map_id`, `hero_id` — active session required |
| `map_joined` | S→C | Other heroes on map + positions |
| `hero_move` | C→S | Updates server position; `hero_move_ack` to mover |
| `hero_move` | S→C | Broadcast to other players on same `map_id` |
| `hero_left` | S→C | Peer disconnected |

Closing the gameplay WebSocket after `join_map` marks that hero session **`abandoned`** (frees the name for a new session). Loader-only `ping` connections do not join a map and do not change session status.

NPC/zombie movement is **not** synced over WebSocket (local per client).

### Map grid editor (dev)

**http://localhost:8000/tools/grid-editor**

### Adding or changing maps

1. Edit seed JSON under [`app/data/`](app/data/) (`finish`, `spawns.hero`, `spawns.npcs[]`).
2. Place images in [`app/static/maps/`](app/static/maps/).
3. Invalid seeds fail at server import. UI start line uses **`spawns.hero`** position.

### Tests

```bash
pytest
```