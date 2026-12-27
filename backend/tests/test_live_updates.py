import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.exceptions import ExternalAPIError
from app.main import app
from app.models import AlertResponse, IntelligencePayload, SearchResultItem
from app.routes import updates
from app.services.agent_service import search_cache
from app.services.cache_service import TTLCache
from app.services.live_updates import hub
from app.services.store_service import store

SEARCH = "app.services.brightdata_service.BrightDataService.search_company"
ANALYZE = "app.services.groq_service.GroqService.analyze_signals"
MONITORING_TASK = {
    "company": "Anthropic",
    "target": "Pricing page",
    "target_url": "https://www.anthropic.com/pricing",
    "frequency": "daily",
}


def live_results() -> list[SearchResultItem]:
    return [SearchResultItem(id="r1", title="OpenAI pricing", url="https://openai.com/pricing")]


def intelligence() -> IntelligencePayload:
    return IntelligencePayload(
        company="OpenAI",
        summary="Pricing changed.",
        alerts=[
            AlertResponse(
                id="a1", company="OpenAI", severity="high", signal_type="pricing", summary="New tier", timestamp=""
            )
        ],
    )


class TTLCacheTests(unittest.TestCase):
    def test_entries_expire(self) -> None:
        now = [0.0]
        cache: TTLCache[str] = TTLCache(ttl_seconds=10, clock=lambda: now[0])
        cache.set("k", "v")
        now[0] = 9.9
        self.assertEqual(cache.get("k"), "v")
        now[0] = 10.0
        self.assertIsNone(cache.get("k"))

    def test_least_recently_used_entry_is_dropped(self) -> None:
        cache: TTLCache[int] = TTLCache(ttl_seconds=10, max_entries=2)
        cache.set("a", 1)
        cache.set("b", 2)
        cache.get("a")
        cache.set("c", 3)
        self.assertEqual((cache.get("a"), cache.get("b"), cache.get("c")), (1, None, 3))

    def test_zero_ttl_disables_caching(self) -> None:
        cache: TTLCache[int] = TTLCache(ttl_seconds=0)
        cache.set("a", 1)
        self.assertIsNone(cache.get("a"))


class SearchCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        store.reset()
        search_cache.clear()
        self.client = TestClient(app)

    def search(self, query: str = "OpenAI pricing", company: str = "OpenAI") -> dict:
        response = self.client.post("/api/search", json={"query": query, "company": company})
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_repeat_search_is_served_from_cache_without_duplicate_alerts(self) -> None:
        with patch(SEARCH, return_value=live_results()) as provider, patch(ANALYZE, return_value=intelligence()):
            first = self.search()
            second = self.search(query="  openai   PRICING ", company="OPENAI")
        self.assertEqual(provider.call_count, 1)
        self.assertEqual((first["cached"], second["cached"]), (False, True))
        self.assertEqual(second["summary"], first["summary"])
        self.assertEqual(len(store.alerts), 1)

    def test_cached_search_is_fast_even_when_the_provider_is_slow(self) -> None:
        def slow_search(*_args, **_kwargs):
            time.sleep(0.5)
            return live_results()

        with patch(SEARCH, side_effect=slow_search), patch(ANALYZE, return_value=intelligence()):
            self.search()
            started = time.perf_counter()
            self.assertTrue(self.search()["cached"])
            self.assertLess(time.perf_counter() - started, 0.4)

    def test_different_searches_are_cached_separately(self) -> None:
        with patch(SEARCH, return_value=live_results()) as provider, patch(ANALYZE, return_value=intelligence()):
            self.search(query="OpenAI pricing")
            self.search(query="OpenAI hiring")
        self.assertEqual(provider.call_count, 2)

    def test_placeholder_and_fallback_answers_are_not_cached(self) -> None:
        placeholder = [SearchResultItem(id="mock_1", title="Tesla", url="https://tesla.com", source="mock")]
        with patch(SEARCH, return_value=placeholder) as provider, patch(ANALYZE, return_value=intelligence()):
            self.search()
            self.search()
        self.assertEqual(provider.call_count, 2)

        with patch(SEARCH, return_value=live_results()) as provider, patch(ANALYZE, side_effect=ExternalAPIError("down")):
            self.search()
            self.search()
        self.assertEqual(provider.call_count, 2)


class LiveUpdatesTests(unittest.TestCase):
    def setUp(self) -> None:
        store.reset()
        search_cache.clear()

    def test_clients_hear_about_each_kind_of_change(self) -> None:
        with TestClient(app) as client, client.websocket_connect("/ws/updates") as socket:
            self.assertEqual(socket.receive_json(), {"type": "connected"})

            client.post("/api/monitoring", json=MONITORING_TASK)
            self.assertEqual(socket.receive_json(), {"type": "changed", "topic": "monitoring"})

            with patch(SEARCH, return_value=live_results()), patch(ANALYZE, return_value=intelligence()):
                client.post("/api/search", json={"query": "OpenAI pricing", "company": "OpenAI"})
            self.assertEqual(socket.receive_json()["topic"], "search")

            client.post("/api/dashboard/focus", json={"company": "OpenAI"})
            self.assertEqual(socket.receive_json()["topic"], "focus")

            client.patch(f"/api/alerts/{store.alerts[0].id}/read")
            self.assertEqual(socket.receive_json()["topic"], "alerts")

    def test_every_client_is_notified_and_disconnects_are_cleaned_up(self) -> None:
        with TestClient(app) as client:
            with client.websocket_connect("/ws/updates") as a, client.websocket_connect("/ws/updates") as b:
                a.receive_json()
                b.receive_json()
                client.post("/api/monitoring", json=MONITORING_TASK)
                self.assertEqual(a.receive_json()["topic"], "monitoring")
                self.assertEqual(b.receive_json()["topic"], "monitoring")
            deadline = time.monotonic() + 2
            while hub.subscriber_count and time.monotonic() < deadline:
                time.sleep(0.02)
            self.assertEqual(hub.subscriber_count, 0)
            client.post("/api/monitoring", json=MONITORING_TASK)

    def test_idle_connections_are_pinged(self) -> None:
        with patch.object(updates, "PING_INTERVAL_SECONDS", 0.05):
            with TestClient(app) as client, client.websocket_connect("/ws/updates") as socket:
                socket.receive_json()
                self.assertEqual(socket.receive_json(), {"type": "ping"})

    def test_unknown_websites_are_refused(self) -> None:
        with TestClient(app) as client:
            with client.websocket_connect("/ws/updates", headers={"origin": "http://localhost:3000"}) as socket:
                self.assertEqual(socket.receive_json(), {"type": "connected"})
            with self.assertRaises(WebSocketDisconnect):
                with client.websocket_connect("/ws/updates", headers={"origin": "https://evil.example"}):
                    pass


if __name__ == "__main__":
    unittest.main()
