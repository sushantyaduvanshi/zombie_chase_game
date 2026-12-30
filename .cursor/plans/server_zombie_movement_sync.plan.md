---
name: Server zombie movement sync
overview: Add per-mapId authoritative zombie stepping on the server (ported grid AI + nearest-hero chase), paced per zombie walk_speed, broadcast over the existing map WebSocket channel; ingest optional webhooks with monotonic seq; disable client zombie AI in multiplayer and render/interpolate from WS events using bootstrap timing constants.
todos:
  - id: py-grid-ai
    content: Port grid movement + zombie strategies to app/game/; nearest-hero chase; unit tests
    status: completed
  - id: store-zombie-runtime
    content: Extend game_memory_store with zombie positions, seq, webhook apply
    status: completed
  - id: zombie-room-engine
    content: "Async ZombieRoomEngine: per-zombie paced tasks, hub refcount start/stop, broadcast zombie_move"
    status: completed
  - id: ws-webhook-api
    content: map_joined.zombies, ws_events hooks, POST webhooks router + docs
    status: completed
  - id: client-authoritative-zombies
    content: WS handlers, useAuthoritativeZombies, MapNpcEntity/GameMapView multiplayer path + tests
    status: completed
  - id: integration-tests-readme
    content: pytest WS/pacing/isolation; web reducer test; README event schemas
    status: completed
isProject: false
---

# Server-authoritative zombie movement (multiplayer)

## Scope

- **Multiplayer only**: [`GameMapView`](zombie_chase_web/src/components/GameMap/GameMapView.tsx) keeps [`useZombieGridMovement`](zombie_chase_web/src/hooks/useZombieGridMovement.ts) for **solo**; **bypass** in `gameMode === 'multiplayer'`.
- **Solo unchanged** (local AI + no zombie WS).
- **Loop activation** (per your choice): start/stop the room engine when **WebSocket `join_map` subscriber count** for `mapId` goes from 0→1 / 1→0 ([`map_channel_hub`](zombie_chase_server/app/ws/map_channel_hub.py)).
- **No new map channels**: reuse `map_channel_hub.broadcast(map_id, …)` like [`hero_move`](zombie_chase_server/app/services/ws_events.py).

```mermaid
sequenceDiagram
  participant Client
  participant WsEvents as ws_events
  participant Hub as map_channel_hub
  participant Engine as ZombieRoomEngine
  participant Store as GameMemoryStore

  Client->>WsEvents: join_map
  WsEvents->>Hub: subscribe
  WsEvents->>Engine: ensure_started
  WsEvents->>Client: map_joined

  Note over Engine,Client: Repeats per zombie after step delay
  Engine->>Store: read state
  Engine->>Engine: pickNext cell
  Engine->>Store: commit step
  Engine->>Hub: broadcast move
  Hub->>Client: zombie_move

  Client->>WsEvents: disconnect
  WsEvents->>Hub: unsubscribe
  WsEvents->>Engine: stop_if_idle
```

---

## 1. Port movement algorithms (Python)

Add [`zombie_chase_server/app/game/`](zombie_chase_server/app/game/) mirroring the web implementation:

| Module | Source of truth (TS) |
|--------|----------------------|
| `grid_walkability.py` | [`isWalkable`](zombie_chase_web/src/game/map/isWalkable.ts) |
| `grid_movement.py` | [`gridMovement.ts`](zombie_chase_web/src/game/ai/gridMovement.ts) — random walker, BFS one-step chase |
| `zombie_strategies.py` | [`zombieMovementStrategies.ts`](zombie_chase_web/src/game/ai/zombieMovementStrategies.ts) + **`CHASE_ACTIVATION_STEPS = 10`** |

**Nearest-hero chase** (server-only extension): in `chase_hero` mode, resolve target as the **active hero position** on that `mapId` with **minimum Manhattan distance** to the zombie (tie-break stable by `hero_id`). If **no active heroes**, treat as no target → random roam branch (same as “far from hero”). Load grid from [`map_registry.get_world(map_id)`](zombie_chase_server/app/services/map_registry.py).

**Step timing** (align with client [`Npc.BASE_STEP_SECONDS = 0.35`](zombie_chase_web/src/game/npcs/Npc.ts)):

```python
step_duration_ms = max(200, round(0.35 / walk_speed * 1000))
```

Use each zombie’s `walk_speed` from room NPC DTOs ([`ZombieNpcDto`](zombie_chase_server/app/schemas/game.py), default `0.5` from [`ZombieNpc`](zombie_chase_server/app/domain/npcs/zombie.py)).

---

## 2. Room zombie state in `game_memory_store`

Extend [`RoomState`](zombie_chase_server/app/store/game_memory.py) / store API:

- Per-zombie **runtime** (not just static `npc_snapshot`):
  - `position`, `walk_speed`, `movement_mode`
  - monotonic `seq` per `zombie_id`
  - optional `random_walker_heading` (or embed `PersistentRandomWalker` state in engine)
- Methods:
  - `init_room_zombies_from_snapshot(map_id, world)` — when `npc_snapshot` first seeded
  - `get_zombie_presence(map_id) -> list[{id, position, walk_speed, movement_mode, seq}]`
  - `apply_zombie_step(map_id, zombie_id, to_position, *, min_seq)` — updates snapshot DTO positions + runtime seq under lock
  - `apply_webhook_update(map_id, payload)` — config/position with **seq/version** guard (reject stale)
  - `list_active_hero_positions(map_id)` — for chase targeting (already have hero records + `active_hero_ids`)

Keep **session `npcs` list** in sync so `mergePlayState` / late joiners see current positions in HTTP session if needed; primary sync path is WS.

---

## 3. `ZombieRoomEngine` (async pacing + locks)

New [`app/services/zombie_room_engine.py`](zombie_chase_server/app/services/zombie_room_engine.py):

- **One engine task per `mapId`** while subscribers > 0.
- **Per-zombie scheduler**: after each successful step, `asyncio.sleep(step_duration_ms / 1000)` before computing the next step for **that** zombie (parallel zombies, independent clocks).
- **`in_flight` / lease** per zombie: skip scheduling overlap; on room stop, cancel all tasks cleanly (`asyncio.TaskGroup` or tracked tasks + cancel).
- **Subscriber refcount** via hub hooks:
  - `ensure_running(map_id)` from [`handle_ws_message` `join_map`](zombie_chase_server/app/services/ws_events.py) after successful subscribe
  - `stop_if_idle(map_id)` from [`handle_ws_disconnect`](zombie_chase_server/app/services/ws_events.py) when channel empties
- **`broadcast_step`**: `map_channel_hub.broadcast(map_id, payload)` (no exclude — all subscribers including movers is fine for zombies).

Wire **FastAPI lifespan** ([`main.py`](zombie_chase_server/app/main.py)) to `engine.shutdown_all()` on app shutdown; reset engine in test `conftest` alongside [`game_memory_store.reset()`](zombie_chase_server/tests/conftest.py).

---

## 4. WebSocket contract

Document in [`zombie_chase_server/README.md`](zombie_chase_server/README.md) and [`zombie_chase_web/README.md`](zombie_chase_web/README.md).

### Server → client: `zombie_move`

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

- `facing`: derived from column delta (`left` / `right`; omit or `null` for vertical-only steps).
- Clients **ignore** events with `seq <= lastSeq[zombie_id]` for that map.

### `map_joined` extension

Add **`zombies`** array (same fields as snapshot + current `seq`) so clients align before live steps:

```json
{
  "event": "map_joined",
  "map_id": "stage-1",
  "heroes": [ ... ],
  "zombies": [ { "zombie_id", "position", "walk_speed", "movement_mode", "seq" } ]
}
```

### Client → server

No new client events required (authority is server-driven). Heroes remain `hero_move` as today.

---

## 5. Webhook ingestion

New router [`app/routers/webhooks.py`](zombie_chase_server/app/routers/webhooks.py):

- `POST /api/webhooks/maps/{map_id}/zombies`
- Optional header `X-Webhook-Secret` vs env `ZOMBIE_WEBHOOK_SECRET` (reject 401 if configured and mismatch).
- Body (documented):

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

- Apply only if `seq` **>** stored seq per zombie; position overrides do **not** bypass pacing for subsequent steps (they set authoritative cell + bump seq).
- Does **not** emit burst steps; optional single `zombie_move` notify if engine is running and subscribers exist.

---

## 6. Frontend (multiplayer)

### WS plumbing

- Extend [`gameSocket.ts`](zombie_chase_web/src/api/gameSocket.ts) `MapWebSocketHandlers` + parser for `zombie_move` and `map_joined.zombies`.
- [`useAuthoritativeZombies.ts`](zombie_chase_web/src/hooks/useAuthoritativeZombies.ts) (new): map `zombie_id → { display via useSmoothedGridPosition, facing, stepDurationMs, lastSeq }`; seed from `map_joined`.
- Fold handlers into [`useMultiplayerPresence`](zombie_chase_web/src/hooks/useMultiplayerPresence.ts) (single WS connection).

### Rendering

- [`MapNpcEntity`](zombie_chase_web/src/components/GameMap/MapNpcEntity.tsx): add `authoritative?: { position, facing, isMoving, stepIntervalMs }` — when set, **do not** call `useZombieGridMovement`.
- [`GameMapView`](zombie_chase_web/src/components/GameMap/GameMapView.tsx):
  - `gameMode === 'multiplayer'`: zombie positions for collision + render from authoritative hook; **disable** local `onZombiePositionChange` driving AI.
  - `gameMode === 'solo'`: unchanged local AI path.
- Reuse [`useSmoothedGridPosition`](zombie_chase_web/src/hooks/useSmoothedGridPosition.ts) with **`stepDurationMs` from event** (fallback: bootstrap `walk_speed` formula). Clamp catch-up: if queue > N steps, snap to latest `to` (document threshold, e.g. 3 cells).

### Client tests (lightweight)

Add **pure unit tests** under `zombie_chase_web/src/hooks/` (e.g. `authoritativeZombieReducer.test.ts` via `node:test` or minimal vitest devDependency) for seq dedup + step queue behavior—avoid full DOM unless already present.

---

## 7. Tests (pytest)

New / extended under [`zombie_chase_server/tests/`](zombie_chase_server/tests/):

| Test file | Coverage |
|-----------|----------|
| `test_zombie_ai_chase_target.py` | Nearest hero among 2+ active heroes; random when none; activation distance |
| `test_zombie_room_pacing.py` | Fake clock / injectable `sleep`; same zombie: Δt between broadcasts ≥ `step_duration_ms - ε`; no double-step while in_flight |
| `test_zombie_room_isolation.py` | Two `mapId`s, steps on A not broadcast to B channel |
| `test_ws_zombie_move.py` | `join_map` → receive `map_joined.zombies` → at least one `zombie_move` within bounded waits |
| `test_webhook_zombies.py` | Stale seq rejected; fresh seq updates store |

Use async tests (`pytest-asyncio`) and reset `zombie_room_engine` + store in autouse fixture.

---

## 8. File summary

| Area | New / changed |
|------|----------------|
| Server AI | `app/game/*` |
| Loop | `app/services/zombie_room_engine.py` |
| Store | `app/store/game_memory.py` |
| WS | `app/services/ws_events.py`, `app/ws/map_channel_hub.py` (subscriber count helper) |
| HTTP | `app/routers/webhooks.py`, `app/main.py` |
| Web | `useAuthoritativeZombies.ts`, `gameSocket.ts`, `useMultiplayerPresence.ts`, `MapNpcEntity.tsx`, `GameMapView.tsx` |
| Docs | both READMEs + JSON schema section |

---

## Implementation order

1. Python grid AI + unit tests (chase target).
2. Store zombie runtime + webhook apply.
3. Engine + WS broadcast + `map_joined.zombies`.
4. Client handlers + multiplayer gating + interpolation.
5. Integration tests + README contracts.