from typing import Any

from fastapi import WebSocket

from app.schemas.game import GridPosition
from app.services.zombie_room_engine import zombie_room_engine
from app.store.game_memory import (
    HeroCannotDefeatError,
    HeroNotActiveError,
    HeroNotAtFinishError,
    HeroNotFoundError,
    game_memory_store,
)
from app.ws.map_channel_hub import map_channel_hub


def _parse_lives(raw: Any) -> int | None:
    try:
        lives = int(raw)
    except (TypeError, ValueError):
        return None
    if lives < 0:
        return None
    return lives


def _grid_position(raw: Any) -> GridPosition | None:
    if not isinstance(raw, dict):
        return None
    try:
        row = int(raw["row"])
        col = int(raw["col"])
    except (KeyError, TypeError, ValueError):
        return None
    if row < 0 or col < 0:
        return None
    return GridPosition(row=row, col=col)


async def _send_error(
    websocket: WebSocket, code: str, detail: str
) -> None:
    await websocket.send_json({"event": "error", "code": code, "detail": detail})


async def handle_ws_disconnect(websocket: WebSocket) -> None:
    peer = await map_channel_hub.unsubscribe(websocket)
    if peer is None:
        return
    await zombie_room_engine.stop_if_idle(peer.map_id)
    # NOTE: Do not set hero status to abandoned seems like when the tab focus switches to another tab, the hero status is set to abandoned
    # TODO: Figure out why the hero status is set to abandoned when the tab focus switches to another tab
    # try:
    #     game_memory_store.patch_hero(peer.hero_id, status="abandoned")
    # except HeroNotFoundError:
    #     pass


async def handle_ws_message(websocket: WebSocket, message: dict[str, Any]) -> bool:
    """Handle one parsed WS message. Return False to close the connection."""
    event = message.get("event")

    if event == "ping":
        await websocket.send_json({"event": "pong"})
        return True

    if event == "join_map":
        map_id = message.get("map_id")
        hero_id = message.get("hero_id")
        if not isinstance(map_id, str) or not map_id:
            await _send_error(websocket, "invalid_join_map", "Invalid join_map payload")
            return True
        if not isinstance(hero_id, str) or not hero_id:
            await _send_error(websocket, "invalid_join_map", "Invalid join_map payload")
            return True
        if game_memory_store.get_active_session(hero_id, map_id) is None:
            await _send_error(
                websocket,
                "session_not_active",
                "No active hero session for this map",
            )
            return True
        await map_channel_hub.subscribe(websocket, map_id, hero_id)
        heroes = game_memory_store.list_active_heroes_on_map(
            map_id, exclude_hero_id=hero_id
        )
        zombies = game_memory_store.get_zombie_presence(map_id)
        await zombie_room_engine.ensure_running(map_id)
        await websocket.send_json(
            {
                "event": "map_joined",
                "map_id": map_id,
                "heroes": heroes,
                "zombies": zombies,
            }
        )
        return True

    if event == "hero_move":
        peer = map_channel_hub.get_peer(websocket)
        if peer is None:
            await _send_error(websocket, "not_joined", "Send join_map before hero_move")
            return True

        hero_id = message.get("hero_id")
        position = _grid_position(message.get("position"))
        if not isinstance(hero_id, str) or not hero_id or position is None:
            await _send_error(
                websocket, "invalid_hero_move", "Invalid hero_move payload"
            )
            return True
        if hero_id != peer.hero_id:
            await _send_error(
                websocket, "hero_id_mismatch", "hero_id does not match joined session"
            )
            return True
        if game_memory_store.get_active_session(hero_id, peer.map_id) is None:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True

        try:
            updated = game_memory_store.patch_hero(
                hero_id,
                position=position,
            )
        except HeroNotFoundError:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True

        pos = {"row": updated.position.row, "col": updated.position.col}
        await websocket.send_json(
            {
                "event": "hero_move_ack",
                "hero_id": updated.hero_id,
                "position": pos,
            }
        )
        await map_channel_hub.broadcast(
            peer.map_id,
            {
                "event": "hero_move",
                "map_id": peer.map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            },
            exclude=websocket,
        )
        return True

    if event == "hero_victory":
        peer = map_channel_hub.get_peer(websocket)
        if peer is None:
            await _send_error(
                websocket, "not_joined", "Send join_map before hero_victory"
            )
            return True

        hero_id = message.get("hero_id")
        if not isinstance(hero_id, str) or not hero_id:
            await _send_error(
                websocket,
                "invalid_hero_victory",
                "Invalid hero_victory payload",
            )
            return True
        if hero_id != peer.hero_id:
            await _send_error(
                websocket,
                "hero_id_mismatch",
                "hero_id does not match joined session",
            )
            return True

        try:
            updated = game_memory_store.declare_hero_victory(hero_id)
        except HeroNotFoundError:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True
        except HeroNotActiveError:
            await _send_error(
                websocket, "hero_not_active", "Hero is not in an active match"
            )
            return True
        except HeroNotAtFinishError:
            await _send_error(
                websocket, "not_at_finish", "Hero is not on the finish cell"
            )
            return True

        map_id = peer.map_id
        pos = {"row": updated.position.row, "col": updated.position.col}
        await map_channel_hub.broadcast(
            map_id,
            {
                "event": "hero_victory",
                "map_id": map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            },
            exclude=websocket,
        )
        await map_channel_hub.unsubscribe(websocket, broadcast_hero_left=False)
        await zombie_room_engine.stop_if_idle(map_id)
        await websocket.send_json(
            {
                "event": "hero_victory_ack",
                "map_id": map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            }
        )
        return True

    if event == "hero_downed":
        peer = map_channel_hub.get_peer(websocket)
        if peer is None:
            await _send_error(
                websocket, "not_joined", "Send join_map before hero_downed"
            )
            return True
        hero_id = message.get("hero_id")
        lives = _parse_lives(message.get("lives"))
        position = _grid_position(message.get("position"))
        if not isinstance(hero_id, str) or not hero_id or lives is None or position is None:
            await _send_error(
                websocket,
                "invalid_payload",
                "Invalid hero_downed payload",
            )
            return True
        if hero_id != peer.hero_id:
            await _send_error(
                websocket,
                "hero_id_mismatch",
                "hero_id does not match joined session",
            )
            return True
        try:
            updated = game_memory_store.apply_hero_downed(
                hero_id,
                lives=lives,
                position=GridPosition(row=position.row, col=position.col),
            )
        except HeroNotFoundError:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True
        except HeroNotActiveError:
            await _send_error(
                websocket, "hero_not_active", "Hero is not in an active match"
            )
            return True
        pos = {"row": updated.position.row, "col": updated.position.col}
        await map_channel_hub.broadcast(
            peer.map_id,
            {
                "event": "hero_downed",
                "map_id": peer.map_id,
                "hero_id": updated.hero_id,
                "lives": updated.lives,
                "position": pos,
            },
            exclude=websocket,
        )
        await websocket.send_json(
            {
                "event": "hero_downed_ack",
                "map_id": peer.map_id,
                "hero_id": updated.hero_id,
                "lives": updated.lives,
                "position": pos,
            }
        )
        return True

    if event == "hero_respawn":
        peer = map_channel_hub.get_peer(websocket)
        if peer is None:
            await _send_error(
                websocket, "not_joined", "Send join_map before hero_respawn"
            )
            return True
        hero_id = message.get("hero_id")
        lives = _parse_lives(message.get("lives"))
        position = _grid_position(message.get("position"))
        if not isinstance(hero_id, str) or not hero_id or lives is None or position is None:
            await _send_error(
                websocket,
                "invalid_payload",
                "Invalid hero_respawn payload",
            )
            return True
        if hero_id != peer.hero_id:
            await _send_error(
                websocket,
                "hero_id_mismatch",
                "hero_id does not match joined session",
            )
            return True
        try:
            updated = game_memory_store.apply_hero_respawn(
                hero_id,
                lives=lives,
                position=GridPosition(row=position.row, col=position.col),
            )
        except HeroNotFoundError:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True
        except HeroNotActiveError:
            await _send_error(
                websocket, "hero_not_active", "Hero is not in an active match"
            )
            return True
        pos = {"row": updated.position.row, "col": updated.position.col}
        await map_channel_hub.broadcast(
            peer.map_id,
            {
                "event": "hero_move",
                "map_id": peer.map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            },
            exclude=websocket,
        )
        await websocket.send_json(
            {
                "event": "hero_respawn_ack",
                "map_id": peer.map_id,
                "hero_id": updated.hero_id,
                "lives": updated.lives,
                "position": pos,
            }
        )
        return True

    if event == "hero_defeat":
        peer = map_channel_hub.get_peer(websocket)
        if peer is None:
            await _send_error(
                websocket, "not_joined", "Send join_map before hero_defeat"
            )
            return True
        hero_id = message.get("hero_id")
        if not isinstance(hero_id, str) or not hero_id:
            await _send_error(
                websocket,
                "invalid_payload",
                "Invalid hero_defeat payload",
            )
            return True
        if hero_id != peer.hero_id:
            await _send_error(
                websocket,
                "hero_id_mismatch",
                "hero_id does not match joined session",
            )
            return True
        try:
            updated = game_memory_store.declare_hero_defeat(hero_id)
        except HeroNotFoundError:
            await _send_error(
                websocket, "hero_not_found", "Unknown or inactive hero"
            )
            return True
        except HeroNotActiveError:
            await _send_error(
                websocket, "hero_not_active", "Hero is not in an active match"
            )
            return True
        except HeroCannotDefeatError:
            await _send_error(
                websocket, "cannot_defeat", "Hero still has lives remaining"
            )
            return True
        map_id = peer.map_id
        pos = {"row": updated.position.row, "col": updated.position.col}
        await map_channel_hub.broadcast(
            map_id,
            {
                "event": "hero_defeat",
                "map_id": map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            },
            exclude=websocket,
        )
        await websocket.send_json(
            {
                "event": "hero_defeat_ack",
                "map_id": map_id,
                "hero_id": updated.hero_id,
                "position": pos,
            }
        )
        return True

    await _send_error(websocket, "unknown_event", f"Unknown event {event!r}")
    return True