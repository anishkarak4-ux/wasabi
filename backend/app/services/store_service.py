from datetime import datetime, timezone
from app.models import (
    AlertResponse,
    CompetitorResponse,
    DashboardActivity,
    DashboardStat,
    FocusCompanyEvidenceItem,
    FocusedCompanyResponse,
    MonitoringTaskResponse,
    SearchResponse,
)


class MemoryStore:
    def __init__(self) -> None:
        self.competitors: dict[str, CompetitorResponse] = {}
        self.search_payloads: dict[str, SearchResponse] = {}
        self.alerts: list[AlertResponse] = []
        self.activities: list[DashboardActivity] = []
        self.monitoring_tasks: list[MonitoringTaskResponse] = []
        self.signals_detected = 0
        self.reports_generated = 0
        self.focused_company: str | None = None

    def add_search_result(self, response: SearchResponse) -> None:
        company = response.company
        now = response.generated_at or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        signals_count = len(response.signals)
        website = self._extract_website(response)
        risk_level = self._derive_risk_level(response.alerts)

        self.search_payloads[company] = response.copy(deep=True)

        # Add or update competitor with the latest known company data
        if company not in self.competitors:
            comp_id = f"comp_{len(self.competitors) + 1}"
            self.competitors[company] = CompetitorResponse(
                id=comp_id,
                name=company,
                industry="Market Intelligence",
                website=website,
                risk_level=risk_level,
                signals_count=signals_count,
                last_checked_at=now,
            )
        else:
            competitor = self.competitors[company]
            competitor.website = website
            competitor.risk_level = risk_level
            competitor.signals_count = signals_count
            competitor.last_checked_at = now

        # Add alerts with unique IDs and source URLs if missing
        for i, alert in enumerate(response.alerts):
            if not alert.id or alert.id.startswith("alert_"):
                alert.id = f"alert_{company.lower().replace(' ', '_')}_{int(datetime.now().timestamp())}_{i}"
            if not alert.timestamp:
                alert.timestamp = now
            self.alerts.insert(0, alert)

        self.signals_detected += signals_count

        # Add activity
        activity_id = f"act_{len(self.activities) + 1}"
        self.activities.insert(
            0,
            DashboardActivity(
                id=activity_id,
                message=f"Deep intelligence scan completed for {company}. Found {signals_count} signals.",
                created_at=now,
            ),
        )

    def set_focus_company(self, company: str) -> FocusedCompanyResponse | None:
        if company not in self.search_payloads and company not in self.competitors:
            return None

        self.focused_company = company
        return self.get_focus_company()

    def get_focus_company(self) -> FocusedCompanyResponse | None:
        if not self.focused_company:
            return None

        company = self.focused_company
        competitor = self.competitors.get(company)
        search_payload = self.search_payloads.get(company)
        if competitor is None or search_payload is None:
            return None

        return FocusedCompanyResponse(
            id=competitor.id,
            name=competitor.name,
            industry=competitor.industry,
            website=competitor.website,
            risk_level=competitor.risk_level,
            signals_count=len(search_payload.signals),
            last_checked_at=search_payload.generated_at,
            summary=search_payload.summary,
            key_findings=self._build_key_findings(search_payload),
            signals=search_payload.signals[:4],
            source_urls=[result.url for result in search_payload.results[:3]],
            top_alerts=search_payload.alerts[:3],
            evidence=[
                FocusCompanyEvidenceItem(
                    title=result.title,
                    url=result.url,
                    snippet=result.snippet,
                    domain=result.domain,
                    published_at=result.published_at,
                )
                for result in search_payload.results[:4]
            ],
        )

    def get_stats(self) -> DashboardStat:
        return DashboardStat(
            monitored_companies=len(self.competitors),
            active_alerts=len([a for a in self.alerts if not a.read]),
            signals_detected=self.signals_detected,
            reports_generated=self.reports_generated,
        )

    @staticmethod
    def _extract_website(response: SearchResponse) -> str:
        for result in response.results:
            if result.url:
                return result.url
        return f"https://www.{response.company.lower().replace(' ', '')}.com"

    @staticmethod
    def _derive_risk_level(alerts: list[AlertResponse]) -> str:
        severity_order = {"low": 0, "medium": 1, "high": 2, "critical": 3}
        highest = "medium"

        for alert in alerts:
            severity = alert.severity if alert.severity in severity_order else "medium"
            if severity_order[severity] > severity_order[highest]:
                highest = severity

        return highest

    @staticmethod
    def _build_key_findings(response: SearchResponse) -> list[str]:
        findings: list[str] = []

        for alert in response.alerts[:3]:
            finding = alert.summary.strip()
            if finding and finding not in findings:
                findings.append(finding)

        for signal in response.signals[:3]:
            finding = signal.message.strip()
            if finding and finding not in findings:
                findings.append(finding)

        for result in response.results[:2]:
            if result.snippet:
                finding = result.snippet.strip()
                if finding and finding not in findings:
                    findings.append(finding)

        return findings[:4]


# Global instance
store = MemoryStore()
