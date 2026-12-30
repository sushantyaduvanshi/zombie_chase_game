from fastapi import APIRouter

from app.schemas import GameBootstrapDto
from app.services.bootstrap import bootstrap_service

router = APIRouter(prefix="/game", tags=["game"])


@router.get("/bootstrap", response_model=GameBootstrapDto)
def get_bootstrap() -> GameBootstrapDto:
    return bootstrap_service.get_bootstrap()