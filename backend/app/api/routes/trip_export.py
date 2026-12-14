from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.services.trips import get_trip_export_service, get_trip_service
from app.services.trips.trip_export_service import TripExportService
from app.services.trips.trip_service import TripService

router = APIRouter(prefix="/trips/{trip_id}/export", tags=["Trip Export"])
bearer_scheme = HTTPBearer(auto_error=False)


def _get_authed_supabase(credentials: HTTPAuthorizationCredentials | None):
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )
    if credentials and credentials.credentials:
        client.postgrest.auth(credentials.credentials)
    return client


async def _export_pdf_response(
    trip_id: str,
    current_user: Dict[str, Any],
    credentials: HTTPAuthorizationCredentials | None,
    trip_service: TripService,
    export_service: TripExportService,
) -> Response:
    db = _get_authed_supabase(credentials)
    hydrated = await trip_service.get_hydrated_trip(db, current_user["id"], trip_id)
    pdf_bytes = export_service.generate_pdf(hydrated)
    filename = f"veyra-trip-{trip_id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/pdf")
async def export_trip_pdf_get(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    trip_service: TripService = Depends(get_trip_service),
    export_service: TripExportService = Depends(get_trip_export_service),
) -> Response:
    return await _export_pdf_response(
        trip_id, current_user, credentials, trip_service, export_service
    )


@router.post("/pdf")
async def export_trip_pdf_post(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    trip_service: TripService = Depends(get_trip_service),
    export_service: TripExportService = Depends(get_trip_export_service),
) -> Response:
    return await _export_pdf_response(
        trip_id, current_user, credentials, trip_service, export_service
    )
