from app.schemas import GameBootstrapDto, MapDto, MapRenderingDto, SpawnTemplatesDto
from app.schemas.game import GridPosition as GridPositionDto
from app.services.dto_mappers import hero_template_to_dto, npc_instance_to_dto
from app.services.map_registry import map_registry
from app.services.world_seed import WorldTemplate


class BootstrapService:
    def get_bootstrap(self, map_id: str | None = None) -> GameBootstrapDto:
        mid = map_id or map_registry.default_map_id()
        world = map_registry.get_world(mid)
        return self._to_dto(world)

    @staticmethod
    def _to_dto(world: WorldTemplate) -> GameBootstrapDto:
        game_map = world.map
        map_dto = MapDto(
            id=game_map.id,
            name=game_map.name,
            image_url=game_map.image_path,
            width=game_map.width,
            height=game_map.height,
            grid=game_map.grid,
            finish=GridPositionDto(row=game_map.finish.row, col=game_map.finish.col),
            rendering=MapRenderingDto(npc_scale_ratio=game_map.npc_scale_ratio),
        )
        return GameBootstrapDto(
            map=map_dto,
            spawn_templates=SpawnTemplatesDto(
                hero=hero_template_to_dto(world.hero_template),
                npcs=[npc_instance_to_dto(n) for n in world.npc_templates],
            ),
        )


bootstrap_service = BootstrapService()