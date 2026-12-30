import json
from pathlib import Path
from typing import Any

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DEFAULT_MAP_SEED = _DATA_DIR / "default_map.json"
STATIC_MAPS_URL_PREFIX = "/static/maps"


def load_seed(path: Path = DEFAULT_MAP_SEED) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def seed_image_url(seed: dict[str, Any]) -> str:
    image_file = seed.get("image_file", "default.png")
    return f"{STATIC_MAPS_URL_PREFIX}/{image_file}"


def load_map_seed_response(path: Path = DEFAULT_MAP_SEED) -> dict[str, Any]:
    data = load_seed(path)
    return {**data, "image_url": seed_image_url(data)}