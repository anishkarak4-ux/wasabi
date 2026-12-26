from datetime import datetime, timezone

from app.exceptions import AppError
from app.models import ReportListItem, ReportRequest, ReportResponse, SearchRequest
from app.services.agent_service import IntelligenceAgentService
from app.services.brightdata_service import BrightDataService
from app.services.groq_service import GroqService
from app.services.store_service import store


class ReportService:
    def __init__(
        self,
        agent_service: IntelligenceAgentService | None = None,
        brightdata_service: BrightDataService | None = None,
        groq_service: GroqService | None = None,
    ) -> None:
        self.agent_service = agent_service or IntelligenceAgentService()
        self.brightdata_service = brightdata_service or BrightDataService()
        self.groq_service = groq_service or GroqService()

    def list_reports(self) -> list[ReportResponse]:
        return list(store.reports)

    def list_report_summaries(self) -> list[ReportListItem]:
        return [
            ReportListItem(
                id=report.id,
                title=report.title,
                summary=report.summary,
                signals_count=len(report.signals),
                created_at=report.created_at,
            )
            for report in store.reports
        ]

    def get_report(self, report_id: str) -> ReportResponse | None:
        return store.get_report(report_id)

    def create_report(self, request: ReportRequest) -> ReportResponse:
        company = request.company
        query = request.search_query or request.company or request.title
        search_response = self.agent_service.run_search(
            request=SearchRequest(
                query=query,
                company=company,
                max_results=request.max_results,
                include_page_content=False,
            )
        )

        report_id = store.next_report_id()
        try:
            report = self.groq_service.generate_report(
                title=request.title,
                company=search_response.company,
                results=search_response.results,
                signals=search_response.signals,
            )
            report = report.model_copy(update={"id": report_id})
        except AppError as exc:
            print(f"Groq report generation unavailable, using fallback brief: {exc}")
            created_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
            recommendations = [
                f"Review {signal.type.replace('_', ' ')} signal: {signal.message}"
                for signal in search_response.signals[:3]
            ] or [f"Monitor {search_response.company} updates across pricing, hiring, and product channels."]
            report = ReportResponse(
                id=report_id,
                title=request.title,
                company=search_response.company,
                summary=search_response.summary,
                signals=search_response.signals,
                recommendations=recommendations,
                created_at=created_at,
            )

        store.add_report(report)
        return report
