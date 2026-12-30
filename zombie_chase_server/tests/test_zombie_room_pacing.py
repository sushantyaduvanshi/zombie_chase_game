from app.game.zombie_strategies import step_duration_ms


def test_step_duration_ms_matches_client_bootstrap() -> None:
    assert step_duration_ms(0.5) == 700
    assert step_duration_ms(1.0) == 350