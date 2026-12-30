# Map WebSocket channels — hero movement broadcast

## Goal

When a player moves their hero on a map, **other players on the same `map_id`** see that movement in near real time. Keep the loader **`ping`/`pong`** path; add **map-scoped channels** on the same [`/ws`](../zombie_chase_server/app/main.py) endpoint.

**Out of scope for this slice:** NPC/zombie position sync (stays local per client).

## Current state (partial work)

| Layer | Today |
|-------|--------|
| [`ws_events.py`](../zombie_chase_server/app/services/ws_events.py) | Handles `ping`, `hero_move` → `patch_hero` → **`hero_move_ack` to sender only** |
| [`game_memory`](../zombie_chase_server/app/store/game_memory.py) | Stores hero `position`; room keyed by `map_id` |
| [`useHeroMovementSync`](../zombie_chase_web/src/hooks/useHeroMovementSync.ts) + [`openGameWebSocket`](../zombie_chase_web/src/api/gameSocket.ts) | Opens `/ws`, sends `hero_move` on grid cell change |
| [`GameMapView`](../zombie_chase_web/src/components/GameMap/GameMapView.tsx) | Local playable hero only; **no remote hero rendering** |

Missing: **subscription to a map channel**, **broadcast to peers**, **client receive + render**.

```mermaid
sequenceDiagram
  participant A as PlayerA_Ws
  participant S as MapChannelHub
  participant B as PlayerB_Ws

  A->>S: join_map map_id hero_id
  S-->>A: map_joined plus presence
  B->>S: join_map same map
  A->>S: hero_move position
  S->>S: patch store optional
  S-->>B: hero_move broadcast
  S-->>A: hero_move_ack
```

## 1. Server — map channel hub

New module [`app/ws/map_channel_hub.py`](../zombie_chase_server/app/ws/map_channel_hub.py) (async, in-process):

- **`MapPeer`**: `websocket`, `map_id`, `hero_id`
- **`_channels: dict[str, set[MapPeer]]`** keyed by `map_id`
- **`_socket_peer: dict[int, MapPeer]`** for disconnect cleanup
- Methods:
  - `async subscribe(ws, map_id, hero_id) -> MapJoinResult`
  - `async unsubscribe(ws)`
  - `async broadcast(map_id, message, *, exclude: WebSocket | None)`

**Threading:** Hub is asyncio-only; store updates from `patch_hero` stay on existing `RLock` (short critical section or `asyncio.to_thread` if needed).

## 2. WebSocket protocol (same `/ws`, snake_case)

| Event | C→S / S→C | Payload | Behavior |
|-------|-----------|---------|----------|
| `ping` | C→S | — | `pong` (unchanged) |
| `join_map` | C→S | `map_id`, `hero_id` | Require **active** session where `record.map_id == map_id` and `record.hero_id == hero_id`; else `error` |
| `map_joined` | S→C | `map_id`, `heroes[]` | Ack; optional **presence**: other active heroes on map with `{ hero_id, position }` from store |
| `hero_move` | C→S | `hero_id`, `position` `{row,col}` | Reject if socket not subscribed or `hero_id` mismatch |
| `hero_move_ack` | S→C | `hero_id`, `position` | To mover only (keep today) |
| `hero_move` | S→C | `map_id`, `hero_id`, `position` | **Broadcast** to all peers on `map_id` except sender |
| `hero_left` | S→C | `map_id`, `hero_id` | On disconnect (optional v1) |
| `error` | S→C | `code`, `detail` | Validation failures |

**Rule:** Route by the peer’s subscribed `map_id`; validate the hero’s stored `map_id` matches that channel (do not trust a client-supplied `map_id` on `hero_move` alone).

Refactor [`ws_events.py`](../zombie_chase_server/app/services/ws_events.py) to delegate `join_map` / broadcast to hub; wire **disconnect** in [`main.py`](../zombie_chase_server/app/main.py) `finally: await map_channel_hub.unsubscribe(websocket)`.

Optional store helper: `list_active_heroes_on_map(map_id) -> list[{hero_id, position}]` for `map_joined` presence (read under lock).

## 3. Server — `hero_move` handler changes

1. Resolve peer; if not subscribed → `error` `not_joined`.
2. Validate `position` (existing `_grid_position`).
3. `patch_hero(hero_id, position=...)` only if hero **active**; reject finished heroes.
4. Send `hero_move_ack` to sender.
5. **`broadcast`** to channel: `{ event: "hero_move", map_id, hero_id, position }` excluding sender.

No change to HTTP session APIs.

## 4. Web client

### Connection lifecycle

Extend [`openGameWebSocket`](../zombie_chase_web/src/api/gameSocket.ts) or add `openMapWebSocket(mapId, heroId, handlers)`:

1. On `open` → send `join_map`.
2. Keep `sendHeroMove(heroId, position)`.
3. **`onMessage`**: handle inbound `hero_move` (skip `hero_id === self`), `map_joined` (seed remote positions), `hero_left`, `error`.

Keep **`connectAndPing`** for loader (separate short connection, unchanged).

### Hooks

- Update [`useHeroMovementSync`](../zombie_chase_web/src/hooks/useHeroMovementSync.ts): pass `mapId`; `join_map` after open.
- New [`useRemoteHeroes.ts`](../zombie_chase_web/src/hooks/useRemoteHeroes.ts): `Record<heroId, { position }>` from WS; clear on disconnect/rejoin.

### Rendering

In [`GameMapView`](../zombie_chase_web/src/components/GameMap/GameMapView.tsx):

- Playable hero: unchanged (local `useHeroGridMovement`).
- **Remote heroes**: `useRemoteHeroes` → sprites via `NpcMapRenderer` + default hero appearance; optional name label (`hero_id`).
- No input or chase AI for remotes; v1 snap to grid cell (interpolation later).

Zombies from session stay **local simulation only**.

## 5. Tests

[`tests/test_ws_map_hero_move.py`](../zombie_chase_server/tests/test_ws_map_hero_move.py):

1. Two sessions on same `mapId`, different hero names.
2. Each WS `join_map`.
3. A `hero_move` → B receives broadcast; A gets `hero_move_ack`.
4. `hero_move` with wrong subscribed hero → `error`.
5. `join_map` without active session → `error`.

Reset store + hub in [`conftest.py`](../zombie_chase_server/tests/conftest.py).

## 6. Docs

Update server README WS section: `join_map`, broadcast `hero_move`; NPCs not synced.

## Implementation order

1. `map_channel_hub` + optional `list_active_heroes_on_map`.
2. `ws_events` + `main` disconnect.
3. Pytest.
4. Client join/receive/render.
5. README.

## Future (not in this plan)

- Redis pub/sub for multi-worker uvicorn.
- `facing` on broadcast.
- Server walk validation against `grid` before broadcast.