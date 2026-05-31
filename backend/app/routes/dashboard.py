from fastapi import APIRouter, HTTPException

from app.models import DashboardResponse, FocusCompanyRequest, FocusedCompanyResponse
from app.services.dashboard_service import DashboardService
from app.services.store_service import store

router = APIRouter(prefix="/api", tags=["dashboard"])
dashboard_service = DashboardService()


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard() -> DashboardResponse:
    return dashboard_service.get_dashboard()


@router.post("/dashboard/focus", response_model=FocusedCompanyResponse)
def focus_company(request: FocusCompanyRequest) -> FocusedCompanyResponse:
    focus_company_response = store.set_focus_company(request.company)
    if focus_company_response is None:
        raise HTTPException(status_code=404, detail=f"No saved search found for {request.company}.")
    return focus_company_response
