"""Parse map seeds into domain objects."""

from dataclasses import dataclass
from typing import Any

from app.domain.map import GameMap
from app.domain.npcs import HeroNpc, ZombieNpc
from app.domain.npcs.appearance import (
    DEFAULT_NPC_SCALE_RATIO,
    NPC_SCALE_RATIO_MAX,
    NPC_SCALE_RATIO_MIN,
    parse_appearance_from_spawn,
)
from app.domain.npcs.zombie import DEFAULT_ZOMBIE_MOVEMENT_MODE, ZombieMovementMode
from app.domain.position import GridPosition
from app.services.map_seed import STATIC_MAPS_URL_PREFIX

NpcInstance = HeroNpc | ZombieNpc


@dataclass(frozen=True)
class WorldTemplate:
    map: GameMap
    hero_template: HeroNpc
    npc_templates: list[NpcInstance]


def _parse_map_npc_scale_ratio(data: dict[str, Any]) -> float:
    rendering = data.get("rendering")
    if rendering is None:
        return DEFAULT_NPC_SCALE_RATIO
    if not isinstance(rendering, dict):
        raise ValueError("map seed rendering must be an object")
    ratio = float(rendering.get("npc_scale_ratio", DEFAULT_NPC_SCALE_RATIO))
    if ratio < NPC_SCALE_RATIO_MIN or ratio > NPC_SCALE_RATIO_MAX:
        raise ValueError(
            f"rendering.npc_scale_ratio must be between {NPC_SCALE_RATIO_MIN} and {NPC_SCALE_RATIO_MAX}, got {ratio}"
        )
    return ratio


def _require_id(raw: dict[str, Any], label: str) -> str:
    npc_id = raw.get("id")
    if not isinstance(npc_id, str) or not npc_id.strip():
        raise ValueError(f"map seed {label} missing id")
    return npc_id.strip()


def _parse_position(raw: dict[str, Any], label: str) -> GridPosition:
    if "row" not in raw or "col" not in raw:
        raise ValueError(f"map seed {label} missing row/col")
    return GridPosition(row=int(raw["row"]), col=int(raw["col"]))


def _parse_map_marker(data: dict[str, Any], key: str) -> GridPosition:
    raw = data.get(key)
    if not isinstance(raw, dict):
        raise ValueError(f"map seed missing {key} object")
    return _parse_position(raw, key)


def _parse_movement_mode(raw: dict[str, Any], label: str) -> ZombieMovementMode:
    mode = raw.get("movement_mode", DEFAULT_ZOMBIE_MOVEMENT_MODE)
    if mode not in ("random", "chase_hero"):
        raise ValueError(
            f"{label} movement_mode must be 'random' or 'chase_hero', got {mode!r}"
        )
    return mode


def _assert_walkable_spawn(game_map: GameMap, position: GridPosition, label: str) -> None:
    if not game_map.is_walkable(position.row, position.col):
        raise ValueError(
            f"{label} spawn at ({position.row}, {position.col}) is not walkable"
        )


def _assert_unique_id(npc_id: str, seen: set[str], label: str) -> None:
    if npc_id in seen:
        raise ValueError(f"duplicate npc id {npc_id!r} at {label}")
    seen.add(npc_id)


def _parse_hero_spawn(raw: dict[str, Any], game_map: GameMap) -> HeroNpc:
    label = "spawns.hero"
    _require_id(raw, label)
    position = _parse_position(raw, label)
    _assert_walkable_spawn(game_map, position, label)
    return HeroNpc(
        id="template_hero",
        position=position,
        appearance=parse_appearance_from_spawn(raw, "hero"),
    )


def _parse_npc_list_entry(
    raw: dict[str, Any],
    index: int,
    game_map: GameMap,
    playable_hero_seed_id: str,
    seen_ids: set[str],
) -> NpcInstance:
    label = f"spawns.npcs[{index}]"
    if not isinstance(raw, dict):
        raise ValueError(f"{label} must be an object")
    kind = raw.get("kind")
    if kind not in ("hero", "zombie"):
        raise ValueError(f"{label} kind must be 'hero' or 'zombie', got {kind!r}")
    npc_id = _require_id(raw, label)
    _assert_unique_id(npc_id, seen_ids, label)
    if kind == "hero" and npc_id == playable_hero_seed_id:
        raise ValueError(
            f"{label} id {npc_id!r} must not match playable spawns.hero id"
        )
    position = _parse_position(raw, label)
    _assert_walkable_spawn(game_map, position, label)

    if kind == "hero":
        return HeroNpc(
            id=npc_id,
            position=position,
            appearance=parse_appearance_from_spawn(raw, "hero"),
        )
    return ZombieNpc(
        id=npc_id,
        position=position,
        movement_mode=_parse_movement_mode(raw, label),
        appearance=parse_appearance_from_spawn(raw, "zombie"),
    )


def parse_world_from_seed(data: dict[str, Any]) -> WorldTemplate:
    image_file = data.get("image_file", "default.png")
    finish = _parse_map_marker(data, "finish")

    game_map = GameMap(
        id=data["id"],
        name=data["name"],
        image_path=f"{STATIC_MAPS_URL_PREFIX}/{image_file}",
        grid=data["grid"],
        finish=finish,
        npc_scale_ratio=_parse_map_npc_scale_ratio(data),
    )
    _assert_walkable_spawn(game_map, finish, "finish")

    spawns = data.get("spawns")
    if not isinstance(spawns, dict):
        raise ValueError("map seed missing spawns object")
    if "zombie" in spawns:
        raise ValueError("legacy spawns.zombie removed; use spawns.npcs[]")
    hero_raw = spawns.get("hero")
    if not isinstance(hero_raw, dict):
        raise ValueError("map seed missing spawns.hero object")

    playable_seed_id = _require_id(hero_raw, "spawns.hero")
    hero_template = _parse_hero_spawn(hero_raw, game_map)
    seen_ids: set[str] = {playable_seed_id}

    npc_raw_list = spawns.get("npcs", [])
    if not isinstance(npc_raw_list, list):
        raise ValueError("spawns.npcs must be an array")

    npc_templates: list[NpcInstance] = []
    for index, entry in enumerate(npc_raw_list):
        npc_templates.append(
            _parse_npc_list_entry(entry, index, game_map, playable_seed_id, seen_ids)
        )

    return WorldTemplate(
        map=game_map,
        hero_template=hero_template,
        npc_templates=npc_templates,
    )


def build_default_world(seed: dict[str, Any] | None = None) -> WorldTemplate:
    from app.services.map_seed import load_seed

    data = seed if seed is not None else load_seed()
    return parse_world_from_seed(data)