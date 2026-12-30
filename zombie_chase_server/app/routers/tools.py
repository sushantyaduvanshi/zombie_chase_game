from pathlib import Path
from typing import Any

from fastapi import APIRouter
from fastapi.responses import FileResponse

from app.services.map_seed import load_map_seed_response

router = APIRouter(prefix="/tools", tags=["tools"])

_GRID_EDITOR_HTML = (
    Path(__file__).resolve().parent.parent / "static" / "tools" / "grid-editor.html"
)


@router.get("/grid-editor", response_class=FileResponse)
def grid_editor() -> FileResponse:
    return FileResponse(_GRID_EDITOR_HTML, media_type="text/html")


@router.get("/map-seed")
def get_map_seed() -> dict[str, Any]:
    return load_map_seed_response()