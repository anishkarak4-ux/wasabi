import sys
import unittest
from pathlib import Path
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient

from app.exceptions import ExternalAPIError
from app.main import app
from app.models import AlertResponse, IntelligencePayload, ReportResponse, SearchResultItem, SignalItem
from app.services.agent_service import search_cache
from app.services.store_service import store


class BackendApiTests(unittest.TestCase):
    def setUp(self) -> None:
        store.reset()
        search_cache.clear()
        self.client = TestClient(app)

    def test_health_and_initial_dashboard(self) -> None:
        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json(), {"status": "ok"})

        dashboard = self.client.get("/api/dashboard")
        self.assertEqual(dashboard.status_code, 200)
        body = dashboard.json()
        self.assertEqual(
            body["stats"],
            {
                "monitored_companies": 0,
                "active_alerts": 0,
                "signals_detected": 0,
                "reports_generated": 0,
            },
        )
        self.assertIsNone(body["focus_company"])

    def test_cors_allows_localhost_and_127_ports(self) -> None:
        for origin in ("http://localhost:3000", "http://localhost:3015", "http://127.0.0.1:3000"):
            resp = self.client.options(
                "/api/search",
                headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
            )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.headers.get("access-control-allow-origin"), origin)

    def test_search_focus_alert_read_and_case_insensitive_lookup(self) -> None:
        mock_results = [
            SearchResultItem(
                id="r1",
                title="OpenAI Enterprise Pricing Update",
                url="https://openai.com/pricing",
                source="brightdata",
                snippet="New team tier pricing details.",
                rank=1,
                domain="openai.com",
            )
        ]
        mock_intel = IntelligencePayload(
            company="OpenAI",
            summary="OpenAI updated enterprise pricing.",
            signals=[
                SignalItem(
                    type="pricing",
                    severity="high",
                    message="Enterprise pricing updated",
                    confidence=0.9,
                    evidence=["https://openai.com/pricing"],
                )
            ],
            alerts=[
                AlertResponse(
                    id="alert_1",
                    company="OpenAI",
                    severity="high",
                    signal_type="pricing",
                    summary="OpenAI pricing tier adjusted.",
                    timestamp="",
                    source_urls=["https://openai.com/pricing"],
                )
            ],
        )

        with patch("app.services.brightdata_service.BrightDataService.search_company", return_value=mock_results), \
             patch("app.services.groq_service.GroqService.analyze_signals", return_value=mock_intel):
            search_resp = self.client.post(
                "/api/search",
                json={"query": "OpenAI pricing", "company": "OpenAI", "max_results": 3},
            )

        self.assertEqual(search_resp.status_code, 200)
        search_data = search_resp.json()
        self.assertEqual(search_data["company"], "OpenAI")
        self.assertEqual(len(search_data["alerts"]), 1)

        # Case-insensitive pinning works
        focus_resp = self.client.post("/api/dashboard/focus", json={"company": "openai"})
        self.assertEqual(focus_resp.status_code, 200)
        focus_data = focus_resp.json()
        self.assertEqual(focus_data["name"], "OpenAI")
        self.assertEqual(len(focus_data["top_alerts"]), 1)

        alerts_resp = self.client.get("/api/alerts")
        self.assertEqual(alerts_resp.status_code, 200)
        alerts_data = alerts_resp.json()
        self.assertEqual(len(alerts_data), 1)
        alert_id = alerts_data[0]["id"]
        self.assertEqual(focus_data["top_alerts"][0]["id"], alert_id)

        # Marking read updates stats and returns 404 for unknown IDs
        read_resp = self.client.patch(f"/api/alerts/{alert_id}/read")
        self.assertEqual(read_resp.status_code, 200)
        self.assertTrue(read_resp.json()["read"])

        missing_read = self.client.patch("/api/alerts/does_not_exist/read")
        self.assertEqual(missing_read.status_code, 404)

        dash_after = self.client.get("/api/dashboard").json()
        self.assertEqual(dash_after["stats"]["active_alerts"], 0)
        self.assertTrue(dash_after["focus_company"]["top_alerts"][0]["read"])

    def test_search_and_report_fallback_when_providers_fail(self) -> None:
        with patch(
            "app.services.brightdata_service.BrightDataService._search",
            side_effect=ExternalAPIError("Bright Data expired"),
        ), patch(
            "app.services.groq_service.GroqService.analyze_signals",
            side_effect=ExternalAPIError("Groq invalid key"),
        ), patch(
            "app.services.groq_service.GroqService.generate_report",
            side_effect=ExternalAPIError("Groq invalid key"),
        ):
            search_resp = self.client.post(
                "/api/search",
                json={"query": "Tesla pricing", "company": "Tesla", "max_results": 3},
            )
            self.assertEqual(search_resp.status_code, 200)
            search_data = search_resp.json()
            self.assertEqual(len(search_data["results"]), 2)
            self.assertGreaterEqual(len(search_data["signals"]), 1)
            self.assertGreaterEqual(len(search_data["alerts"]), 1)

            report_resp = self.client.post(
                "/api/reports",
                json={"title": "Tesla Competitive Brief", "company": "Tesla", "max_results": 3},
            )
            self.assertEqual(report_resp.status_code, 200)
            report_data = report_resp.json()
            self.assertEqual(report_data["title"], "Tesla Competitive Brief")
            self.assertGreaterEqual(len(report_data["recommendations"]), 1)

            detail_resp = self.client.get(f"/api/reports/{report_data['id']}")
            self.assertEqual(detail_resp.status_code, 200)
            self.assertEqual(detail_resp.json()["id"], report_data["id"])

            missing_report = self.client.get("/api/reports/unknown_id")
            self.assertEqual(missing_report.status_code, 404)

        dash = self.client.get("/api/dashboard").json()
        self.assertEqual(dash["stats"]["reports_generated"], 1)
        self.assertEqual(dash["stats"]["monitored_companies"], 1)

    def test_monitoring_task_updates_stats_and_activity(self) -> None:
        mon_resp = self.client.post(
            "/api/monitoring",
            json={
                "company": "Anthropic",
                "target": "Pricing page",
                "target_url": "https://www.anthropic.com/pricing",
                "frequency": "daily",
            },
        )
        self.assertEqual(mon_resp.status_code, 200)
        self.assertEqual(mon_resp.json()["status"], "active")

        dash = self.client.get("/api/dashboard").json()
        self.assertEqual(dash["stats"]["monitored_companies"], 1)
        self.assertEqual(len(dash["recent_activity"]), 1)

    def test_validation_error_format(self) -> None:
        bad_search = self.client.post("/api/search", json={"query": "a"})
        self.assertEqual(bad_search.status_code, 422)
        self.assertEqual(bad_search.json()["error"]["code"], "validation_error")


if __name__ == "__main__":
    unittest.main()
