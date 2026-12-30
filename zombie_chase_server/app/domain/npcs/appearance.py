from dataclasses import dataclass
from typing import Literal

NpcKind = Literal["hero", "zombie"]

DEFAULT_NPC_SCALE_RATIO = 0.85
NPC_SCALE_RATIO_MIN = 0.2
NPC_SCALE_RATIO_MAX = 5.0

HERO_VISUAL_IDS: frozenset[str] = frozenset({"hero_default"})
ZOMBIE_VISUAL_IDS: frozenset[str] = frozenset({"zombie_default"})

DEFAULT_HERO_VISUAL_ID = "hero_default"
DEFAULT_ZOMBIE_VISUAL_ID = "zombie_default"


@dataclass(frozen=True)
class NpcAppearance:
    visual_id: str
    idle_url: str | None = None
    run_url: str | None = None
    scale_ratio: float | None = None


def _clamp_scale_ratio(value: float) -> float:
    if value < NPC_SCALE_RATIO_MIN or value > NPC_SCALE_RATIO_MAX:
        raise ValueError(
            f"npc scale_ratio must be between {NPC_SCALE_RATIO_MIN} and {NPC_SCALE_RATIO_MAX}, got {value}"
        )
    return value


def validate_visual_id(kind: NpcKind, visual_id: str) -> str:
    allowed = HERO_VISUAL_IDS if kind == "hero" else ZOMBIE_VISUAL_IDS
    if visual_id not in allowed:
        raise ValueError(
            f"{kind} visual_id must be one of {sorted(allowed)}, got {visual_id!r}"
        )
    return visual_id


def default_appearance_for_kind(kind: NpcKind) -> NpcAppearance:
    if kind == "hero":
        return NpcAppearance(visual_id=DEFAULT_HERO_VISUAL_ID)
    return NpcAppearance(visual_id=DEFAULT_ZOMBIE_VISUAL_ID)


def parse_appearance_from_spawn(
    spawn: dict[str, object],
    kind: NpcKind,
) -> NpcAppearance:
    default = default_appearance_for_kind(kind)
    raw = spawn.get("appearance")
    if raw is None:
        return default
    if not isinstance(raw, dict):
        raise ValueError(f"spawns.{kind}.appearance must be an object")

    visual_id = str(raw.get("visual_id", default.visual_id))
    validate_visual_id(kind, visual_id)

    idle_url = raw.get("idle_url")
    run_url = raw.get("run_url")
    if idle_url is not None and not isinstance(idle_url, str):
        raise ValueError(f"spawns.{kind}.appearance.idle_url must be a string")
    if run_url is not None and not isinstance(run_url, str):
        raise ValueError(f"spawns.{kind}.appearance.run_url must be a string")

    scale_ratio_raw = raw.get("scale_ratio")
    scale_ratio: float | None = None
    if scale_ratio_raw is not None:
        scale_ratio = _clamp_scale_ratio(float(scale_ratio_raw))

    return NpcAppearance(
        visual_id=visual_id,
        idle_url=idle_url,
        run_url=run_url,
        scale_ratio=scale_ratio,
    )