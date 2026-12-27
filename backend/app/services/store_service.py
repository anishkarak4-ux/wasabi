import re
from datetime import datetime, timezone
from app.models import (
    AlertResponse,
    CompetitorResponse,
    DashboardActivity,
    DashboardStat,
    FocusCompanyEvidenceItem,
    FocusedCompanyResponse,
    MonitoringTaskResponse,
    ReportResponse,
    SearchResponse,
)
from app.services.live_updates import hub


class MemoryStore:
    def __init__(self) -> None:
        self.reset()

    def reset(self) -> None:
        self.competitors: dict[str, CompetitorResponse] = {}
        self.search_payloads: dict[str, SearchResponse] = {}
        self.alerts: list[AlertResponse] = []
        self.activities: list[DashboardActivity] = []
        self.monitoring_tasks: list[MonitoringTaskResponse] = []
        self.reports: list[ReportResponse] = []
        self.signals_detected = 0
        self.reports_generated = 0
        self.focused_company: str | None = None
        self._alert_seq = 0
        self._activity_seq = 0
        self._report_seq = 0

    def add_search_result(self, response: SearchResponse) -> None:
        company = response.company.strip() or response.query.strip()
        key = self._normalize_company_key(company)
        now = response.generated_at or self._utc_now_iso()
        signals_count = len(response.signals)
        website = self._extract_website(response)
        risk_level = self._derive_risk_level(response.alerts)

        # Normalize alert IDs and timestamps before persisting to both alerts and search_payloads
        slug = re.sub(r"[^a-z0-9]+", "_", company.lower()).strip("_") or "company"
        ts = int(datetime.now(timezone.utc).timestamp())
        normalized_alerts: list[AlertResponse] = []
        for alert in response.alerts:
            self._alert_seq += 1
            normalized = alert.model_copy(
                update={
                    "id": f"alert_{slug}_{ts}_{self._alert_seq}",
                    "company": alert.company or company,
                    "timestamp": alert.timestamp or now,
                }
            )
            normalized_alerts.append(normalized)

        stored_response = response.model_copy(
            deep=True,
            update={
                "company": company,
                "alerts": normalized_alerts,
                "generated_at": now,
            },
        )
        self.search_payloads[key] = stored_response

        # Add or update competitor with the latest known company data
        if key not in self.competitors:
            comp_id = f"comp_{len(self.competitors) + 1}"
            self.competitors[key] = CompetitorResponse(
                id=comp_id,
                name=company,
                industry="Market Intelligence",
                website=website,
                risk_level=risk_level,
                signals_count=signals_count,
                last_checked_at=now,
            )
        else:
            competitor = self.competitors[key]
            competitor.name = company
            competitor.website = website
            competitor.risk_level = risk_level
            competitor.signals_count = signals_count
            competitor.last_checked_at = now

        for alert in reversed(normalized_alerts):
            self.alerts.insert(0, alert)

        self.signals_detected += signals_count
        self.add_activity(
            f"Deep intelligence scan completed for {company}. Found {signals_count} signals.",
            created_at=now,
        )
        hub.publish("search")

    def add_activity(self, message: str, created_at: str | None = None) -> DashboardActivity:
        self._activity_seq += 1
        activity = DashboardActivity(
            id=f"act_{self._activity_seq}",
            message=message,
            created_at=created_at or self._utc_now_iso(),
        )
        self.activities.insert(0, activity)
        return activity

    def next_report_id(self) -> str:
        self._report_seq += 1
        return f"report_{self._report_seq}_{int(datetime.now(timezone.utc).timestamp())}"

    def add_report(self, report: ReportResponse) -> None:
        self.reports.insert(0, report)
        self.reports_generated = len(self.reports)
        target = f" for {report.company}" if report.company else ""
        self.add_activity(
            f"Intelligence report '{report.title}' generated{target}.",
            created_at=report.created_at,
        )
        hub.publish("reports")

    def get_report(self, report_id: str) -> ReportResponse | None:
        for report in self.reports:
            if report.id == report_id:
                return report
        return None

    def mark_alert_read(self, alert_id: str) -> bool:
        updated = False
        for alert in self.alerts:
            if alert.id == alert_id:
                alert.read = True
                updated = True

        for payload in self.search_payloads.values():
            for alert in payload.alerts:
                if alert.id == alert_id:
                    alert.read = True
                    updated = True

        if updated:
            hub.publish("alerts")
        return updated

    def set_focus_company(self, company: str) -> FocusedCompanyResponse | None:
        key = self._normalize_company_key(company)
        if key not in self.search_payloads and key not in self.competitors:
            return None

        self.focused_company = key
        hub.publish("focus")
        return self.get_focus_company()

    def get_focus_company(self) -> FocusedCompanyResponse | None:
        if not self.focused_company:
            return None

        key = self._normalize_company_key(self.focused_company)
        competitor = self.competitors.get(key)
        search_payload = self.search_payloads.get(key)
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
        monitored_keys = set(self.competitors.keys()) | {
            self._normalize_company_key(task.company)
            for task in self.monitoring_tasks
            if task.status == "active"
        }
        return DashboardStat(
            monitored_companies=len(monitored_keys),
            active_alerts=len([a for a in self.alerts if not a.read]),
            signals_detected=self.signals_detected,
            reports_generated=len(self.reports),
        )

    @staticmethod
    def _normalize_company_key(company: str) -> str:
        return " ".join(company.strip().lower().split())

    @staticmethod
    def _utc_now_iso() -> str:
        return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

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
