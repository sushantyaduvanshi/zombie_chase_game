from pathlib import Path

from app.services.map_seed import load_seed
from app.services.world_seed import WorldTemplate, parse_world_from_seed

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"


class MapNotFoundError(Exception):
    def __init__(self, map_id: str) -> None:
        self.map_id = map_id
        super().__init__(f"Unknown map_id {map_id!r}")


class MapRegistry:
    def __init__(self) -> None:
        self._worlds: dict[str, WorldTemplate] = {}
        self._load_seeds()

    def _load_seeds(self) -> None:
        for path in sorted(_DATA_DIR.glob("*.json")):
            data = load_seed(path)
            world = parse_world_from_seed(data)
            self._worlds[world.map.id] = world

    def get_world(self, map_id: str) -> WorldTemplate:
        world = self._worlds.get(map_id)
        if world is None:
            raise MapNotFoundError(map_id)
        return world

    def default_map_id(self) -> str:
        if not self._worlds:
            raise RuntimeError("No map seeds loaded")
        return next(iter(self._worlds.values())).map.id


map_registry = MapRegistry()