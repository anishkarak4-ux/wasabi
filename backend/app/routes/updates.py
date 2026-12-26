import asyncio
import re

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from app.config import get_settings
from app.services.live_updates import hub

router = APIRouter(tags=["updates"])

LOCAL_ORIGIN = re.compile(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$")
MAX_CLIENTS = 200
PING_INTERVAL_SECONDS = 25.0


def is_origin_allowed(origin: str | None) -> bool:
    """CORS rules don't cover WebSockets, so apply the same origin list here."""
    if origin is None:
        return True  # Browsers always send an origin; other clients can already use the REST API
    settings = get_settings()
    if origin in settings.cors_origins:
        return True
    return not settings.is_production and LOCAL_ORIGIN.match(origin) is not None


async def _wait_for_disconnect(websocket: WebSocket) -> None:
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        return


@router.websocket("/ws/updates")
async def stream_updates(websocket: WebSocket) -> None:
    if not is_origin_allowed(websocket.headers.get("origin")):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    if hub.subscriber_count >= MAX_CLIENTS:
        await websocket.close(code=status.WS_1013_TRY_AGAIN_LATER)
        return

    await websocket.accept()
    with hub.subscribe() as queue:
        disconnected = asyncio.create_task(_wait_for_disconnect(websocket))
        try:
            await websocket.send_json({"type": "connected"})
            while not disconnected.done():
                message = asyncio.create_task(queue.get())
                await asyncio.wait(
                    {message, disconnected},
                    timeout=PING_INTERVAL_SECONDS,
                    return_when=asyncio.FIRST_COMPLETED,
                )
                if disconnected.done():
                    message.cancel()
                elif message.done():
                    await websocket.send_json(message.result())
                else:
                    message.cancel()
                    await websocket.send_json({"type": "ping"})  # keeps idle proxies from closing it
        except (WebSocketDisconnect, RuntimeError):
            pass  # The client left while a message was being sent
        finally:
            disconnected.cancel()
