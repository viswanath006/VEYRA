from typing import Any, Dict
from fastapi import APIRouter, Depends
from app.api.dependencies.auth import get_current_user
from app.schemas.response import ApiResponse, AuthenticatedUser

router = APIRouter(tags=["Account"])


@router.get("/me", response_model=ApiResponse[AuthenticatedUser])
async def read_current_user(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> ApiResponse[AuthenticatedUser]:
    """Return the verified user's account information derived from their access token."""
    return ApiResponse(
        message="Authenticated user retrieved successfully",
        data=AuthenticatedUser(**current_user),
    )
