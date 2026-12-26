from fastapi import APIRouter, HTTPException

from app.models import ReportListItem, ReportRequest, ReportResponse
from app.services.report_service import ReportService

router = APIRouter(prefix="/api", tags=["reports"])
report_service = ReportService()


@router.get("/reports", response_model=list[ReportListItem])
def get_reports() -> list[ReportListItem]:
    return report_service.list_report_summaries()


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str) -> ReportResponse:
    report = report_service.get_report(report_id)
    if report is None:
        raise HTTPException(status_code=404, detail=f"Report '{report_id}' not found.")
    return report


@router.post("/reports", response_model=ReportResponse)
def create_report(request: ReportRequest) -> ReportResponse:
    return report_service.create_report(request)
