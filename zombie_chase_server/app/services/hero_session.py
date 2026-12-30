from app.schemas.session import HeroSessionResponse
from app.services.map_registry import MapNotFoundError, map_registry
from app.store.game_memory import HeroNameConflictError, game_memory_store


class InvalidHeroNameError(ValueError):
    pass


def create_hero_session(hero_name: str, map_id: str) -> HeroSessionResponse:
    try:
        world = map_registry.get_world(map_id)
    except MapNotFoundError as exc:
        raise exc

    try:
        return game_memory_store.create_hero_session(hero_name, world)
    except ValueError as exc:
        raise InvalidHeroNameError(str(exc)) from exc
    except HeroNameConflictError as exc:
        raise exc