from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_bootstrap_map_and_spawn_templates() -> None:
    res = client.get("/game/bootstrap")
    assert res.status_code == 200
    body = res.json()
    assert "map" in body
    assert "spawn_templates" in body
    assert "npcs" not in body

    templates = body["spawn_templates"]
    assert "hero" in templates
    assert "lives" not in templates["hero"]
    assert "id" not in templates["hero"]
    assert templates["hero"]["max_lives"] >= 1
    assert isinstance(templates["npcs"], list)
    assert len(templates["npcs"]) >= 1