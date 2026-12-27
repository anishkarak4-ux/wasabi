from app.models import MonitoringTaskRequest, MonitoringTaskResponse
from app.services.live_updates import hub
from app.services.store_service import store


class MonitoringService:
    def list_tasks(self) -> list[MonitoringTaskResponse]:
        return list(store.monitoring_tasks)

    def create_task(self, request: MonitoringTaskRequest) -> MonitoringTaskResponse:
        task = MonitoringTaskResponse(
            id=f"monitor_{len(store.monitoring_tasks) + 1}",
            company=request.company.strip(),
            target=request.target.strip(),
            target_url=request.target_url.strip(),
            frequency=request.frequency.strip(),
            status="active",
            last_run_at=None,
        )
        store.monitoring_tasks.insert(0, task)
        store.add_activity(f"Started {task.frequency} monitoring for {task.company} ({task.target}).")
        hub.publish("monitoring")
        return task

    def active_companies(self) -> list[str]:
        companies: list[str] = []
        for task in store.monitoring_tasks:
            if task.status == "active" and task.company not in companies:
                companies.append(task.company)
        return companies
