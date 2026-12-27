from datetime import datetime, timezone

from app.config import get_settings
from app.exceptions import AppError
from app.models import AlertResponse, IntelligencePayload, SearchRequest, SearchResponse, SignalItem
from app.services.brightdata_service import BrightDataService
from app.services.cache_service import TTLCache
from app.services.groq_service import GroqService
from app.services.store_service import store

# Shared by search and reports, so a report can reuse a recent search
search_cache: TTLCache[SearchResponse] = TTLCache(ttl_seconds=get_settings().search_cache_ttl_seconds)


class IntelligenceAgentService:
    def __init__(
        self,
        brightdata_service: BrightDataService | None = None,
        groq_service: GroqService | None = None,
    ) -> None:
        self.brightdata_service = brightdata_service or BrightDataService()
        self.groq_service = groq_service or GroqService()

    def run_search(self, request: SearchRequest) -> SearchResponse:
        company = (request.company or request.query).strip()
        cache_key = (
            self._normalize(company),
            self._normalize(request.query),
            request.max_results,
            request.include_page_content,
        )
        cached_response = search_cache.get(cache_key)
        if cached_response is not None:
            return cached_response.model_copy(deep=True, update={"cached": True})

        results = self.brightdata_service.search_company(
            company=company,
            query=request.query,
            max_results=request.max_results,
        )

        if request.include_page_content:
            for result in results[:2]:
                try:
                    scraped = self.brightdata_service.scrape_page(result.url)
                    result.snippet = (result.snippet or "") + "\n\nFull Content: " + (scraped.content or "")[:2000]
                except Exception:
                    continue

        extracted_signals = self.brightdata_service.extract_signals(results)
        is_complete = all(result.source != "mock" for result in results)
        try:
            intelligence = self.groq_service.analyze_signals(company, results, extracted_signals)
        except AppError as exc:
            print(f"Groq analysis unavailable, using deterministic fallback: {exc}")
            is_complete = False
            intelligence = self._build_fallback_intelligence(
                company=company,
                query=request.query,
                results=results,
                extracted_signals=extracted_signals,
            )

        response = SearchResponse(
            company=company,
            query=request.query,
            summary=intelligence.summary,
            signals=intelligence.signals,
            alerts=intelligence.alerts,
            results=results,
            generated_at=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        )

        # Persistence: Save to store so dashboard reflects the search
        store.add_search_result(response)

        # Placeholder and fallback answers aren't cached, so the next search tries the providers again
        if is_complete:
            search_cache.set(cache_key, response.model_copy(deep=True))

        return response

    @staticmethod
    def _normalize(text: str) -> str:
        return " ".join(text.lower().split())

    @staticmethod
    def _build_fallback_intelligence(
        *,
        company: str,
        query: str,
        results: list,
        extracted_signals: list[SignalItem],
    ) -> IntelligencePayload:
        generated_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        signals = list(extracted_signals)
        if not signals and results:
            top = results[0]
            signals = [
                SignalItem(
                    type="market_activity",
                    severity="medium",
                    message=top.title,
                    confidence=0.6,
                    evidence=[top.url],
                )
            ]

        fallback_urls = [r.url for r in results[:2] if getattr(r, "url", None)]
        alerts = [
            AlertResponse(
                id=f"alert_{index}",
                company=company,
                severity=signal.severity,
                signal_type=signal.type,
                summary=signal.message,
                timestamp=generated_at,
                source_urls=signal.evidence or fallback_urls,
            )
            for index, signal in enumerate(signals[:3], start=1)
        ]

        snippets = [r.snippet or r.title for r in results[:2] if getattr(r, "snippet", None) or getattr(r, "title", None)]
        evidence_note = " ".join(snippets).strip()
        summary = (
            f"Collected {len(results)} sources for {company} ({query}). {evidence_note} "
            "(Synthesized via fallback analyzer because Groq AI is unavailable.)"
        ).strip()

        return IntelligencePayload(
            company=company,
            summary=summary,
            signals=signals,
            alerts=alerts,
        )
