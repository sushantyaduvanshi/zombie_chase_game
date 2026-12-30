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
| `map_joined` | S→C | Heroes + zombies on map (positions, `seq`, `walk_speed`, `movement_mode`) |
| `hero_move` | C→S | Updates server position; `hero_move_ack` to mover |
| `hero_move` | S→C | Broadcast to other players on same `map_id` |
| `zombie_move` | S→C | Server-authoritative zombie step (multiplayer; one subscriber starts the room engine) |
| `hero_left` | S→C | Peer disconnected |
| `hero_victory` | C→S | Winner at finish; validates position and marks session `finished` |
| `hero_victory_ack` | S→C | Ack to winner after validation |
| `hero_victory` | S→C | Broadcast to other players on the map (not `hero_left`) |
| `hero_downed` | C→S | Caught: `lives`, `position` (death cell); marks hero not chaseable |
| `hero_downed_ack` | S→C | Ack to downed player |
| `hero_downed` | S→C | Broadcast to other players on the map (death cell + lives left) |
| `hero_respawn` | C→S | After death fade: `lives`, `position` (spawn); restores chase eligibility |
| `hero_respawn_ack` | S→C | Ack; broadcasts `hero_move` to peers |
| `hero_defeat` | C→S | Game over (`lives` 0); marks session `abandoned`, leaves map room |
| `hero_defeat_ack` | S→C | Ack to defeated player |
| `hero_defeat` | S→C | Broadcast to other players on the map |

Intentional wins use **`hero_victory`**; the winner is unsubscribed from the map channel without a **`hero_left`** event. Downed heroes are omitted from zombie chase targets until **`hero_respawn`**. Multiplayer clients should listen for observer **`hero_downed`** / **`hero_defeat`** to animate remote corpses and outcome fades.

Disconnecting the gameplay WebSocket stops map-channel subscription and the zombie room loop when no subscribers remain; hero session status is unchanged (reuse requires `PATCH` finish/abandon flows or **`hero_victory`**).

#### `zombie_move` (server → client)

```json
{
  "event": "zombie_move",
  "map_id": "stage-1",
  "zombie_id": "zombie_1",
  "from": { "row": 9, "col": 14 },
  "to": { "row": 9, "col": 13 },
  "facing": "left",
  "movement_mode": "chase_hero",
  "step_duration_ms": 700,
  "seq": 42,
  "server_ts_ms": 1735560000123
}
```

Clients ignore events when `seq` is not greater than the last `seq` for that `zombie_id`.

#### Webhook: `POST /api/webhooks/maps/{map_id}/zombies`

Optional header `X-Webhook-Secret` when `ZOMBIE_WEBHOOK_SECRET` is set.

```json
{
  "updates": [
    {
      "zombie_id": "zombie_1",
      "seq": 100,
      "position": { "row": 10, "col": 9 },
      "movement_mode": "chase_hero",
      "walk_speed": 0.5
    }
  ]
}
```

Applies each update only when `seq` is strictly newer than stored state.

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