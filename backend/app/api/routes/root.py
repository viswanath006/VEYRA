from fastapi import APIRouter
from app.core.config import get_settings
from app.schemas.response import ApiResponse

router = APIRouter(tags=["Root"])


@router.get("/", response_model=ApiResponse[dict])
async def read_root() -> ApiResponse[dict]:
    """Root endpoint providing basic VEYRA API metadata."""
    settings = get_settings()
    return ApiResponse(
        message="Welcome to the VEYRA API",
        data={
            "name": settings.APP_NAME,
            "tagline": "Your Journey, Thoughtfully Planned.",
            "version": settings.APP_VERSION,
            "environment": settings.ENVIRONMENT,
            "docs_url": "/docs",
        },
    )
