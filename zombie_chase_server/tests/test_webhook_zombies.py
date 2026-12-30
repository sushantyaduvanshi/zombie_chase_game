from fastapi.testclient import TestClient

from app.main import app
from app.store.game_memory import game_memory_store

MAP_ID = "stage-1"


def _seed_session(client: TestClient, name: str) -> None:
    assert (
        client.post(
            "/api/heroes/session",
            json={"heroName": name, "mapId": MAP_ID},
        ).status_code
        == 201
    )


def test_webhook_rejects_stale_seq() -> None:
    client = TestClient(app)
    _seed_session(client, "HookHero")
    zombies = game_memory_store.get_zombie_presence(MAP_ID)
    assert zombies
    zid = str(zombies[0]["zombie_id"])

    fresh = client.post(
        f"/api/webhooks/maps/{MAP_ID}/zombies",
        json={
            "updates": [
                {
                    "zombie_id": zid,
                    "seq": 5,
                    "position": {"row": 10, "col": 10},
                }
            ]
        },
    )
    assert fresh.status_code == 200
    assert zid in fresh.json()["applied"]

    stale = client.post(
        f"/api/webhooks/maps/{MAP_ID}/zombies",
        json={"updates": [{"zombie_id": zid, "seq": 3}]},
    )
    assert stale.status_code == 200
    assert zid in stale.json()["skipped"]