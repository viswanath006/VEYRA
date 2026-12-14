from datetime import datetime, timezone
from typing import Generic, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized API response envelope for all VEYRA endpoints."""

    success: bool = True
    message: str = "OK"
    data: Optional[T] = None
    timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )


class ErrorDetail(BaseModel):
    code: str
    detail: str


class ApiErrorResponse(BaseModel):
    success: bool = False
    message: str
    error: Optional[ErrorDetail] = None
    timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )


class HealthStatus(BaseModel):
    status: str
    api_available: bool
    app_name: str
    version: str
    environment: str
    database_configured: bool
    phase: str = "Phase 2 - Authentication"


class AuthenticatedUser(BaseModel):
    id: str
    email: Optional[str] = None
    full_name: str = ""
    email_verified: bool = False
    created_at: Optional[str] = None
    last_sign_in_at: Optional[str] = None
