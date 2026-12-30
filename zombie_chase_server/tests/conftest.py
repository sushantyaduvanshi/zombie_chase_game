import pytest

from app.services.zombie_room_engine import zombie_room_engine
from app.store.game_memory import game_memory_store
from app.ws.map_channel_hub import map_channel_hub


@pytest.fixture(autouse=True)
def _reset_game_state() -> None:
    game_memory_store.reset()
    map_channel_hub.reset()
    zombie_room_engine.reset()