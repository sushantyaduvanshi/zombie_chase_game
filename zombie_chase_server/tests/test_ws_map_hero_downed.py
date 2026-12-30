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


def test_hero_downed_broadcast_to_observer() -> None:
    with TestClient(app) as client:
        victim_session = client.post(
            "/api/heroes/session",
            json={"heroName": "Victim", "mapId": MAP_ID},
        )
        assert victim_session.status_code == 201
        spawn = victim_session.json()["position"]
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Watcher", "mapId": MAP_ID},
            ).status_code
            == 201
        )

        with client.websocket_connect("/ws") as ws_victim, client.websocket_connect(
            "/ws"
        ) as ws_observer:
            ws_victim.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Victim"}
            )
            assert ws_victim.receive_json()["event"] == "map_joined"
            ws_observer.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Watcher"}
            )
            assert ws_observer.receive_json()["event"] == "map_joined"
            death = {"row": spawn["row"] + 1, "col": spawn["col"]}
            ws_victim.send_json(
                {
                    "event": "hero_downed",
                    "hero_id": "Victim",
                    "lives": 1,
                    "position": death,
                }
            )
            ack = recv_until(ws_victim, "hero_downed_ack")
            assert ack["hero_id"] == "Victim"
            broadcast = recv_until(ws_observer, "hero_downed")
            assert broadcast["hero_id"] == "Victim"
            assert broadcast["lives"] == 1
            assert broadcast["position"] == death


def test_hero_downed_excludes_from_chase_targets() -> None:
    with TestClient(app) as client:
        created = client.post(
            "/api/heroes/session",
            json={"heroName": "Downed", "mapId": MAP_ID},
        )
        assert created.status_code == 201
        spawn = created.json()["position"]

        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Downed"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            death = {"row": spawn["row"] + 1, "col": spawn["col"]}
            ws.send_json(
                {
                    "event": "hero_downed",
                    "hero_id": "Downed",
                    "lives": 2,
                    "position": death,
                }
            )
            ack = recv_until(ws, "hero_downed_ack")
            assert ack["lives"] == 2

        targets = dict(game_memory_store.list_active_hero_targets(MAP_ID))
        assert "Downed" not in targets


def test_hero_respawn_restores_chase_target() -> None:
    with TestClient(app) as client:
        created = client.post(
            "/api/heroes/session",
            json={"heroName": "Respawn", "mapId": MAP_ID},
        )
        assert created.status_code == 201
        spawn = created.json()["position"]

        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Respawn"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json(
                {
                    "event": "hero_downed",
                    "hero_id": "Respawn",
                    "lives": 1,
                    "position": {"row": spawn["row"], "col": spawn["col"] + 2},
                }
            )
            recv_until(ws, "hero_downed_ack")
            ws.send_json(
                {
                    "event": "hero_respawn",
                    "hero_id": "Respawn",
                    "lives": 1,
                    "position": spawn,
                }
            )
            ack = recv_until(ws, "hero_respawn_ack")
            assert ack["position"] == spawn

        targets = dict(game_memory_store.list_active_hero_targets(MAP_ID))
        assert "Respawn" in targets
        assert targets["Respawn"].row == spawn["row"]
        assert targets["Respawn"].col == spawn["col"]


def test_hero_defeat_removes_from_map_and_allows_reuse() -> None:
    with TestClient(app) as client:
        created = client.post(
            "/api/heroes/session",
            json={"heroName": "Defeated", "mapId": MAP_ID},
        )
        assert created.status_code == 201
        spawn = created.json()["position"]

        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Defeated"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json(
                {
                    "event": "hero_downed",
                    "hero_id": "Defeated",
                    "lives": 0,
                    "position": spawn,
                }
            )
            recv_until(ws, "hero_downed_ack")
            ws.send_json({"event": "hero_defeat", "hero_id": "Defeated"})
            assert recv_until(ws, "hero_defeat_ack")["event"] == "hero_defeat_ack"

        assert not any(
            h["hero_id"] == "Defeated"
            for h in game_memory_store.list_active_heroes_on_map(MAP_ID)
        )
        targets = [hid for hid, _ in game_memory_store.list_active_hero_targets(MAP_ID)]
        assert "Defeated" not in targets

        again = client.post(
            "/api/heroes/session",
            json={"heroName": "Defeated", "mapId": MAP_ID},
        )
        assert again.status_code == 201


def test_hero_defeat_rejects_when_lives_remain() -> None:
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/heroes/session",
                json={"heroName": "Alive", "mapId": MAP_ID},
            ).status_code
            == 201
        )
        with client.websocket_connect("/ws") as ws:
            ws.send_json(
                {"event": "join_map", "map_id": MAP_ID, "hero_id": "Alive"}
            )
            assert ws.receive_json()["event"] == "map_joined"
            ws.send_json({"event": "hero_defeat", "hero_id": "Alive"})
            err = recv_until(ws, "error")
            assert err["code"] == "cannot_defeat"