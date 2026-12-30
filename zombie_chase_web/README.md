# Zombie Chase

Web client for Zombie Chase: loader, **Solo** or **Multiplayer** mode, then playable map.

## Setup

```bash
npm install
```

## Development

Run the **Python server** first, then the web app:

```bash
# Terminal 1 — from zombie_chase_server
uvicorn app.main:app --reload --port 8003

# Terminal 2 — from zombie_chase_web
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/health`, `/api`, `/game`, `/static`, and `/ws` to the API (`vite.config.ts` default target port **8003**).

### Flow

1. **Loading** — health check, `GET /game/bootstrap`, map image preload (minimum loader time). **No WebSocket** on this step.
2. **Mode select** — **Solo** or **Multiplayer**.
3. **Solo** — map transition → play immediately. During play there are **no** hero session APIs and **no** WebSocket; state is built from `spawn_templates` in bootstrap. **Play again** resets locally from bootstrap.
4. **Multiplayer** — WebSocket ping, map transition → **hero name** → `POST /api/heroes/session` → play. WebSocket `join_map` and **`hero_move`** sync other players; **`zombie_move`** drives zombie positions (server authority). Remote heroes show name labels. **Play again** uses session replay (same as before). **Solo** still runs zombie AI locally.

Zombie NPC movement stays local per browser in both modes.

## Build

```bash
npm run build
npm run preview
```

Set `VITE_API_ORIGIN` at build time if the API is on another host.

### Debug grid overlay

Set `VITE_DEBUG_GRID=true` or press **\`** on the playable map to toggle walkability overlay.

## Project layout

- `src/components/AppShell/` — loader, mode select, map transition, hero join (multiplayer only)
- `src/components/ModeSelect/` — Solo / Multiplayer picker
- `src/components/GameMap/` — map, NPCs, overlays
- `src/gameplay/` — factory + strategies (`solo` vs `multiplayer`)
- `src/api/` — bootstrap, hero session, WebSocket helpers
- `src/hooks/useServerBootstrap.ts` — `loading` → `modeSelect` → `transition` → (`join` | `ready`)
- `src/assets/npcs/HeroAvatar.tsx`, `ZombieAvatar.tsx` — multi-state SVG + CSS (`gameChar.module.css`)
- `src/game/npcs/npcRenderState.ts` — maps gameplay signals to render states (idle, walking, hurt, dead, zombie shuffling/attack overlays)

### NPC visuals

Built-in `hero_default` / `zombie_default` use layered SVG groups toggled by render state (`NpcMapRenderer` `state` prop). Step animation duration follows each NPC’s `walk_speed` via `--npc-step-duration`. Optional `idle_url` / `run_url` / `dead_url` on `appearance` still override static images for basic states.

Optional SFX: set `VITE_NPC_SFX=1` in `.env` when sound assets are wired in `src/game/audio/npcSfx.ts`.