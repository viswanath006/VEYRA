from typing import Any, Dict
from fastapi import APIRouter, Depends
from app.api.dependencies.auth import get_current_user
from app.schemas.response import ApiResponse
from app.schemas.weather import PackingChecklistResponse, PackingGenerateRequest
from app.services.packing import get_packing_service
from app.services.packing.packing_service import PackingService

router = APIRouter(prefix="/packing", tags=["Packing"])


@router.post("/generate", response_model=ApiResponse[PackingChecklistResponse])
async def generate_packing_list(
    payload: PackingGenerateRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    service: PackingService = Depends(get_packing_service),
) -> ApiResponse[PackingChecklistResponse]:
    checklist = service.generate(payload)
    return ApiResponse(message="Packing checklist generated", data=checklist)
