from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import (
    assistant,
    budget,
    discovery,
    expenses,
    health,
    itineraries,
    me,
    packing,
    places,
    root,
    routes,
    saved_places,
    trip_attachments,
    trip_expenses,
    trip_export,
    trip_notes,
    trip_packing,
    trip_sharing,
    trips,
    weather,
)
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.monitoring import RequestContextMiddleware, configure_logging, init_sentry


def create_application() -> FastAPI:
    """Application factory for the VEYRA FastAPI backend."""
    settings = get_settings()
    logger = configure_logging(settings)
    init_sentry(settings)

    for issue in settings.validate_production_readiness():
        logger.warning("Configuration check: %s", issue)

    show_docs = settings.ENVIRONMENT != "production" or settings.ENABLE_API_DOCS

    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="VEYRA – Your Journey, Thoughtfully Planned. Backend API.",
        docs_url="/docs" if show_docs else None,
        redoc_url="/redoc" if show_docs else None,
    )

    app.add_middleware(RequestContextMiddleware, settings=settings, logger=logger)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID", "Idempotency-Key"],
    )

    register_exception_handlers(app)

    app.include_router(root.router, prefix="/api/v1")
    app.include_router(health.router, prefix="/api/v1")
    app.include_router(me.router, prefix="/api/v1")
    app.include_router(places.router, prefix="/api/v1")
    app.include_router(routes.router, prefix="/api/v1")
    app.include_router(discovery.router, prefix="/api/v1")
    app.include_router(saved_places.router, prefix="/api/v1")
    app.include_router(itineraries.router, prefix="/api/v1")
    app.include_router(assistant.router, prefix="/api/v1")
    app.include_router(budget.router, prefix="/api/v1")
    app.include_router(weather.router, prefix="/api/v1")
    app.include_router(expenses.router, prefix="/api/v1")
    app.include_router(packing.router, prefix="/api/v1")
    app.include_router(trips.router, prefix="/api/v1")
    app.include_router(trip_expenses.router, prefix="/api/v1")
    app.include_router(trip_packing.router, prefix="/api/v1")
    app.include_router(trip_notes.router, prefix="/api/v1")
    app.include_router(trip_attachments.router, prefix="/api/v1")
    app.include_router(trip_sharing.router, prefix="/api/v1")
    app.include_router(trip_export.router, prefix="/api/v1")

    return app


app = create_application()
