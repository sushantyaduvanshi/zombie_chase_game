import time

from fastapi.testclient import TestClient

from app.main import app

MAP_ID = "stage-1"


def test_map_joined_includes_zombies_and_moves_broadcast() -> None:
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "ZombieWatcher", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "ZombieWatcher"}
            )
            joined = ws.receive_json()
            assert joined["event"] == "map_joined"
            assert "zombies" in joined
            assert len(joined["zombies"]) >= 1

            deadline = time.time() + 8.0
            saw_move = False
            while time.time() < deadline:
                msg = ws.receive_json()
                if msg.get("event") == "zombie_move" and msg.get("map_id") == MAP_ID:
                    assert "zombie_id" in msg
                    assert "to" in msg
                    assert "seq" in msg
                    assert "step_duration_ms" in msg
                    saw_move = True
                    break
            assert saw_move