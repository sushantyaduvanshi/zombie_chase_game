from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from fastapi import WebSocket


@dataclass(frozen=True)
class MapPeer:
    websocket: WebSocket
    map_id: str
    hero_id: str


@dataclass(frozen=True)
class MapJoinResult:
    map_id: str
    hero_id: str


class MapChannelHub:
    def __init__(self) -> None:
        self._channels: dict[str, list[MapPeer]] = {}
        self._socket_peer: dict[int, MapPeer] = {}

    def reset(self) -> None:
        self._channels.clear()
        self._socket_peer.clear()

    def get_peer(self, websocket: WebSocket) -> MapPeer | None:
        return self._socket_peer.get(id(websocket))

    def subscriber_count(self, map_id: str) -> int:
        return len(self._channels.get(map_id, []))

    async def subscribe(
        self, websocket: WebSocket, map_id: str, hero_id: str
    ) -> MapJoinResult:
        await self.unsubscribe(websocket)
        peer = MapPeer(websocket=websocket, map_id=map_id, hero_id=hero_id)
        self._channels.setdefault(map_id, []).append(peer)
        self._socket_peer[id(websocket)] = peer
        return MapJoinResult(map_id=map_id, hero_id=hero_id)

    async def unsubscribe(
        self, websocket: WebSocket, *, broadcast_hero_left: bool = True
    ) -> MapPeer | None:
        peer = self._socket_peer.pop(id(websocket), None)
        if peer is None:
            return None
        peers = self._channels.get(peer.map_id, [])
        self._channels[peer.map_id] = [
            p for p in peers if p.websocket is not websocket
        ]
        if not self._channels[peer.map_id]:
            del self._channels[peer.map_id]
        if broadcast_hero_left:
            await self.broadcast(
                peer.map_id,
                {
                    "event": "hero_left",
                    "map_id": peer.map_id,
                    "hero_id": peer.hero_id,
                },
                exclude=None,
            )
        return peer

    async def broadcast(
        self,
        map_id: str,
        message: dict[str, Any],
        *,
        exclude: WebSocket | None,
    ) -> None:
        peers = list(self._channels.get(map_id, []))
        for peer in peers:
            if exclude is not None and peer.websocket is exclude:
                continue
            try:
                await peer.websocket.send_json(message)
            except Exception:
                continue


map_channel_hub = MapChannelHub()