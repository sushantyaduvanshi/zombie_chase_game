from fastapi.testclient import TestClient

from app.main import app

MAP_ID = "stage-1"


def recv_until(ws, event: str, *, max_messages: int = 30) -> dict:
    for _ in range(max_messages):
        msg = ws.receive_json()
        if msg.get("event") == event:
            return msg
    raise AssertionError(f"did not receive {event!r} within {max_messages} messages")


def test_join_map_requires_active_session() -> None:
    with TestClient(app).websocket_connect("/ws") as ws:
        ws.send_json(
            {"event": "join_map", "map_id": MAP_ID, "hero_id": "Nobody"}
        )
        msg = ws.receive_json()
        assert msg["event"] == "error"
        assert msg["code"] == "session_not_active"


def test_hero_move_broadcast_to_peer() -> None:
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Mover", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Watcher", "mapId": MAP_ID},
            ).status_code
            == 201
        )

        with client.websocket_connect("/ws") as ws_a, client.websocket_connect(
            "/ws"
        ) as ws_b:
            ws_a.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Mover"}
            )
            joined_a = ws_a.receive_json()
            assert joined_a["event"] == "map_joined"

            ws_b.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Watcher"}
            )
            joined_b = ws_b.receive_json()
            assert joined_b["event"] == "map_joined"

            ws_a.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Mover",
                    "position": {"row": 7, "col": 2},
                }
            )
            ack = recv_until(ws_a, "hero_move_ack")
            assert ack["position"] == {"row": 7, "col": 2}

            broadcast = recv_until(ws_b, "hero_move")
            assert broadcast["hero_id"] == "Mover"
            assert broadcast["map_id"] == MAP_ID
            assert broadcast["position"] == {"row": 7, "col": 2}


def test_hero_move_before_join_rejected() -> None:
    with TestClient(app) as client:
        client.post(
            "/api/heroes/session",
            json={"heroName": "Solo", "mapId": MAP_ID},
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Solo",
                    "position": {"row": 6, "col": 1},
                }
            )
            msg = ws.receive_json()
            assert msg["event"] == "error"
            assert msg["code"] == "not_joined"


def test_disconnect_after_join_map_keeps_session_active() -> None:
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Dropper", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Dropper"}
            )
            assert ws.receive_json()["event"] == "map_joined"

        again = client.post(
            "/api/heroes/session",
            json={"heroName": "Dropper", "mapId": MAP_ID},
        )
        assert again.status_code == 409


def test_hero_move_id_mismatch_rejected() -> None:
    with TestClient(app) as client:
        client.post(
            "/api/heroes/session",
            json={"heroName": "Real", "mapId": MAP_ID},
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Real"}
            )
            ws.receive_json()
            ws.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Other",
                    "position": {"row": 6, "col": 1},
                }
            )
            msg = recv_until(ws, "error")
            assert msg["code"] == "hero_id_mismatch"