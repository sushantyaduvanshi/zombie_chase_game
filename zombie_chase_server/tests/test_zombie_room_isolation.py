import time

from fastapi.testclient import TestClient

from app.main import app

MAP_ID = "stage-1"


def test_zombie_move_not_received_on_other_map_channel() -> None:
    with TestClient(app) as client:
        for name in ("IsoA", "IsoB"):
            assert (
                client.post(
                    "/api/heroes/session",
                    json={"heroName": name, "mapId": MAP_ID},
                ).status_code
                == 201
            )
        with client.websocket_connect("/ws") as ws_a, client.websocket_connect(
            "/ws"
        ) as ws_b:
            ws_a.send_json({"event": "join_map", "map_id": MAP_ID, "hero_id": "IsoA"})
            assert ws_a.receive_json()["event"] == "map_joined"
            ws_b.send_json(
                {"event": "join_map", "map_id": "wrong-map", "hero_id": "IsoB"}
            )
            err = ws_b.receive_json()
            assert err["event"] == "error"

            ws_b.send_json({"event": "join_map", "map_id": MAP_ID, "hero_id": "IsoB"})
            assert ws_b.receive_json()["event"] == "map_joined"

            deadline = time.time() + 6.0
            while time.time() < deadline:
                msg = ws_a.receive_json()
                if msg.get("event") == "zombie_move":
                    assert msg.get("map_id") == MAP_ID
                    return
            raise AssertionError("expected zombie_move on stage-1")