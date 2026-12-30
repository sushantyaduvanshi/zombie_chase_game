import os
from typing import Literal

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from app.schemas.game import GridPosition
from app.store.game_memory import game_memory_store

router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


class ZombieWebhookUpdate(BaseModel):
    zombie_id: str = Field(min_length=1)
    seq: int = Field(ge=1)
    position: GridPosition | None = None
    movement_mode: Literal["random", "chase_hero"] | None = None
    walk_speed: float | None = Field(default=None, gt=0)


class ZombieWebhookBody(BaseModel):
    updates: list[ZombieWebhookUpdate] = Field(min_length=1)


@router.post("/maps/{map_id}/zombies")
def post_zombie_webhook(
    map_id: str,
    body: ZombieWebhookBody,
    x_webhook_secret: str | None = Header(default=None, alias="X-Webhook-Secret"),
) -> dict[str, object]:
    expected = os.environ.get("ZOMBIE_WEBHOOK_SECRET")
    if expected and x_webhook_secret != expected:
        raise HTTPException(status_code=401, detail="Invalid webhook secret")

    applied: list[str] = []
    skipped: list[str] = []
    for item in body.updates:
        ok = game_memory_store.apply_webhook_zombie_update(
            map_id,
            item.zombie_id,
            seq=item.seq,
            position=item.position,
            movement_mode=item.movement_mode,
            walk_speed=item.walk_speed,
        )
        if ok:
            applied.append(item.zombie_id)
        else:
            skipped.append(item.zombie_id)
    return {"map_id": map_id, "applied": applied, "skipped": skipped}