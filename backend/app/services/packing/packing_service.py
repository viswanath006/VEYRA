from app.schemas.weather import PackingChecklistResponse, PackingGenerateRequest
from app.services.packing.packing_rules import generate_packing_items


class PackingService:
    def generate(self, req: PackingGenerateRequest) -> PackingChecklistResponse:
        items = generate_packing_items(req)
        return PackingChecklistResponse(items=items, totalCount=len(items))
