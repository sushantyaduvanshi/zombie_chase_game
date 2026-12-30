import threading

from fastapi.testclient import TestClient

from app.main import app

MAP_ID = "stage-1"
BAR_START = threading.Barrier(2)


def _post_session(client: TestClient, results: list[int]) -> None:
    BAR_START.wait(timeout=5)
    res = client.post(
        "/api/heroes/session",
        json={"heroName": "Concurrent", "mapId": MAP_ID},
    )
    results.append(res.status_code)


def test_parallel_same_hero_name_one_conflict() -> None:
    results: list[int] = []
    with TestClient(app) as client_a, TestClient(app) as client_b:
        t1 = threading.Thread(target=_post_session, args=(client_a, results))
        t2 = threading.Thread(target=_post_session, args=(client_b, results))
        t1.start()
        t2.start()
        t1.join(timeout=10)
        t2.join(timeout=10)

    assert sorted(results) == [201, 409]