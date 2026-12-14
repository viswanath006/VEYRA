from fastapi import APIRouter
from app.core.config import get_settings
from app.database.supabase_client import check_database_connection
from app.schemas.response import ApiResponse, HealthStatus

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=ApiResponse[HealthStatus])
async def health_check() -> ApiResponse[HealthStatus]:
    """Health-check endpoint returning application status and API availability."""
    settings = get_settings()
    db_status = check_database_connection()

    payload = HealthStatus(
        status="healthy",
        api_available=True,
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        database_configured=db_status["configured"],
    )

    return ApiResponse(
        message="VEYRA API is operational",
        data=payload,
    )


@router.get("/ready", response_model=ApiResponse[dict])
async def readiness_check() -> ApiResponse[dict]:
    """Readiness check reporting integration configuration status without exposing secrets."""
    settings = get_settings()
    db_status = check_database_connection()
    return ApiResponse(
        message="VEYRA readiness status",
        data={
            "ready": True,
            "environment": settings.ENVIRONMENT,
            "database_configured": db_status["configured"],
            "google_maps_configured": settings.is_google_maps_configured,
            "geoapify_configured": settings.is_geoapify_configured,
            "openai_configured": settings.is_openai_configured,
            "weather_configured": settings.is_weather_configured,
        },
    )
