from fastapi.testclient import TestClient

from app.main import app
from app.store.game_memory import game_memory_store

MAP_ID = "stage-1"


def recv_until(ws, event: str, *, max_messages: int = 50) -> dict:
    for _ in range(max_messages):
        msg = ws.receive_json()
        if msg.get("event") == event:
            return msg
    raise AssertionError(f"did not receive {event!r} within {max_messages} messages")


def finish_position(client: TestClient) -> dict[str, int]:
    boot = client.get("/game/bootstrap").json()
    finish = boot["map"]["finish"]
    return {"row": finish["row"], "col": finish["col"]}


def test_hero_victory_broadcast_to_observer() -> None:
    with TestClient(app) as client:
        finish = finish_position(client)
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Winner", "mapId": MAP_ID},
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

        with client.websocket_connect("/ws") as ws_winner, client.websocket_connect(
            "/ws"
        ) as ws_observer:
            ws_winner.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Winner"}
            )
            assert ws_winner.receive_json()["event"] == "map_joined"
            ws_observer.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Watcher"}
            )
            assert ws_observer.receive_json()["event"] == "map_joined"

            ws_winner.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Winner",
                    "position": finish,
                }
            )
            assert recv_until(ws_winner, "hero_move_ack")["event"] == "hero_move_ack"

            ws_winner.send_json({"event": "hero_victory", "hero_id": "Winner"})

            ack = recv_until(ws_winner, "hero_victory_ack")
            assert ack["event"] == "hero_victory_ack"
            assert ack["hero_id"] == "Winner"
            assert ack["position"] == finish

            broadcast = recv_until(ws_observer, "hero_victory")
            assert broadcast["hero_id"] == "Winner"
            assert broadcast["position"] == finish
            assert broadcast["map_id"] == MAP_ID


def test_hero_victory_not_at_finish_returns_error() -> None:
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "TooEarly", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "TooEarly"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json({"event": "hero_victory", "hero_id": "TooEarly"})
            msg = recv_until(ws, "error")
            assert msg["event"] == "error"
            assert msg["code"] == "not_at_finish"


def test_hero_victory_removes_from_active_and_allows_session_reuse() -> None:
    with TestClient(app) as client:
        finish = finish_position(client)
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "ReuseMe", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "ReuseMe"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "ReuseMe",
                    "position": finish,
                }
            )
            recv_until(ws, "hero_move_ack")
            ws.send_json({"event": "hero_victory", "hero_id": "ReuseMe"})
            assert recv_until(ws, "hero_victory_ack")["event"] == "hero_victory_ack"

        active = game_memory_store.list_active_heroes_on_map(MAP_ID)
        assert all(h["hero_id"] != "ReuseMe" for h in active)

        again = client.post(
            "/api/heroes/session",
            json={"heroName": "ReuseMe", "mapId": MAP_ID},
        )
        assert again.status_code == 201


def test_disconnect_after_victory_keeps_finished_status() -> None:
    with TestClient(app) as client:
        finish = finish_position(client)
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Finisher", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Finisher"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Finisher",
                    "position": finish,
                }
            )
            recv_until(ws, "hero_move_ack")
            ws.send_json({"event": "hero_victory", "hero_id": "Finisher"})
            recv_until(ws, "hero_victory_ack")

        patch = client.patch("/api/heroes/Finisher", json={})
        assert patch.status_code == 200
        assert patch.json()["status"] == "finished"


def test_finished_winner_not_in_hero_targets() -> None:
    with TestClient(app) as client:
        finish = finish_position(client)
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Target", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Target"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json(
                {
                    "event": "hero_move",
                    "hero_id": "Target",
                    "position": finish,
                }
            )
            recv_until(ws, "hero_move_ack")
            ws.send_json({"event": "hero_victory", "hero_id": "Target"})
            recv_until(ws, "hero_victory_ack")

        targets = [hid for hid, _ in game_memory_store.list_active_hero_targets(MAP_ID)]
        assert "Target" not in targets