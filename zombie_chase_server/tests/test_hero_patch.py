from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

MAP_ID = "stage-1"


def test_patch_lives_and_status() -> None:
    created = client.post(
        "/api/heroes/session",
        json={"heroName": "PatchMe", "mapId": MAP_ID},
    )
    assert created.status_code == 201

    res = client.patch(
        "/api/heroes/PatchMe",
        json={"lives": 1, "status": "finished"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["lives"] == 1
    assert body["status"] == "finished"

    reuse = client.post(
        "/api/heroes/session",
        json={"heroName": "PatchMe", "mapId": MAP_ID},
    )
    assert reuse.status_code == 201