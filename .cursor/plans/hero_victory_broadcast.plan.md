# Hero victory: server broadcast and remote UI

## Goal

When the **local** hero reaches the finish cell, the client sends **`hero_victory`** over the gameplay WebSocket. The server **validates** finish, marks the session **`finished`** and **unlinks** the hero from the map room, then **broadcasts** to the map channel. **Other clients** show a winner badge on that remote hero, then **fade out** and remove them from the map. The **winner** keeps the existing local win overlay (no remote-style badge on self).

Transport: **WebSocket only**.

```mermaid
sequenceDiagram
  participant Winner as LocalWinner
  participant S as ws_events
  participant Store as GameMemoryStore
  participant Hub as map_channel_hub
  participant Observer as OtherClient

  Winner->>S: hero_victory
  S->>Store: validate finish, status finished
  S->>Hub: unsubscribe winner socket
  S->>Winner: hero_victory_ack
  S->>Hub: broadcast hero_victory
  Hub->>Observer: hero_victory
  Observer->>Observer: badge plus fade, remove remote hero
```

## 1. Server — victory logic

### Store ([`zombie_chase_server/app/store/game_memory.py`](zombie_chase_server/app/store/game_memory.py))

Add **`declare_hero_victory(hero_id: str) -> HeroPatchResponse`** (under `RLock`):

- Require record **exists** and **`status == "active"`**.
- Load map via [`map_registry.get_world(record.map_id)`](zombie_chase_server/app/services/map_registry.py).
- Require **`record.position`** equals **`world.map.finish`** (row/col).
- Set **`status = "finished"`**, remove from **`room.active_hero_ids`**, room → **`idle`** when empty (same as existing `patch_hero` status branch).
- Idempotent: if already **`finished`**, return current state without error (WS responds with ack).

### WebSocket ([`zombie_chase_server/app/services/ws_events.py`](zombie_chase_server/app/services/ws_events.py))

New handler **`hero_victory`**:

| Step | Action |
|------|--------|
| Auth | Peer must be **joined**; `hero_id` in message must match **peer.hero_id** |
| Validate | `declare_hero_victory(hero_id)` |
| Unlink | **`await map_channel_hub.unsubscribe(websocket)`** — winner leaves channel; still send ack on same socket |
| Ack | `hero_victory_ack` to winner: `hero_id`, `map_id`, `position` |
| Broadcast | **`hero_victory`** to **remaining** peers on `map_id` |

Errors via `error` event: `not_joined`, `not_at_finish`, `hero_not_active`, etc.

### Fix disconnect vs victory

In **`handle_ws_disconnect`**: call **`patch_hero(..., status="abandoned")` only if** hero is still **`active`**. Do not overwrite **`finished`** after a win.

## 2. WebSocket protocol

| Event | Direction | Payload |
|-------|-----------|---------|
| `hero_victory` | C→S | `hero_id` |
| `hero_victory_ack` | S→C | `map_id`, `hero_id`, `position` |
| `hero_victory` | S→C | `map_id`, `hero_id`, `position` (observers) |

Update [`zombie_chase_server/README.md`](zombie_chase_server/README.md).

## 3. Web client

### Send victory once

- On **`hasWon`** from [`useWinCondition`](zombie_chase_web/src/hooks/useWinCondition.ts), send **`hero_victory`** once (ref guard) via socket from [`useHeroMovementSync`](zombie_chase_web/src/hooks/useHeroMovementSync.ts) / [`gameSocket.ts`](zombie_chase_web/src/api/gameSocket.ts) (`sendHeroVictory()`).
- [`GameMapView`](zombie_chase_web/src/components/GameMap/GameMapView.tsx): `useEffect` when `hasWon && session?.hero_id`.
- Local winner: existing **win overlay** unchanged; do not run remote badge on self.

### Receive victory

- [`gameSocket.ts`](zombie_chase_web/src/api/gameSocket.ts): parse `hero_victory` / `hero_victory_ack`.
- [`useRemoteHeroes.ts`](zombie_chase_web/src/hooks/useRemoteHeroes.ts): state `{ position, phase: 'playing' | 'won' }`; `onHeroVictory` sets **`won`** for other heroes only.

### Remote UI

- [`RemoteHeroEntity.tsx`](zombie_chase_web/src/components/GameMap/RemoteHeroEntity.tsx): if **`phase === 'won'`**, show **Winner** badge + CSS fade-out (~2–3s).
- On animation end, remove from remote map via callback to `useRemoteHeroes`.

## 4. Tests

New [`zombie_chase_server/tests/test_ws_map_hero_victory.py`](zombie_chase_server/tests/test_ws_map_hero_victory.py):

1. Two players; winner at finish (PATCH position) → `hero_victory` → observer gets broadcast.
2. Not at finish → `error`.
3. After victory, hero not in `list_active_heroes_on_map`; same name can `POST /session` again.
4. Disconnect after victory leaves status **`finished`**, not **`abandoned`**.

## 5. Implementation order

1. Store + disconnect guard.
2. WS `hero_victory` handler.
3. Pytest.
4. Client send/receive + badge/fade UI.
5. README.

## Out of scope

- NPC victory sync.
- Win leaderboard / persistence.