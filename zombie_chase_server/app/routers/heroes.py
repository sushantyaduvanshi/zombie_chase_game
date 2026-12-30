from fastapi import APIRouter, HTTPException, status

from app.schemas.session import (
    HeroPatchResponse,
    HeroSessionCreateRequest,
    HeroSessionResponse,
    HeroStatePatchRequest,
)
from app.services.hero_session import InvalidHeroNameError, create_hero_session
from app.services.map_registry import MapNotFoundError
from app.store.game_memory import HeroNameConflictError, HeroNotFoundError, game_memory_store

router = APIRouter(prefix="/api/heroes", tags=["heroes"])


@router.post(
    "/session",
    response_model=HeroSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def post_hero_session(body: HeroSessionCreateRequest) -> HeroSessionResponse:
    try:
        return create_hero_session(body.hero_name, body.map_id)
    except MapNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown mapId {body.map_id!r}",
        ) from None
    except InvalidHeroNameError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except HeroNameConflictError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="heroName is already in an active match",
        ) from None


@router.patch("/{hero_id}", response_model=HeroPatchResponse)
def patch_hero(hero_id: str, body: HeroStatePatchRequest) -> HeroPatchResponse:
    try:
        return game_memory_store.patch_hero(
            hero_id,
            lives=body.lives,
            position=body.position,
            status=body.status,
        )
    except HeroNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown hero_id {hero_id!r}",
        ) from None