import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.routers import game as game_router
from app.routers import heroes as heroes_router
from app.routers import tools as tools_router
from app.routers import webhooks as webhooks_router
from app.services.ws_events import handle_ws_disconnect, handle_ws_message
from app.services.zombie_room_engine import zombie_room_engine

_STATIC_DIR = Path(__file__).resolve().parent / "static"

@asynccontextmanager
async def _lifespan(_app: FastAPI):
    yield
    await zombie_room_engine.shutdown_all()


app = FastAPI(title="Zombie Chase Server", lifespan=_lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=_STATIC_DIR), name="static")
app.include_router(game_router.router)
app.include_router(heroes_router.router)
app.include_router(tools_router.router)
app.include_router(webhooks_router.router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def _parse_message(data: str) -> dict[str, Any] | None:
    try:
        payload = json.loads(data)
    except json.JSONDecodeError:
        return None
    if not isinstance(payload, dict):
        return None
    return payload


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            raw = await websocket.receive_text()
            message = _parse_message(raw)
            if message is None:
                continue
            if not await handle_ws_message(websocket, message):
                break
    except WebSocketDisconnect:
        pass
    finally:
        await handle_ws_disconnect(websocket)