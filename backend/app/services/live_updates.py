import asyncio
from collections.abc import Iterator
from contextlib import contextmanager
from threading import Lock

QUEUE_SIZE = 32


class LiveUpdatesHub:
    """Passes store changes to connected WebSocket clients.

    Routes that change the store run in worker threads, while WebSockets live on the event
    loop, so `publish` hands each message to the loop that owns the subscriber.
    """

    def __init__(self) -> None:
        self._subscribers: dict[asyncio.Queue[dict], asyncio.AbstractEventLoop] = {}
        self._lock = Lock()

    @property
    def subscriber_count(self) -> int:
        with self._lock:
            return len(self._subscribers)

    @contextmanager
    def subscribe(self) -> Iterator[asyncio.Queue[dict]]:
        """Register the current client. Must be called from the event loop."""
        queue: asyncio.Queue[dict] = asyncio.Queue(maxsize=QUEUE_SIZE)
        with self._lock:
            self._subscribers[queue] = asyncio.get_running_loop()
        try:
            yield queue
        finally:
            with self._lock:
                self._subscribers.pop(queue, None)

    def publish(self, topic: str) -> None:
        """Tell every client that data behind `topic` changed. Safe to call from any thread."""
        message = {"type": "changed", "topic": topic}
        with self._lock:
            subscribers = list(self._subscribers.items())
        for queue, loop in subscribers:
            try:
                loop.call_soon_threadsafe(self._offer, queue, message)
            except RuntimeError:
                # The client's event loop has already closed
                with self._lock:
                    self._subscribers.pop(queue, None)

    @staticmethod
    def _offer(queue: asyncio.Queue[dict], message: dict) -> None:
        # Messages only say "something changed", so a slow client loses nothing
        # when its queue is full: it reloads everything on the next message.
        if not queue.full():
            queue.put_nowait(message)


hub = LiveUpdatesHub()
