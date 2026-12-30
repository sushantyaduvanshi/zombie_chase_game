from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.game import GridPosition, NpcAppearanceDto, NpcsDto


class HeroSessionCreateRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    hero_name: str = Field(min_length=1, alias="heroName")
    map_id: str = Field(min_length=1, alias="mapId")


class HeroStatePatchRequest(BaseModel):
    lives: int | None = Field(default=None, ge=0)
    position: GridPosition | None = None
    status: Literal["active", "finished", "abandoned"] | None = None


class HeroSessionResponse(BaseModel):
    hero_id: str
    hero_name: str
    map_id: str
    room_id: str
    status: Literal["active", "finished", "abandoned"]
    lives: int = Field(ge=0)
    max_lives: int = Field(ge=1)
    walk_speed: float = Field(gt=0)
    position: GridPosition
    appearance: NpcAppearanceDto
    npcs: NpcsDto


class HeroPatchResponse(BaseModel):
    hero_id: str
    hero_name: str
    map_id: str
    room_id: str
    status: Literal["active", "finished", "abandoned"]
    lives: int = Field(ge=0)
    max_lives: int = Field(ge=1)
    walk_speed: float = Field(gt=0)
    position: GridPosition
    appearance: NpcAppearanceDto