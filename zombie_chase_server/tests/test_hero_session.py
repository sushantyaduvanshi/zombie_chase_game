from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

MAP_ID = "stage-1"


def test_create_session_hero_id_equals_name() -> None:
    res = client.post(
        "/api/heroes/session",
        json={"heroName": "Alice", "mapId": MAP_ID},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["hero_id"] == "Alice"
    assert body["hero_name"] == "Alice"
    assert body["npcs"]["hero"]["id"] == "Alice"
    assert len(body["npcs"]["npcs"]) >= 1


def test_duplicate_active_hero_name_409() -> None:
    first = client.post(
        "/api/heroes/session",
        json={"heroName": "Bob", "mapId": MAP_ID},
    )
    assert first.status_code == 201
    second = client.post(
        "/api/heroes/session",
        json={"heroName": "Bob", "mapId": MAP_ID},
    )
    assert second.status_code == 409


def test_second_player_shares_room_npc_snapshot() -> None:
    first = client.post(
        "/api/heroes/session",
        json={"heroName": "Host", "mapId": MAP_ID},
    )
    assert first.status_code == 201
    second = client.post(
        "/api/heroes/session",
        json={"heroName": "Guest", "mapId": MAP_ID},
    )
    assert second.status_code == 201
    assert "npc_sync_warning" not in second.json()
    assert len(second.json()["npcs"]["npcs"]) == len(first.json()["npcs"]["npcs"])


def test_finished_name_can_reuse() -> None:
    created = client.post(
        "/api/heroes/session",
        json={"heroName": "Carol", "mapId": MAP_ID},
    )
    assert created.status_code == 201
    patched = client.patch(
        "/api/heroes/Carol",
        json={"status": "finished"},
    )
    assert patched.status_code == 200
    again = client.post(
        "/api/heroes/session",
        json={"heroName": "Carol", "mapId": MAP_ID},
    )
    assert again.status_code == 201


def test_unknown_map_id_400() -> None:
    res = client.post(
        "/api/heroes/session",
        json={"heroName": "X", "mapId": "no-such-map"},
    )
    assert res.status_code == 400